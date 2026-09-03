import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@13.5.0?target=deno";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.6";
import { checkRateLimit, getRequestIdentifier, createRateLimitResponse } from "../_shared/rate-limit.ts";

const stripeSecret = Deno.env.get("STRIPE_SECRET_KEY");
const defaultPriceId = Deno.env.get("STRIPE_PRICE_ID");
const projectUrl = Deno.env.get("PROJECT_URL");
const anonKey = Deno.env.get("ANON_KEY");
const serviceRoleKey = Deno.env.get("SERVICE_ROLE_KEY");

const allowedOrigins = (Deno.env.get("FRONTEND_ORIGINS") || projectUrl || "")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

const buildCorsHeaders = (origin: string | null) => {
  const allowOrigin = origin && allowedOrigins.includes(origin)
    ? origin
    : allowedOrigins[0] || "";

  return {
    "Access-Control-Allow-Origin": allowOrigin,
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
  } as Record<string, string>;
};

const stripe = stripeSecret
  ? new Stripe(stripeSecret, { apiVersion: "2023-10-16" })
  : null;

type AffiliatePartner = {
  id: string;
  code: string;
  commission_rate: number;
  stripe_promotion_code_id: string | null;
};

const normalizeAffiliateCode = (value: unknown): string | null => {
  if (typeof value !== "string") return null;
  const code = value.trim().toUpperCase();
  return /^[A-Z0-9_-]{2,64}$/.test(code) ? code : null;
};

serve(async (req) => {
  const corsHeaders = buildCorsHeaders(req.headers.get("origin"));

  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  // Rate limiting check (5 requests per minute per IP)
  const identifier = getRequestIdentifier(req);
  const rateLimit = checkRateLimit(identifier, { maxRequests: 5, windowMs: 60 * 1000 });
  if (!rateLimit.allowed) {
    return createRateLimitResponse(rateLimit.resetTime, corsHeaders);
  }

  // Get authorization header
  const authHeader = req.headers.get("Authorization");
  if (!authHeader) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), { 
      status: 401, 
      headers: { ...corsHeaders, "Content-Type": "application/json" } 
    });
  }

  // SECURITY: Validate JWT and get user info
  // When deployed without --no-jwt-verification, Supabase validates JWT automatically
  // We still validate it again to be extra safe and get user details
  let userId: string | null = null;
  let userEmail: string | null = null;
  
  if (projectUrl && anonKey && serviceRoleKey) {
    try {
      // Use Supabase client to validate JWT and get user
      const supabase = createClient(projectUrl, anonKey, {
        global: { 
          headers: { Authorization: authHeader } 
        },
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        }
      });
      
      const { data: { user }, error } = await supabase.auth.getUser();
      
      if (error || !user) {
        console.error("Auth error:", error?.message || "No user");
        return new Response(JSON.stringify({ error: "Invalid authentication", details: error?.message }), { 
          status: 401, 
          headers: { ...corsHeaders, "Content-Type": "application/json" } 
        });
      }

      userId = user.id;
      userEmail = user.email || null;
    } catch (e) {
      console.error("Caught exception during auth:", e);
      return new Response(JSON.stringify({ error: "Authentication failed", details: String(e) }), { 
        status: 401, 
        headers: { ...corsHeaders, "Content-Type": "application/json" } 
      });
    }
  }
  
  if (!userId) {
    return new Response(JSON.stringify({ error: "User ID not found" }), { 
      status: 401, 
      headers: { ...corsHeaders, "Content-Type": "application/json" } 
    });
  }

  // Step 2: Check subscription status from database (for logging/analytics)
  // Note: We allow checkout even if user has active subscription (for upgrades/downgrades)
  // Stripe will handle subscription changes automatically
  try {
    const adminClient = createClient(projectUrl!, serviceRoleKey!);
    const { data: fullUser, error: userError } = await adminClient.auth.admin.getUserById(userId);
    
    if (fullUser && !userError) {
      const appMeta = (fullUser.user?.app_metadata || {}) as { plan?: string; plan_status?: string };
      const isPro = appMeta.plan === "pro" && ["active", "lifetime", "trialing"].includes(appMeta.plan_status || "");
      
      if (isPro) {
        console.log(`User ${userId} already has ${appMeta.plan_status} subscription, allowing upgrade/downgrade`);
      }
    }
  } catch (e) {
    console.error("Error checking subscription status (non-blocking):", e);
    // Don't block checkout if we can't verify - let Stripe handle it
  }

  if (!stripe) {
    return new Response("Stripe secret missing", { status: 500, headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return new Response("Method not allowed", { status: 405, headers: corsHeaders });
  }

  let body: { priceId?: string; quantity?: number; successUrl?: string; cancelUrl?: string; mode?: string; trialEnd?: number; stripeCustomerId?: string; affiliateCode?: string };
  try {
    body = await req.json();
  } catch (_err) {
    return new Response("Invalid JSON", { status: 400, headers: corsHeaders });
  }

  const priceId = body.priceId || defaultPriceId;
  const quantity = body.quantity ?? 1;
  // Use validated userId and userEmail from JWT - don't trust client input
  const supabaseUid = userId;
  let customerId = body.stripeCustomerId;
  const mode = body.mode || 'subscription'; // 'subscription' or 'payment'
  const successUrl = body.successUrl || "https://example.com/success";
  const cancelUrl = body.cancelUrl || "https://example.com/cancel";
  const trialEnd = body.trialEnd;
  const affiliateCode = normalizeAffiliateCode(body.affiliateCode);

  if (!priceId) return new Response("Missing priceId", { status: 400, headers: corsHeaders });
  if (!supabaseUid) return new Response("Missing supabaseUid", { status: 400, headers: corsHeaders });

  try {
    const adminClient = createClient(projectUrl!, serviceRoleKey!);
    let affiliatePartner: AffiliatePartner | null = null;

    if (affiliateCode) {
      const { data, error } = await adminClient
        .from("affiliate_partners")
        .select("id, code, commission_rate, stripe_promotion_code_id")
        .ilike("code", affiliateCode)
        .eq("active", true)
        .maybeSingle();

      if (error) {
        console.error("Affiliate validation failed (non-blocking):", error.message);
      } else if (data) {
        affiliatePartner = data as AffiliatePartner;
      }
    }

    const checkoutMetadata: Record<string, string> = { supabase_uid: supabaseUid };
    if (affiliatePartner) {
      checkoutMetadata.affiliate_partner_id = affiliatePartner.id;
      checkoutMetadata.affiliate_code = affiliatePartner.code;
    }

    const sessionParams: any = {
      mode: mode as 'subscription' | 'payment',
      line_items: [{ price: priceId, quantity }],
      success_url: successUrl,
      cancel_url: cancelUrl,
      metadata: checkoutMetadata,
    };

    if (affiliatePartner?.stripe_promotion_code_id) {
      sessionParams.discounts = [{ promotion_code: affiliatePartner.stripe_promotion_code_id }];
    } else {
      sessionParams.allow_promotion_codes = true;
    }

    // Add subscription_data only for subscription mode
    if (mode === 'subscription') {
      sessionParams.subscription_data = {
        metadata: checkoutMetadata,
      };

      // If the client passes a trial end timestamp, defer billing until then
      if (trialEnd && Number.isFinite(trialEnd) && trialEnd > Math.floor(Date.now() / 1000)) {
        sessionParams.subscription_data.trial_end = trialEnd;
      }
    }

    // Try to find or create customer
    if (!customerId && userEmail) {
      try {
        const customers = await stripe.customers.list({ email: userEmail, limit: 1 });
        if (customers.data.length > 0) {
          // Use existing customer
          customerId = customers.data[0].id;
        } else {
          // Create new customer
          const customer = await stripe.customers.create({
            email: userEmail,
            metadata: { supabase_uid: supabaseUid },
          });
          customerId = customer.id;
        }
      } catch (customerErr) {
        console.error("Customer lookup/creation failed, using customer_email:", customerErr);
        sessionParams.customer_email = userEmail;
      }
    }

    if (customerId) {
      sessionParams.customer = customerId;
    }

    const session = await stripe.checkout.sessions.create(sessionParams);

    return new Response(JSON.stringify({ url: session.url }), {
      status: 200,
      headers: { "Content-Type": "application/json", ...corsHeaders },
    });
  } catch (err) {
    console.error("Stripe checkout error", err);
    return new Response(JSON.stringify({ 
      error: "Checkout creation failed", 
      details: err instanceof Error ? err.message : String(err) 
    }), { 
      status: 500, 
      headers: { "Content-Type": "application/json", ...corsHeaders } 
    });
  }
});

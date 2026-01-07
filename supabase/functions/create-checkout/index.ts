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

  // Verify user is authenticated
  const authHeader = req.headers.get("Authorization");
  if (!authHeader) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), { 
      status: 401, 
      headers: { ...corsHeaders, "Content-Type": "application/json" } 
    });
  }

  // Verify JWT using anon key
  let userId: string | null = null;
  if (projectUrl && anonKey) {
    try {
      const supabase = createClient(projectUrl, anonKey, {
        global: { headers: { Authorization: authHeader } }
      });
      
      const { data: { user }, error } = await supabase.auth.getUser();
      
      if (error || !user) {
        return new Response(JSON.stringify({ error: "Invalid authentication" }), { 
          status: 401, 
          headers: { ...corsHeaders, "Content-Type": "application/json" } 
        });
      }
      
      userId = user.id;
    } catch (e) {
      return new Response(JSON.stringify({ error: "Authentication failed" }), { 
        status: 401, 
        headers: { ...corsHeaders, "Content-Type": "application/json" } 
      });
    }
  }

  if (!stripe) {
    return new Response("Stripe secret missing", { status: 500, headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return new Response("Method not allowed", { status: 405, headers: corsHeaders });
  }

  let body: { priceId?: string; quantity?: number; successUrl?: string; cancelUrl?: string; supabaseUid?: string; userEmail?: string; mode?: string; trialEnd?: number; stripeCustomerId?: string };
  try {
    body = await req.json();
  } catch (_err) {
    return new Response("Invalid JSON", { status: 400, headers: corsHeaders });
  }

  const priceId = body.priceId || defaultPriceId;
  const quantity = body.quantity ?? 1;
  const supabaseUid = body.supabaseUid;
  const userEmail = body.userEmail;
  let customerId = body.stripeCustomerId;
  const mode = body.mode || 'subscription'; // 'subscription' or 'payment'
  const successUrl = body.successUrl || "https://example.com/success";
  const cancelUrl = body.cancelUrl || "https://example.com/cancel";
  const trialEnd = body.trialEnd;

  if (!priceId) return new Response("Missing priceId", { status: 400, headers: corsHeaders });
  if (!supabaseUid) return new Response("Missing supabaseUid", { status: 400, headers: corsHeaders });
  
  // Verify that the authenticated user matches the supabaseUid in the request
  if (userId && userId !== supabaseUid) {
    return new Response(JSON.stringify({ error: "User mismatch" }), { 
      status: 403, 
      headers: { ...corsHeaders, "Content-Type": "application/json" } 
    });
  }

  try {
    const sessionParams: any = {
      mode: mode as 'subscription' | 'payment',
      line_items: [{ price: priceId, quantity }],
      success_url: successUrl,
      cancel_url: cancelUrl,
      metadata: { supabase_uid: supabaseUid },
      allow_promotion_codes: true,
    };

    // Add subscription_data only for subscription mode
    if (mode === 'subscription') {
      sessionParams.subscription_data = {
        metadata: { supabase_uid: supabaseUid },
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

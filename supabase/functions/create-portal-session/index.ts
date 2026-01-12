import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@13.5.0?target=deno";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.6";

const stripeSecret = Deno.env.get("STRIPE_SECRET_KEY");
const portalConfigurationId = Deno.env.get("PORTAL_CONFIGURATION_ID");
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

  // Verify user is authenticated using service role for secure JWT validation
  const authHeader = req.headers.get("Authorization");
  if (!authHeader) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), { 
      status: 401, 
      headers: { ...corsHeaders, "Content-Type": "application/json" } 
    });
  }

  // SECURITY: Validate JWT signature using Supabase client
  // This prevents JWT tampering - validates signature cryptographically
  let userId: string | null = null;
  if (projectUrl && anonKey) {
    try {
      // Create client with anonKey to validate client JWT
      const supabaseClient = createClient(projectUrl, anonKey, {
        global: { headers: { Authorization: authHeader } }
      });
      
      // getUser() validates JWT signature and expiration
      const { data: { user }, error: authError } = await supabaseClient.auth.getUser();
      
      if (authError || !user) {
        console.error("JWT validation failed:", authError?.message);
        return new Response(JSON.stringify({ error: "Invalid authentication" }), { 
          status: 401, 
          headers: { ...corsHeaders, "Content-Type": "application/json" } 
        });
      }

      userId = user.id;
      
      if (!userId) {
        return new Response(JSON.stringify({ error: "Invalid authentication" }), { 
          status: 401, 
          headers: { ...corsHeaders, "Content-Type": "application/json" } 
        });
      }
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

  let body: { customerId?: string; userEmail?: string; returnUrl?: string };
  try {
    body = await req.json();
  } catch (_err) {
    return new Response("Invalid JSON", { status: 400, headers: corsHeaders });
  }

  let customerId = body.customerId;
  const userEmail = body.userEmail;
  const returnUrl = body.returnUrl || "https://example.com";

  // If no customerId provided, try to find customer by email
  if (!customerId && userEmail) {
    try {
      const customers = await stripe.customers.list({ email: userEmail, limit: 1 });
      if (customers.data.length > 0) {
        customerId = customers.data[0].id;
      }
    } catch (err) {
      console.error("Failed to find customer:", err);
    }
  }

  if (!customerId) {
    return new Response(JSON.stringify({ 
      error: "No customer found. Please complete a purchase first." 
    }), { 
      status: 400, 
      headers: { ...corsHeaders, "Content-Type": "application/json" } 
    });
  }

  try {
    const params: Stripe.BillingPortal.SessionCreateParams = {
      customer: customerId,
      return_url: returnUrl,
    };
    if (portalConfigurationId) {
      // Use a pre-configured Customer Portal configuration to ensure upgrade options are visible
      (params as any).configuration = portalConfigurationId;
    } else {
      // Fallback: pick the first available configuration
      try {
        const configs = await stripe.billingPortal.configurations.list({ limit: 1 });
        if (configs.data.length > 0) {
          (params as any).configuration = configs.data[0].id as string;
        }
      } catch (_e) {
        // If listing fails, proceed with default configuration
      }
    }

    const session = await stripe.billingPortal.sessions.create(params);

    return new Response(JSON.stringify({ url: session.url }), {
      status: 200,
      headers: { "Content-Type": "application/json", ...corsHeaders },
    });
  } catch (err) {
    console.error("Portal session error", err);
    return new Response(JSON.stringify({ 
      error: "Portal creation failed", 
      details: err instanceof Error ? err.message : String(err) 
    }), { 
      status: 500, 
      headers: { "Content-Type": "application/json", ...corsHeaders } 
    });
  }
});

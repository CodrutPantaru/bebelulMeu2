import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
// Removed heavy supabase-js; use REST call to validate JWT
import { checkRateLimit, getRequestIdentifier, createRateLimitResponse } from "../_shared/rate-limit.ts";

const stripeSecret = Deno.env.get("STRIPE_SECRET_KEY");
const projectUrl = Deno.env.get("PROJECT_URL");
const anonKey = Deno.env.get("ANON_KEY");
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

async function stripeFetch(method: 'GET' | 'POST', path: string, params?: Record<string, any>): Promise<any> {
  if (!stripeSecret) throw new Error("Stripe secret missing");
  const base = 'https://api.stripe.com';
  let url = `${base}${path}`;
  const headers: Record<string, string> = {
    Authorization: `Bearer ${stripeSecret}`,
  };
  const options: RequestInit = { method, headers };

  if (method === 'GET') {
    const qs = new URLSearchParams();
    if (params) {
      for (const [k, v] of Object.entries(params)) {
        if (Array.isArray(v)) {
          v.forEach(val => qs.append(k, String(val)));
        } else if (v !== undefined && v !== null) {
          qs.append(k, String(v));
        }
      }
    }
    const query = qs.toString();
    if (query) url += `?${query}`;
  } else if (method === 'POST') {
    headers['Content-Type'] = 'application/x-www-form-urlencoded';
    const body = new URLSearchParams();
    if (params) {
      for (const [k, v] of Object.entries(params)) {
        if (Array.isArray(v)) {
          v.forEach(val => body.append(k, String(val)));
        } else if (v !== undefined && v !== null) {
          body.append(k, String(v));
        }
      }
    }
    options.body = body.toString();
  }

  const res = await fetch(url, options);
  const json = await res.json();
  if (!res.ok) {
    throw new Error(json.error?.message || JSON.stringify(json));
  }
  return json;
}

serve(async (req) => {
  const corsHeaders = buildCorsHeaders(req.headers.get("origin"));

  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  const identifier = getRequestIdentifier(req);
  const rateLimit = checkRateLimit(identifier, { maxRequests: 5, windowMs: 60 * 1000 });
  if (!rateLimit.allowed) {
    return createRateLimitResponse(rateLimit.resetTime, corsHeaders);
  }

  const authHeader = req.headers.get("Authorization");
  if (!authHeader) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { ...corsHeaders, "Content-Type": "application/json" }
    });
  }

  let userId: string | null = null;
  if (projectUrl && anonKey) {
    try {
      const res = await fetch(`${projectUrl}/auth/v1/user`, {
        method: 'GET',
        headers: {
          Authorization: authHeader,
          apikey: anonKey,
        },
      });
      if (!res.ok) {
        return new Response(JSON.stringify({ error: "Invalid authentication" }), {
          status: 401,
          headers: { ...corsHeaders, "Content-Type": "application/json" }
        });
      }
      const json = await res.json();
      userId = json?.id || null;
      if (!userId) {
        return new Response(JSON.stringify({ error: "Invalid authentication" }), {
          status: 401,
          headers: { ...corsHeaders, "Content-Type": "application/json" }
        });
      }
    } catch (_e) {
      return new Response(JSON.stringify({ error: "Authentication failed" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" }
      });
    }
  }

  if (!stripeSecret) {
    return new Response("Stripe secret missing", { status: 500, headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return new Response("Method not allowed", { status: 405, headers: corsHeaders });
  }

  let body: { priceId?: string; supabaseUid?: string; userEmail?: string; stripeCustomerId?: string };
  try {
    body = await req.json();
  } catch (_err) {
    return new Response("Invalid JSON", { status: 400, headers: corsHeaders });
  }

  const priceId = body.priceId;
  const supabaseUid = body.supabaseUid;
  const userEmail = body.userEmail;
  let customerId = body.stripeCustomerId;

  if (!priceId) return new Response("Missing priceId", { status: 400, headers: corsHeaders });
  if (!supabaseUid) return new Response("Missing supabaseUid", { status: 400, headers: corsHeaders });

  if (userId && userId !== supabaseUid) {
    return new Response(JSON.stringify({ error: "User mismatch" }), {
      status: 403,
      headers: { ...corsHeaders, "Content-Type": "application/json" }
    });
  }

  try {
    // Resolve customer id if not provided
    if (!customerId && userEmail) {
      const customers = await stripeFetch('GET', '/v1/customers', { email: userEmail, limit: 1 });
      if (customers.data && customers.data.length > 0) {
        customerId = customers.data[0].id;
      }
    }

    if (!customerId) {
      return new Response(JSON.stringify({ error: "Missing Stripe customer" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" }
      });
    }

    // Find active subscription
    const subscriptions = await stripeFetch('GET', '/v1/subscriptions', {
      customer: customerId,
      status: 'all',
      limit: 3,
      'expand[]': 'data.items.data.price'
    });

    const activeSub = subscriptions.data
      .filter((sub) => ["active", "trialing", "past_due", "unpaid"].includes(sub.status))
      .sort((a, b) => (b.current_period_end || 0) - (a.current_period_end || 0))[0];

    if (!activeSub) {
      return new Response(JSON.stringify({ error: "No active subscription to update" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" }
      });
    }

    // If user already has the target price active, no schedule is needed
    const hasSamePrice = activeSub.items.data.some((item) => item.price.id === priceId);
    if (hasSamePrice) {
      return new Response(JSON.stringify({
        unchanged: true,
        message: "Planul este deja activ.",
        subscriptionId: activeSub.id,
      }), {
        status: 200,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      });
    }

    const currentPhaseItems = activeSub.items.data.map((item) => ({
      price: item.price.id,
      quantity: item.quantity || 1,
    }));

    const newPhaseItems = [{ price: priceId, quantity: 1 }];
    const trialEnd = typeof activeSub.trial_end === 'number' ? activeSub.trial_end : 0;
    const currentEnd = typeof activeSub.current_period_end === 'number' ? activeSub.current_period_end : 0;
    const periodEnd = Math.max(trialEnd, currentEnd);

    if (!periodEnd || periodEnd <= Math.floor(Date.now() / 1000)) {
      return new Response(JSON.stringify({ error: "Subscription period end not available" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" }
      });
    }

    // Reuse or create schedule: prevent duplicates when user triggers upgrade twice
    const schedules = await stripeFetch('GET', '/v1/subscription_schedules', { customer: customerId, limit: 5 });
    let schedule = schedules.data.find((s) =>
      s.subscription === activeSub.id && ["not_started", "active"].includes(s.status)
    );
    const reused = !!schedule;

    if (!schedule) {
      schedule = await stripeFetch('POST', '/v1/subscription_schedules', { from_subscription: activeSub.id });
    }

    const now = Math.floor(Date.now() / 1000);

    const form: Record<string, any> = {};
    // Phase 0
    form['phases[0][end_date]'] = periodEnd;
    form['phases[0][proration_behavior]'] = 'none';
    currentPhaseItems.forEach((it, idx) => {
      form[`phases[0][items][${idx}][price]`] = it.price;
      form[`phases[0][items][${idx}][quantity]`] = it.quantity || 1;
    });
    // Phase 1
    form['phases[1][start_date]'] = periodEnd;
    form['phases[1][proration_behavior]'] = 'none';
    newPhaseItems.forEach((it, idx) => {
      form[`phases[1][items][${idx}][price]`] = it.price;
      form[`phases[1][items][${idx}][quantity]`] = it.quantity || 1;
    });
    form['phases[1][iterations]'] = 20;

    const updatedSchedule = await stripeFetch('POST', `/v1/subscription_schedules/${schedule.id}`, form);

    return new Response(JSON.stringify({
      scheduleId: updatedSchedule.id,
      subscriptionId: activeSub.id,
      currentPeriodEnd: periodEnd,
      reused,
    }), {
      status: 200,
      headers: { "Content-Type": "application/json", ...corsHeaders },
    });
  } catch (err) {
    console.error("Stripe schedule error", err);
    return new Response(JSON.stringify({
      error: "Plan scheduling failed",
      details: err instanceof Error ? err.message : String(err)
    }), {
      status: 500,
      headers: { "Content-Type": "application/json", ...corsHeaders },
    });
  }
});

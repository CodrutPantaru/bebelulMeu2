import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.6";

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

serve(async (req) => {
  const corsHeaders = buildCorsHeaders(req.headers.get("origin"));

  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405, headers: corsHeaders });

  if (!projectUrl || !anonKey || !serviceRoleKey) {
    return new Response(JSON.stringify({ error: "Server misconfigured" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const authHeader = req.headers.get("Authorization");
  if (!authHeader) return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });

  // Read request body safely
  let days = 10;
  try {
    const body = await req.json();
    if (typeof body?.days === "number") days = Math.min(Math.max(Math.floor(body.days), 1), 30);
  } catch (_e) {
    // ignore parse errors and use default
  }

  // SECURITY: Validate JWT using Supabase client
  let userId: string | null = null;
  
  try {
    const supabase = createClient(projectUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
      auth: { persistSession: false, autoRefreshToken: false }
    });
    
    const { data: { user }, error } = await supabase.auth.getUser();
    
    if (error || !user) {
      console.error("JWT validation failed:", error?.message);
      return new Response(JSON.stringify({ error: "Invalid authentication" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }
    
    userId = user.id;
  } catch (e) {
    console.error("Auth exception:", e);
    return new Response(JSON.stringify({ error: "Authentication failed" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
  
  if (!userId) {
    return new Response(JSON.stringify({ error: "User ID not found" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }

  try {
    const adminClient = createClient(projectUrl, serviceRoleKey);

    // Load full user via admin client (robust for metadata)
    const getRes: any = await adminClient.auth.admin.getUserById(userId);
    const getUserError = getRes.error || null;
    const user = getRes.data?.user ?? getRes.user ?? getRes.data ?? null;
    if (getUserError || !user) {
      return new Response(JSON.stringify({ error: "Invalid authentication" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    // Check existing plan / trial
    const appMeta = (user.app_metadata || {}) as { plan?: string; plan_status?: string };
    const userMeta = (user.user_metadata || {}) as { trial_started_at?: string; trial_ends_at?: string; trial_status?: string };

    const isAlreadyPro = appMeta.plan === "pro" && ["active", "lifetime", "trialing"].includes(appMeta.plan_status || "");
    if (isAlreadyPro) {
      return new Response(JSON.stringify({ error: "Ai deja acces Pro." }), { status: 409, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    if (userMeta.trial_ends_at) {
      const ends = new Date(userMeta.trial_ends_at);
      if (!isNaN(ends.getTime()) && ends.getTime() > Date.now()) {
        return new Response(JSON.stringify({ error: "Ai deja un trial activ." }), { status: 409, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }
      return new Response(JSON.stringify({ error: "Trialul gratuit a fost deja folosit." }), { status: 409, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const now = new Date();
    const endsAt = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);

    const { error: updateError } = await adminClient.auth.admin.updateUserById(userId, {
      user_metadata: {
        trial_started_at: now.toISOString(),
        trial_ends_at: endsAt.toISOString(),
        trial_status: "active",
      },
      app_metadata: {
        plan: "pro",
        plan_status: "trialing",
      },
    });

    if (updateError) {
      return new Response(JSON.stringify({ error: updateError.message || "Nu am putut porni trialul." }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }
    return new Response(JSON.stringify({ trialEndsAt: endsAt.toISOString() }), { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});

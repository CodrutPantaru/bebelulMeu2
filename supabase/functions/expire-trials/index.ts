import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.6";

const projectUrl = Deno.env.get("PROJECT_URL");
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

  if (!projectUrl || !serviceRoleKey) {
    return new Response(JSON.stringify({ error: "Server misconfigured: missing PROJECT_URL or SERVICE_ROLE_KEY" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  try {
    const admin = createClient(projectUrl, serviceRoleKey);

    // Try to list users via admin API and update each expired trial user.
    let updated = 0;
    let revertedPlans = 0;

    // Attempt to list users. Supabase admin SDK may return data.users or data depending on version.
    let page = 1;
    const perPage = 100;
    while (true) {
      // `listUsers` signature may vary; try common variants.
      let res: any;
      try {
        res = await (admin.auth.admin as any).listUsers({ page, per_page: perPage });
      } catch (_) {
        try {
          res = await (admin.auth.admin as any).listUsers({ page, perPage });
        } catch (_) {
          try {
            res = await (admin.auth.admin as any).listUsers();
          } catch (err) {
            return new Response(JSON.stringify({ error: 'Unable to list users via admin API', details: String(err) }), { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
          }
        }
      }

      const users: any[] = res?.data?.users ?? res?.users ?? res?.data ?? res ?? [];
      if (!Array.isArray(users) || users.length === 0) break;

      for (const u of users) {
        try {
          // Supabase listUsers may return metadata under different keys depending on API version
          const userMeta = (u.user_metadata || u.raw_user_meta_data || u.raw_user_meta_data || {});
          const appMeta = (u.app_metadata || u.raw_app_meta_data || u.raw_app_meta_data || {});
          const trialEnds = userMeta?.trial_ends_at ? new Date(userMeta.trial_ends_at) : null;
          const trialStatus = userMeta?.trial_status || null;
          const now = Date.now();
          if (trialEnds && trialEnds.getTime() <= now && trialStatus === 'active') {
            const newUserMeta = { ...(userMeta || {}), trial_status: 'expired' };
            try {
              await admin.auth.admin.updateUserById(u.id, { user_metadata: newUserMeta });
              updated++;
            } catch (e) {
              // continue
            }
          }

          if (trialEnds && trialEnds.getTime() <= now && appMeta?.plan === 'pro' && appMeta?.plan_status === 'trialing') {
            const newAppMeta = { ...(appMeta || {}), plan: 'free', plan_status: 'inactive' };
            try {
              await admin.auth.admin.updateUserById(u.id, { app_metadata: newAppMeta });
              revertedPlans++;
            } catch (e) {
              // continue
            }
          }
        } catch (e) {
          // ignore per-user errors
        }
      }

      // If pagination info exists, continue; otherwise break to avoid infinite loop
      const total = res?.data?.total ?? res?.total ?? null;
      if (!res?.data?.users && (!res?.users && res?.length <= perPage)) break;
      if (users.length < perPage) break;
      page++;
    }

    return new Response(JSON.stringify({ status: 'ok', updated, revertedPlans }), { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  }
});

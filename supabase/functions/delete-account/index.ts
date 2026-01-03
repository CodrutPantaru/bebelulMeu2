import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.6";

const projectUrl = Deno.env.get("PROJECT_URL");
const anonKey = Deno.env.get("ANON_KEY");
const serviceRoleKey = Deno.env.get("SERVICE_ROLE_KEY");

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const logAudit = async (
  client: ReturnType<typeof createClient>,
  status: string,
  payload: {
    userId: string | null;
    email: string | null;
    ip?: string | null;
    requestBody?: unknown;
    message?: string | null;
  },
) => {
  try {
    await client.from("function_audit").insert([
      {
        function_name: "delete-account",
        user_id: payload.userId,
        email: payload.email,
        ip: payload.ip ?? null,
        request_body: payload.requestBody ? JSON.stringify(payload.requestBody) : null,
        request_headers: JSON.stringify({ authorization: "[REDACTED]" }),
        status,
        error_message: payload.message ?? null,
        created_at: new Date().toISOString(),
      },
    ]);
  } catch (_e) {
    // ignore audit failures
  }
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405, headers: corsHeaders });

  if (!projectUrl || !anonKey || !serviceRoleKey) {
    return new Response(JSON.stringify({ error: "Server misconfigured" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const authHeader = req.headers.get("Authorization");
  if (!authHeader) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const adminClient = createClient(projectUrl, serviceRoleKey);

  // Parse requested userId (optional, must match caller)
  let requestedUserId: string | null = null;
  try {
    const body = await req.json();
    if (typeof body?.userId === "string") {
      requestedUserId = body.userId;
    }
  } catch (_e) {
    // ignore parse errors
  }

  // Verify token and get user
  const userResp = await fetch(`${projectUrl}/auth/v1/user`, {
    method: "GET",
    headers: { Authorization: authHeader, apikey: anonKey },
  });

  if (userResp.status !== 200) {
    await logAudit(adminClient, "unauthenticated", {
      userId: null,
      email: null,
      ip: req.headers.get("x-forwarded-for") || null,
      message: `auth_v1_user_status_${userResp.status}`,
    });

    return new Response(JSON.stringify({ error: "Invalid authentication" }), {
      status: 401,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const userJson = await userResp.json();
  const userId = (userJson?.id as string | undefined) ?? null;
  const email = (userJson?.email as string | undefined) ?? null;

  if (!userId) {
    return new Response(JSON.stringify({ error: "Invalid authentication" }), {
      status: 401,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  if (requestedUserId && requestedUserId !== userId) {
    await logAudit(adminClient, "forbidden", {
      userId,
      email,
      ip: req.headers.get("x-forwarded-for") || null,
      requestBody: { requestedUserId },
      message: "userId mismatch",
    });

    return new Response(JSON.stringify({ error: "Forbidden" }), {
      status: 403,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  // Audit attempt
  await logAudit(adminClient, "attempt", {
    userId,
    email,
    ip: req.headers.get("x-forwarded-for") || null,
    requestBody: { requestedUserId: requestedUserId ?? userId },
  });

  const { error: deleteError } = await adminClient.auth.admin.deleteUser(userId);

  if (deleteError) {
    await logAudit(adminClient, "error", {
      userId,
      email,
      ip: req.headers.get("x-forwarded-for") || null,
      requestBody: { requestedUserId: requestedUserId ?? userId },
      message: deleteError.message,
    });

    return new Response(JSON.stringify({ error: deleteError.message || "Could not delete user" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  await logAudit(adminClient, "success", {
    userId,
    email,
    ip: req.headers.get("x-forwarded-for") || null,
    requestBody: { requestedUserId: requestedUserId ?? userId },
  });

  return new Response(JSON.stringify({ success: true }), {
    status: 200,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
});

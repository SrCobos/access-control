import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return json({ error: "Method not allowed" }, 405);
  }

  try {
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      return json({ error: "Missing secrets" }, 500);
    }

    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return json({ error: "Missing bearer token" }, 401);
    }

    const jwt = authHeader.replace("Bearer ", "").trim();

    const supabaseAdmin = createClient(
      SUPABASE_URL,
      SUPABASE_SERVICE_ROLE_KEY
    );

    const {
      data: { user: caller },
      error: callerErr,
    } = await supabaseAdmin.auth.getUser(jwt);

    if (callerErr || !caller) {
      return json({ error: callerErr?.message || "Invalid JWT" }, 401);
    }

    const { data: memberships, error: memErr } = await supabaseAdmin
      .from("user_memberships")
      .select("role, is_active")
      .eq("user_id", caller.id)
      .eq("is_active", true);

    if (memErr) return json({ error: memErr.message }, 500);

    const isSuperadmin = (memberships ?? []).some((m) => m.role === "superadmin");
    if (!isSuperadmin) {
      return json({ error: "Only superadmin can block guards" }, 403);
    }

    const body = await req.json();
    const userId =
      typeof body?.user_id === "string" ? body.user_id.trim() : "";
    const block = !!body?.block;

    if (!userId) return json({ error: "Missing user_id" }, 400);

    const { data: guardMembership, error: guardMemErr } = await supabaseAdmin
      .from("user_memberships")
      .select("id, role")
      .eq("user_id", userId)
      .eq("role", "guard")
      .maybeSingle();

    if (guardMemErr) return json({ error: guardMemErr.message }, 500);
    if (!guardMembership) return json({ error: "Guard not found" }, 404);

    const { error: membershipErr } = await supabaseAdmin
      .from("user_memberships")
      .update({ is_active: !block })
      .eq("user_id", userId)
      .eq("role", "guard");

    if (membershipErr) return json({ error: membershipErr.message }, 500);

    if (block) {
      const { error: authErr } = await supabaseAdmin.auth.admin.updateUserById(
        userId,
        { ban_duration: "876000h" }
      );

      if (authErr) return json({ error: authErr.message }, 500);
    }

    return json({
      ok: true,
      user_id: userId,
      blocked: block,
    });
  } catch (err) {
    return json(
      { error: err instanceof Error ? err.message : "Unexpected error" },
      500
    );
  }
});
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

function defaultTempPassword() {
  return "User1234!";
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

    const authHeader =
      req.headers.get("Authorization") || req.headers.get("authorization") || "";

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
      .select("role, fran_id, scope_coto_id, is_active, created_at")
      .eq("user_id", caller.id)
      .eq("is_active", true)
      .order("created_at", { ascending: true });

    if (memErr) return json({ error: memErr.message }, 500);

    const isSuperadmin = (memberships ?? []).some((m) => m.role === "superadmin");
    const adminMembership = (memberships ?? []).find((m) => m.role === "admin");
    const isAdmin = !!adminMembership;

    if (!isSuperadmin && !isAdmin) {
      return json({ error: "Forbidden" }, 403);
    }

    const body = await req.json();

    const residentUserId =
      typeof body?.resident_user_id === "string"
        ? body.resident_user_id.trim()
        : "";

    if (!residentUserId) {
      return json({ error: "Missing resident_user_id" }, 400);
    }

    const { data: targetMemberships, error: targetMemErr } = await supabaseAdmin
      .from("user_memberships")
      .select("id, user_id, role, fran_id, scope_coto_id, is_active, created_at")
      .eq("user_id", residentUserId)
      .eq("role", "resident")
      .order("created_at", { ascending: true });

    if (targetMemErr) {
      return json({ error: targetMemErr.message }, 500);
    }

    if (!targetMemberships || targetMemberships.length === 0) {
      return json({ error: "Resident membership not found" }, 404);
    }

    const targetMembership = targetMemberships[0];
    const targetFranId = targetMembership.fran_id ?? null;
    const targetCotoId = targetMembership.scope_coto_id ?? null;

    if (!targetFranId) {
      return json({ error: "Target resident has no fran_id" }, 400);
    }

    if (isAdmin) {
      if (targetFranId !== adminMembership?.fran_id) {
        return json({ error: "Out of scope (fran)" }, 403);
      }

      if (
        adminMembership?.scope_coto_id &&
        targetCotoId !== adminMembership.scope_coto_id
      ) {
        return json({ error: "Out of scope (coto)" }, 403);
      }
    }

    const tempPassword = defaultTempPassword();

    const { error: authUpdateErr } = await supabaseAdmin.auth.admin.updateUserById(
      residentUserId,
      {
        password: tempPassword,
      }
    );

    if (authUpdateErr) {
      return json({ error: authUpdateErr.message }, 500);
    }

    // 🔥 FIX AQUÍ: usar UPDATE en lugar de UPSERT
    const { error: profileErr } = await supabaseAdmin
      .from("user_profiles")
      .update({
        must_change_password: true,
      })
      .eq("user_id", residentUserId);

    if (profileErr) {
      return json({ error: profileErr.message }, 500);
    }

    const { data: authUser, error: authUserErr } =
      await supabaseAdmin.auth.admin.getUserById(residentUserId);

    if (authUserErr) {
      return json({ error: authUserErr.message }, 500);
    }

    return json({
      ok: true,
      resident_user_id: residentUserId,
      email: authUser?.user?.email ?? null,
      temp_password: tempPassword,
      must_change_password: true,
    });
  } catch (err) {
    return json(
      { error: err instanceof Error ? err.message : "Unexpected error" },
      500
    );
  }
});
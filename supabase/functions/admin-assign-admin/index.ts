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

    const authHeader =
      req.headers.get("Authorization") || req.headers.get("authorization") || "";

    if (!authHeader.startsWith("Bearer ")) {
      return json({ error: "Missing bearer token" }, 401);
    }

    const jwt = authHeader.replace("Bearer ", "").trim();

    const supabaseAdmin = createClient(
      SUPABASE_URL,
      SUPABASE_SERVICE_ROLE_KEY
    );

    // 🔐 Validar usuario
    const {
      data: { user: caller },
      error: callerErr,
    } = await supabaseAdmin.auth.getUser(jwt);

    if (callerErr || !caller) {
      return json({ error: callerErr?.message || "Invalid JWT" }, 401);
    }

    // 🔐 Validar que sea superadmin
    const { data: memberships, error: memErr } = await supabaseAdmin
      .from("user_memberships")
      .select("role")
      .eq("user_id", caller.id)
      .eq("is_active", true);

    if (memErr) {
      return json({ error: memErr.message }, 500);
    }

    const isSuperadmin = (memberships ?? []).some(
      (m) => m.role === "superadmin"
    );

    if (!isSuperadmin) {
      return json({ error: "Forbidden" }, 403);
    }

    // 📦 Body
    const body = await req.json();

    const userId =
      typeof body?.user_id === "string" ? body.user_id.trim() : "";

    const franId =
      typeof body?.fran_id === "string" ? body.fran_id.trim() : "";

    let scopeCotoId =
      typeof body?.scope_coto_id === "string" && body.scope_coto_id.trim()
        ? body.scope_coto_id.trim()
        : null;

    if (!userId) {
      return json({ error: "Missing user_id" }, 400);
    }

    if (!franId) {
      return json({ error: "Missing fran_id" }, 400);
    }

    // 🔁 Si no viene coto, tomarlo del resident
    if (!scopeCotoId) {
      const { data: residentMembership } = await supabaseAdmin
        .from("user_memberships")
        .select("scope_coto_id")
        .eq("user_id", userId)
        .eq("fran_id", franId)
        .eq("role", "resident")
        .eq("is_active", true)
        .maybeSingle();

      scopeCotoId = residentMembership?.scope_coto_id ?? null;
    }

    // 🔎 Buscar si ya existe admin
    const { data: existingAdmin, error: existingErr } = await supabaseAdmin
      .from("user_memberships")
      .select("id, is_active")
      .eq("user_id", userId)
      .eq("role", "admin")
      .eq("fran_id", franId)
      .maybeSingle();

    if (existingErr) {
      return json({ error: existingErr.message }, 500);
    }

    // ♻️ Si ya existe
    if (existingAdmin?.id) {
      if (existingAdmin.is_active) {
        return json({ ok: true, message: "Ya es admin" });
      }

      const { error: reactivateErr } = await supabaseAdmin
        .from("user_memberships")
        .update({
          is_active: true,
          scope_coto_id: scopeCotoId,
        })
        .eq("id", existingAdmin.id);

      if (reactivateErr) {
        return json({ error: reactivateErr.message }, 500);
      }

      return json({ ok: true, message: "Admin reactivado" });
    }

    // 🆕 Insert nuevo admin
    const payload = {
      user_id: userId,
      role: "admin",
      fran_id: franId,
      scope_coto_id: scopeCotoId,
      is_active: true,
    };

    const { error: insertErr } = await supabaseAdmin
      .from("user_memberships")
      .insert(payload);

    if (insertErr) {
      return json(
        {
          error: insertErr.message,
          debug: payload, // 👈 MUY IMPORTANTE para debug
        },
        500
      );
    }

    return json({ ok: true });
  } catch (err) {
    return json(
      { error: err instanceof Error ? err.message : "Unexpected error" },
      500
    );
  }
});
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

    const { data: callerMemberships, error: callerMemErr } = await supabaseAdmin
      .from("user_memberships")
      .select("role, is_active")
      .eq("user_id", caller.id)
      .eq("is_active", true);

    if (callerMemErr) return json({ error: callerMemErr.message }, 500);

    const isSuperadmin = (callerMemberships ?? []).some(
      (m) => m.role === "superadmin"
    );

    if (!isSuperadmin) {
      return json({ error: "Only superadmin can assign guards" }, 403);
    }

    const body = await req.json();

    const userId =
      typeof body?.user_id === "string" && body.user_id.trim()
        ? body.user_id.trim()
        : null;

    const franId =
      typeof body?.fran_id === "string" && body.fran_id.trim()
        ? body.fran_id.trim()
        : null;

    if (!userId) {
      return json({ error: "Missing user_id" }, 400);
    }

    if (!franId) {
      return json({ error: "Missing fran_id" }, 400);
    }

    // validar que el usuario exista
    const { data: authUser, error: authUserErr } =
      await supabaseAdmin.auth.admin.getUserById(userId);

    if (authUserErr || !authUser?.user) {
      return json({ error: "Guard user not found" }, 404);
    }

    // validar que el fraccionamiento exista
    const { data: franRow, error: franErr } = await supabaseAdmin
      .from("fran")
      .select("id, name")
      .eq("id", franId)
      .maybeSingle();

    if (franErr) return json({ error: franErr.message }, 500);
    if (!franRow) return json({ error: "Fraccionamiento not found" }, 404);

    // desactivar cualquier asignación guard activa previa
    const { error: deactivateErr } = await supabaseAdmin
      .from("user_memberships")
      .update({ is_active: false })
      .eq("user_id", userId)
      .eq("role", "guard")
      .eq("is_active", true);

    if (deactivateErr) {
      return json({ error: deactivateErr.message }, 500);
    }

    // buscar si ya existe historial guard para ese mismo fracc
    const { data: existingMembership, error: existingErr } = await supabaseAdmin
      .from("user_memberships")
      .select("id")
      .eq("user_id", userId)
      .eq("role", "guard")
      .eq("fran_id", franId)
      .maybeSingle();

    if (existingErr) {
      return json({ error: existingErr.message }, 500);
    }

    if (existingMembership?.id) {
      const { error: reactivateErr } = await supabaseAdmin
        .from("user_memberships")
        .update({
          is_active: true,
          scope_coto_id: null,
        })
        .eq("id", existingMembership.id);

      if (reactivateErr) {
        return json({ error: reactivateErr.message }, 500);
      }
    } else {
      const { error: insertErr } = await supabaseAdmin
        .from("user_memberships")
        .insert({
          user_id: userId,
          role: "guard",
          fran_id: franId,
          scope_coto_id: null,
          is_active: true,
        });

      if (insertErr) {
        return json({ error: insertErr.message }, 500);
      }
    }

    return json({
      ok: true,
      user_id: userId,
      fran_id: franId,
      fran_name: franRow.name,
      message: "Guard assigned successfully",
    });
  } catch (err) {
    return json(
      { error: err instanceof Error ? err.message : "Unexpected error" },
      500
    );
  }
});
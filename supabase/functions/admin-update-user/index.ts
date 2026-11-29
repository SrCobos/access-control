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

    const { data: memberships } = await supabaseAdmin
      .from("user_memberships")
      .select("role, fran_id, scope_coto_id, is_active")
      .eq("user_id", caller.id)
      .eq("is_active", true);

    const isSuperadmin = (memberships ?? []).some(
      (m) => m.role === "superadmin"
    );
    const adminMembership = (memberships ?? []).find(
      (m) => m.role === "admin"
    );
    const isAdmin = !!adminMembership;

    if (!isSuperadmin && !isAdmin) {
      return json({ error: "Forbidden" }, 403);
    }

    const body = await req.json();

    const userId = body.user_id;
    const email = body.email?.toLowerCase().trim();
    const fullName = body.full_name?.trim();
    const phone = body.phone ?? null;
    const street = body.street?.trim();
    const homeCode = body.home_code?.trim();
    const incomingScopeCotoId = body.scope_coto_id ?? null;

    if (!userId || !email || !fullName || !street || !homeCode) {
      return json({ error: "Missing required fields" }, 400);
    }

    const { data: targetMembership } = await supabaseAdmin
      .from("user_memberships")
      .select("*")
      .eq("user_id", userId)
      .eq("is_active", true)
      .limit(1)
      .single();

    if (!targetMembership) {
      return json({ error: "Membership not found" }, 404);
    }

    const finalFranId = targetMembership.fran_id;
    const finalScopeCotoId = isSuperadmin
      ? incomingScopeCotoId
      : adminMembership?.scope_coto_id ?? null;

    // 🔥 BUSCAR SI YA EXISTE LA CASA CORRECTA
    let resolvedHomeId = null;

    const { data: existingHome } = await supabaseAdmin
      .from("homes")
      .select("id")
      .eq("fran_id", finalFranId)
      .eq("scope_coto_id", finalScopeCotoId)
      .ilike("street", street)
      .eq("code", homeCode)
      .maybeSingle();

    if (existingHome?.id) {
      resolvedHomeId = existingHome.id;
    } else {
      // 🏠 CREAR NUEVA CASA
      const { data: newHome, error: homeErr } = await supabaseAdmin
        .from("homes")
        .insert({
          fran_id: finalFranId,
          coto_id: finalScopeCotoId,
          scope_coto_id: finalScopeCotoId,
          street,
          code: homeCode,
        })
        .select("id")
        .single();

      if (homeErr) return json({ error: homeErr.message }, 500);

      resolvedHomeId = newHome.id;
    }

    // 🔄 MOVER USUARIO A ESA CASA (NO MODIFICAR CASA EXISTENTE)
    const { error: moveErr } = await supabaseAdmin
      .from("home_members")
      .update({ home_id: resolvedHomeId })
      .eq("user_id", userId);

    if (moveErr) return json({ error: moveErr.message }, 500);

    // ✏️ ACTUALIZAR PERFIL
    const { error: profileErr } = await supabaseAdmin
      .from("user_profiles")
      .upsert(
        {
          user_id: userId,
          full_name: fullName,
          phone,
        },
        { onConflict: "user_id" }
      );

    if (profileErr) return json({ error: profileErr.message }, 500);

    // 📧 ACTUALIZAR EMAIL
    const { error: authErr } =
      await supabaseAdmin.auth.admin.updateUserById(userId, { email });

    if (authErr) return json({ error: authErr.message }, 500);

    return json({
      ok: true,
      user_id: userId,
      street,
      home_code: homeCode,
    });
  } catch (err) {
    return json(
      { error: err instanceof Error ? err.message : "Unexpected error" },
      500
    );
  }
});
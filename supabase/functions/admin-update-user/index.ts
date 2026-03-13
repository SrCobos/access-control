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
      .select("role, fran_id, scope_coto_id, is_active")
      .eq("user_id", caller.id)
      .eq("is_active", true);

    if (memErr) return json({ error: memErr.message }, 500);

    const isSuperadmin = (memberships ?? []).some((m) => m.role === "superadmin");
    const adminMembership = (memberships ?? []).find((m) => m.role === "admin");
    const isAdmin = !!adminMembership;

    if (!isSuperadmin && !isAdmin) {
      return json({ error: "Forbidden" }, 403);
    }

    const body = await req.json();

    const userId =
      typeof body?.user_id === "string" ? body.user_id.trim() : "";

    const email =
      typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";

    const fullName =
      typeof body?.full_name === "string" ? body.full_name.trim() : "";

    const phone =
      typeof body?.phone === "string" && body.phone.trim()
        ? body.phone.trim()
        : null;

    const street =
      typeof body?.street === "string" ? body.street.trim() : "";

    const homeCode =
      typeof body?.home_code === "string" ? body.home_code.trim() : "";

    const incomingFranId =
      typeof body?.fran_id === "string" ? body.fran_id.trim() : null;

    const incomingScopeCotoId =
      typeof body?.scope_coto_id === "string" && body.scope_coto_id.trim()
        ? body.scope_coto_id.trim()
        : null;

    if (!userId) return json({ error: "Missing user_id" }, 400);
    if (!email) return json({ error: "Missing email" }, 400);
    if (!fullName) return json({ error: "Missing full_name" }, 400);
    if (!street) return json({ error: "Missing street" }, 400);
    if (!homeCode) return json({ error: "Missing home_code" }, 400);

    const { data: targetMemberships, error: targetMemErr } = await supabaseAdmin
      .from("user_memberships")
      .select("id, user_id, role, fran_id, scope_coto_id, is_active, created_at")
      .eq("user_id", userId)
      .in("role", ["resident", "admin"])
      .order("created_at", { ascending: true });

    if (targetMemErr) return json({ error: targetMemErr.message }, 500);

    if (!targetMemberships || targetMemberships.length === 0) {
      return json({ error: "No membership found for target user" }, 404);
    }

    const targetMembership = targetMemberships[0];

    if (!targetMembership.fran_id) {
      return json({ error: "Target user has no fran_id" }, 400);
    }

    let finalFranId = targetMembership.fran_id;
    let finalScopeCotoId = incomingScopeCotoId;

    if (isSuperadmin) {
      if (incomingFranId && incomingFranId !== targetMembership.fran_id) {
        return json(
          { error: "Changing fran_id is not supported in user edit." },
          400
        );
      }
    } else {
      if (targetMembership.fran_id !== adminMembership?.fran_id) {
        return json({ error: "Not allowed to edit users from another fran" }, 403);
      }

      if (
        adminMembership?.scope_coto_id &&
        targetMembership.scope_coto_id !== adminMembership.scope_coto_id
      ) {
        return json({ error: "Not allowed to edit users outside your coto" }, 403);
      }

      finalFranId = adminMembership.fran_id;
      finalScopeCotoId = adminMembership.scope_coto_id ?? null;
    }

    const { data: homeMemberRow, error: hmErr } = await supabaseAdmin
      .from("home_members")
      .select("id, home_id")
      .eq("user_id", userId)
      .eq("is_active", true)
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle();

    if (hmErr) return json({ error: hmErr.message }, 500);
    if (!homeMemberRow?.home_id) {
      return json({ error: "Active home not found for user" }, 404);
    }

    const currentHomeId = homeMemberRow.home_id;

    const { data: currentHome, error: currentHomeErr } = await supabaseAdmin
      .from("homes")
      .select("id, fran_id, code, street, coto_id, scope_coto_id")
      .eq("id", currentHomeId)
      .single();

    if (currentHomeErr || !currentHome) {
      return json({ error: currentHomeErr?.message || "Home not found" }, 404);
    }

    if (currentHome.fran_id !== finalFranId) {
      return json({ error: "Home fran mismatch" }, 400);
    }

    const { data: conflictingHome, error: conflictErr } = await supabaseAdmin
      .from("homes")
      .select("id")
      .eq("fran_id", finalFranId)
      .eq("code", homeCode)
      .neq("id", currentHomeId)
      .maybeSingle();

    if (conflictErr) return json({ error: conflictErr.message }, 500);

    if (conflictingHome?.id) {
      return json(
        { error: "Ya existe otra vivienda con ese número en el fraccionamiento" },
        409
      );
    }

    const { error: authUpdateErr } = await supabaseAdmin.auth.admin.updateUserById(
      userId,
      { email }
    );

    if (authUpdateErr) {
      return json({ error: authUpdateErr.message }, 500);
    }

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

    const { error: homeErr } = await supabaseAdmin
      .from("homes")
      .update({
        street,
        code: homeCode,
        scope_coto_id: finalScopeCotoId,
        coto_id: finalScopeCotoId,
      })
      .eq("id", currentHomeId);

    if (homeErr) return json({ error: homeErr.message }, 500);

    const { error: membershipErr } = await supabaseAdmin
      .from("user_memberships")
      .update({
        scope_coto_id: finalScopeCotoId,
      })
      .eq("id", targetMembership.id);

    if (membershipErr) return json({ error: membershipErr.message }, 500);

    return json({
      ok: true,
      user_id: userId,
      email,
      full_name: fullName,
      phone,
      street,
      home_code: homeCode,
      fran_id: finalFranId,
      scope_coto_id: finalScopeCotoId,
    });
  } catch (err) {
    return json(
      { error: err instanceof Error ? err.message : "Unexpected error" },
      500
    );
  }
});
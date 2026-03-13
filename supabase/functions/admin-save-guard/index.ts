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
      return json({ error: "Only superadmin can manage guards" }, 403);
    }

    const body = await req.json();

    const userId =
      typeof body?.user_id === "string" && body.user_id.trim()
        ? body.user_id.trim()
        : null;

    const email =
      typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";

    const fullName =
      typeof body?.full_name === "string" ? body.full_name.trim() : "";

    const password =
      typeof body?.password === "string" ? body.password.trim() : "";

    if (!email || !email.includes("@")) {
      return json({ error: "Invalid email" }, 400);
    }

    if (!fullName) {
      return json({ error: "Missing full_name" }, 400);
    }

    if (!userId) {
      const tempPassword = password && password.length >= 8 ? password : "Guard1234!";

      const { data: createdUser, error: createErr } =
        await supabaseAdmin.auth.admin.createUser({
          email,
          password: tempPassword,
          email_confirm: true,
        });

      if (createErr || !createdUser?.user) {
        return json({ error: createErr?.message || "Error creating user" }, 400);
      }

      const newUserId = createdUser.user.id;

      try {
        const { error: profileErr } = await supabaseAdmin
          .from("user_profiles")
          .insert({
            user_id: newUserId,
            full_name: fullName,
            phone: null,
          });

        if (profileErr) throw new Error(profileErr.message);

        // OJO:
        // Ya NO creamos membership guard aquí.
        // El guardia queda creado globalmente y la asignación operativa
        // se hace en otra función.
        return json({
          ok: true,
          mode: "create",
          user_id: newUserId,
          email,
          temp_password: tempPassword,
          assigned: false,
        });
      } catch (err) {
        await supabaseAdmin.from("user_profiles").delete().eq("user_id", newUserId);
        await supabaseAdmin.auth.admin.deleteUser(newUserId);

        return json(
          { error: err instanceof Error ? err.message : "Rollback error" },
          500
        );
      }
    }

    const updatePayload: Record<string, unknown> = { email };
    if (password) updatePayload.password = password;

    const { error: authUpdateErr } = await supabaseAdmin.auth.admin.updateUserById(
      userId,
      updatePayload
    );

    if (authUpdateErr) {
      return json({ error: authUpdateErr.message }, 400);
    }

    const { error: profileUpdateErr } = await supabaseAdmin
      .from("user_profiles")
      .update({ full_name: fullName })
      .eq("user_id", userId);

    if (profileUpdateErr) {
      return json({ error: profileUpdateErr.message }, 400);
    }

    return json({
      ok: true,
      mode: "update",
      user_id: userId,
      email,
    });
  } catch (err) {
    return json(
      { error: err instanceof Error ? err.message : "Unexpected error" },
      500
    );
  }
});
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

type AppRole = "superadmin" | "admin" | "resident";

type MembershipRow = {
  role: AppRole;
  fran_id: string | null;
  scope_coto_id: string | null;
  is_active: boolean;
};

async function findAuthUserByEmail(
  supabaseAdmin: ReturnType<typeof createClient>,
  email: string
) {
  let page = 1;
  const perPage = 200;

  while (true) {
    const { data, error } = await supabaseAdmin.auth.admin.listUsers({
      page,
      perPage,
    });

    if (error) throw new Error(error.message);

    const users = data?.users ?? [];

    const found = users.find(
      (u) => (u.email || "").toLowerCase() === email.toLowerCase()
    );

    if (found) return found;

    if (users.length < perPage) return null;

    page++;
  }
}

function sameScopedMembership(
  m: MembershipRow,
  role: string,
  franId: string | null,
  scopeCotoId: string | null
) {
  return (
    m.role === role &&
    (m.fran_id ?? null) === (franId ?? null) &&
    (m.scope_coto_id ?? null) === (scopeCotoId ?? null)
  );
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

    const isSuperadmin = (memberships ?? []).some(
      (m) => m.role === "superadmin"
    );

    const isAdmin = (memberships ?? []).some((m) => m.role === "admin");

    if (!isSuperadmin && !isAdmin) {
      return json({ error: "Forbidden" }, 403);
    }

    const body = await req.json();

    const email =
      typeof body?.email === "string"
        ? body.email.trim().toLowerCase()
        : "";

    const roleRequested =
      typeof body?.role === "string"
        ? body.role.trim().toLowerCase()
        : "resident";

    const passwordRequested =
      typeof body?.password === "string" ? body.password.trim() : "";

    const profile = body?.profile ?? {};
    const home = body?.home ?? {};

    const fullName =
      typeof profile?.full_name === "string" ? profile.full_name.trim() : "";

    const phone =
      typeof profile?.phone === "string" && profile.phone.trim()
        ? profile.phone.trim()
        : null;

    const street =
      typeof home?.street === "string" ? home.street.trim() : "";

    const homeCode =
      typeof home?.code === "string" ? home.code.trim() : "";

    const incomingFranId =
      typeof body?.fran_id === "string" ? body.fran_id : null;

    const incomingScopeCotoId =
      typeof body?.scope_coto_id === "string" ? body.scope_coto_id : null;

    if (!email) return json({ error: "Missing email" }, 400);

    const allowedRoles = ["resident", "admin"];

    if (!allowedRoles.includes(roleRequested)) {
      return json({ error: "Invalid role" }, 400);
    }

    if (!isSuperadmin && roleRequested !== "resident") {
      return json({ error: "Admin can only create residents" }, 403);
    }

    let finalFranId: string | null = null;
    let finalScopeCotoId: string | null = null;

    if (isSuperadmin) {
      finalFranId = incomingFranId;
      finalScopeCotoId = incomingScopeCotoId;
    } else {
      const adminMembership = memberships?.find((m) => m.role === "admin");

      finalFranId = adminMembership?.fran_id ?? null;
      finalScopeCotoId = adminMembership?.scope_coto_id ?? null;
    }

    if (roleRequested === "resident") {
      if (!fullName) return json({ error: "Missing profile.full_name" }, 400);
      if (!street) return json({ error: "Missing home.street" }, 400);
      if (!homeCode) return json({ error: "Missing home.code" }, 400);
    }

    const tempPassword =
      passwordRequested && passwordRequested.length >= 8
        ? passwordRequested
        : defaultTempPassword();

    let authUserId: string | null = null;
    let createdNewAuthUser = false;
    let createdHomeId: string | null = null;

    const existingUser = await findAuthUserByEmail(supabaseAdmin, email);

    if (existingUser) {
      authUserId = existingUser.id;
    } else {
      const { data: createdUser, error: createAuthErr } =
        await supabaseAdmin.auth.admin.createUser({
          email,
          password: tempPassword,
          email_confirm: true,
        });

      if (createAuthErr || !createdUser?.user) {
        return json({ error: createAuthErr?.message }, 500);
      }

      authUserId = createdUser.user.id;
      createdNewAuthUser = true;
    }

    try {
      const { data: existingMemberships } = await supabaseAdmin
        .from("user_memberships")
        .select("role, fran_id, scope_coto_id, is_active")
        .eq("user_id", authUserId);

      const membershipsList = (existingMemberships ?? []) as MembershipRow[];

      const alreadyHasRole = membershipsList.some((m) =>
        sameScopedMembership(m, roleRequested, finalFranId, finalScopeCotoId)
      );

      if (alreadyHasRole) {
        throw new Error("User already has this role in this context");
      }

      if (roleRequested === "resident") {
        const { error: profileErr } = await supabaseAdmin
          .from("user_profiles")
          .upsert(
            {
              user_id: authUserId,
              full_name: fullName,
              phone,
              must_change_password: createdNewAuthUser ? true : false,
            },
            { onConflict: "user_id" }
          );

        if (profileErr) throw new Error(profileErr.message);

        let resolvedHomeId: string | null = null;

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
          const { data: homeRow, error: homeErr } = await supabaseAdmin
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

          if (homeErr) throw new Error(homeErr.message);

          resolvedHomeId = homeRow.id;
          createdHomeId = homeRow.id;
        }

        const { data: existingMember } = await supabaseAdmin
          .from("home_members")
          .select("id")
          .eq("home_id", resolvedHomeId)
          .eq("user_id", authUserId)
          .maybeSingle();

        if (!existingMember) {
          const { error: homeMemberErr } = await supabaseAdmin
            .from("home_members")
            .insert({
              home_id: resolvedHomeId,
              user_id: authUserId,
              is_owner: true,
              is_active: true,
            });

          if (homeMemberErr) throw new Error(homeMemberErr.message);
        }
      }

      const { error: membershipErr } = await supabaseAdmin
        .from("user_memberships")
        .insert({
          user_id: authUserId,
          role: roleRequested,
          fran_id: finalFranId,
          scope_coto_id: finalScopeCotoId,
          is_active: true,
        });

      if (membershipErr) throw new Error(membershipErr.message);

      return json({
        ok: true,
        user_id: authUserId,
        email,
        role: roleRequested,
        mode: existingUser ? "existing_user_role_added" : "new_user_created",
        temp_password: createdNewAuthUser ? tempPassword : null,
      });
    } catch (innerErr) {
      if (createdHomeId) {
        await supabaseAdmin
          .from("home_members")
          .delete()
          .eq("home_id", createdHomeId);

        await supabaseAdmin
          .from("homes")
          .delete()
          .eq("id", createdHomeId);
      }

      if (createdNewAuthUser && authUserId) {
        await supabaseAdmin.auth.admin.deleteUser(authUserId);
      }

      return json(
        { error: innerErr instanceof Error ? innerErr.message : "Unexpected error" },
        500
      );
    }
  } catch (err) {
    return json(
      { error: err instanceof Error ? err.message : "Unexpected error" },
      500
    );
  }
});
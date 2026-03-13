import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "../lib/supabaseClient";

const LS_SELECTED_FRAN = "ca_selected_fran_id";
const LS_SELECTED_COTO = "ca_selected_coto_id";

function pickPrimaryRole(rolesSet) {
  if (rolesSet.has("superadmin")) return "superadmin";
  if (rolesSet.has("admin")) return "admin";
  if (rolesSet.has("guard")) return "guard";
  if (rolesSet.has("resident")) return "resident";
  return null;
}

/* =========================
   LOCAL STORAGE HELPERS
========================= */

function readSelectedFranId() {
  try {
    return localStorage.getItem(LS_SELECTED_FRAN) || null;
  } catch {
    return null;
  }
}

function writeSelectedFranId(franId) {
  try {
    if (!franId) localStorage.removeItem(LS_SELECTED_FRAN);
    else localStorage.setItem(LS_SELECTED_FRAN, franId);
  } catch {}
}

function readSelectedCotoId() {
  try {
    return localStorage.getItem(LS_SELECTED_COTO) || null;
  } catch {
    return null;
  }
}

function writeSelectedCotoId(cotoId) {
  try {
    if (!cotoId) localStorage.removeItem(LS_SELECTED_COTO);
    else localStorage.setItem(LS_SELECTED_COTO, cotoId);
  } catch {}
}

/* =========================
   FETCH CONTEXT
========================= */

async function fetchMyContext() {
  const { data, error: userError } = await supabase.auth.getUser();
  if (userError) throw userError;

  const user = data?.user ?? null;

  if (!user) {
    return {
      user: null,
      profile: null,
      memberships: [],
      roles: new Set(),
      primaryRole: null,
      isSuperAdmin: false,

      currentFranId: null,
      currentScopeCotoId: null,

      selectedFranId: null,
      selectedCotoId: null,

      homes: [],
    };
  }

  /* =========================
     USER PROFILE
  ========================= */

  const { data: profile } = await supabase
    .from("user_profiles")
    .select("full_name, phone, must_change_password")
    .eq("user_id", user.id)
    .maybeSingle();

  /* =========================
     MEMBERSHIPS
  ========================= */

  const { data: memberships, error: memError } = await supabase.rpc(
    "get_my_memberships"
  );

  if (memError) throw memError;

  const safeMemberships = memberships || [];

  const roles = new Set(
    safeMemberships.map((m) => m.role).filter(Boolean)
  );

  const primaryRole = pickPrimaryRole(roles);
  const isSuperAdmin = primaryRole === "superadmin";

  const firstMembership = safeMemberships?.[0] || null;

  const scopedFranId = firstMembership?.fran_id ?? null;
  const scopedCotoId = firstMembership?.scope_coto_id ?? null;

  /* =========================
     CONTEXT SELECTION
  ========================= */

  const selectedFranId = isSuperAdmin
    ? readSelectedFranId()
    : scopedFranId;

  const selectedCotoId = isSuperAdmin
    ? readSelectedCotoId()
    : scopedCotoId;

  /* =========================
     HOMES (solo residentes)
  ========================= */

  let safeHomes = [];

  if (roles.has("resident")) {
    const { data: homes, error: homesError } = await supabase
      .from("home_members")
      .select(
        `
        home_id,
        is_owner,
        homes:home_id(
          id,
          fran_id,
          coto_id,
          street,
          code
        )
        `
      )
      .eq("user_id", user.id)
      .eq("is_active", true);

    safeHomes = homesError ? [] : homes || [];
  }

  return {
    user,
    profile,

    memberships: safeMemberships,
    roles,
    primaryRole,
    isSuperAdmin,

    // quién soy yo
    currentFranId: isSuperAdmin ? null : scopedFranId,
    currentScopeCotoId: isSuperAdmin ? null : scopedCotoId,

    // sobre qué estoy operando
    selectedFranId: selectedFranId || null,
    selectedCotoId: selectedCotoId || null,

    homes: safeHomes,
  };
}

/* =========================
   HOOK
========================= */

export function useMyContext() {
  const qc = useQueryClient();

  const query = useQuery({
    queryKey: ["myContext"],
    queryFn: fetchMyContext,
    staleTime: 30000,
    retry: 1,
  });

  const setSelectedFranId = (franId) => {
    writeSelectedFranId(franId);
    writeSelectedCotoId(null);
    qc.invalidateQueries({ queryKey: ["myContext"] });
  };

  const setSelectedCotoId = (cotoId) => {
    writeSelectedCotoId(cotoId);
    qc.invalidateQueries({ queryKey: ["myContext"] });
  };

  return {
    ...query,
    setSelectedFranId,
    setSelectedCotoId,
  };
}
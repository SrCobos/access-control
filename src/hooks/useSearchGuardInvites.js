import { useMutation } from "@tanstack/react-query";
import { supabase } from "../lib/supabaseClient";

async function searchGuardInvites({ franId, street = "", code = "" }) {
  if (!franId) {
    throw new Error("No se encontró el fraccionamiento activo del guardia.");
  }

  const { data, error } = await supabase.rpc("search_active_invites_for_guard", {
    p_fran_id: franId,
    p_street: street || null,
    p_code: code || null,
  });

  if (error) throw error;
  return data || [];
}

export function useSearchGuardInvites() {
  return useMutation({
    mutationFn: searchGuardInvites,
  });
}
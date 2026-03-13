// src/hooks/useUpsertCoto.js
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "../lib/supabaseClient";

export function useUpsertCoto() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({ id = null, franId, name, notes }) => {
      const { data, error } = await supabase.rpc("upsert_coto", {
        p_id: id,
        p_fran_id: franId,
        p_name: name,
        p_notes: notes ?? null,
      });
      if (error) throw error;
      return (data && data[0]) || null;
    },
    onSuccess: (_res, vars) => {
      qc.invalidateQueries({ queryKey: ["cotos_manage", vars?.franId] });
      qc.invalidateQueries({ queryKey: ["cotos", vars?.franId] });
    },
  });
}
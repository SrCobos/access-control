import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "../lib/supabaseClient";

async function setCotoServiceBlock({ cotoId, blocked, reason = null, franId = null }) {
  const { data, error } = await supabase.rpc("set_coto_service_block", {
    p_coto_id: cotoId,
    p_blocked: blocked,
    p_reason: reason || null,
  });

  if (error) throw error;
  return { row: Array.isArray(data) ? data[0] : data, franId };
}

export function useSetCotoServiceBlock() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: setCotoServiceBlock,
    onSuccess: (_data, variables) => {
      if (variables?.franId) {
        qc.invalidateQueries({ queryKey: ["cotos", variables.franId] });
      }
      qc.invalidateQueries({ queryKey: ["frans"] });
      qc.invalidateQueries({ queryKey: ["myContext"] });
    },
  });
}
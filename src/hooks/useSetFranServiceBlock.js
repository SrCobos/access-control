import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "../lib/supabaseClient";

async function setFranServiceBlock({ franId, blocked, reason = null }) {
  const { data, error } = await supabase.rpc("set_fran_service_block", {
    p_fran_id: franId,
    p_blocked: blocked,
    p_reason: reason || null,
  });

  if (error) throw error;
  return Array.isArray(data) ? data[0] : data;
}

export function useSetFranServiceBlock() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: setFranServiceBlock,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["frans"] });
      qc.invalidateQueries({ queryKey: ["myContext"] });
    },
  });
}
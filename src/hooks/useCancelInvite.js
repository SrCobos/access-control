import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "../lib/supabaseClient";

async function cancelInvite(inviteId) {
  const { data, error } = await supabase.rpc("cancel_invite", {
    p_invite_id: inviteId,
  });

  if (error) throw error;
  return data;
}

export function useCancelInvite(homeId = null) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: cancelInvite,
    onSuccess: () => {
      qc.invalidateQueries({
        queryKey: ["resident-invites"],
      });
      if (homeId) {
        qc.invalidateQueries({
          queryKey: ["resident-invites", homeId],
        });
      }
    },
  });
}
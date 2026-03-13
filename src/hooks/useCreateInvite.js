import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "../lib/supabaseClient";

async function createInvite(payload) {
  const { data, error } = await supabase.rpc("create_invite", {
    p_home_id: payload.homeId,
    p_invite_type: payload.inviteType,
    p_guest_name: payload.guestName || null,
    p_guest_phone: payload.guestPhone || null,
    p_note: payload.note || null,
  });

  if (error) throw error;
  return data;
}

export function useCreateInvite() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: createInvite,
    onSuccess: (_data, variables) => {
      qc.invalidateQueries({
        queryKey: ["resident-invites", variables.homeId],
      });
      qc.invalidateQueries({
        queryKey: ["resident-invites", variables.homeId, null],
      });
    },
  });
}
import { useMutation } from "@tanstack/react-query";
import { supabase } from "../lib/supabaseClient";

export function useValidateInviteById() {
  return useMutation({
    mutationFn: async ({ franId, inviteId, meta = {} }) => {
      const { data, error } = await supabase.rpc("validate_invite_by_id_and_log", {
        p_fran_id: franId,
        p_invite_id: inviteId,
        p_event_type: "entry",
        p_meta: {
          source: "guard_search",
          ...meta,
        },
      });

      if (error) throw error;
      return data;
    },
  });
}
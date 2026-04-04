import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "../lib/supabaseClient";

function normalizeInviteError(error) {
  const rawMessage =
    error?.message ||
    error?.error_description ||
    error?.details ||
    String(error || "");

  const message = String(rawMessage);

  if (message.includes("service_blocked")) {
    const err = new Error(
      "No es posible generar el código porque el servicio se encuentra bloqueado."
    );
    err.code = "service_blocked";
    err.original = error;
    throw err;
  }

  throw error;
}

async function createInvite(payload) {
  const { data, error } = await supabase.rpc("create_invite", {
    p_home_id: payload.homeId,
    p_invite_type: payload.inviteType,
    p_guest_name: payload.guestName || null,
    p_guest_phone: payload.guestPhone || null,
    p_note: payload.note || null,
  });

  if (error) {
    normalizeInviteError(error);
  }

  console.log("create_invite response:", data);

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
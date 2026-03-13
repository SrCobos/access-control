import { useMutation } from "@tanstack/react-query";
import { supabase } from "../lib/supabaseClient";

async function validateInviteByPin({ franId, pin, meta = {} }) {
  const safePin = (pin || "").trim();

  if (!franId) {
    throw new Error("No se encontró el fraccionamiento activo del guardia.");
  }

  if (!safePin) {
    throw new Error("Ingresa un PIN válido.");
  }

  const { data, error } = await supabase.rpc("validate_invite_by_pin_and_log", {
    p_fran_id: franId,
    p_pin: safePin,
    p_event_type: "entry",
    p_meta: {
      source: "guard_panel",
      ...meta,
    },
  });

  if (error) throw error;
  return data;
}

export function useValidateInviteByPin() {
  return useMutation({
    mutationFn: validateInviteByPin,
  });
}
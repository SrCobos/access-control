import { useMutation } from "@tanstack/react-query";
import { supabase } from "../lib/supabaseClient";

function extractToken(rawValue) {
  const value = (rawValue || "").trim();
  if (!value) return "";

  try {
    const url = new URL(value);

    const tokenFromQuery = url.searchParams.get("token");
    if (tokenFromQuery) return tokenFromQuery.trim();

    const pathnameParts = url.pathname.split("/").filter(Boolean);
    if (pathnameParts.length > 0) {
      return pathnameParts[pathnameParts.length - 1].trim();
    }

    return value;
  } catch {
    return value;
  }
}

async function validateInviteByQr({ franId, qrValue, meta = {} }) {
  const token = extractToken(qrValue);

  if (!franId) {
    throw new Error("No se encontró el fraccionamiento activo del guardia.");
  }

  if (!token) {
    throw new Error("Ingresa o escanea un QR válido.");
  }

  const { data, error } = await supabase.rpc("validate_invite_and_log", {
    p_fran_id: franId,
    p_token: token,
    p_event_type: "entry",
    p_meta: {
      source: "guard_panel",
      ...meta,
    },
  });

  if (error) throw error;
  return data;
}

export function useValidateInviteByQr() {
  return useMutation({
    mutationFn: validateInviteByQr,
  });
}
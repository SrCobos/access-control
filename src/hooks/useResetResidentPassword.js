import { useMutation } from "@tanstack/react-query";
import { supabase } from "../lib/supabaseClient";

const FUNCTION_URL =
  "https://hobhkseplhceamxqwckw.functions.supabase.co/admin-reset-resident-password";

function pickErrorMessage(e) {
  return (
    e?.message ||
    e?.context?.message ||
    e?.error_description ||
    (typeof e === "string" ? e : null) ||
    "Error desconocido"
  );
}

export function useResetResidentPassword() {
  return useMutation({
    mutationFn: async ({ resident_user_id }) => {
      const { data: sessionData, error: sessionErr } =
        await supabase.auth.getSession();

      if (sessionErr) {
        throw new Error(sessionErr.message);
      }

      const jwt = sessionData?.session?.access_token;
      if (!jwt) {
        throw new Error("No hay sesión activa. Inicia sesión de nuevo.");
      }

      const apiKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
      if (!apiKey) {
        throw new Error("Falta VITE_SUPABASE_ANON_KEY en tu .env");
      }

      const res = await fetch(FUNCTION_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${jwt}`,
          apikey: apiKey,
        },
        body: JSON.stringify({ resident_user_id }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(
          data?.error || data?.message || "Error al resetear contraseña"
        );
      }

      return data;
    },
    onError: (e) => {
      console.error("useResetResidentPassword error:", pickErrorMessage(e), e);
    },
  });
}
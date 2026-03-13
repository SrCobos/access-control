import { useMutation } from "@tanstack/react-query";
import { supabase } from "../lib/supabaseClient";

const FUNCTION_URL =
  "https://hobhkseplhceamxqwckw.functions.supabase.co/admin-create-user";

function pickErrorMessage(e) {
  return (
    e?.message ||
    e?.context?.message ||
    e?.error_description ||
    (typeof e === "string" ? e : null) ||
    "Error desconocido"
  );
}

export function useCreateUser() {
  return useMutation({
    mutationFn: async (payload) => {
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

      const body = {
        email: payload.email,
        role: payload.role ?? "resident",
        ...(payload.password ? { password: payload.password } : {}),
        ...(payload.fran_id ? { fran_id: payload.fran_id } : {}),
        ...(payload.scope_coto_id ? { scope_coto_id: payload.scope_coto_id } : {}),
        ...(payload.profile ? { profile: payload.profile } : {}),
        ...(payload.home ? { home: payload.home } : {}),
      };

      const res = await fetch(FUNCTION_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${jwt}`,
          apikey: apiKey,
        },
        body: JSON.stringify(body),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(data?.error || data?.message || "Error al crear usuario");
      }

      return data;
    },
    onError: (e) => {
      console.error("useCreateUser error:", pickErrorMessage(e), e);
    },
  });
}
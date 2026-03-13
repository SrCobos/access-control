import { useMutation } from "@tanstack/react-query";
import { supabase } from "../lib/supabaseClient";

const FUNCTION_URL =
  "https://hobhkseplhceamxqwckw.supabase.co/functions/v1/admin-block-guard";

export function useBlockGuard() {
  return useMutation({
    mutationFn: async ({ user_id, block }) => {
      const { data: sessionData, error: sessionErr } =
        await supabase.auth.getSession();

      if (sessionErr) throw new Error(sessionErr.message);

      const jwt = sessionData?.session?.access_token;
      if (!jwt) throw new Error("No hay sesión activa.");

      const apiKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
      if (!apiKey) throw new Error("Falta VITE_SUPABASE_ANON_KEY");

      const res = await fetch(FUNCTION_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${jwt}`,
          apikey: apiKey,
        },
        body: JSON.stringify({ user_id, block }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(data?.error || data?.message || "Error bloqueando guardia");
      }

      return data;
    },
  });
}
import { useQuery } from "@tanstack/react-query";
import { supabase } from "../lib/supabaseClient";

/**
 * Lista fraccionamientos visibles para el usuario.
 * Recomendado: que el RPC solo devuelva frans permitidos (ej. superadmin).
 */
export function useFrans() {
  return useQuery({
    queryKey: ["frans"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("list_frans");
      if (error) throw error;
      return data || [];
    },
    staleTime: 60_000,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    retry: 1,
  });
}
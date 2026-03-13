import { useQuery } from "@tanstack/react-query";
import { supabase } from "../lib/supabaseClient";

/**
 * Lista cotos de un fraccionamiento.
 * - Si franId es null/undefined, no consulta.
 * - Devuelve [] si no hay cotos.
 */
export function useCotos(franId) {
  return useQuery({
    queryKey: ["cotos", franId],
    enabled: !!franId,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("list_cotos", {
        p_fran_id: franId,
      });
      if (error) throw error;
      return data || [];
    },
    staleTime: 60_000,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    retry: 1,
  });
}
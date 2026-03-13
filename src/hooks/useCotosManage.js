import { useQuery } from "@tanstack/react-query";
import { supabase } from "../lib/supabaseClient";

export function useCotosManage(franId) {
  return useQuery({
    queryKey: ["cotos_manage", franId],
    enabled: !!franId,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("list_cotos_manage", {
        p_fran_id: franId,
      });
      if (error) throw error;
      return data || [];
    },
    staleTime: 30_000,
    retry: 1,
  });
}
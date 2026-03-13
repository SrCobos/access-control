import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "../lib/supabaseClient";

export function useResidents(franId) {
  const qc = useQueryClient();

  const residentsQuery = useQuery({
    queryKey: ["residents", franId],
    enabled: !!franId,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("list_residents", {
        p_fran_id: franId,
      });
      if (error) throw error;
      return data || [];
    },
    staleTime: 15_000,
  });

  const setActiveMutation = useMutation({
    mutationFn: async ({ userId, isActive }) => {
      const { error } = await supabase.rpc("set_resident_active", {
        p_resident_user_id: userId,
        p_is_active: isActive,
      });
      if (error) throw error;
      return true;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["residents", franId] });
    },
  });

  return {
    ...residentsQuery,
    setActive: setActiveMutation,
  };
}
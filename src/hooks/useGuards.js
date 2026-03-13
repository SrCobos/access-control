import { useQuery } from "@tanstack/react-query";
import { supabase } from "../lib/supabaseClient";

export function useGuards(search = "") {
  const term = search.trim();
  const shouldSearch = term.length === 0 || term.length >= 3;

  return useQuery({
    queryKey: ["guards", term],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("list_guards", {
        search_email: term || null,
      });

      if (error) throw error;

      return data ?? [];
    },
    enabled: shouldSearch,
    staleTime: 30_000,
    refetchOnWindowFocus: false,
  });
}
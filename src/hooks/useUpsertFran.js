import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "../lib/supabaseClient";

export function useUpsertFran() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({ id = null, name, address, image_path = null }) => {
      const { data, error } = await supabase.rpc("upsert_fran", {
        p_id: id,
        p_name: name,
        p_address: address ?? null,
        p_image_path: image_path ?? null,
      });

      if (error) throw error;
      return (data && data[0]) || null;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["frans"] });
      qc.invalidateQueries({ queryKey: ["myContext"] });
    },
  });
}
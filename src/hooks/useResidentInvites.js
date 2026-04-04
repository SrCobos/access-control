import { useQuery } from "@tanstack/react-query";
import { supabase } from "../lib/supabaseClient";

async function fetchResidentInvites(homeId = null, status = null) {
  const { data, error } = await supabase.rpc("list_my_invites", {
    p_home_id: homeId,
    p_status: status,
  });

  if (error) throw error;
  return data || [];
}

export function useResidentInvites(homeId = null, status = null) {
  return useQuery({
    queryKey: ["resident-invites", homeId, status],
    queryFn: () => fetchResidentInvites(homeId, status),
    staleTime: 15000,
    refetchInterval: 30000,
    refetchIntervalInBackground: true,
    retry: 1,
  });
}
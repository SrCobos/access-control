import { useQuery } from "@tanstack/react-query";
import { supabase } from "../lib/supabaseClient";
import { getDeviceToken } from "../utils/deviceToken";

async function fetchGuardDeviceContext() {
  const deviceToken = getDeviceToken();

  const { data, error } = await supabase.rpc("get_guard_device_context", {
    p_device_token: deviceToken,
  });

  if (error) throw error;

  return {
    deviceToken,
    ...(data || {}),
  };
}

export function useGuardDeviceContext() {
  return useQuery({
    queryKey: ["guard-device-context"],
    queryFn: fetchGuardDeviceContext,
    staleTime: 30000,
    retry: 1,
  });
}
import { useQuery } from "@tanstack/react-query";
import { supabase } from "../lib/supabaseClient";
import { accessReportParams, validReportRange } from "../lib/accessReportParams";

// Supply the current authenticated session's user ID and an administrative role check.
export function useAccessReport({ userId, enabled = false, filters = {}, page = 1, pageSize = 25 } = {}) {
  const params = accessReportParams(filters, page, pageSize);
  const valid = validReportRange(params.p_from, params.p_to) &&
    Number.isInteger(page) && page >= 1 &&
    Number.isInteger(pageSize) && pageSize >= 1 && pageSize <= 100;

  return useQuery({
    queryKey: ["accessReport", userId ?? null, params],
    enabled: Boolean(userId && enabled && valid),
    queryFn: async ({ signal }) => {
      const { data, error } = await supabase.rpc("get_access_report", params).abortSignal(signal);
      if (error) throw error;
      if (!data || !Array.isArray(data.items)) throw new Error("Respuesta de consultas inválida");
      return data;
    },
    staleTime: 0,
    gcTime: 0,
    retry: false,
  });
}

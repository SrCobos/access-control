import { useQuery } from "@tanstack/react-query";
import { supabase } from "../lib/supabaseClient";
import { accessReportFilterParams, validReportRange } from "../lib/accessReportParams";

export function useAccessReportFilters({ userId, enabled = false, filters = {} } = {}) {
  const params = accessReportFilterParams(filters);
  const valid = (!params.p_from && !params.p_to) || validReportRange(params.p_from, params.p_to);

  return useQuery({
    queryKey: ["accessReportFilters", userId ?? null, params],
    enabled: Boolean(userId && enabled && valid),
    queryFn: async ({ signal }) => {
      const { data, error } = await supabase.rpc("get_access_report_filters", params).abortSignal(signal);
      if (error) throw error;
      if (!data || !Array.isArray(data.frans) || !Array.isArray(data.cotos)) {
        throw new Error("Respuesta de filtros inválida");
      }
      return data;
    },
    staleTime: 0,
    gcTime: 0,
    retry: false,
  });
}

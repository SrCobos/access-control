const nullable = (value) => typeof value === "string" ? value.trim() || null : value ?? null;

// Dates must be ISO instants; `to` is exclusive.
export function validReportRange(from, to) {
  return typeof from === "string" && typeof to === "string" &&
    Number.isFinite(Date.parse(from)) && Number.isFinite(Date.parse(to)) &&
    Date.parse(from) < Date.parse(to);
}

export function accessReportParams(filters = {}, page = 1, pageSize = 25) {
  return {
    p_from: nullable(filters.from),
    p_to: nullable(filters.to),
    p_fran_id: nullable(filters.franId),
    p_coto_id: nullable(filters.cotoId),
    p_result: nullable(filters.result),
    p_method: nullable(filters.method),
    p_event_type: nullable(filters.eventType),
    p_invite_type: nullable(filters.inviteType),
    p_reason: nullable(filters.reason),
    p_home: nullable(filters.home),
    p_resident: nullable(filters.resident),
    p_guest: nullable(filters.guest),
    p_guard: nullable(filters.guard),
    p_device: nullable(filters.device),
    p_page: page,
    p_page_size: pageSize,
  };
}

export function accessReportFilterParams(filters = {}) {
  return {
    p_fran_id: nullable(filters.franId),
    p_coto_id: nullable(filters.cotoId),
    p_from: nullable(filters.from),
    p_to: nullable(filters.to),
  };
}

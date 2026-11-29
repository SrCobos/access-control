// Local calendar dates, with an exclusive upper bound for the SQL report.
const dateText = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

function localDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value ?? '')) return null;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(0);
  date.setFullYear(year, month - 1, day);
  date.setHours(0, 0, 0, 0);
  return dateText(date) === value ? date : null;
}

export function reportDateRange(start, end) {
  const from = localDate(start);
  const to = localDate(end);
  if (!from || !to || from > to) return null;
  to.setDate(to.getDate() + 1);
  return { from: from.toISOString(), to: to.toISOString() };
}

export function getReportScope(memberships = []) {
  const active = memberships.filter((m) => m.is_active === true);
  const isSuperAdmin = active.some((m) => m.role === 'superadmin');
  const admins = active.filter((m) => m.role === 'admin' && m.fran_id);
  const frans = [...new Set(admins.map((m) => m.fran_id))];
  const cotos = [...new Set(admins.map((m) => m.scope_coto_id ?? null))];
  return {
    allowed: isSuperAdmin || admins.length > 0,
    isSuperAdmin,
    franId: !isSuperAdmin && frans.length === 1 ? frans[0] : '',
    cotoId: !isSuperAdmin && frans.length === 1 && cotos.length === 1 ? cotos[0] ?? '' : '',
    signature: JSON.stringify(active.filter((m) => ['admin', 'superadmin'].includes(m.role))
      .map((m) => [m.role, m.fran_id ?? null, m.scope_coto_id ?? null].join(':')).sort()),
  };
}

export function defaultReportDraft(scope, now = new Date()) {
  const start = new Date(now);
  start.setDate(start.getDate() - 29);
  return {
    start: dateText(start), end: dateText(now), franId: scope.franId, cotoId: scope.cotoId,
    home: '', resident: '', guest: '', guard: '', device: '', method: '', result: '',
    eventType: '', inviteType: '', reason: '',
  };
}

export function reportFiltersFromDraft(draft, scope) {
  const range = reportDateRange(draft.start, draft.end);
  if (!range) return null;
  const filters = { ...draft };
  delete filters.start;
  delete filters.end;
  return { ...filters, ...range, franId: scope.franId || draft.franId, cotoId: scope.cotoId || draft.cotoId };
}

export const REPORT_LABELS = {
  qr: 'Código QR', pin: 'Código PIN', search: 'Búsqueda manual',
  granted: 'Autorizado', denied: 'Rechazado', entry: 'Entrada', exit: 'Salida',
  visitor: 'Visitante', service: 'Servicio', delivery: 'Entrega',
  expired: 'Invitación vencida', invalid_pin: 'PIN inválido',
  invalid_token: 'Código inválido', not_active: 'Invitación no activa',
};

export function reportLabel(value) {
  return value == null || value === '' ? '—' : Object.hasOwn(REPORT_LABELS, value) ? REPORT_LABELS[value] : String(value);
}

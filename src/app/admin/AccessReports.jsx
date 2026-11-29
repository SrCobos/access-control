import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Box, Button, HStack, Spinner, Text, VStack } from '@chakra-ui/react';
import { useAuth } from '../../hooks/useAuth';
import { useMyContext } from '../../hooks/useMyContext';
import { useAccessReport } from '../../hooks/useAccessReport';
import { useAccessReportFilters } from '../../hooks/useAccessReportFilters';
import { defaultReportDraft, getReportScope, reportFiltersFromDraft } from '../../lib/accessReportUi';
import AccessReportFilters from '../../components/admin/reports/AccessReportFilters';
import AccessReportTable from '../../components/admin/reports/AccessReportTable';

function ReportContent({ userId, scope }) {
  const [draft, setDraft] = useState(() => defaultReportDraft(scope));
  const [applied, setApplied] = useState(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);

  const baseQuery = useAccessReportFilters({ userId, enabled: true });
  const base = baseQuery.data;
  const hasScope = Boolean(draft.franId || draft.cotoId);
  const scopedQuery = useAccessReportFilters({ userId, enabled: Boolean(base && hasScope), filters: { franId: draft.franId, cotoId: draft.cotoId } });
  const scoped = hasScope ? scopedQuery.data : base;
  const catalogBusy = baseQuery.isFetching || (hasScope && scopedQuery.isFetching);
  const catalogError = baseQuery.isError || (hasScope && scopedQuery.isError);
  const filters = reportFiltersFromDraft(draft, scope);
  const report = useAccessReport({ userId, enabled: Boolean(applied), filters: applied?.filters ?? {}, page, pageSize });
  const dirty = applied && JSON.stringify(draft) !== JSON.stringify(applied.draft);

  function change(key, value) {
    setDraft((old) => ({
      ...old, [key]: value,
      ...(key === 'franId' ? { cotoId: scope.cotoId || '', device: '', reason: '' } : {}),
      ...(key === 'cotoId' ? { device: '', reason: '' } : {}),
    }));
  }

  function submit(event) {
    event.preventDefault();
    if (!filters || !base || !scoped || catalogError || catalogBusy) return;
    if (draft.franId && !base.frans.some((f) => f.id === draft.franId)) return;
    if (draft.cotoId && !base.cotos.some((c) => c.id === draft.cotoId && (!draft.franId || c.fran_id === draft.franId))) return;
    if (draft.device && !scoped.devices.some((d) => d.value === draft.device)) return;
    if (draft.reason && !scoped.reasons.includes(draft.reason)) return;
    if (applied && page === 1 && JSON.stringify(applied.filters) === JSON.stringify(filters)) {
      report.refetch();
    }
    setApplied({ filters, start: draft.start, end: draft.end, draft: { ...draft } });
    setPage(1);
  }

  function clear() {
    setDraft(defaultReportDraft(scope));
    setApplied(null);
    setPage(1);
  }

  return (
    <VStack align="stretch" gap="5" minW="0">
      <AccessReportFilters draft={draft} scope={scope} base={base} scoped={scoped}
        catalogBusy={catalogBusy} catalogError={catalogError} onRetry={() => { baseQuery.refetch(); if (hasScope && base) scopedQuery.refetch(); }}
        onChange={change} onSubmit={submit} onClear={clear} dateError={!filters} busy={report.isFetching} />
      {dirty && <Text fontSize="sm" color="gray.600" role="status">Hay cambios en los filtros sin aplicar. Presiona Consultar para actualizar los resultados.</Text>}
      <AccessReportTable applied={applied} query={report} page={page} pageSize={pageSize}
        onPage={setPage} onPageSize={(size) => { setPageSize(size); setPage(1); }} />
    </VStack>
  );
}

export default function AccessReports() {
  const { session, loading } = useAuth();
  const context = useMyContext();
  if (loading || context.isLoading) return <HStack py="6" justify="center"><Spinner /><Text>Cargando permisos...</Text></HStack>;
  if (!session?.user?.id) return <Navigate to="/login" replace />;
  if (context.isError || context.data?.user?.id !== session.user.id) {
    return <Box p="5" bg="white" borderRadius="xl" role="alert"><Text mb="3">No se pudo verificar el contexto de tu sesión.</Text><Button size="sm" variant="outline" onClick={() => context.refetch()}>Reintentar</Button></Box>;
  }
  const scope = getReportScope(context.data.memberships);
  if (!scope.allowed) return <Navigate to="/app" replace />;
  return <ReportContent key={`${session.user.id}:${scope.signature}`} userId={session.user.id} scope={scope} />;
}

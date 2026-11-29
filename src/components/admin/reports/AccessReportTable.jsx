import { Badge, Box, Button, Heading, HStack, NativeSelect, Spinner, Table, Text, VStack } from '@chakra-ui/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { reportLabel } from '../../../lib/accessReportUi';

const columns = ['Fecha y hora', 'Fraccionamiento', 'Coto', 'Domicilio', 'Residente', 'Visitante', 'Guardia', 'Dispositivo', 'Método', 'Evento', 'Invitación', 'Resultado', 'Motivo'];
const number = (value) => Number(value).toLocaleString('es-MX');
const dateTime = (value) => value ? new Date(value).toLocaleString('es-MX', { dateStyle: 'short', timeStyle: 'medium' }) : '—';
const show = (value) => value ?? '—';

export default function AccessReportTable({ applied, query, page, pageSize, onPage, onPageSize }) {
  const data = query.data;
  const rows = data?.items ?? [];
  const total = Number(data?.total ?? 0);
  const totalPages = Number(data?.totalPages ?? 0);
  const busy = query.isFetching;
  const first = rows.length ? (page - 1) * pageSize + 1 : 0;
  const last = rows.length ? first + rows.length - 1 : 0;

  return (
    <Box bg="white" borderWidth="1px" borderColor="gray.200" borderRadius="2xl" shadow="sm" minW="0">
      <HStack p="4" justify="space-between" wrap="wrap">
        <Box>
          <Heading size="md">Resultados de consulta</Heading>
          {applied && <Text fontSize="sm" color="gray.600" mt="1">Periodo consultado: {applied.start} al {applied.end}</Text>}
        </Box>
        <HStack>
          <Text fontSize="sm" color="gray.600" whiteSpace="nowrap">Por página</Text>
          <NativeSelect.Root size="sm" w="88px" disabled={!applied || busy}>
            <NativeSelect.Field aria-label="Registros por página" value={pageSize} onChange={(e) => onPageSize(Number(e.target.value))}>
              {[25, 50, 100].map((n) => <option key={n} value={n}>{n}</option>)}
            </NativeSelect.Field>
            <NativeSelect.Indicator />
          </NativeSelect.Root>
        </HStack>
      </HStack>
      {!applied ? <Text color="gray.600" textAlign="center" p="8">Selecciona los filtros y presiona Consultar.</Text> :
        busy ? <VStack role="status" py="10" color="gray.600"><Spinner color="blue.600" /><Text>Consultando accesos...</Text></VStack> :
        query.isError ? <VStack role="alert" p="6" color="red.700"><Text>No se pudo obtener el historial. Verifica tus permisos o intenta de nuevo.</Text><Button size="sm" variant="outline" onClick={() => query.refetch()}>Reintentar</Button></VStack> :
        !data ? <Text p="8" textAlign="center" color="gray.600">Preparando consulta...</Text> :
        rows.length === 0 ? <VStack p="8" color="gray.600"><Text>{total ? 'No hay registros en esta página.' : 'No se encontraron accesos para los filtros seleccionados.'}</Text>{total > 0 && <Button size="sm" variant="outline" onClick={() => onPage(1)}>Volver a la primera página</Button>}</VStack> : (
          <Box overflowX="auto" w="full" tabIndex={0} aria-label="Tabla de accesos, desplazamiento horizontal">
            <Table.Root size="sm" variant="line" minW="1450px">
              <Table.Header><Table.Row bg="gray.50">{columns.map((label) => <Table.ColumnHeader key={label} whiteSpace="nowrap">{label}</Table.ColumnHeader>)}</Table.Row></Table.Header>
              <Table.Body>{rows.map((r) => (
                <Table.Row key={r.id}>
                  <Table.Cell whiteSpace="nowrap">{dateTime(r.scanned_at)}</Table.Cell>
                  <Table.Cell>{show(r.fran_name)}</Table.Cell>
                  <Table.Cell>{show(r.coto_name)}</Table.Cell>
                  <Table.Cell>{[r.street, r.home_code].filter(Boolean).join(' ') || '—'}</Table.Cell>
                  <Table.Cell>{show(r.resident_name)}</Table.Cell>
                  <Table.Cell>{show(r.guest_name)}</Table.Cell>
                  <Table.Cell>{show(r.guard_name)}</Table.Cell>
                  <Table.Cell>{show(r.device_label)}</Table.Cell>
                  <Table.Cell>{reportLabel(r.method)}</Table.Cell>
                  <Table.Cell>{reportLabel(r.event_type)}</Table.Cell>
                  <Table.Cell>{reportLabel(r.invite_type)}</Table.Cell>
                  <Table.Cell><Badge colorPalette={r.result === 'granted' ? 'green' : r.result === 'denied' ? 'red' : 'gray'} variant="subtle">{reportLabel(r.result)}</Badge></Table.Cell>
                  <Table.Cell>{reportLabel(r.reason)}</Table.Cell>
                </Table.Row>
              ))}</Table.Body>
            </Table.Root>
          </Box>
        )}
      {applied && data && !query.isError && !busy && (
        <HStack p="4" borderTopWidth="1px" borderColor="gray.200" justify="space-between" wrap="wrap">
          <Text fontSize="sm" color="gray.600" aria-live="polite">{rows.length ? `Mostrando ${number(first)}–${number(last)} de ${number(total)}` : `${number(total)} registros`}</Text>
          <HStack>
            <Button size="sm" variant="outline" aria-label="Página anterior" disabled={page <= 1} onClick={() => onPage(page - 1)}><ChevronLeft size={16} /></Button>
            <Text fontSize="sm" whiteSpace="nowrap">{totalPages ? `Página ${number(page)} de ${number(totalPages)}` : 'Sin páginas'}</Text>
            <Button size="sm" variant="outline" aria-label="Página siguiente" disabled={page >= totalPages} onClick={() => onPage(page + 1)}><ChevronRight size={16} /></Button>
          </HStack>
        </HStack>
      )}
    </Box>
  );
}

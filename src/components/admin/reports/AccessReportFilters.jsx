import { Box, Button, Field, Heading, HStack, Input, NativeSelect, SimpleGrid, Text } from '@chakra-ui/react';
import { Search, RotateCcw } from 'lucide-react';
import { reportLabel } from '../../../lib/accessReportUi';

function SelectField({ label, value, options, onChange, disabled = false, all = 'Todos' }) {
  return (
    <Field.Root>
      <Field.Label>{label}</Field.Label>
      <NativeSelect.Root size="sm" disabled={disabled}>
        <NativeSelect.Field value={value} onChange={(e) => onChange(e.target.value)}>
          <option value="">{all}</option>
          {options.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
        </NativeSelect.Field>
        <NativeSelect.Indicator />
      </NativeSelect.Root>
    </Field.Root>
  );
}

function TextField({ label, value, onChange, placeholder, type = 'text', required = false }) {
  return (
    <Field.Root required={required}>
      <Field.Label>{label}</Field.Label>
      <Input size="sm" type={type} value={value} onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder} required={required} maxLength={type === 'text' ? 150 : undefined} />
    </Field.Root>
  );
}

const enumOptions = (items = []) => items.map((value) => ({ value, label: reportLabel(value) }));

export default function AccessReportFilters({ draft, scope, base, scoped, catalogBusy, catalogError, onRetry, onChange, onSubmit, onClear, dateError, busy }) {
  const frans = (base?.frans ?? []).map((f) => ({ value: f.id, label: f.name }));
  const cotos = (base?.cotos ?? []).filter((c) => !draft.franId || c.fran_id === draft.franId)
    .map((c) => ({ value: c.id, label: c.name }));
  const change = (key) => (value) => onChange(key, value);
  const scopeReady = (!draft.franId || frans.some((f) => f.value === draft.franId)) &&
    (!draft.cotoId || cotos.some((c) => c.value === draft.cotoId));
  const canSubmit = base && scoped && !catalogBusy && !catalogError && scopeReady && !dateError;

  return (
    <Box as="form" onSubmit={onSubmit} bg="white" borderWidth="1px" borderColor="gray.200" borderRadius="2xl" p={{ base: '4', md: '5' }} shadow="sm">
      <Heading size="md" mb="1">Filtros de consulta</Heading>
      <Text fontSize="sm" color="gray.600" mb="4">Elige el periodo y los criterios que deseas consultar. La fecha final se incluye completa, según la zona horaria del navegador.</Text>
      {catalogError && (
        <HStack role="alert" mb="4" wrap="wrap" color="red.700" bg="red.50" p="3" borderRadius="md">
          <Text fontSize="sm">No se pudieron cargar los filtros autorizados.</Text>
          <Button type="button" size="sm" variant="outline" onClick={onRetry}>Reintentar</Button>
        </HStack>
      )}
      {!scopeReady && base && <Text role="alert" fontSize="sm" color="red.700" mb="3">El contexto seleccionado ya no está disponible. Limpia los filtros o vuelve a iniciar sesión.</Text>}
      <SimpleGrid columns={{ base: 1, sm: 2, xl: 4 }} gap="4">
        <TextField label="Fecha inicial" type="date" required value={draft.start} onChange={change('start')} />
        <TextField label="Fecha final" type="date" required value={draft.end} onChange={change('end')} />
        <SelectField label="Fraccionamiento" all={scope.isSuperAdmin ? 'Todos los fraccionamientos' : 'Todos los asignados'} value={draft.franId} options={frans} onChange={change('franId')} disabled={!!scope.franId || !base} />
        <SelectField label="Coto" value={draft.cotoId} options={cotos} onChange={change('cotoId')} disabled={!!scope.cotoId || !base || cotos.length === 0} all={cotos.length ? 'Todos los cotos' : 'Sin cotos disponibles'} />
        <TextField label="Domicilio" value={draft.home} onChange={change('home')} placeholder="Calle o número" />
        <TextField label="Residente" value={draft.resident} onChange={change('resident')} placeholder="Nombre de quien invitó" />
        <TextField label="Visitante" value={draft.guest} onChange={change('guest')} placeholder="Nombre del visitante" />
        <TextField label="Guardia" value={draft.guard} onChange={change('guard')} placeholder="Nombre del guardia" />
        <SelectField label="Método de acceso" value={draft.method} options={enumOptions(base?.methods)} onChange={change('method')} disabled={!base} />
        <SelectField label="Resultado" value={draft.result} options={enumOptions(base?.results)} onChange={change('result')} disabled={!base} />
        <SelectField label="Dispositivo" value={draft.device} options={scoped?.devices ?? []} onChange={change('device')} disabled={!scoped || catalogBusy} />
        <SelectField label="Tipo de invitación" value={draft.inviteType} options={enumOptions(base?.inviteTypes)} onChange={change('inviteType')} disabled={!base} />
        <SelectField label="Tipo de evento" value={draft.eventType} options={enumOptions(base?.eventTypes)} onChange={change('eventType')} disabled={!base} />
        <SelectField label="Motivo de rechazo" value={draft.reason} options={enumOptions(scoped?.reasons)} onChange={change('reason')} disabled={!scoped || catalogBusy} />
      </SimpleGrid>
      {dateError && <Text role="alert" fontSize="sm" color="red.700" mt="3">Selecciona un periodo válido. La fecha inicial no puede ser posterior a la final.</Text>}
      {catalogBusy && <Text role="status" fontSize="sm" color="gray.600" mt="3">Cargando opciones autorizadas...</Text>}
      <HStack mt="5" justify="flex-end" wrap="wrap">
        <Button type="button" size="sm" variant="outline" onClick={onClear}><RotateCcw size={16} /> Limpiar</Button>
        <Button type="submit" size="sm" colorPalette="blue" disabled={!canSubmit || busy}><Search size={16} /> Consultar</Button>
      </HStack>
    </Box>
  );
}

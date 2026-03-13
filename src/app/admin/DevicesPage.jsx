import { useEffect, useMemo, useState } from "react";
import { supabase } from "../../lib/supabaseClient";
import {
  Badge,
  Box,
  Button,
  Code,
  Container,
  Grid,
  GridItem,
  Heading,
  HStack,
  Input,
  NativeSelect,
  SimpleGrid,
  Text,
  VStack,
} from "@chakra-ui/react";
import {
  Cpu,
  Smartphone,
  RefreshCcw,
  ShieldCheck,
  ShieldX,
  Copy,
  KeyRound,
  Plus,
  Trash2,
  Building2,
  MapPin,
} from "lucide-react";

import { useFrans } from "../../hooks/useFrans";
import { useCotos } from "../../hooks/useCotos";

const LS_DEVICE_FORM = "ca_devices_form_draft";

function InlineAlert({ status = "info", children }) {
  const styles =
    status === "success"
      ? { bg: "green.50", borderColor: "green.200", color: "green.900" }
      : status === "error"
      ? { bg: "red.50", borderColor: "red.200", color: "red.900" }
      : { bg: "gray.50", borderColor: "gray.200", color: "gray.900" };

  return (
    <Box p={3} borderRadius="xl" borderWidth="1px" {...styles}>
      <Text fontSize="sm">{children}</Text>
    </Box>
  );
}

function formatDate(value) {
  if (!value) return "—";
  return new Date(value).toLocaleString("es-MX", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function StatusBadge({ isActive }) {
  return (
    <Badge colorPalette={isActive ? "green" : "red"} variant="subtle">
      {isActive ? "Activo" : "Inactivo"}
    </Badge>
  );
}

function DeviceRow({
  device,
  onGenerateCode,
  onToggleActive,
  onCopyToken,
  busyId,
}) {
  const isBusy = busyId === device.id;

  return (
    <Box
      bg="white"
      border="1px solid"
      borderColor="gray.200"
      borderRadius="2xl"
      p="5"
      shadow="sm"
    >
      <HStack justify="space-between" align="start" gap="4" wrap="wrap">
        <Box flex="1" minW="280px">
          <HStack justify="space-between" align="start" mb="3" wrap="wrap">
            <VStack align="start" gap="1">
              <HStack>
                <Box
                  w="38px"
                  h="38px"
                  borderRadius="xl"
                  bg="blue.50"
                  color="blue.700"
                  display="flex"
                  alignItems="center"
                  justifyContent="center"
                >
                  <Cpu size={18} />
                </Box>

                <Box>
                  <Text fontWeight="bold" fontSize="lg" color="gray.900">
                    {device.label}
                  </Text>
                  <HStack mt="1">
                    <StatusBadge isActive={device.is_active} />
                  </HStack>
                </Box>
              </HStack>
            </VStack>
          </HStack>

          <SimpleGrid columns={{ base: 1, md: 2 }} gap="3">
            <Box>
              <Text fontSize="xs" color="gray.500" textTransform="uppercase">
                Fraccionamiento
              </Text>
              <HStack mt="1" align="center">
                <Building2 size={14} />
                <Text fontSize="sm" color="gray.800" fontWeight="medium">
                  {device.fran_name || "Sin asignar"}
                </Text>
              </HStack>
            </Box>

            <Box>
              <Text fontSize="xs" color="gray.500" textTransform="uppercase">
                Coto
              </Text>
              <HStack mt="1" align="center">
                <MapPin size={14} />
                <Text fontSize="sm" color="gray.800" fontWeight="medium">
                  {device.coto_name || "Sin coto"}
                </Text>
              </HStack>
            </Box>

            <Box>
              <Text fontSize="xs" color="gray.500" textTransform="uppercase">
                Token
              </Text>
              <HStack mt="1" wrap="wrap">
                <Code fontSize="xs">
                  {device.device_token
                    ? device.device_token.slice(0, 12) + "…"
                    : "No enrolado"}
                </Code>

                {device.device_token ? (
                  <Button
                    size="xs"
                    variant="outline"
                    onClick={() => onCopyToken(device.device_token)}
                  >
                    <Copy size={14} style={{ marginRight: 6 }} />
                    Copiar
                  </Button>
                ) : null}
              </HStack>
            </Box>

            <Box>
              <Text fontSize="xs" color="gray.500" textTransform="uppercase">
                Última actividad
              </Text>
              <Text fontSize="sm" color="gray.700" mt="1">
                {formatDate(device.last_seen_at)}
              </Text>
            </Box>
          </SimpleGrid>
        </Box>

        <VStack align="stretch" gap="2" minW={{ base: "full", md: "220px" }}>
          <Button
            colorPalette="blue"
            onClick={() => onGenerateCode(device)}
            isDisabled={!device.is_active || isBusy}
            loading={isBusy}
          >
            <KeyRound size={16} style={{ marginRight: 8 }} />
            Generar código
          </Button>

          <Button
            variant="outline"
            onClick={() => onToggleActive(device)}
            loading={isBusy}
          >
            {device.is_active ? (
              <>
                <ShieldX size={16} style={{ marginRight: 8 }} />
                Desactivar
              </>
            ) : (
              <>
                <ShieldCheck size={16} style={{ marginRight: 8 }} />
                Activar
              </>
            )}
          </Button>
        </VStack>
      </HStack>
    </Box>
  );
}

export default function DevicesPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const [label, setLabel] = useState("");
  const [franId, setFranId] = useState("");
  const [cotoId, setCotoId] = useState("");

  const [errorMsg, setErrorMsg] = useState(null);
  const [infoMsg, setInfoMsg] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [isCreating, setIsCreating] = useState(false);

  const { data: frans = [], isLoading: fransLoading } = useFrans();
  const { data: cotos = [], isLoading: cotosLoading } = useCotos(franId || null);

  const canCreate = useMemo(() => label.trim().length > 2, [label]);

  const franNameMap = useMemo(() => {
    return new Map(frans.map((f) => [f.id, f.name]));
  }, [frans]);

  const cotoNameMap = useMemo(() => {
    return new Map(cotos.map((c) => [c.id, c.name]));
  }, [cotos]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(LS_DEVICE_FORM);
      if (!raw) return;

      const parsed = JSON.parse(raw);
      setLabel(parsed?.label || "");
      setFranId(parsed?.franId || "");
      setCotoId(parsed?.cotoId || "");
    } catch {}
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(
        LS_DEVICE_FORM,
        JSON.stringify({
          label,
          franId,
          cotoId,
        })
      );
    } catch {}
  }, [label, franId, cotoId]);

  useEffect(() => {
    if (!franId) {
      setCotoId("");
      return;
    }

    const stillValid = cotos.some((c) => c.id === cotoId);
    if (!stillValid) {
      setCotoId("");
    }
  }, [franId, cotoId, cotos]);

  async function fetchDevices() {
    setErrorMsg(null);
    setLoading(true);

    try {
      const { data, error } = await supabase
        .from("devices")
        .select(
          "id,label,fran_id,scope_coto_id,device_token,is_active,last_seen_at,created_at"
        )
        .order("created_at", { ascending: false });

      if (error) throw error;

      const enriched = (data || []).map((device) => ({
        ...device,
        fran_name: device.fran_id
          ? franNameMap.get(device.fran_id) || "Fracc no encontrado"
          : null,
        coto_name: device.scope_coto_id
          ? cotoNameMap.get(device.scope_coto_id) || "Coto no encontrado"
          : null,
      }));

      setItems(enriched);
    } catch (e) {
      setErrorMsg(e?.message || "No se pudo cargar la lista de dispositivos.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!fransLoading) {
      fetchDevices();
    }
  }, [fransLoading, frans]);

  function resetForm() {
    setLabel("");
    setFranId("");
    setCotoId("");

    try {
      localStorage.removeItem(LS_DEVICE_FORM);
    } catch {}
  }

  async function onCreate() {
    setErrorMsg(null);
    setInfoMsg(null);

    if (!canCreate) {
      setErrorMsg("Pon un nombre válido (mínimo 3 caracteres).");
      return;
    }

    setIsCreating(true);

    try {
      const payload = {
        label: label.trim(),
        fran_id: franId || null,
        scope_coto_id: cotoId || null,
      };

      const { error } = await supabase.from("devices").insert(payload);
      if (error) throw error;

      setInfoMsg("Dispositivo creado correctamente.");
      resetForm();
      await fetchDevices();
    } catch (e) {
      setErrorMsg(e?.message || "No se pudo crear el dispositivo.");
    } finally {
      setIsCreating(false);
    }
  }

  async function onGenerateCode(device) {
    setErrorMsg(null);
    setInfoMsg(null);
    setBusyId(device.id);

    try {
      const { data, error } = await supabase.rpc("device_generate_enroll_code", {
        p_device_id: device.id,
        p_minutes: 10,
      });

      if (error) throw error;

      const row = Array.isArray(data) ? data[0] : null;
      const code = row?.enroll_code;

      if (!code) throw new Error("No se recibió el código.");

      try {
        await navigator.clipboard.writeText(code);
        setInfoMsg(`Código generado: ${code} (copiado al portapapeles)`);
      } catch {
        setInfoMsg(`Código generado: ${code}`);
      }
    } catch (e) {
      setErrorMsg(e?.message || "No se pudo generar el código.");
    } finally {
      setBusyId(null);
    }
  }

  async function onToggleActive(device) {
    setErrorMsg(null);
    setInfoMsg(null);
    setBusyId(device.id);

    try {
      const { error } = await supabase.rpc("device_set_active", {
        p_device_id: device.id,
        p_is_active: !device.is_active,
      });

      if (error) throw error;

      setInfoMsg(`Dispositivo ${!device.is_active ? "activado" : "desactivado"}.`);
      await fetchDevices();
    } catch (e) {
      setErrorMsg(e?.message || "No se pudo cambiar el estado.");
    } finally {
      setBusyId(null);
    }
  }

  async function onCopyToken(token) {
    try {
      await navigator.clipboard.writeText(token);
      setInfoMsg("Token copiado al portapapeles.");
    } catch {
      setErrorMsg("No se pudo copiar el token.");
    }
  }

  return (
    <Container maxW="6xl" py="8">
      <VStack align="stretch" gap="6">
        <Box>
          <Heading size="lg">Dispositivos</Heading>
          <Text fontSize="sm" color="gray.600" mt="1">
            Da de alta equipos operativos y genera códigos para activar tablet o teléfono en caseta.
          </Text>
          <Text fontSize="sm" color="gray.600" mt="2">
            Ruta de activación: <Code>/device/activate</Code>
          </Text>
        </Box>

        {errorMsg ? <InlineAlert status="error">{errorMsg}</InlineAlert> : null}
        {infoMsg ? <InlineAlert status="success">{infoMsg}</InlineAlert> : null}

        <Grid templateColumns={{ base: "1fr", xl: "1.15fr 1fr" }} gap="6">
          <GridItem>
            <Box
              bg="white"
              border="1px solid"
              borderColor="gray.200"
              borderRadius="2xl"
              p="5"
              shadow="sm"
            >
              <HStack mb="4" align="start">
                <Box
                  w="42px"
                  h="42px"
                  borderRadius="xl"
                  bg="blue.50"
                  color="blue.700"
                  display="flex"
                  alignItems="center"
                  justifyContent="center"
                >
                  <Plus size={18} />
                </Box>

                <Box>
                  <Heading size="sm">Dar de alta dispositivo</Heading>
                  <Text fontSize="sm" color="gray.600" mt="1">
                    Elige fraccionamiento y, si aplica, el coto donde operará el equipo.
                  </Text>
                </Box>
              </HStack>

              <VStack align="stretch" gap="4">
                <Box>
                  <Text fontSize="sm" fontWeight="semibold" mb="1">
                    Nombre / etiqueta
                  </Text>
                  <Input
                    placeholder="Ej. Caseta principal"
                    value={label}
                    onChange={(e) => setLabel(e.target.value)}
                  />
                </Box>

                <SimpleGrid columns={{ base: 1, md: 2 }} gap="4">
                  <Box>
                    <Text fontSize="sm" fontWeight="semibold" mb="1">
                      Fraccionamiento
                    </Text>
                    <NativeSelect.Root disabled={fransLoading || frans.length === 0}>
                      <NativeSelect.Field
                        value={franId}
                        onChange={(e) => setFranId(e.target.value)}
                      >
                        <option value="">Sin fraccionamiento</option>
                        {frans.map((fran) => (
                          <option key={fran.id} value={fran.id}>
                            {fran.name}
                          </option>
                        ))}
                      </NativeSelect.Field>
                      <NativeSelect.Indicator />
                    </NativeSelect.Root>
                  </Box>

                  <Box>
                    <Text fontSize="sm" fontWeight="semibold" mb="1">
                      Coto
                    </Text>
                    <NativeSelect.Root
                      disabled={!franId || cotosLoading || cotos.length === 0}
                    >
                      <NativeSelect.Field
                        value={cotoId}
                        onChange={(e) => setCotoId(e.target.value)}
                      >
                        <option value="">Sin coto</option>
                        {cotos.map((coto) => (
                          <option key={coto.id} value={coto.id}>
                            {coto.name}
                          </option>
                        ))}
                      </NativeSelect.Field>
                      <NativeSelect.Indicator />
                    </NativeSelect.Root>
                  </Box>
                </SimpleGrid>

                <HStack justify="flex-end" wrap="wrap">
                  <Button variant="outline" onClick={resetForm}>
                    <Trash2 size={16} style={{ marginRight: 8 }} />
                    Limpiar
                  </Button>

                  <Button
                    colorPalette="blue"
                    onClick={onCreate}
                    isDisabled={!canCreate || isCreating}
                    loading={isCreating}
                  >
                    <Plus size={16} style={{ marginRight: 8 }} />
                    Crear dispositivo
                  </Button>
                </HStack>
              </VStack>
            </Box>
          </GridItem>

          <GridItem>
            <Box
              bg="white"
              border="1px solid"
              borderColor="gray.200"
              borderRadius="2xl"
              p="5"
              shadow="sm"
              h="100%"
            >
              <HStack mb="4" align="start">
                <Box
                  w="42px"
                  h="42px"
                  borderRadius="xl"
                  bg="gray.50"
                  color="gray.700"
                  display="flex"
                  alignItems="center"
                  justifyContent="center"
                >
                  <Smartphone size={18} />
                </Box>

                <Box>
                  <Heading size="sm">Flujo de activación</Heading>
                  <Text fontSize="sm" color="gray.600" mt="1">
                    1. Creas el dispositivo
                  </Text>
                  <Text fontSize="sm" color="gray.600">
                    2. Generas el código
                  </Text>
                  <Text fontSize="sm" color="gray.600">
                    3. Lo capturas en <Code>/device/activate</Code>
                  </Text>
                  <Text fontSize="sm" color="gray.600">
                    4. El guardia queda autorizado en ese equipo
                  </Text>
                </Box>
              </HStack>
            </Box>
          </GridItem>
        </Grid>

        <Box>
          <HStack justify="space-between" mb="3" wrap="wrap">
            <Box>
              <Heading size="md">Equipos registrados</Heading>
              <Text fontSize="sm" color="gray.600" mt="1">
                Administra estado operativo y generación de códigos.
              </Text>
            </Box>

            <Button
              variant="outline"
              onClick={fetchDevices}
              isDisabled={loading || fransLoading}
            >
              <RefreshCcw size={16} style={{ marginRight: 8 }} />
              Recargar
            </Button>
          </HStack>

          {loading ? (
            <InlineAlert>Cargando dispositivos…</InlineAlert>
          ) : items.length === 0 ? (
            <InlineAlert>No hay dispositivos registrados.</InlineAlert>
          ) : (
            <VStack align="stretch" gap="4">
              {items.map((device) => (
                <DeviceRow
                  key={device.id}
                  device={device}
                  onGenerateCode={onGenerateCode}
                  onToggleActive={onToggleActive}
                  onCopyToken={onCopyToken}
                  busyId={busyId}
                />
              ))}
            </VStack>
          )}
        </Box>
      </VStack>
    </Container>
  );
}
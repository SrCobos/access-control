import { useEffect, useMemo, useRef, useState } from "react";
import {
  Badge,
  Box,
  Button,
  Grid,
  GridItem,
  Heading,
  HStack,
  Input,
  SimpleGrid,
  Text,
  VStack,
} from "@chakra-ui/react";
import {
  QrCode,
  Hash,
  Search,
  ShieldCheck,
  ShieldX,
  Building2,
  Smartphone,
  RefreshCcw,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Html5Qrcode } from "html5-qrcode";

import { useGuardDeviceContext } from "../../hooks/useGuardDeviceContext";
import { useValidateInviteByQr } from "../../hooks/useValidateInviteByQr";
import { useValidateInviteByPin } from "../../hooks/useValidateInviteByPin";
import { useSearchGuardInvites } from "../../hooks/useSearchGuardInvites";
import { useValidateInviteById } from "../../hooks/useValidateInviteById";

function getReasonLabel(reason) {
  switch (reason) {
    case "invalid_token":
      return "QR inválido";
    case "invalid_pin":
      return "PIN inválido";
    case "not_active":
      return "Invitación no activa";
    case "too_early":
      return "La invitación aún no está vigente";
    case "expired":
      return "La invitación expiró";
    case "used_up":
      return "La invitación ya no tiene usos disponibles";
    case "service_blocked":
      return "No es posible autorizar la entrada porque el servicio se encuentra bloqueado";
    case "missing_device_token":
      return "Este dispositivo no tiene token local";
    case "device_not_enrolled":
      return "Este dispositivo no ha sido enrolado";
    case "device_inactive":
      return "Este dispositivo está inactivo";
    case "device_without_fran":
      return "El dispositivo no está vinculado a un fraccionamiento";
    case "guard_not_assigned_to_device_fran":
      return "El guardia no está asignado al fraccionamiento del dispositivo";
    case "not_allowed":
      return "No tienes permiso para operar en este contexto";
    default:
      return reason || "Operación no permitida";
  }
}

function formatDate(value) {
  if (!value) return "—";
  return new Date(value).toLocaleString("es-MX", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function ResultCard({ result, mode }) {
  if (!result) return null;

  const ok = !!result.ok;

  return (
    <Box
      border="1px solid"
      borderColor={ok ? "green.200" : "red.200"}
      bg={ok ? "green.50" : "red.50"}
      borderRadius="2xl"
      p="5"
    >
      <HStack mb="3">
        <Box
          w="40px"
          h="40px"
          borderRadius="xl"
          bg={ok ? "green.100" : "red.100"}
          color={ok ? "green.700" : "red.700"}
          display="flex"
          alignItems="center"
          justifyContent="center"
        >
          {ok ? <CheckCircle2 size={20} /> : <XCircle size={20} />}
        </Box>

        <Box>
          <Text fontWeight="bold" color={ok ? "green.900" : "red.900"}>
            {ok ? "Acceso permitido" : "Acceso denegado"}
          </Text>
          <Text fontSize="sm" color={ok ? "green.800" : "red.800"}>
            {mode === "qr"
              ? "Validación por QR"
              : mode === "pin"
              ? "Validación por PIN"
              : mode === "search"
              ? "Registro por búsqueda"
              : "Resultado de validación"}
          </Text>
        </Box>
      </HStack>

      <SimpleGrid columns={{ base: 1, md: 2 }} gap="3">
        <Box>
          <Text fontSize="xs" color="gray.500" textTransform="uppercase">
            Invitado
          </Text>
          <Text fontWeight="medium">
            {result.guest_name || "Sin nombre especificado"}
          </Text>
        </Box>

        <Box>
          <Text fontSize="xs" color="gray.500" textTransform="uppercase">
            Tipo
          </Text>
          <Text fontWeight="medium">{result.invite_type || "—"}</Text>
        </Box>

        <Box>
          <Text fontSize="xs" color="gray.500" textTransform="uppercase">
            Vigencia hasta
          </Text>
          <Text fontWeight="medium">{formatDate(result.valid_until)}</Text>
        </Box>

        <Box>
          <Text fontSize="xs" color="gray.500" textTransform="uppercase">
            Estado
          </Text>
          <Text fontWeight="medium">
            {ok ? "Acceso concedido" : getReasonLabel(result.reason)}
          </Text>
        </Box>

        <Box gridColumn={{ base: "auto", md: "1 / -1" }}>
          <Text fontSize="xs" color="gray.500" textTransform="uppercase">
            Nota
          </Text>
          <Text fontWeight="medium">
            {result.note || "Sin nota"}
          </Text>
        </Box>
      </SimpleGrid>
    </Box>
  );
}

function SearchResultCard({ item, onRegister, isRegistering }) {
  return (
    <Box
      border="1px solid"
      borderColor="gray.200"
      bg="white"
      borderRadius="2xl"
      p="4"
      shadow="sm"
    >
      <VStack align="stretch" gap="3">
        <HStack justify="space-between" align="start">
          <VStack align="start" gap="1">
            <HStack wrap="wrap">
              <Badge colorPalette="green" variant="subtle">
                {item.status}
              </Badge>
              <Badge colorPalette="blue" variant="outline">
                {item.invite_type}
              </Badge>
            </HStack>

            <Text fontWeight="semibold" color="gray.900">
              {item.guest_name || "Sin nombre especificado"}
            </Text>
          </VStack>

          <Badge colorPalette="purple" variant="subtle">
            #{item.home_code || "—"}
          </Badge>
        </HStack>

        <Text fontSize="sm" color="gray.600">
          {item.street || "Sin calle"} #{item.home_code || "—"}
        </Text>

        {item.guest_phone ? (
          <Text fontSize="sm" color="gray.600">
            Teléfono: {item.guest_phone}
          </Text>
        ) : null}

        {item.note ? (
          <Text fontSize="sm" color="gray.600">
            Nota: {item.note}
          </Text>
        ) : null}

        <Text fontSize="sm" color="gray.600">
          Vigente hasta: {formatDate(item.valid_until)}
        </Text>

        <Text fontSize="sm" color="gray.600">
          Usos restantes: {item.remaining_uses ?? 0}
        </Text>

        <Button
          colorPalette="blue"
          onClick={() => onRegister?.(item)}
          loading={isRegistering}
        >
          Registrar entrada
        </Button>
      </VStack>
    </Box>
  );
}

function PanelSection({ icon: Icon, title, description, children }) {
  return (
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
          bg="blue.50"
          color="blue.700"
          display="flex"
          alignItems="center"
          justifyContent="center"
          flexShrink={0}
        >
          {Icon ? <Icon size={18} /> : null}
        </Box>

        <Box>
          <Heading size="sm">{title}</Heading>
          <Text fontSize="sm" color="gray.600" mt="1">
            {description}
          </Text>
        </Box>
      </HStack>

      {children}
    </Box>
  );
}

function AccessFeedbackOverlay({ result, mode, onClose }) {
  if (!result) return null;

  const ok = !!result.ok;

  return (
    <Box
      position="fixed"
      inset="0"
      bg={ok ? "rgba(22, 101, 52, 0.18)" : "rgba(153, 27, 27, 0.18)"}
      zIndex="1400"
      display="flex"
      alignItems="center"
      justifyContent="center"
      p="4"
    >
      <Box
        minW={{ base: "92%", md: "540px" }}
        maxW="720px"
        borderRadius="3xl"
        p={{ base: "6", md: "8" }}
        bg={ok ? "green.500" : "red.500"}
        color="white"
        boxShadow="2xl"
        textAlign="center"
      >
        <Text fontSize={{ base: "3xl", md: "5xl" }} fontWeight="bold" lineHeight="1">
          {ok ? "ACCESO AUTORIZADO" : "ACCESO DENEGADO"}
        </Text>

        <Text mt="3" fontSize={{ base: "md", md: "lg" }} opacity="0.95">
          {mode === "qr"
            ? "Validación por QR"
            : mode === "pin"
            ? "Validación por PIN"
            : mode === "search"
            ? "Registro por búsqueda"
            : "Resultado"}
        </Text>

        <Text mt="4" fontSize={{ base: "lg", md: "2xl" }} fontWeight="semibold">
          {ok
            ? result.guest_name || "Invitado autorizado"
            : getReasonLabel(result.reason)}
        </Text>

        {result.note ? (
          <Box
            mt="5"
            p="4"
            borderRadius="2xl"
            bg="rgba(255,255,255,0.16)"
            textAlign="left"
          >
            <Text fontSize="sm" fontWeight="bold" mb="1">
              Nota de la invitación
            </Text>
            <Text fontSize={{ base: "sm", md: "md" }}>
              {result.note}
            </Text>
          </Box>
        ) : null}

        <Button
          mt="6"
          size="lg"
          bg="white"
          color={ok ? "green.700" : "red.700"}
          _hover={{ bg: "gray.100" }}
          onClick={onClose}
        >
          Cerrar
        </Button>
      </Box>
    </Box>
  );
}

function InlineQrScanner({ onScan, onClose }) {
  const scannerRef = useRef(null);
  const regionIdRef = useRef(`qr-reader-${Math.random().toString(36).slice(2)}`);
  const [errorMsg, setErrorMsg] = useState("");
  const [isStarting, setIsStarting] = useState(true);

  useEffect(() => {
    let mounted = true;
    const scanner = new Html5Qrcode(regionIdRef.current);
    scannerRef.current = scanner;

    async function startScanner() {
      try {
        setErrorMsg("");
        setIsStarting(true);

        await scanner.start(
          { facingMode: "environment" },
          {
            fps: 10,
            qrbox: { width: 240, height: 240 },
            aspectRatio: 1,
          },
          async (decodedText) => {
            if (!mounted) return;

            try {
              if (scannerRef.current?.isScanning) {
                await scannerRef.current.stop();
              }
            } catch {}

            onScan?.(decodedText);
          },
          () => {}
        );
      } catch (err) {
        setErrorMsg(err?.message || "No se pudo abrir la cámara.");
      } finally {
        if (mounted) setIsStarting(false);
      }
    }

    startScanner();

    return () => {
      mounted = false;
      const cleanup = async () => {
        try {
          if (scannerRef.current?.isScanning) {
            await scannerRef.current.stop();
          }
        } catch {}
        try {
          await scannerRef.current?.clear();
        } catch {}
      };
      cleanup();
    };
  }, [onScan]);

  const handleClose = async () => {
    try {
      if (scannerRef.current?.isScanning) {
        await scannerRef.current.stop();
      }
    } catch {}
    try {
      await scannerRef.current?.clear();
    } catch {}
    onClose?.();
  };

  return (
    <VStack align="stretch" gap="3">
      <Box
        id={regionIdRef.current}
        border="1px solid"
        borderColor="gray.200"
        borderRadius="xl"
        overflow="hidden"
        minH="280px"
      />

      {isStarting ? (
        <Text fontSize="sm" color="gray.600">
          Abriendo cámara...
        </Text>
      ) : null}

      {errorMsg ? (
        <Box
          border="1px solid"
          borderColor="red.200"
          bg="red.50"
          borderRadius="xl"
          p="3"
        >
          <Text fontSize="sm" color="red.800">
            {errorMsg}
          </Text>
        </Box>
      ) : null}

      <Button variant="outline" onClick={handleClose}>
        Cerrar escáner
      </Button>
    </VStack>
  );
}

export default function GuardScanner() {
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState("qr");
  const [qrValue, setQrValue] = useState("");
  const [pinValue, setPinValue] = useState("");
  const [street, setStreet] = useState("");
  const [code, setCode] = useState("");
  const [lastResult, setLastResult] = useState(null);
  const [lastMode, setLastMode] = useState(null);
  const [showScanner, setShowScanner] = useState(false);

  const {
    data: guardCtx,
    isLoading: loadingContext,
    refetch: refetchContext,
    error: guardContextError,
  } = useGuardDeviceContext();

  const validateQr = useValidateInviteByQr();
  const validatePin = useValidateInviteByPin();
  const searchInvites = useSearchGuardInvites();
  const validateById = useValidateInviteById();

  const deviceOk = !!guardCtx?.ok;
  const device = guardCtx?.device || null;
  const activeFranId = device?.fran_id || null;

  const blockedReason = useMemo(() => {
    if (guardContextError) return guardContextError.message;
    if (guardCtx && !guardCtx.ok) return getReasonLabel(guardCtx.reason);
    return null;
  }, [guardCtx, guardContextError]);

  const closeResult = () => {
    setLastResult(null);
    setLastMode(null);
  };

  const onValidateQr = async (valueOverride = null) => {
    const valueToValidate = (valueOverride ?? qrValue)?.trim();

    if (!valueToValidate) {
      setLastResult({
        ok: false,
        reason: "Ingresa o escanea un QR válido.",
      });
      setLastMode("qr");
      return;
    }

    try {
      const result = await validateQr.mutateAsync({
        franId: activeFranId,
        qrValue: valueToValidate,
        meta: {
          device_id: device?.id || null,
          device_label: device?.label || null,
        },
      });

      setLastResult(result);
      setLastMode("qr");
    } catch (error) {
      setLastResult({
        ok: false,
        reason: error?.message || "No se pudo validar el QR.",
      });
      setLastMode("qr");
    }
  };

  const onValidateInviteById = async (inviteId) => {
    try {
      const result = await validateById.mutateAsync({
        franId: activeFranId,
        inviteId,
        meta: {
          device_id: device?.id || null,
          device_label: device?.label || null,
        },
      });

      setLastResult(result);
      setLastMode("search");

      await onSearchInvites();
    } catch (error) {
      setLastResult({
        ok: false,
        reason: error?.message || "No se pudo registrar la entrada.",
      });
      setLastMode("search");
    }
  };

  const onValidatePin = async () => {
    const pinToValidate = pinValue?.trim();

    if (!pinToValidate) {
      setLastResult({
        ok: false,
        reason: "Ingresa un PIN válido.",
      });
      setLastMode("pin");
      return;
    }

    try {
      const result = await validatePin.mutateAsync({
        franId: activeFranId,
        pin: pinToValidate,
        meta: {
          device_id: device?.id || null,
          device_label: device?.label || null,
        },
      });

      setLastResult(result);
      setLastMode("pin");
    } catch (error) {
      setLastResult({
        ok: false,
        reason: error?.message || "No se pudo validar el PIN.",
      });
      setLastMode("pin");
    }
  };

  const onSearchInvites = async () => {
    try {
      await searchInvites.mutateAsync({
        franId: activeFranId,
        street,
        code,
      });
    } catch {}
  };

  if (loadingContext) {
    return (
      <Box>
        <Heading size="lg" mb="2">
          Panel de guardia
        </Heading>
        <Text color="gray.600">
          Validando dispositivo y contexto operativo...
        </Text>
      </Box>
    );
  }

  if (!deviceOk) {
    return (
      <Box>
        <Heading size="lg" mb="2">
          Panel de guardia
        </Heading>
        <Text color="gray.600" mb="6">
          Antes de operar, este guardia debe estar autorizado en un dispositivo válido.
        </Text>

        <Box
          border="1px solid"
          borderColor="red.200"
          bg="red.50"
          borderRadius="2xl"
          p="6"
          maxW="720px"
        >
          <HStack mb="4">
            <Box
              w="42px"
              h="42px"
              borderRadius="xl"
              bg="red.100"
              color="red.700"
              display="flex"
              alignItems="center"
              justifyContent="center"
            >
              <ShieldX size={20} />
            </Box>

            <Box>
              <Text fontWeight="bold" color="red.900">
                Operación bloqueada
              </Text>
              <Text fontSize="sm" color="red.800">
                {blockedReason || "No se pudo validar el dispositivo actual."}
              </Text>
            </Box>
          </HStack>

          <VStack align="stretch" gap="3">
            <Button
              colorPalette="blue"
              onClick={() => navigate("/device/activate")}
            >
              <Smartphone size={16} style={{ marginRight: 8 }} />
              Activar este dispositivo
            </Button>

            <Button variant="outline" onClick={() => refetchContext()}>
              <RefreshCcw size={16} style={{ marginRight: 8 }} />
              Reintentar validación
            </Button>
          </VStack>
        </Box>
      </Box>
    );
  }

  return (
    <Box>
      <AccessFeedbackOverlay
        result={lastResult}
        mode={lastMode}
        onClose={closeResult}
      />

      <Box mb="6">
        <Heading size="lg" mb="1">
          Panel de guardia
        </Heading>
        <Text color="gray.600">
          Valida accesos por QR, PIN manual o búsqueda por vivienda.
        </Text>
      </Box>

      <Grid templateColumns={{ base: "1fr", xl: "1.45fr 1fr" }} gap="5" mb="6">
        <GridItem>
          <Box
            bg="white"
            border="1px solid"
            borderColor="gray.200"
            borderRadius="2xl"
            p="5"
            shadow="sm"
          >
            <HStack mb="4" justify="space-between" wrap="wrap">
              <VStack align="start" gap="1">
                <Text fontSize="sm" color="gray.500">
                  Dispositivo operativo
                </Text>
                <Heading size="md">{device?.label || "Dispositivo"}</Heading>
              </VStack>

              <Badge colorPalette="green" variant="subtle">
                Operación autorizada
              </Badge>
            </HStack>

            <SimpleGrid columns={{ base: 1, md: 2 }} gap="4">
              <HStack align="start" gap="3">
                <Box
                  w="34px"
                  h="34px"
                  borderRadius="lg"
                  bg="gray.50"
                  color="gray.700"
                  display="flex"
                  alignItems="center"
                  justifyContent="center"
                  flexShrink={0}
                >
                  <Building2 size={16} />
                </Box>

                <Box>
                  <Text fontSize="xs" color="gray.500" textTransform="uppercase">
                    Fraccionamiento
                  </Text>
                  <Text fontSize="sm" fontWeight="medium" color="gray.800">
                    {device?.fran_name || "No disponible"}
                  </Text>
                </Box>
              </HStack>

              <HStack align="start" gap="3">
                <Box
                  w="34px"
                  h="34px"
                  borderRadius="lg"
                  bg="gray.50"
                  color="gray.700"
                  display="flex"
                  alignItems="center"
                  justifyContent="center"
                  flexShrink={0}
                >
                  <ShieldCheck size={16} />
                </Box>

                <Box>
                  <Text fontSize="xs" color="gray.500" textTransform="uppercase">
                    Coto
                  </Text>
                  <Text fontSize="sm" fontWeight="medium" color="gray.800">
                    {device?.scope_coto_name || "Sin coto"}
                  </Text>
                </Box>
              </HStack>

              <HStack align="start" gap="3">
                <Box
                  w="34px"
                  h="34px"
                  borderRadius="lg"
                  bg="gray.50"
                  color="gray.700"
                  display="flex"
                  alignItems="center"
                  justifyContent="center"
                  flexShrink={0}
                >
                  <Smartphone size={16} />
                </Box>

                <Box>
                  <Text fontSize="xs" color="gray.500" textTransform="uppercase">
                    Device ID
                  </Text>
                  <Text fontSize="sm" fontWeight="medium" color="gray.800">
                    {device?.id || "—"}
                  </Text>
                </Box>
              </HStack>

              <HStack align="start" gap="3">
                <Box
                  w="34px"
                  h="34px"
                  borderRadius="lg"
                  bg="gray.50"
                  color="gray.700"
                  display="flex"
                  alignItems="center"
                  justifyContent="center"
                  flexShrink={0}
                >
                  <RefreshCcw size={16} />
                </Box>

                <Box>
                  <Text fontSize="xs" color="gray.500" textTransform="uppercase">
                    Última actividad
                  </Text>
                  <Text fontSize="sm" fontWeight="medium" color="gray.800">
                    {formatDate(device?.last_seen_at)}
                  </Text>
                </Box>
              </HStack>
            </SimpleGrid>
          </Box>
        </GridItem>

        <GridItem>
          <ResultCard result={lastResult} mode={lastMode} />
        </GridItem>
      </Grid>

      <HStack mb="4" wrap="wrap">
        <Button
          variant={activeTab === "qr" ? "solid" : "outline"}
          colorPalette="blue"
          onClick={() => setActiveTab("qr")}
        >
          <QrCode size={16} style={{ marginRight: 8 }} />
          QR
        </Button>

        <Button
          variant={activeTab === "pin" ? "solid" : "outline"}
          colorPalette="blue"
          onClick={() => setActiveTab("pin")}
        >
          <Hash size={16} style={{ marginRight: 8 }} />
          PIN
        </Button>

        <Button
          variant={activeTab === "search" ? "solid" : "outline"}
          colorPalette="blue"
          onClick={() => setActiveTab("search")}
        >
          <Search size={16} style={{ marginRight: 8 }} />
          Buscar vivienda
        </Button>
      </HStack>

      <Grid templateColumns={{ base: "1fr", xl: "1fr" }} gap="5">
        {activeTab === "qr" && (
          <GridItem>
            <PanelSection
              icon={QrCode}
              title="Validación por QR"
              description="Escanea con cámara o pega manualmente el valor del QR. También acepta URLs si el token viene dentro."
            >
              <VStack align="stretch" gap="4">
                <Input
                  placeholder="Escanea o pega aquí el QR / token"
                  value={qrValue}
                  onChange={(e) => setQrValue(e.target.value)}
                />

                <HStack wrap="wrap">
                  <Button
                    colorPalette="blue"
                    variant={showScanner ? "outline" : "solid"}
                    onClick={() => setShowScanner((prev) => !prev)}
                  >
                    <QrCode size={16} style={{ marginRight: 8 }} />
                    {showScanner ? "Ocultar cámara" : "Escanear con cámara"}
                  </Button>

                  <Button
                    colorPalette="blue"
                    onClick={() => onValidateQr()}
                    loading={validateQr.isPending}
                    isDisabled={!qrValue || validateQr.isPending}
                  >
                    Validar QR
                  </Button>

                  <Button
                    variant="outline"
                    onClick={() => {
                      setQrValue("");
                      setShowScanner(false);
                      closeResult();
                    }}
                  >
                    Limpiar
                  </Button>
                </HStack>

                {showScanner ? (
                  <InlineQrScanner
                    onScan={async (value) => {
                      setQrValue(value);
                      setShowScanner(false);
                      await onValidateQr(value);
                    }}
                    onClose={() => setShowScanner(false)}
                  />
                ) : null}
              </VStack>
            </PanelSection>
          </GridItem>
        )}

        {activeTab === "pin" && (
          <GridItem>
            <PanelSection
              icon={Hash}
              title="Validación por PIN"
              description="Úsalo cuando el visitante no pueda mostrar el QR o solo dicte el PIN."
            >
              <VStack align="stretch" gap="4">
                <Input
                  placeholder="Ingresa PIN manual"
                  value={pinValue}
                  onChange={(e) => setPinValue(e.target.value)}
                  inputMode="numeric"
                />

                <HStack>
                  <Button
                    colorPalette="blue"
                    onClick={onValidatePin}
                    loading={validatePin.isPending}
                  >
                    Validar PIN
                  </Button>

                  <Button
                    variant="outline"
                    onClick={() => {
                      setPinValue("");
                      closeResult();
                    }}
                  >
                    Limpiar
                  </Button>
                </HStack>
              </VStack>
            </PanelSection>
          </GridItem>
        )}

        {activeTab === "search" && (
          <GridItem>
            <PanelSection
              icon={Search}
              title="Buscar invitaciones activas"
              description="Consulta por calle y número de vivienda para listar QR activos."
            >
              <VStack align="stretch" gap="4">
                <SimpleGrid columns={{ base: 1, md: 2 }} gap="4">
                  <Box>
                    <Text fontSize="sm" color="gray.600" mb="2">
                      Calle
                    </Text>
                    <Input
                      placeholder="Ej. Riviera Francesa"
                      value={street}
                      onChange={(e) => setStreet(e.target.value)}
                    />
                  </Box>

                  <Box>
                    <Text fontSize="sm" color="gray.600" mb="2">
                      Número / código
                    </Text>
                    <Input
                      placeholder="Ej. 33"
                      value={code}
                      onChange={(e) => setCode(e.target.value)}
                    />
                  </Box>
                </SimpleGrid>

                <HStack>
                  <Button
                    colorPalette="blue"
                    onClick={onSearchInvites}
                    loading={searchInvites.isPending}
                  >
                    Buscar
                  </Button>

                  <Button
                    variant="outline"
                    onClick={() => {
                      setStreet("");
                      setCode("");
                    }}
                  >
                    Limpiar
                  </Button>
                </HStack>

                {searchInvites.isError ? (
                  <Box
                    border="1px solid"
                    borderColor="red.200"
                    bg="red.50"
                    borderRadius="xl"
                    p="4"
                  >
                    <Text fontSize="sm" color="red.800">
                      {searchInvites.error?.message ||
                        "No se pudo realizar la búsqueda."}
                    </Text>
                  </Box>
                ) : null}

                {searchInvites.isSuccess && searchInvites.data?.length === 0 ? (
                  <Box
                    border="1px dashed"
                    borderColor="gray.300"
                    bg="gray.50"
                    borderRadius="xl"
                    p="5"
                    textAlign="center"
                  >
                    <Text fontWeight="semibold" color="gray.800" mb="1">
                      No se encontraron invitaciones activas
                    </Text>
                    <Text fontSize="sm" color="gray.600">
                      Ajusta la calle o el número de vivienda e intenta nuevamente.
                    </Text>
                  </Box>
                ) : null}

                {searchInvites.data?.length > 0 ? (
                  <SimpleGrid columns={{ base: 1, md: 2, xl: 3 }} gap="4">
                    {searchInvites.data.map((item) => (
                      <SearchResultCard
                        key={item.invite_id}
                        item={item}
                        onRegister={(row) => onValidateInviteById(row.invite_id)}
                        isRegistering={validateById.isPending}
                      />
                    ))}
                  </SimpleGrid>
                ) : null}
              </VStack>
            </PanelSection>
          </GridItem>
        )}
      </Grid>
    </Box>
  );
}
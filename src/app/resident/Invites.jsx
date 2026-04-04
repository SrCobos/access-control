import { useEffect, useMemo, useRef, useState } from "react";
import {
  Box,
  Button,
  Heading,
  HStack,
  NativeSelect,
  SimpleGrid,
  Text,
  VStack,
} from "@chakra-ui/react";
import { RefreshCcw, Ticket, Home, Clock3 } from "lucide-react";
import QRCode from "qrcode";

import { useMyContext } from "../../hooks/useMyContext";
import { useResidentInvites } from "../../hooks/useResidentInvites";
import { useCreateInvite } from "../../hooks/useCreateInvite";
import { useCancelInvite } from "../../hooks/useCancelInvite";

import CreateInviteCard from "../../components/resident/CreateInviteCard";
import InviteCard from "../../components/resident/InviteCard";

const INVITE_SECRETS_KEY = "ca_invite_secrets_v1";

function readInviteSecrets() {
  try {
    const raw = localStorage.getItem(INVITE_SECRETS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function writeInviteSecrets(data) {
  try {
    localStorage.setItem(INVITE_SECRETS_KEY, JSON.stringify(data));
  } catch {}
}

async function buildSecretPayload(token, pin) {
  const qrDataUrl = await QRCode.toDataURL(token, {
    width: 280,
    margin: 2,
  });

  return {
    token,
    pin,
    qrDataUrl,
    savedAt: Date.now(),
  };
}

function formatDate(value) {
  if (!value) return "—";
  return new Date(value).toLocaleString("es-MX", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export default function Invites() {
  const { data: ctx } = useMyContext();
  const homes = Array.isArray(ctx?.homes) ? ctx.homes : [];

  const firstHomeItem = homes[0] ?? null;
  const firstHomeId = firstHomeItem?.home_id ?? "";
  const firstHomeData = firstHomeItem?.homes ?? null;

  const [selectedHomeId, setSelectedHomeId] = useState(firstHomeId);
  const [statusFilter, setStatusFilter] = useState("");
  const [inviteSecrets, setInviteSecrets] = useState(() => readInviteSecrets());
  const [feedback, setFeedback] = useState(null);
  const feedbackRef = useRef(null);

  useEffect(() => {
    if (!selectedHomeId && firstHomeId) {
      setSelectedHomeId(firstHomeId);
    }
  }, [firstHomeId, selectedHomeId]);

  useEffect(() => {
    if (!feedback || !feedbackRef.current) return;

    feedbackRef.current.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });
  }, [feedback]);

  useEffect(() => {
    if (!feedback) return;

    const timer = setTimeout(() => {
      setFeedback(null);
    }, 8000);

    return () => clearTimeout(timer);
  }, [feedback]);

  const activeHomeItem = useMemo(() => {
    return homes.find((item) => item.home_id === selectedHomeId) || null;
  }, [homes, selectedHomeId]);

  const activeHome = activeHomeItem?.homes ?? firstHomeData ?? null;

  const {
    data: invites = [],
    isLoading,
    refetch,
  } = useResidentInvites(selectedHomeId || null, statusFilter || null);

  const createInvite = useCreateInvite();
  const cancelInvite = useCancelInvite(selectedHomeId || null);

  const handleCreate = async (payload) => {
    try {
      setFeedback(null);

      const result = await createInvite.mutateAsync(payload);

      const secret = await buildSecretPayload(result.token, result.pin);
      const nextSecrets = {
        ...inviteSecrets,
        [result.invite_id]: secret,
      };

      setInviteSecrets(nextSecrets);
      writeInviteSecrets(nextSecrets);

      setFeedback({
        type: "success",
        message: "Invitación generada correctamente. Ya puedes compartir el QR o el PIN.",
      });

      refetch();
    } catch (error) {
      setFeedback({
        type: "error",
        message:
          error?.message || "No se pudo generar la invitación. Intenta nuevamente.",
      });
    }
  };

  const handleCancel = async (inviteId) => {
    const ok = window.confirm("¿Deseas revocar esta invitación?");
    if (!ok) return;

    try {
      setFeedback(null);

      const result = await cancelInvite.mutateAsync(inviteId);

      if (result?.ok) {
        setFeedback({
          type: "success",
          message: "Invitación revocada correctamente.",
        });
        refetch();
      } else {
        setFeedback({
          type: "error",
          message: result?.reason || "No se pudo revocar la invitación.",
        });
      }
    } catch (error) {
      setFeedback({
        type: "error",
        message:
          error?.message || "No se pudo revocar la invitación. Intenta nuevamente.",
      });
    }
  };

  return (
    <Box>
      <Box mb="6">
        <Heading size="lg" mb="2" color="gray.800">
          Invitaciones
        </Heading>
        <Text color="gray.600">
          Genera accesos temporales con QR y PIN manual para visitantes, servicios o delivery.
        </Text>
      </Box>

      {feedback ? (
        <Box
          ref={feedbackRef}
          mb="5"
          p="4"
          borderRadius="xl"
          border="1px solid"
          bg={feedback.type === "success" ? "green.50" : "red.50"}
          borderColor={feedback.type === "success" ? "green.200" : "red.200"}
        >
          <Text color={feedback.type === "success" ? "green.800" : "red.800"}>
            {feedback.message}
          </Text>
        </Box>
      ) : null}

      <SimpleGrid columns={{ base: 1, xl: 2 }} gap="5" mb="6">
        <CreateInviteCard
          homeId={selectedHomeId}
          onCreate={handleCreate}
          isLoading={createInvite.isPending}
        />

        <Box
          bg="white"
          border="1px solid"
          borderColor="orange.100"
          borderRadius="2xl"
          p={{ base: "5", md: "6" }}
          shadow="sm"
        >
          <HStack mb="4" color="gray.900">
            <Home size={18} />
            <Heading size="md">Mi vivienda</Heading>
          </HStack>

          <VStack align="stretch" gap="4">
            <Box>
              <Text fontSize="sm" color="gray.500" mb="1">
                Vivienda activa
              </Text>
              <Text fontWeight="semibold" color="gray.900">
                {activeHome?.street
                  ? `${activeHome.street} #${activeHome.code ?? "—"}`
                  : "Sin vivienda asignada"}
              </Text>
            </Box>

            <Box>
              <Text fontSize="sm" color="gray.500" mb="2">
                Seleccionar vivienda
              </Text>
              <NativeSelect.Root size="lg">
                <NativeSelect.Field
                  value={selectedHomeId}
                  onChange={(e) => setSelectedHomeId(e.target.value)}
                  bg="orange.50"
                  borderColor="orange.200"
                  color="gray.800"
                  _focusVisible={{
                    borderColor: "orange.400",
                    boxShadow: "0 0 0 1px var(--chakra-colors-orange-400)",
                  }}
                >
                  {homes.map((item) => (
                    <option key={item.home_id} value={item.home_id}>
                      {item.homes?.street || "Sin calle"} #{item.homes?.code || "—"}
                    </option>
                  ))}
                </NativeSelect.Field>
                <NativeSelect.Indicator />
              </NativeSelect.Root>
            </Box>

            <Box
              p="4"
              borderRadius="xl"
              bg="blue.50"
              border="1px solid"
              borderColor="blue.100"
            >
              <HStack mb="2" color="blue.900">
                <Clock3 size={16} />
                <Text fontWeight="semibold">Regla actual</Text>
              </HStack>
              <Text fontSize="sm" color="blue.800">
                Cada invitación tiene vigencia automática de 24 horas desde su creación.
              </Text>
            </Box>
          </VStack>
        </Box>
      </SimpleGrid>

      <Box
        bg="white"
        border="1px solid"
        borderColor="orange.100"
        borderRadius="2xl"
        p={{ base: "5", md: "6" }}
        shadow="sm"
      >
        <HStack
          justify="space-between"
          align={{ base: "stretch", md: "center" }}
          flexDirection={{ base: "column", md: "row" }}
          gap="4"
          mb="5"
        >
          <Box>
            <HStack color="gray.900" mb="1">
              <Ticket size={18} />
              <Heading size="md">Mis invitaciones</Heading>
            </HStack>

            <Text fontSize="sm" color="gray.600">
              Consulta el estado de tus accesos y comparte el QR o PIN.
            </Text>
          </Box>

          <HStack flexWrap="wrap">
            <NativeSelect.Root size="sm">
              <NativeSelect.Field
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                bg="orange.50"
                borderColor="orange.200"
                color="gray.800"
              >
                <option value="">Todas</option>
                <option value="active">Activas</option>
                <option value="used_up">Usadas</option>
                <option value="expired">Expiradas</option>
                <option value="revoked">Revocadas</option>
              </NativeSelect.Field>
              <NativeSelect.Indicator />
            </NativeSelect.Root>

            <Button variant="outline" size="sm" onClick={() => refetch()}>
              <RefreshCcw size={16} style={{ marginRight: 8 }} />
              Recargar
            </Button>
          </HStack>
        </HStack>

        {isLoading ? (
          <Text color="gray.600">Cargando invitaciones...</Text>
        ) : invites.length === 0 ? (
          <Box
            p="8"
            borderRadius="xl"
            bg="orange.50"
            border="1px dashed"
            borderColor="orange.200"
            textAlign="center"
          >
            <Text fontWeight="semibold" color="gray.800" mb="2">
              Aún no tienes invitaciones
            </Text>
            <Text fontSize="sm" color="gray.600">
              Crea la primera invitación para generar un QR y un PIN manual.
            </Text>
          </Box>
        ) : (
          <SimpleGrid columns={{ base: 1, md: 2, xl: 3 }} gap="4">
            {invites.map((invite) => (
              <InviteCard
                key={invite.invite_id}
                invite={invite}
                secret={inviteSecrets[invite.invite_id]}
                onCancel={handleCancel}
                isCancelling={cancelInvite.isPending}
              />
            ))}
          </SimpleGrid>
        )}
      </Box>

      <Box mt="5">
        <Text fontSize="sm" color="gray.500">
          Nota: el token y el PIN solo se pueden volver a mostrar si esa invitación fue creada en este mismo navegador.
        </Text>
        <Text fontSize="sm" color="gray.500">
          Última actualización visual: {formatDate(new Date().toISOString())}
        </Text>
      </Box>
    </Box>
  );
}
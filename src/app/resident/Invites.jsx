import { useEffect, useMemo, useRef, useState } from "react";
import {
  Box,
  Button,
  Heading,
  HStack,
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

    const runScroll = () => {
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          feedbackRef.current?.scrollIntoView({
            behavior: "smooth",
            block: "start",
            inline: "nearest",
          });
        });
      });
    };

    if (window.visualViewport) {
      const viewport = window.visualViewport;

      const handleViewportChange = () => {
        runScroll();
        viewport.removeEventListener("resize", handleViewportChange);
        viewport.removeEventListener("scroll", handleViewportChange);
      };

      viewport.addEventListener("resize", handleViewportChange, { once: true });
      viewport.addEventListener("scroll", handleViewportChange, { once: true });

      const fallback = setTimeout(() => {
        runScroll();
        viewport.removeEventListener("resize", handleViewportChange);
        viewport.removeEventListener("scroll", handleViewportChange);
      }, 300);

      return () => {
        clearTimeout(fallback);
        viewport.removeEventListener("resize", handleViewportChange);
        viewport.removeEventListener("scroll", handleViewportChange);
      };
    }

    runScroll();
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
  } = useResidentInvites(selectedHomeId || null, "active");

  const createInvite = useCreateInvite();
  const cancelInvite = useCancelInvite(selectedHomeId || null);

  const handleCreate = async (payload) => {
    try {
      setFeedback(null);

      const result = await createInvite.mutateAsync(payload);

      try {
        const secret = await buildSecretPayload(result.token, result.pin);
        const nextSecrets = {
          ...inviteSecrets,
          [result.invite_id]: secret,
        };

        setInviteSecrets(nextSecrets);
        writeInviteSecrets(nextSecrets);
      } catch (qrError) {
        console.error("No se pudo generar el QR localmente:", qrError);
      }

      await refetch();

      setFeedback({
        type: "success",
        message: "Invitación generada correctamente. Ya puedes compartir el QR o el PIN.",
      });

      return true;
    } catch (error) {
      setFeedback({
        type: "error",
        message:
          error?.message || "No se pudo generar la invitación. Intenta nuevamente.",
      });

      return false;
    }
  };

  const handleCancel = async (inviteId) => {
    const ok = window.confirm("¿Deseas revocar esta invitación?");
    if (!ok) return;

    try {
      setFeedback(null);

      const result = await cancelInvite.mutateAsync(inviteId);

      if (result?.ok) {
        await refetch();
        setFeedback({
          type: "success",
          message: "Invitación revocada correctamente.",
        });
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
          scrollMarginTop="24px"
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

            <Box
              p="4"
              borderRadius="xl"
              bg="gray.50"
              border="1px solid"
              borderColor="gray.100"
            >
              <HStack justify="space-between" align="center" mb="3">
                <HStack color="gray.800">
                  <Ticket size={18} />
                  <Text fontWeight="semibold">Invitaciones activas</Text>
                </HStack>

                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => refetch()}
                  loading={isLoading}
                >
                  <RefreshCcw size={16} />
                </Button>
              </HStack>

              <VStack align="stretch" gap="4">
                {invites.length ? (
                  invites.map((invite) => (
                    <InviteCard
                      key={invite.invite_id}
                      invite={invite}
                      secret={inviteSecrets[invite.invite_id] || null}
                      onCancel={handleCancel}
                      formatDate={formatDate}
                    />
                  ))
                ) : (
                  <Box
                    p="5"
                    borderRadius="xl"
                    border="1px dashed"
                    borderColor="gray.200"
                    bg="white"
                  >
                    <HStack align="start" gap="3">
                      <Clock3 size={18} />
                      <Box>
                        <Text fontWeight="semibold" color="gray.800">
                          No hay invitaciones activas
                        </Text>
                        <Text fontSize="sm" color="gray.600">
                          Cuando generes una nueva invitación activa, aparecerá aquí.
                        </Text>
                      </Box>
                    </HStack>
                  </Box>
                )}
              </VStack>
            </Box>
          </VStack>
        </Box>
      </SimpleGrid>
    </Box>
  );
}
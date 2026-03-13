import { useMemo, useState } from "react";
import {
  Badge,
  Box,
  Button,
  CloseButton,
  Dialog,
  HStack,
  Image,
  Portal,
  Separator,
  Text,
  VStack,
} from "@chakra-ui/react";
import {
  Ban,
  Clock3,
  Copy,
  Download,
  Eye,
  Hash,
  MessageCircle,
  QrCode,
  Share2,
  UserRound,
} from "lucide-react";

function formatDate(value) {
  if (!value) return "—";
  return new Date(value).toLocaleString("es-MX", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function getTypeLabel(type) {
  if (type === "delivery") return "Delivery";
  if (type === "service") return "Servicio";
  return "Visitante";
}

function getStatusColor(status) {
  if (status === "active") return "green";
  if (status === "used_up") return "orange";
  if (status === "expired") return "red";
  if (status === "revoked") return "gray";
  return "blue";
}

function getStatusLabel(status) {
  if (status === "used_up") return "Usada";
  if (status === "expired") return "Expirada";
  if (status === "revoked") return "Revocada";
  return "Activa";
}

function dataUrlToFile(dataUrl, filename = "qr-invitacion.png") {
  const [meta, base64] = dataUrl.split(",");
  const mime = meta.match(/data:(.*);base64/)?.[1] || "image/png";
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);

  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }

  return new File([bytes], filename, { type: mime });
}

export default function InviteCard({
  invite,
  secret,
  onCancel,
  isCancelling = false,
}) {
  const [feedback, setFeedback] = useState(null);
  const canCancel = invite.status === "active";
  const hasSecret = !!secret?.token && !!secret?.pin && !!secret?.qrDataUrl;

  const shareText = useMemo(() => {
    const lines = [
      "Acceso de invitación",
      `Tipo: ${getTypeLabel(invite.invite_type)}`,
      `Invitado: ${invite.guest_name || "Sin nombre especificado"}`,
      `PIN: ${secret?.pin || "No disponible"}`,
      `Vigente hasta: ${formatDate(invite.valid_until)}`,
    ];

    if (invite.note) {
      lines.push(`Nota: ${invite.note}`);
    }

    return lines.join("\n");
  }, [invite, secret]);

  const setOk = (message) => setFeedback({ type: "success", message });
  const setError = (message) => setFeedback({ type: "error", message });

  const copyText = async (text, label) => {
    try {
      await navigator.clipboard.writeText(text);
      setOk(`${label} copiado.`);
    } catch {
      setError(`No se pudo copiar ${label.toLowerCase()}.`);
    }
  };

  const downloadQrImage = () => {
    if (!secret?.qrDataUrl) {
      setError("No hay QR disponible.");
      return;
    }

    const link = document.createElement("a");
    link.href = secret.qrDataUrl;
    link.download = `qr-invitacion-${invite.invite_id}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setOk("QR descargado.");
  };

  const shareInvite = async () => {
    if (!hasSecret) {
      setError("Esta invitación no tiene QR/PIN disponibles en este navegador.");
      return;
    }

    try {
      const qrFile = dataUrlToFile(
        secret.qrDataUrl,
        `qr-invitacion-${invite.invite_id}.png`
      );

      if (
        navigator.share &&
        navigator.canShare &&
        navigator.canShare({ files: [qrFile] })
      ) {
        await navigator.share({
          title: "Invitación de acceso",
          text: shareText,
          files: [qrFile],
        });
        setOk("Invitación compartida.");
        return;
      }

      if (navigator.share) {
        await navigator.share({
          title: "Invitación de acceso",
          text: shareText,
        });
        setOk("Invitación compartida.");
        return;
      }

      setError("Tu navegador no soporta compartir directamente.");
    } catch (error) {
      if (error?.name === "AbortError") return;
      setError("No se pudo compartir la invitación.");
    }
  };

  const shareToWhatsApp = () => {
    if (!hasSecret) {
      setError("Esta invitación no tiene QR/PIN disponibles en este navegador.");
      return;
    }

    const waUrl = `https://wa.me/?text=${encodeURIComponent(shareText)}`;
    window.open(waUrl, "_blank", "noopener,noreferrer");
    setOk("Se abrió WhatsApp con el texto.");
  };

  return (
    <Box
      bg="white"
      border="1px solid"
      borderColor="gray.200"
      borderRadius="2xl"
      p="4"
      shadow="sm"
      h="100%"
    >
      <VStack align="stretch" gap="3" h="100%">
        <HStack justify="space-between" align="start">
          <HStack wrap="wrap">
            <Badge colorPalette={getStatusColor(invite.status)} variant="subtle">
              {getStatusLabel(invite.status)}
            </Badge>
            <Badge colorPalette="blue" variant="outline">
              {getTypeLabel(invite.invite_type)}
            </Badge>
          </HStack>

          {canCancel ? (
            <Button
              size="xs"
              variant="ghost"
              colorPalette="red"
              onClick={() => onCancel(invite.invite_id)}
              disabled={isCancelling}
            >
              <Ban size={14} />
            </Button>
          ) : null}
        </HStack>

        <VStack align="start" gap="1">
          <HStack color="gray.900">
            <UserRound size={15} />
            <Text fontWeight="semibold" fontSize="sm" lineClamp={1}>
              {invite.guest_name || "Sin nombre especificado"}
            </Text>
          </HStack>

          <HStack color="gray.600">
            <Clock3 size={14} />
            <Text fontSize="xs" lineClamp={1}>
              {formatDate(invite.valid_until)}
            </Text>
          </HStack>
        </VStack>

        {hasSecret ? (
          <HStack align="center" gap="3">
            <Box
              p="1.5"
              borderRadius="lg"
              bg="gray.50"
              border="1px solid"
              borderColor="gray.200"
              flexShrink={0}
            >
              <Image
                src={secret.qrDataUrl}
                alt="QR de invitación"
                w="62px"
                h="62px"
                bg="white"
                borderRadius="md"
                border="1px solid"
                borderColor="gray.200"
                p="1"
              />
            </Box>

            <Box minW="0" flex="1">
              <HStack mb="1" color="blue.900">
                <Hash size={14} />
                <Text fontWeight="semibold" fontSize="xs">
                  PIN
                </Text>
              </HStack>

              <Text
                fontSize="2xl"
                fontWeight="bold"
                letterSpacing="0.18em"
                color="blue.900"
                lineHeight="1"
              >
                {secret.pin}
              </Text>
            </Box>
          </HStack>
        ) : (
          <Box
            p="3"
            borderRadius="lg"
            bg="gray.50"
            border="1px dashed"
            borderColor="gray.300"
          >
            <Text fontSize="xs" color="gray.600">
              QR/PIN visibles solo en este navegador.
            </Text>
          </Box>
        )}

        {feedback ? (
          <Box
            p="2"
            borderRadius="lg"
            border="1px solid"
            bg={feedback.type === "success" ? "green.50" : "red.50"}
            borderColor={feedback.type === "success" ? "green.200" : "red.200"}
          >
            <Text
              fontSize="xs"
              color={feedback.type === "success" ? "green.800" : "red.800"}
            >
              {feedback.message}
            </Text>
          </Box>
        ) : null}

        <HStack mt="auto" gap="2">
          {hasSecret ? (
            <Button
              size="sm"
              flex="1"
              colorPalette="blue"
              onClick={() => copyText(secret.pin, "PIN")}
            >
              <Copy size={14} style={{ marginRight: 6 }} />
              PIN
            </Button>
          ) : null}

          <Dialog.Root placement="center" motionPreset="slide-in-bottom">
            <Dialog.Trigger asChild>
              <Button size="sm" flex="1" variant="outline">
                <Eye size={14} style={{ marginRight: 6 }} />
                Ver más
              </Button>
            </Dialog.Trigger>

            <Portal>
              <Dialog.Backdrop />
              <Dialog.Positioner>
                <Dialog.Content borderRadius="2xl">
                  <Dialog.Header>
                    <Dialog.Title>Detalle de invitación</Dialog.Title>
                  </Dialog.Header>

                  <Dialog.Body>
                    <VStack align="stretch" gap="4">
                      <HStack wrap="wrap">
                        <Badge
                          colorPalette={getStatusColor(invite.status)}
                          variant="subtle"
                        >
                          {getStatusLabel(invite.status)}
                        </Badge>
                        <Badge colorPalette="blue" variant="outline">
                          {getTypeLabel(invite.invite_type)}
                        </Badge>
                      </HStack>

                      <Box>
                        <Text fontSize="sm" color="gray.500">
                          Invitado
                        </Text>
                        <Text fontWeight="semibold">
                          {invite.guest_name || "Sin nombre especificado"}
                        </Text>
                      </Box>

                      <Box>
                        <Text fontSize="sm" color="gray.500">
                          Vigencia
                        </Text>
                        <Text>{formatDate(invite.valid_until)}</Text>
                      </Box>

                      {invite.note ? (
                        <Box>
                          <Text fontSize="sm" color="gray.500">
                            Nota
                          </Text>
                          <Text>{invite.note}</Text>
                        </Box>
                      ) : null}

                      <Separator />

                      {hasSecret ? (
                        <>
                          <HStack align="start" gap="4">
                            <Box
                              p="2"
                              borderRadius="xl"
                              bg="gray.50"
                              border="1px solid"
                              borderColor="gray.200"
                            >
                              <Image
                                src={secret.qrDataUrl}
                                alt="QR de invitación"
                                w="150px"
                                h="150px"
                                bg="white"
                                borderRadius="lg"
                                border="1px solid"
                                borderColor="gray.200"
                                p="2"
                              />
                            </Box>

                            <Box flex="1">
                              <HStack mb="2" color="blue.900">
                                <Hash size={16} />
                                <Text fontWeight="semibold">PIN manual</Text>
                              </HStack>

                              <Text
                                fontSize="3xl"
                                fontWeight="bold"
                                letterSpacing="0.2em"
                                color="blue.900"
                                mb="3"
                              >
                                {secret.pin}
                              </Text>

                              <Text fontSize="sm" color="blue.800">
                                Compártelo si el visitante no muestra el QR.
                              </Text>
                            </Box>
                          </HStack>

                          <VStack align="stretch" gap="2">
                            <HStack gap="2">
                              <Button
                                size="sm"
                                flex="1"
                                colorPalette="blue"
                                onClick={() => copyText(secret.pin, "PIN")}
                              >
                                <Copy size={15} style={{ marginRight: 6 }} />
                                Copiar PIN
                              </Button>

                              <Button
                                size="sm"
                                flex="1"
                                variant="outline"
                                onClick={downloadQrImage}
                              >
                                <Download size={15} style={{ marginRight: 6 }} />
                                Descargar QR
                              </Button>
                            </HStack>

                            <HStack gap="2">
                              <Button
                                size="sm"
                                flex="1"
                                variant="outline"
                                onClick={shareInvite}
                              >
                                <Share2 size={15} style={{ marginRight: 6 }} />
                                Compartir
                              </Button>

                              <Button
                                size="sm"
                                flex="1"
                                variant="outline"
                                onClick={shareToWhatsApp}
                              >
                                <MessageCircle size={15} style={{ marginRight: 6 }} />
                                WhatsApp
                              </Button>
                            </HStack>

                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => copyText(secret.token, "Token")}
                            >
                              <QrCode size={15} style={{ marginRight: 6 }} />
                              Copiar token
                            </Button>
                          </VStack>
                        </>
                      ) : (
                        <Box
                          p="4"
                          borderRadius="xl"
                          bg="gray.50"
                          border="1px dashed"
                          borderColor="gray.300"
                        >
                          <Text fontSize="sm" color="gray.600">
                            El QR y el PIN solo se muestran en el navegador donde se creó la invitación.
                          </Text>
                        </Box>
                      )}
                    </VStack>
                  </Dialog.Body>

                  <Dialog.CloseTrigger asChild>
                    <CloseButton size="sm" />
                  </Dialog.CloseTrigger>
                </Dialog.Content>
              </Dialog.Positioner>
            </Portal>
          </Dialog.Root>
        </HStack>
      </VStack>
    </Box>
  );
}
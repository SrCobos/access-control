// src/pages/Activar-Equipo.jsx
import { useEffect, useState } from "react";
import {
  Box,
  Button,
  Code,
  Container,
  Heading,
  HStack,
  Input,
  Text,
  VStack,
} from "@chakra-ui/react";

import { supabase } from "../lib/supabaseClient";

function normalizeEnrollCode(v) {
  return (v || "").toString().trim().replace(/\s+/g, "").toUpperCase();
}

function generateFallbackUuid() {
  const cryptoObj = globalThis.crypto;

  if (!cryptoObj?.getRandomValues) {
    throw new Error("Crypto API no disponible en este dispositivo.");
  }

  const bytes = new Uint8Array(16);
  cryptoObj.getRandomValues(bytes);

  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;

  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0"));

  return [
    hex.slice(0, 4).join(""),
    hex.slice(4, 6).join(""),
    hex.slice(6, 8).join(""),
    hex.slice(8, 10).join(""),
    hex.slice(10, 16).join(""),
  ].join("-");
}

function getDeviceToken() {
  const key = "device_token";
  let token = localStorage.getItem(key);

  if (token) return token;

  const cryptoObj = globalThis.crypto;

  if (!cryptoObj) {
    throw new Error("Crypto API no disponible en este dispositivo.");
  }

  if (typeof cryptoObj.randomUUID === "function") {
    token = cryptoObj.randomUUID();
  } else if (typeof cryptoObj.getRandomValues === "function") {
    token = generateFallbackUuid();
  } else {
    throw new Error("No se pudo generar un identificador seguro para este dispositivo.");
  }

  localStorage.setItem(key, token);
  return token;
}

function InlineAlert({ status = "info", children }) {
  const styles =
    status === "success"
      ? { bg: "green.50", borderColor: "green.200", color: "green.900" }
      : status === "error"
      ? { bg: "red.50", borderColor: "red.200", color: "red.900" }
      : { bg: "gray.50", borderColor: "gray.200", color: "gray.900" };

  return (
    <Box p={3} borderRadius="md" borderWidth="1px" {...styles}>
      <Text fontSize="sm">{children}</Text>
    </Box>
  );
}

export default function DeviceActivatePage() {
  const [enrollCode, setEnrollCode] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [successDeviceId, setSuccessDeviceId] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);

  const [deviceToken, setDeviceToken] = useState(null);
  const [deviceTokenError, setDeviceTokenError] = useState(null);

  useEffect(() => {
    try {
      const token = getDeviceToken();
      setDeviceToken(token);
      setDeviceTokenError(null);
    } catch (e) {
      setDeviceToken(null);
      setDeviceTokenError(
        e?.message || "No se pudo generar el token del dispositivo."
      );
    }
  }, []);

  async function onEnroll() {
    setErrorMsg(null);
    setSuccessDeviceId(null);

    const code = normalizeEnrollCode(enrollCode);

    if (!code) {
      setErrorMsg("Ingresa el código de activación.");
      return;
    }

    if (!deviceToken) {
      setErrorMsg(
        deviceTokenError || "No se pudo generar el token del dispositivo."
      );
      return;
    }

    setIsLoading(true);

    try {
      const { data, error } = await supabase.rpc("device_enroll", {
        p_enroll_code: code,
        p_device_token: deviceToken,
        p_user_agent: navigator.userAgent,
        p_platform: "pwa",
      });

      if (error) throw error;

      setSuccessDeviceId(data);
    } catch (e) {
      setErrorMsg(e?.message || "No se pudo activar el equipo.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <Container maxW="lg" py={10}>
      <Box borderWidth="1px" borderRadius="lg" p={6}>
        <VStack align="stretch" gap={5}>
          <Box>
            <Heading size="md">Activar equipo</Heading>
            <Text mt={2} fontSize="sm" color="gray.600">
              Ingresa el código proporcionado por el superadmin para autorizar
              este dispositivo.
            </Text>
          </Box>

          {!deviceToken ? (
            <InlineAlert status="error">
              {deviceTokenError || "No se pudo generar el token del dispositivo."}
            </InlineAlert>
          ) : (
            <Box>
              <Text fontSize="sm" color="gray.600" mb={2}>
                Token de este dispositivo:
              </Text>
              <Code
                display="block"
                p={2}
                borderRadius="md"
                fontSize="xs"
                wordBreak="break-all"
              >
                {deviceToken}
              </Code>
            </Box>
          )}

          <Box>
            <Text fontWeight="semibold" mb={2}>
              Código de activación
            </Text>
            <Input
              placeholder="Ej. 438921"
              value={enrollCode}
              onChange={(e) => setEnrollCode(e.target.value)}
              autoComplete="one-time-code"
              inputMode="numeric"
            />
            <Text mt={2} fontSize="xs" color="gray.500">
              Tip: puedes pegarlo tal cual; se normaliza automáticamente.
            </Text>
          </Box>

          <HStack gap={3}>
            <Button
              colorScheme="blue"
              onClick={onEnroll}
              loading={isLoading}
              isDisabled={!deviceToken || isLoading}
            >
              Activar equipo
            </Button>

            <Button
              variant="outline"
              onClick={() => {
                setEnrollCode("");
                setErrorMsg(null);
                setSuccessDeviceId(null);
              }}
              isDisabled={isLoading}
            >
              Limpiar
            </Button>
          </HStack>

          {errorMsg ? (
            <InlineAlert status="error">{errorMsg}</InlineAlert>
          ) : null}

          {successDeviceId ? (
            <InlineAlert status="success">
              <Text fontWeight="semibold">Equipo activado correctamente.</Text>
              <Text fontSize="sm">
                Device ID: <Code fontSize="sm">{successDeviceId}</Code>
              </Text>
            </InlineAlert>
          ) : null}
        </VStack>
      </Box>
    </Container>
  );
}
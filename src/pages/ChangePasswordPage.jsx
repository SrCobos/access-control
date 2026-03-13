import { useState } from "react";
import {
  Box,
  Button,
  Flex,
  Heading,
  Input,
  Text,
  VStack,
  Spinner,
  IconButton,
  InputGroup,
} from "@chakra-ui/react";
import { Eye, EyeOff, KeyRound } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "../lib/supabaseClient";

function BackgroundPattern() {
  return (
    <>
      <Box
        position="absolute"
        inset="0"
        bg="linear-gradient(180deg, #f8fafc 0%, #eef2ff 100%)"
      />

      <Box
        position="absolute"
        inset="0"
        opacity="0.45"
        backgroundImage={`
          radial-gradient(circle at 1px 1px, rgba(59,130,246,0.20) 1px, transparent 0)
        `}
        backgroundSize="26px 26px"
      />

      <Box
        position="absolute"
        top="-120px"
        left="-120px"
        w="280px"
        h="280px"
        borderRadius="full"
        filter="blur(90px)"
        bg="blue.100"
        opacity="0.8"
      />

      <Box
        position="absolute"
        bottom="-120px"
        right="-120px"
        w="280px"
        h="280px"
        borderRadius="full"
        filter="blur(90px)"
        bg="purple.100"
        opacity="0.75"
      />
    </>
  );
}

export default function ChangePasswordPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const onSubmit = async () => {
    setErrorMsg("");
    setSuccessMsg("");

    if (!password || !confirm) {
      setErrorMsg("Completa ambos campos.");
      return;
    }

    if (password.length < 8) {
      setErrorMsg("La contraseña debe tener al menos 8 caracteres.");
      return;
    }

    if (password !== confirm) {
      setErrorMsg("Las contraseñas no coinciden.");
      return;
    }

    setIsSaving(true);

    try {
      const {
        data: { user },
        error: userErr,
      } = await supabase.auth.getUser();

      if (userErr || !user) {
        throw new Error("No se pudo obtener el usuario actual.");
      }

      const { error: authErr } = await supabase.auth.updateUser({
        password,
      });

      if (authErr) throw authErr;

      // 1) Intentamos update normal
      const { error: profileUpdateErr } = await supabase
        .from("user_profiles")
        .update({ must_change_password: false })
        .eq("user_id", user.id);

      if (profileUpdateErr) throw profileUpdateErr;

      // 2) Leemos inmediatamente el perfil para confirmar
      let { data: profileAfter, error: profileReadErr } = await supabase
        .from("user_profiles")
        .select("user_id, full_name, phone, must_change_password")
        .eq("user_id", user.id)
        .maybeSingle();

      if (profileReadErr) throw profileReadErr;

      // 3) Si por alguna razón no existe fila, hacemos upsert mínimo
      if (!profileAfter) {
        const { error: upsertErr } = await supabase
          .from("user_profiles")
          .upsert(
            {
              user_id: user.id,
              full_name: "Usuario",
              phone: null,
              must_change_password: false,
            },
            { onConflict: "user_id" }
          );

        if (upsertErr) throw upsertErr;

        const { data: profileAfterUpsert, error: profileReadErr2 } = await supabase
          .from("user_profiles")
          .select("user_id, full_name, phone, must_change_password")
          .eq("user_id", user.id)
          .single();

        if (profileReadErr2) throw profileReadErr2;

        profileAfter = profileAfterUpsert;
      }

      // 4) Si sigue en true, algo salió mal y mejor lo informamos
      if (profileAfter?.must_change_password !== false) {
        throw new Error(
          "La bandera de primer acceso no se actualizó correctamente."
        );
      }

      // 5) Forzamos el cache local inmediatamente
      queryClient.setQueryData(["myContext"], (old) => {
        if (!old) return old;

        return {
          ...old,
          profile: {
            ...(old.profile || {}),
            must_change_password: false,
          },
        };
      });

      await queryClient.invalidateQueries({ queryKey: ["myContext"] });

      setSuccessMsg("Contraseña actualizada correctamente.");

      setTimeout(() => {
        navigate("/app", { replace: true });
      }, 700);
    } catch (e) {
      setErrorMsg(e?.message || "No se pudo actualizar la contraseña.");
      console.error("ChangePasswordPage error:", e);
    } finally {
      setIsSaving(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !isSaving) {
      onSubmit();
    }
  };

  return (
    <Flex
      minH="100vh"
      align="center"
      justify="center"
      position="relative"
      overflow="hidden"
      px="4"
    >
      <BackgroundPattern />

      <Box
        position="relative"
        zIndex="1"
        w="full"
        maxW="440px"
        bg="white"
        border="1px solid"
        borderColor="gray.200"
        borderRadius="2xl"
        boxShadow="0 20px 50px rgba(0,0,0,0.10)"
        px={{ base: "5", md: "8" }}
        py={{ base: "7", md: "8" }}
      >
        {isSaving && (
          <Flex
            position="absolute"
            inset="0"
            bg="whiteAlpha.800"
            zIndex="10"
            align="center"
            justify="center"
            direction="column"
            gap="3"
            borderRadius="2xl"
          >
            <Spinner size="lg" thickness="4px" />
            <Text color="gray.700" fontWeight="medium">
              Actualizando contraseña...
            </Text>
          </Flex>
        )}

        <Box mb="8" textAlign="center">
          <Flex
            w="56px"
            h="56px"
            borderRadius="xl"
            bg="blue.50"
            align="center"
            justify="center"
            mx="auto"
            mb="4"
          >
            <KeyRound size={26} />
          </Flex>

          <Text
            fontSize="sm"
            fontWeight="bold"
            color="blue.600"
            textTransform="uppercase"
            letterSpacing="wide"
            mb="1"
          >
            Primer acceso
          </Text>

          <Heading size="lg" color="gray.900">
            Cambia tu contraseña
          </Heading>

          <Text fontSize="sm" color="gray.600" mt="2">
            Por seguridad, debes actualizar tu contraseña temporal antes de continuar.
          </Text>
        </Box>

        <VStack align="stretch" gap="4">
          <Box>
            <Text fontSize="sm" mb="1.5" color="gray.700" fontWeight="medium">
              Nueva contraseña
            </Text>

            <InputGroup
              endElement={
                <IconButton
                  aria-label="Mostrar contraseña"
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </IconButton>
              }
            >
              <Input
                placeholder="Nueva contraseña"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onKeyDown={handleKeyDown}
                size="lg"
                borderRadius="xl"
                bg="gray.50"
                disabled={isSaving}
              />
            </InputGroup>
          </Box>

          <Box>
            <Text fontSize="sm" mb="1.5" color="gray.700" fontWeight="medium">
              Confirmar contraseña
            </Text>

            <InputGroup
              endElement={
                <IconButton
                  aria-label="Mostrar confirmación"
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowConfirm(!showConfirm)}
                >
                  {showConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
                </IconButton>
              }
            >
              <Input
                placeholder="Repite la contraseña"
                type={showConfirm ? "text" : "password"}
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                onKeyDown={handleKeyDown}
                size="lg"
                borderRadius="xl"
                bg="gray.50"
                disabled={isSaving}
              />
            </InputGroup>
          </Box>

          {errorMsg ? (
            <Box
              p="3"
              borderRadius="xl"
              bg="red.50"
              border="1px solid"
              borderColor="red.200"
            >
              <Text color="red.600" fontSize="sm">
                {errorMsg}
              </Text>
            </Box>
          ) : null}

          {successMsg ? (
            <Box
              p="3"
              borderRadius="xl"
              bg="green.50"
              border="1px solid"
              borderColor="green.200"
            >
              <Text color="green.700" fontSize="sm">
                {successMsg}
              </Text>
            </Box>
          ) : null}

          <Button
            onClick={onSubmit}
            colorScheme="blue"
            size="lg"
            borderRadius="xl"
            width="full"
            loading={isSaving}
            disabled={isSaving}
          >
            Guardar nueva contraseña
          </Button>
        </VStack>
      </Box>
    </Flex>
  );
}
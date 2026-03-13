import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Box,
  Button,
  Heading,
  Input,
  Text,
  VStack,
  Flex,
  Spinner,
  IconButton,
  InputGroup,
} from "@chakra-ui/react";
import { Eye, EyeOff, ShieldCheck } from "lucide-react";
import { supabase } from "../lib/supabaseClient";
import { useAuth } from "../hooks/useAuth";

function BackgroundPattern() {
  return (
    <>
      {/* base gradient */}
      <Box
        position="absolute"
        inset="0"
        bg="linear-gradient(180deg, #f8fafc 0%, #eef2ff 100%)"
      />

      {/* dotted pattern */}
      <Box
        position="absolute"
        inset="0"
        opacity="0.45"
        backgroundImage={`
          radial-gradient(circle at 1px 1px, rgba(59,130,246,0.20) 1px, transparent 0)
        `}
        backgroundSize="26px 26px"
      />

      {/* light blur spots */}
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

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const navigate = useNavigate();
  const { session, loading } = useAuth();

  useEffect(() => {
    if (!loading && session) {
      navigate("/app", { replace: true });
    }
  }, [loading, session, navigate]);

  const login = async () => {
    if (!email || !password) {
      setErrorMsg("Ingresa tu correo y contraseña.");
      return;
    }

    setErrorMsg("");
    setIsSubmitting(true);

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    setIsSubmitting(false);

    if (error) {
      setErrorMsg(error.message);
      return;
    }

    navigate("/app", { replace: true });
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !isSubmitting && !loading) {
      login();
    }
  };

  if (loading) {
    return (
      <Flex minH="100vh" align="center" justify="center" bg="gray.50">
        <VStack gap="3">
          <Spinner size="lg" thickness="4px" />
          <Text color="gray.600">Cargando sesión...</Text>
        </VStack>
      </Flex>
    );
  }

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
        maxW="420px"
        bg="white"
        border="1px solid"
        borderColor="gray.200"
        borderRadius="2xl"
        boxShadow="0 20px 50px rgba(0,0,0,0.10)"
        px={{ base: "5", md: "8" }}
        py={{ base: "7", md: "8" }}
      >
        {/* header */}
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
            <ShieldCheck size={26} />
          </Flex>

          <Text
            fontSize="sm"
            fontWeight="bold"
            color="blue.600"
            textTransform="uppercase"
            letterSpacing="wide"
            mb="1"
          >
            Control de acceso
          </Text>

          <Heading size="lg" color="gray.900">
            Iniciar sesión
          </Heading>

          <Text fontSize="sm" color="gray.600" mt="2">
            Ingresa tus credenciales para continuar
          </Text>
        </Box>

        {/* form */}
        <VStack align="stretch" gap="4">
          <Box>
            <Text fontSize="sm" mb="1.5" color="gray.700" fontWeight="medium">
              Correo electrónico
            </Text>

            <Input
              placeholder="correo@dominio.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onKeyDown={handleKeyDown}
              size="lg"
              borderRadius="xl"
              bg="gray.50"
            />
          </Box>

          <Box>
            <Text fontSize="sm" mb="1.5" color="gray.700" fontWeight="medium">
              Contraseña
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
                placeholder="Tu contraseña"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onKeyDown={handleKeyDown}
                size="lg"
                borderRadius="xl"
                bg="gray.50"
              />
            </InputGroup>
          </Box>

          {errorMsg && (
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
          )}

          <Button
            onClick={login}
            colorScheme="blue"
            size="lg"
            borderRadius="xl"
            width="full"
            loading={isSubmitting}
            disabled={loading || isSubmitting}
          >
            Entrar
          </Button>
        </VStack>
      </Box>
    </Flex>
  );
}
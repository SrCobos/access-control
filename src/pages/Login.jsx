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
  Image
} from "@chakra-ui/react";
import { keyframes } from "@emotion/react";
import { Eye, EyeOff } from "lucide-react";
import { supabase } from "../lib/supabaseClient";
import { useAuth } from "../hooks/useAuth";
import essLogo from "../assets/pngLogo.png";

// 🔥 ANIMACIÓN FLOAT
const float = keyframes`
  0% { transform: translateY(0px); }
  50% { transform: translateY(-10px); }
  100% { transform: translateY(0px); }
`;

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
      <Flex minH="100vh" align="center" justify="center">
        <VStack>
          <Spinner />
          <Text>Cargando...</Text>
        </VStack>
      </Flex>
    );
  }

  return (
    <Flex minH="100vh" bg="gray.50" align="center" justify="center" px="4">
      <Box
        w="full"
        maxW="900px"
        bg="white"
        borderRadius="2xl"
        boxShadow="xl"
        overflow="hidden"
      >
        <Flex direction={{ base: "column", md: "row" }}>
          
          {/* IZQUIERDA - LOGO PRO */}
          <Flex
            w={{ base: "100%", md: "45%" }}
            align="center"
            justify="center"
            p={{ base: "6", md: "10" }}
            position="relative"
            overflow="hidden"
            bg="
              linear-gradient(
              135deg,
              #dcdcdc 0%,
              #f5f5f5 25%,
              #cfcfcf 50%,
              #f2f2f2 75%,
              #dcdcdc 100%
            )
          "
          >
            {/* TEXTURA METAL */}
            <Box
              position="absolute"
              inset="0"
              opacity="0.12"
              backgroundImage="repeating-linear-gradient(
                0deg,
                rgba(255,255,255,0.06) 0px,
                rgba(255,255,255,0.06) 1px,
                transparent 1px,
                transparent 3px
              )"
            />

            {/* GLOW */}
            <Box
              position="absolute"
              w="260px"
              h="260px"
              borderRadius="full"
              bg="radial-gradient(circle, rgba(0,200,255,0.25), transparent 70%)"
              filter="blur(40px)"
              animation={`${float} 8s ease-in-out infinite`}
            />

            {/* GLASS */}
            <Box
              position="absolute"
              inset="0"
              bg="rgba(255,255,255,0.03)"
              backdropFilter="blur(6px)"
            />

            {/* LOGO ANIMADO */}
            <Box
              zIndex="1"
              textAlign="center"
              animation={`${float} 6s ease-in-out infinite`}
            >
              <Image
                src={essLogo}
                alt="ESS"
                maxW={{ base: "120px", md: "200px" }}
                mx="auto"
                objectFit="contain"
                filter="drop-shadow(0px 8px 25px rgba(0,0,0,0.8)) brightness(1.1)"
              />

              <Text
                mt="4"
                fontSize="xs"
                color="black"
                letterSpacing="wide"
                fontWeight="bold"
              >
                ESS TECNOLOGÍAS
              </Text>
              <Text
                mt="4"
                fontSize="xs"
                color="black"
                letterSpacing="wide"
                fontWeight="normal"
              >
                Visitanos en nuestro sitio web para obtenr mas informacion
              </Text>
            </Box>
          </Flex>

          {/* DERECHA - FORM */}
          <Flex
            w={{ base: "100%", md: "55%" }}
            p={{ base: "6", md: "10" }}
            align="center"
            justify="center"
          >
            <Box w="full" maxW="320px">
              <VStack spacing="5" align="stretch">
                
                <Box textAlign="center">
                  <Heading size="md">Iniciar sesión</Heading>
                  <Text fontSize="sm" color="gray.500" mt="1">
                    Accede a tu cuenta
                  </Text>
                </Box>

                <Box>
                  <Text fontSize="sm" mb="1">Correo</Text>
                  <Input
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="correo@dominio.com"
                  />
                </Box>

                <Box>
                  <Text fontSize="sm" mb="1">Contraseña</Text>

                  <InputGroup
                    endElement={
                      <IconButton
                        size="sm"
                        variant="ghost"
                        onClick={() => setShowPassword(!showPassword)}
                      >
                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                      </IconButton>
                    }
                  >
                    <Input
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      onKeyDown={handleKeyDown}
                      placeholder="********"
                    />
                  </InputGroup>
                </Box>

                {errorMsg && (
                  <Text fontSize="sm" color="red.500">
                    {errorMsg}
                  </Text>
                )}

                <Button
                  onClick={login}
                  bg="gray.700"
                  color="white"
                  _hover={{ bg: "black" }}
                  isLoading={isSubmitting}
                >
                  Entrar
                </Button>
              </VStack>
            </Box>
          </Flex>
        </Flex>
      </Box>
    </Flex>
  );
}
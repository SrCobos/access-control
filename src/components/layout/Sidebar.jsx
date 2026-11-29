import { NavLink, useLocation } from "react-router-dom";
import {
  Box,
  VStack,
  Text,
  HStack,
  Separator,
  Flex,
  Badge,
  Button,
  Image,
} from "@chakra-ui/react";
import {
  LayoutDashboard,
  ClipboardList,
  Users,
  Shield,
  Building2,
  Cpu,
  Home,
  UserPlus,
  LogOut,
} from "lucide-react";
import { useEffect, useMemo } from "react";
import { useMyContext } from "../../hooks/useMyContext";
import { useFrans } from "../../hooks/useFrans";
import { useGuardDeviceContext } from "../../hooks/useGuardDeviceContext";
import { supabase } from "../../lib/supabaseClient";

const LS_LAST_APP_SECTION = "ca_last_app_section";
const BUCKET = "fran-images";

function rememberSection(pathname) {
  try {
    if (pathname.startsWith("/app/admin")) {
      localStorage.setItem(LS_LAST_APP_SECTION, "admin");
      return;
    }
    if (pathname.startsWith("/app/resident")) {
      localStorage.setItem(LS_LAST_APP_SECTION, "resident");
      return;
    }
    if (pathname.startsWith("/app/guard")) {
      localStorage.setItem(LS_LAST_APP_SECTION, "guard");
    }
  } catch {}
}

function getFranImageUrl(path) {
  if (!path) return "";
  const { data } = supabase.storage.from(BUCKET).getPublicUrl(path);
  return data?.publicUrl || "";
}

function MenuLink({ to, icon: Icon, children, onNavigate, end = false }) {
  return (
    <NavLink to={to} end={end} style={{ width: "100%" }} onClick={onNavigate}>
      {({ isActive }) => (
        <Box
          position="relative"
          w="full"
          px="3"
          py="2.5"
          borderRadius="lg"
          bg={isActive ? "blue.50" : "transparent"}
          color={isActive ? "blue.700" : "gray.700"}
          border="1px solid"
          borderColor={isActive ? "blue.200" : "transparent"}
          transition="all 0.2s ease"
          _hover={{
            bg: isActive ? "blue.50" : "gray.50",
            color: isActive ? "blue.700" : "gray.900",
          }}
        >
          {isActive && (
            <Box
              position="absolute"
              left="1.5"
              top="50%"
              transform="translateY(-50%)"
              w="2px"
              h="18px"
              borderRadius="full"
              bg="blue.500"
            />
          )}

          <HStack gap="3" pl={isActive ? "3" : "0"}>
            {Icon ? <Icon size={18} /> : null}
            <Text fontSize="sm" fontWeight={isActive ? "semibold" : "medium"}>
              {children}
            </Text>
          </HStack>
        </Box>
      )}
    </NavLink>
  );
}

export function SidebarContent({ onNavigate }) {
  const location = useLocation();
  const { data } = useMyContext();
  const { data: frans = [] } = useFrans();
  const { data: guardCtx } = useGuardDeviceContext();

  useEffect(() => {
    rememberSection(location.pathname);
  }, [location.pathname]);

  const roles = data?.roles ?? new Set();

  const isSuperAdmin = roles.has("superadmin");
  const isAdmin = roles.has("admin") || isSuperAdmin;
  const isResident = roles.has("resident");
  const isGuard = roles.has("guard");

  const userName = data?.profile?.full_name || data?.user?.email || "Usuario";

  const roleTags = [];
  if (isSuperAdmin) roleTags.push("Superadmin");
  else if (roles.has("admin")) roleTags.push("Admin");
  if (isResident) roleTags.push("Residente");
  if (isGuard) roleTags.push("Guardia");

  const guardFranId = guardCtx?.device?.fran_id || null;
  const guardFranName = guardCtx?.device?.fran_name || null;
  const guardCotoName = guardCtx?.device?.scope_coto_name || null;

  const activeFranId = useMemo(() => {
    if (isSuperAdmin) return data?.selectedFranId || null;
    if (isResident) return data?.homes?.[0]?.homes?.fran_id || null;
    if (isGuard) return guardFranId || data?.currentFranId || null;
    return data?.currentFranId || null;
  }, [data, isSuperAdmin, isResident, isGuard, guardFranId]);

  const activeFran = useMemo(
    () => frans.find((f) => f.id === activeFranId) || null,
    [frans, activeFranId]
  );

  const franImageUrl = activeFran?.image_path
    ? getFranImageUrl(activeFran.image_path)
    : "";

  const visibleFranName = isGuard
    ? guardFranName || activeFran?.name || null
    : activeFran?.name || null;

  const visibleCotoName = isGuard ? guardCotoName || null : null;

  const handleLogout = async () => {
    await supabase.auth.signOut();
    if (onNavigate) onNavigate();
    window.location.href = "/login";
  };

  return (
    <Flex direction="column" justify="space-between" h="full">
      <Box>
        <Box mb="6" px="2">
          <Text
            fontSize="xs"
            fontWeight="bold"
            color="blue.600"
            textTransform="uppercase"
            letterSpacing="wide"
            mb="3"
          >
            Control de acceso
          </Text>

          {franImageUrl ? (
            <Box
              mb="3"
              borderRadius="xl"
              overflow="hidden"
              border="1px solid"
              borderColor="gray.200"
              bg="white"
            >
              <Image
                src={franImageUrl}
                alt={visibleFranName || "Fraccionamiento"}
                w="full"
                h="120px"
                objectFit="cover"
              />
            </Box>
          ) : null}

          <Box
            p="3"
            borderRadius="xl"
            bg="gray.50"
            border="1px solid"
            borderColor="gray.200"
          >
            <Text fontSize="sm" fontWeight="semibold" color="gray.900">
              {userName}
            </Text>

            {visibleFranName ? (
              <Text fontSize="xs" color="gray.600" mt="1">
                {visibleFranName}
              </Text>
            ) : null}

            {visibleCotoName ? (
              <Text fontSize="xs" color="gray.500" mt="1">
                {visibleCotoName}
              </Text>
            ) : null}

            <HStack mt="2" wrap="wrap">
              {roleTags.map((role) => (
                <Badge key={role} colorPalette="blue" variant="subtle">
                  {role}
                </Badge>
              ))}
            </HStack>
          </Box>
        </Box>

        <VStack align="stretch" gap="1.5">
          {isAdmin && (
            <>
              <Text
                fontSize="xs"
                color="gray.500"
                px="2"
                textTransform="uppercase"
                letterSpacing="wide"
              >
                Administración
              </Text>

              <MenuLink to="/app/admin" icon={LayoutDashboard} onNavigate={onNavigate} end>
                Dashboard
              </MenuLink>

              <MenuLink to="/app/admin/users" icon={Users} onNavigate={onNavigate}>
                Usuarios
              </MenuLink>

              <MenuLink to="/app/admin/reports" icon={ClipboardList} onNavigate={onNavigate}>
                Consultas
              </MenuLink>

              {isSuperAdmin && (
                <>
                  <MenuLink to="/app/admin/guards" icon={Shield} onNavigate={onNavigate}>
                    Guardias
                  </MenuLink>

                  <MenuLink to="/app/admin/fran" icon={Building2} onNavigate={onNavigate}>
                    Fraccionamientos
                  </MenuLink>

                  <MenuLink to="/app/admin/devices" icon={Cpu} onNavigate={onNavigate}>
                    Dispositivos
                  </MenuLink>
                </>
              )}
            </>
          )}

          {isResident && (
            <>
              <Separator my="3" />

              <Text
                fontSize="xs"
                color="gray.500"
                px="2"
                textTransform="uppercase"
                letterSpacing="wide"
              >
                Residente
              </Text>

              <MenuLink to="/app/resident" icon={Home} onNavigate={onNavigate} end>
                Panel residente
              </MenuLink>

              <MenuLink to="/app/resident/invites" icon={UserPlus} onNavigate={onNavigate}>
                Invitaciones
              </MenuLink>
            </>
          )}

          {isGuard && (
            <>
              <Separator my="3" />

              <Text
                fontSize="xs"
                color="gray.500"
                px="2"
                textTransform="uppercase"
                letterSpacing="wide"
              >
                Guardia
              </Text>

              <MenuLink to="/app/guard" icon={Shield} onNavigate={onNavigate} end>
                Escáner de acceso
              </MenuLink>
            </>
          )}
        </VStack>

        {isResident && (
          <Box
            mt="6"
            mx="2"
            p="4"
            borderRadius="xl"
            bg="blue.50"
            border="1px solid"
            borderColor="blue.100"
          >
            <Text fontSize="sm" fontWeight="semibold" color="blue.900" mb="2">
              Resumen rápido
            </Text>

            <VStack align="stretch" gap="2">
              <Text fontSize="sm" color="blue.800">• Gestiona invitaciones</Text>
              <Text fontSize="sm" color="blue.800">• Comparte QR y PIN</Text>
              <Text fontSize="sm" color="blue.800">• Consulta tu vivienda</Text>
            </VStack>
          </Box>
        )}
      </Box>

      <Box px="2" pt="6">
        <Separator mb="4" />
        <Button
          w="full"
          variant="outline"
          justifyContent="flex-start"
          onClick={handleLogout}
        >
          <LogOut size={16} style={{ marginRight: 8 }} />
          Cerrar sesión
        </Button>

        <Text fontSize="xs" color="gray.400" mt="4">
          Panel interno
        </Text>
      </Box>
    </Flex>
  );
}

export default function Sidebar() {
  return (
    <Box
      w="280px"
      minH="100vh"
      p="4"
      borderRight="1px solid"
      borderColor="gray.200"
      bg="white"
      display={{ base: "none", md: "block" }}
    >
      <SidebarContent />
    </Box>
  );
}
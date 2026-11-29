import { useMemo } from "react";
import { useLocation } from "react-router-dom";
import {
  Flex,
  Box,
  Button,
  Text,
  HStack,
  NativeSelect,
  Badge,
  IconButton,
  VStack,
  Image,
} from "@chakra-ui/react";
import { Menu, LogOut } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "../../lib/supabaseClient";
import { useMyContext } from "../../hooks/useMyContext";
import { useFrans } from "../../hooks/useFrans";
import { useCotos } from "../../hooks/useCotos";
import logo from "../../assets/pngLogo.png";

async function fetchFrans() {
  const { data, error } = await supabase.rpc("list_frans");
  if (error) throw error;
  return data || [];
}

function getPageMeta(pathname, roleLabel) {
  if (pathname.startsWith("/app/admin/reports")) {
    return { title: "Consultas de accesos", subtitle: "Consulta el historial de entradas y salidas." };
  }

  if (pathname.startsWith("/app/admin/users")) {
    return {
      title: "Usuarios",
      subtitle: "Administra residentes, altas y relaciones del sistema.",
    };
  }

  if (pathname.startsWith("/app/admin/fran")) {
    return {
      title: "Fraccionamientos",
      subtitle: "Gestiona fraccionamientos, cotos y estructura operativa.",
    };
  }

  if (pathname.startsWith("/app/admin/devices")) {
    return {
      title: "Dispositivos",
      subtitle: "Consulta y administra los equipos autorizados.",
    };
  }

  if (pathname.startsWith("/app/admin/guards")) {
    return {
      title: "Guardias",
      subtitle: "Administra personal de acceso y permisos operativos.",
    };
  }

  if (pathname.startsWith("/app/admin")) {
    return {
      title: "Dashboard administrativo",
      subtitle: `Vista principal para ${roleLabel.toLowerCase()}.`,
    };
  }

  if (pathname.startsWith("/app/resident")) {
    return {
      title: "Panel residente",
      subtitle: "Consulta tu vivienda, accesos e invitaciones.",
    };
  }

  if (pathname.startsWith("/app/guard")) {
    return {
      title: "Panel de guardia",
      subtitle: "Escaneo y validación de accesos en tiempo real.",
    };
  }

  return {
    title: "Panel",
    subtitle: "Bienvenido al sistema de control de acceso.",
  };
}

export default function Topbar({ onOpenMenu }) {
  const location = useLocation();
  const isReports = location.pathname.startsWith("/app/admin/reports");
  const { data: ctx, setSelectedFranId } = useMyContext();
  const { data: fransCatalog = [] } = useFrans();

  const role = ctx?.primaryRole ?? "";
  const isSuperAdmin = !!ctx?.isSuperAdmin;

  const selectedFranId = ctx?.selectedFranId ?? "";
  const currentFranId = ctx?.currentFranId ?? "";
  const currentScopeCotoId = ctx?.currentScopeCotoId ?? "";
  const selectedCotoId = ctx?.selectedCotoId ?? "";

  const homes = Array.isArray(ctx?.homes) ? ctx.homes : [];
  const firstHomeItem = homes?.[0] ?? null;
  const firstHome = firstHomeItem?.homes ?? null;

  const { data: frans = [], isLoading: isLoadingFrans } = useQuery({
    queryKey: ["frans"],
    queryFn: fetchFrans,
    enabled: isSuperAdmin,
    staleTime: 60_000,
    retry: 1,
  });

  const options = useMemo(() => {
    return frans.map((f) => ({
      value: f.id,
      label: f.name ?? f.id,
    }));
  }, [frans]);

  const activeFranId = isSuperAdmin ? selectedFranId : currentFranId || firstHome?.fran_id || "";
  const activeCotoId = isSuperAdmin ? selectedCotoId : currentScopeCotoId || firstHome?.coto_id || "";

  const { data: cotos = [] } = useCotos(activeFranId || null);

  const activeFran =
    fransCatalog.find((f) => f.id === activeFranId) ||
    fransCatalog.find((f) => f.id === firstHome?.fran_id);

  const activeCoto = cotos.find((c) => c.id === activeCotoId);

  const roleLabel =
    role === "superadmin"
      ? "Superadmin"
      : role === "admin"
      ? "Administrador"
      : role === "guard"
      ? "Guardia"
      : role === "resident"
      ? "Residente"
      : "Usuario";

  const pageMeta = getPageMeta(location.pathname, roleLabel);

  const logout = async () => {
    await supabase.auth.signOut();
    window.location.href = "/login";
  };

  return (
    <Flex
      align={{ base: "stretch", md: "center" }}
      justify="space-between"
      direction={{ base: "column", md: "row" }}
      px={{ base: "4", md: "8" }}
      py="4"
      gap="4"
      bg="white"
      borderBottom="1px solid"
      borderColor="gray.100"
    >
      <Flex justify="space-between" align="start" gap="3">
        <HStack display={{ base: "flex", md: "none" }} align="center">
          <IconButton
            aria-label="Abrir menú"
            variant="outline"
            size="sm"
            onClick={onOpenMenu}
          >
            <Menu size={18} />
          </IconButton>
        </HStack>

        <HStack align="start" gap="3" minW="0">
          <Box
            bg="white"
            border="1px solid"
            borderColor="orange.100"
            borderRadius="xl"
            p="2"
            flexShrink={0}
            shadow="xs"
          >
            <Image
              src={logo}
              alt="Logo Control de Acceso"
              h={{ base: "36px", md: "42px" }}
              w="auto"
              objectFit="contain"
            />
          </Box>

          <VStack align="start" gap="1" minW="0">
            <Text fontSize="xl" fontWeight="bold" color="gray.900" lineHeight="1.1">
              {pageMeta.title}
            </Text>

            <Text fontSize="sm" color="gray.500">
              {pageMeta.subtitle}
            </Text>

            <HStack gap="2" mt="1" wrap="wrap">
              <Badge colorPalette="blue" variant="subtle">
                {roleLabel}
              </Badge>

              {(!isReports || !isSuperAdmin) && activeFran?.name && (
                <Badge colorPalette="green" variant="subtle">
                  {activeFran.name}
                </Badge>
              )}

              {location.pathname.startsWith("/app/resident") && firstHome?.street && (
                <Badge colorPalette="purple" variant="subtle">
                  {firstHome.street} #{firstHome.code ?? "—"}
                </Badge>
              )}

              {(!isReports || !isSuperAdmin) && activeCoto?.name && (
                <Badge colorPalette="orange" variant="subtle">
                  {activeCoto.name}
                </Badge>
              )}
            </HStack>
          </VStack>
        </HStack>
      </Flex>

      <Flex
        align={{ base: "stretch", md: "center" }}
        justify={{ base: "stretch", md: "flex-end" }}
        direction={{ base: "column", md: "row" }}
        gap="3"
        wrap="wrap"
      >
        {isSuperAdmin && !isReports ? (
          <Flex
            align={{ base: "stretch", sm: "center" }}
            direction={{ base: "column", sm: "row" }}
            gap="2"
          >
            <Text fontSize="sm" color="gray.600" whiteSpace="nowrap">
              Fraccionamiento:
            </Text>

            <Box minW={{ base: "100%", sm: "240px" }}>
              <NativeSelect.Root
                disabled={isLoadingFrans || frans.length === 0}
                size="sm"
              >
                <NativeSelect.Field
                  value={selectedFranId}
                  onChange={(e) => setSelectedFranId(e.target.value || null)}
                >
                  <option value="">Selecciona un fraccionamiento</option>
                  {options.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </NativeSelect.Field>
                <NativeSelect.Indicator />
              </NativeSelect.Root>
            </Box>
          </Flex>
        ) : null}

        <Button
          display={{ base: "none", md: "inline-flex" }}
          onClick={logout}
          variant="outline"
          size="sm"
        >
          <LogOut size={16} style={{ marginRight: 8 }} />
          Cerrar sesión
        </Button>
      </Flex>
    </Flex>
  );
}
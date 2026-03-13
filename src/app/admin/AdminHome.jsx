import {
  Box,
  Button,
  Grid,
  GridItem,
  Heading,
  SimpleGrid,
  Text,
  Badge,
  HStack,
  VStack,
} from "@chakra-ui/react";
import { useNavigate } from "react-router-dom";
import { useMyContext } from "../../hooks/useMyContext";
import { useFrans } from "../../hooks/useFrans";
import { useGuards } from "../../hooks/useGuards";
import { LayoutDashboard, Users, Shield, Building2, Cpu, Home } from "lucide-react";

function StatCard({ label, value, helper }) {
  return (
    <Box
      bg="white"
      border="1px solid"
      borderColor="gray.200"
      borderRadius="2xl"
      p="4"
      shadow="sm"
    >
      <Text fontSize="sm" color="gray.500" mb="1">
        {label}
      </Text>
      <Heading size="md">{value}</Heading>
      {helper ? (
        <Text fontSize="xs" color="gray.500" mt="2">
          {helper}
        </Text>
      ) : null}
    </Box>
  );
}

function ActionCard({ icon: Icon, title, description, onClick }) {
  return (
    <Box
      bg="white"
      border="1px solid"
      borderColor="gray.200"
      borderRadius="2xl"
      p="5"
      shadow="sm"
      transition="all 0.2s ease"
      _hover={{
        transform: "translateY(-3px)",
        shadow: "md",
        borderColor: "blue.200",
      }}
      cursor="pointer"
      onClick={onClick}
    >
      <Box
        w="44px"
        h="44px"
        borderRadius="xl"
        bg="blue.50"
        color="blue.700"
        display="flex"
        alignItems="center"
        justifyContent="center"
        mb="4"
      >
        <Icon size={20} />
      </Box>

      <Text fontWeight="semibold" color="gray.900" mb="1">
        {title}
      </Text>

      <Text fontSize="sm" color="gray.600">
        {description}
      </Text>
    </Box>
  );
}

export default function AdminHome() {
  const navigate = useNavigate();
  const { data } = useMyContext();
  const { data: frans = [], isLoading: fransLoading } = useFrans();
  const { data: guards = [], isLoading: guardsLoading } = useGuards("");

  const roles = data?.roles ?? new Set();
  const isSuperAdmin = !!data?.isSuperAdmin;
  const isAdmin = roles.has("admin") || isSuperAdmin;
  const isResident = roles.has("resident");

  const franId = isSuperAdmin ? data?.selectedFranId : data?.currentFranId;
  const scopeCotoId = isSuperAdmin ? data?.selectedCotoId : data?.currentScopeCotoId;

  const fran = frans.find((f) => f.id === franId);

  const activeGuards = guards.filter((g) => g.is_active).length;
  const blockedGuards = guards.filter((g) => !g.is_active).length;

  const roleLabel = isSuperAdmin ? "Superadmin" : isAdmin ? "Administrador" : "Usuario";

  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? "Buenos días" : hour < 19 ? "Buenas tardes" : "Buenas noches";

  const userName = data?.profile?.full_name || data?.user?.email || "administrador";

  return (
    <Box>
      <Box mb="6">
        <Heading size="lg" mb="1">
          {greeting}, {userName}
        </Heading>

        <HStack mt="2" wrap="wrap">
          <Badge colorPalette="blue" variant="subtle">
            {roleLabel}
          </Badge>
          {isResident ? (
            <Badge colorPalette="purple" variant="subtle">
              También residente
            </Badge>
          ) : null}
        </HStack>

        <Text color="gray.600" mt="3">
          {isSuperAdmin
            ? "Panel general del sistema de control de acceso."
            : "Panel administrativo de tu fraccionamiento."}
        </Text>
      </Box>

      <Grid templateColumns={{ base: "1fr", xl: "2fr 1fr" }} gap="4" mb="6">
        <GridItem>
          <Box
            bg="white"
            border="1px solid"
            borderColor="gray.200"
            borderRadius="2xl"
            p="5"
            shadow="sm"
          >
            <Text fontSize="sm" color="gray.500" mb="2">
              Fraccionamiento activo
            </Text>

            <Heading size="md" mb="2">
              {fransLoading ? "Cargando..." : fran?.name ?? "No seleccionado"}
            </Heading>

            <VStack align="start" gap="1" mt="3">
              <Text fontSize="sm" color="gray.600">
                ID: {franId ?? "—"}
              </Text>

              <Text fontSize="sm" color="gray.600">
                Coto actual: {scopeCotoId ?? "Sin coto"}
              </Text>

              <Text fontSize="sm" color="gray.600">
                Rol actual: {roleLabel}
              </Text>
            </VStack>

            {isAdmin && isResident ? (
              <Button
                mt="4"
                colorPalette="purple"
                variant="outline"
                onClick={() => navigate("/app/resident")}
              >
                <Home size={16} style={{ marginRight: 8 }} />
                Ir a mi vista de residente
              </Button>
            ) : null}
          </Box>
        </GridItem>

        <GridItem>
          <Box
            bg="white"
            border="1px solid"
            borderColor="gray.200"
            borderRadius="2xl"
            p="5"
            shadow="sm"
            h="100%"
          >
            <Text fontSize="sm" color="gray.500" mb="2">
              Estado del panel
            </Text>

            <Text color="gray.700">
              {isSuperAdmin
                ? "Tienes acceso global a fraccionamientos, guardias y dispositivos."
                : "Tienes acceso administrativo limitado a tu fraccionamiento y, cuando aplique, a tu coto."}
            </Text>
          </Box>
        </GridItem>
      </Grid>

      <Box mb="6">
        <Heading size="md" mb="4">
          Accesos rápidos
        </Heading>

        <SimpleGrid columns={{ base: 1, md: 2, xl: 4 }} gap="4">
          <ActionCard
            icon={LayoutDashboard}
            title="Dashboard"
            description="Resumen general del contexto administrativo."
            onClick={() => navigate("/app/admin")}
          />
          <ActionCard
            icon={Users}
            title="Usuarios"
            description="Gestiona residentes y altas del sistema."
            onClick={() => navigate("/app/admin/users")}
          />
          {isSuperAdmin ? (
            <>
              <ActionCard
                icon={Shield}
                title="Guardias"
                description="Administra personal de acceso."
                onClick={() => navigate("/app/admin/guards")}
              />
              <ActionCard
                icon={Building2}
                title="Fraccionamientos"
                description="Gestiona fraccionamientos y cotos."
                onClick={() => navigate("/app/admin/fran")}
              />
            </>
          ) : (
            <ActionCard
              icon={Home}
              title="Mi vista residente"
              description="Cambia a la operación del residente."
              onClick={() => navigate("/app/resident")}
            />
          )}
          {isSuperAdmin ? (
            <ActionCard
              icon={Cpu}
              title="Dispositivos"
              description="Consulta y administra equipos autorizados."
              onClick={() => navigate("/app/admin/devices")}
            />
          ) : null}
        </SimpleGrid>
      </Box>

      {isSuperAdmin ? (
        <SimpleGrid columns={{ base: 1, md: 2, xl: 4 }} gap="4">
          <StatCard
            label="Fraccionamientos disponibles"
            value={fransLoading ? "..." : frans.length}
            helper="Listado cargado desde catálogo de fraccionamientos."
          />
          <StatCard
            label="Guardias totales"
            value={guardsLoading ? "..." : guards.length}
            helper="Usuarios con rol guard registrados en el sistema."
          />
          <StatCard
            label="Guardias activos"
            value={guardsLoading ? "..." : activeGuards}
            helper="Disponibles para iniciar sesión."
          />
          <StatCard
            label="Guardias bloqueados"
            value={guardsLoading ? "..." : blockedGuards}
            helper="Sin acceso al sistema."
          />
        </SimpleGrid>
      ) : (
        <SimpleGrid columns={{ base: 1, md: 2 }} gap="4">
          <StatCard
            label="Mi fraccionamiento"
            value={fransLoading ? "..." : fran?.name ?? "—"}
            helper="Contexto actual de trabajo del administrador."
          />
          <StatCard
            label="Mi alcance"
            value={scopeCotoId ? "Fracc + Coto" : "Fracc"}
            helper={
              scopeCotoId
                ? "Tus acciones se limitan a tu coto dentro del fraccionamiento."
                : "Tus acciones se limitan al fraccionamiento completo."
            }
          />
        </SimpleGrid>
      )}
    </Box>
  );
}
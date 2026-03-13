import {
  Badge,
  Box,
  Button,
  Flex,
  Grid,
  GridItem,
  Heading,
  HStack,
  SimpleGrid,
  Text,
  VStack,
} from "@chakra-ui/react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Building2,
  Clock3,
  Home,
  MapPin,
  Plus,
  ShieldCheck,
  Ticket,
  UserRound,
} from "lucide-react";

import { useMyContext } from "../../hooks/useMyContext";
import { useFrans } from "../../hooks/useFrans";
import { useResidentInvites } from "../../hooks/useResidentInvites";
import { useCotos } from "../../hooks/useCotos";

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

function ActionCard({ icon: Icon, title, description, onClick, color = "blue" }) {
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
        borderColor: `${color}.200`,
      }}
      cursor="pointer"
      onClick={onClick}
      h="100%"
    >
      <Box
        w="46px"
        h="46px"
        borderRadius="xl"
        bg={`${color}.50`}
        color={`${color}.700`}
        display="flex"
        alignItems="center"
        justifyContent="center"
        mb="4"
      >
        {Icon ? <Icon size={20} /> : null}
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

function InfoRow({ icon: Icon, label, value }) {
  return (
    <HStack align="start" gap="3">
      <Box
        w="34px"
        h="34px"
        borderRadius="lg"
        bg="gray.50"
        color="gray.700"
        display="flex"
        alignItems="center"
        justifyContent="center"
        flexShrink={0}
      >
        {Icon ? <Icon size={16} /> : null}
      </Box>

      <Box>
        <Text fontSize="xs" color="gray.500" textTransform="uppercase" letterSpacing="wide">
          {label}
        </Text>
        <Text fontSize="sm" color="gray.800" fontWeight="medium">
          {value}
        </Text>
      </Box>
    </HStack>
  );
}

function RecentInviteCard({ invite, onOpenAll }) {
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
        </HStack>

        <HStack color="gray.900">
          <UserRound size={15} />
          <Text fontWeight="semibold" fontSize="sm">
            {invite.guest_name || "Sin nombre especificado"}
          </Text>
        </HStack>

        <VStack align="start" gap="1">
          <HStack color="gray.600">
            <Clock3 size={14} />
            <Text fontSize="xs">Creada: {formatDate(invite.created_at)}</Text>
          </HStack>

          <Text fontSize="xs" color="gray.600">
            Vigente hasta: {formatDate(invite.valid_until)}
          </Text>
        </VStack>

        {invite.note ? (
          <Text fontSize="xs" color="gray.600">
            {invite.note}
          </Text>
        ) : null}

        <Button mt="auto" size="sm" variant="outline" onClick={onOpenAll}>
          <Ticket size={14} style={{ marginRight: 6 }} />
          Ver en invitaciones
        </Button>
      </VStack>
    </Box>
  );
}

export default function ResidentDashboard() {
  const navigate = useNavigate();
  const { data } = useMyContext();
  const { data: frans = [], isLoading: fransLoading } = useFrans();

  const roles = data?.roles ?? new Set();
  const isAdmin = roles.has("admin") || roles.has("superadmin");

  const profileName =
    data?.profile?.full_name || data?.user?.email || "Residente";

  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? "Buenos días" : hour < 19 ? "Buenas tardes" : "Buenas noches";
  const emoji = hour < 12 ? "☀️" : hour < 19 ? "🌤️" : "🌙";

  const homes = Array.isArray(data?.homes) ? data.homes : [];
  const firstHomeItem = homes?.[0] ?? null;
  const firstHome = firstHomeItem?.homes ?? null;
  const homeId = firstHomeItem?.home_id ?? null;

  const fran = frans.find((f) => f.id === firstHome?.fran_id);
  const { data: cotos = [] } = useCotos(firstHome?.fran_id || null);
  const coto = cotos.find((c) => c.id === firstHome?.coto_id);

  const homeLabel = firstHome?.street
    ? `${firstHome.street} #${firstHome.code ?? "—"}`
    : "Sin domicilio registrado";

  const hasHome = !!homeId;

  const { data: residentInvites = [], isLoading: invitesLoading } = useResidentInvites(
    homeId,
    null
  );

  const latestInvites = residentInvites.slice(0, 3);

  return (
    <Box>
      <Box mb="6">
        <Heading size="lg" mb="1">
          {emoji} {greeting}, {profileName}
        </Heading>

        <Text color="gray.600">
          {isAdmin
            ? "Aquí puedes operar como residente y volver al panel administrativo cuando lo necesites."
            : "Aquí puedes gestionar tus invitaciones y consultar la información principal de tu vivienda."}
        </Text>
      </Box>

      <Grid templateColumns={{ base: "1fr", xl: "1.7fr 1fr" }} gap="5" mb="6">
        <GridItem>
          <Box
            bg="white"
            border="1px solid"
            borderColor="gray.200"
            borderRadius="2xl"
            p={{ base: "5", md: "6" }}
            shadow="sm"
            h="100%"
          >
            <Flex
              justify="space-between"
              align={{ base: "start", md: "center" }}
              direction={{ base: "column", md: "row" }}
              gap="4"
              mb="5"
            >
              <Box>
                <Text fontSize="sm" color="gray.500" mb="2">
                  Mi vivienda
                </Text>

                <Heading size="md" color="gray.900">
                  {homeLabel}
                </Heading>
              </Box>

              <Badge
                colorPalette={hasHome ? "green" : "orange"}
                variant="subtle"
                px="3"
                py="1"
                borderRadius="full"
              >
                {hasHome ? "Vivienda asignada" : "Pendiente de asignación"}
              </Badge>
            </Flex>

            <SimpleGrid columns={{ base: 1, md: 2 }} gap="4">
              <InfoRow
                icon={Building2}
                label="Fraccionamiento"
                value={fransLoading ? "Cargando..." : fran?.name ?? "No disponible"}
              />

              <InfoRow
                icon={ShieldCheck}
                label="Coto"
                value={coto?.name ?? "Sin coto"}
              />

              <InfoRow
                icon={MapPin}
                label="Dirección"
                value={homeLabel}
              />
            </SimpleGrid>

            {isAdmin ? (
              <Button
                mt="6"
                variant="outline"
                onClick={() => navigate("/app/admin")}
              >
                <ArrowLeft size={16} style={{ marginRight: 8 }} />
                Volver al panel admin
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
            p={{ base: "5", md: "6" }}
            shadow="sm"
            h="100%"
          >
            <Text fontSize="sm" color="gray.500" mb="2">
              Estado del perfil
            </Text>

            <Heading size="sm" color="gray.900" mb="4">
              Resumen rápido
            </Heading>

            <VStack align="stretch" gap="3">
              <Box
                p="3"
                borderRadius="xl"
                bg="gray.50"
                border="1px solid"
                borderColor="gray.200"
              >
                <Text fontSize="xs" color="gray.500" mb="1">
                  Perfil
                </Text>
                <Text fontSize="sm" fontWeight="medium" color="gray.800">
                  Residente activo
                </Text>
              </Box>

              <Box
                p="3"
                borderRadius="xl"
                bg="gray.50"
                border="1px solid"
                borderColor="gray.200"
              >
                <Text fontSize="xs" color="gray.500" mb="1">
                  Acceso
                </Text>
                <Text fontSize="sm" fontWeight="medium" color="gray.800">
                  {hasHome ? "Listo para generar invitaciones" : "Pendiente de vinculación"}
                </Text>
              </Box>

              <Box
                p="3"
                borderRadius="xl"
                bg="blue.50"
                border="1px solid"
                borderColor="blue.100"
              >
                <Text fontSize="xs" color="blue.700" mb="1">
                  Módulo activo
                </Text>
                <Text fontSize="sm" fontWeight="medium" color="blue.900">
                  Invitaciones con QR y PIN manual.
                </Text>
              </Box>
            </VStack>
          </Box>
        </GridItem>
      </Grid>

      <Box mb="4">
        <Heading size="md" mb="4">
          Acciones rápidas
        </Heading>

        <SimpleGrid columns={{ base: 1, md: 2 }} gap="4">
          <ActionCard
            icon={Plus}
            title="Nueva invitación"
            description="Crea accesos para visitantes, servicio o delivery."
            onClick={() => navigate("/app/resident/invites")}
            color="blue"
          />

          <ActionCard
            icon={Ticket}
            title="Ver todas mis invitaciones"
            description="Consulta todas tus invitaciones y sus estados."
            onClick={() => navigate("/app/resident/invites")}
            color="purple"
          />
        </SimpleGrid>
      </Box>

      <Grid templateColumns={{ base: "1fr", xl: "1.4fr 1fr" }} gap="5">
        <GridItem>
          <Box
            bg="white"
            border="1px solid"
            borderColor="gray.200"
            borderRadius="2xl"
            p="5"
            shadow="sm"
          >
            <Flex
              justify="space-between"
              align={{ base: "start", md: "center" }}
              direction={{ base: "column", md: "row" }}
              gap="3"
              mb="4"
            >
              <Box>
                <Heading size="sm" mb="1">
                  Últimas invitaciones
                </Heading>
                <Text fontSize="sm" color="gray.600">
                  Se muestran las 3 invitaciones más recientes, sin importar su estado.
                </Text>
              </Box>

              <Button
                size="sm"
                variant="outline"
                onClick={() => navigate("/app/resident/invites")}
              >
                Ver todas
              </Button>
            </Flex>

            {invitesLoading ? (
              <Text fontSize="sm" color="gray.600">
                Cargando invitaciones...
              </Text>
            ) : latestInvites.length === 0 ? (
              <Box
                p="6"
                borderRadius="xl"
                bg="gray.50"
                border="1px dashed"
                borderColor="gray.300"
                textAlign="center"
              >
                <Text fontWeight="semibold" color="gray.800" mb="2">
                  Aún no tienes invitaciones
                </Text>
                <Text fontSize="sm" color="gray.600" mb="4">
                  Crea tu primera invitación para empezar a compartir accesos.
                </Text>
                <Button
                  colorPalette="blue"
                  onClick={() => navigate("/app/resident/invites")}
                >
                  <Plus size={16} style={{ marginRight: 8 }} />
                  Crear invitación
                </Button>
              </Box>
            ) : (
              <SimpleGrid columns={{ base: 1, md: 2, xl: 3 }} gap="4">
                {latestInvites.map((invite) => (
                  <RecentInviteCard
                    key={invite.invite_id}
                    invite={invite}
                    onOpenAll={() => navigate("/app/resident/invites")}
                  />
                ))}
              </SimpleGrid>
            )}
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
          >
            <Heading size="sm" mb="3">
              Estado actual
            </Heading>

            <Text fontSize="sm" color="gray.600" mb="3">
              Esta vista ya está orientada al flujo real del residente y evita mostrar enlaces innecesarios.
            </Text>

            <Badge colorPalette={hasHome ? "green" : "orange"} variant="subtle">
              {hasHome ? "Con contexto de vivienda" : "Sin contexto de vivienda"}
            </Badge>

            <VStack align="stretch" gap="2" mt="4">
              <Text fontSize="sm" color="gray.600">
                • Vista simplificada para residente
              </Text>
              <Text fontSize="sm" color="gray.600">
                • Acceso rápido a invitaciones
              </Text>
              <Text fontSize="sm" color="gray.600">
                • Resumen de actividad reciente
              </Text>
            </VStack>
          </Box>
        </GridItem>
      </Grid>
    </Box>
  );
}
import { useMemo, useState } from "react";
import {
  Badge,
  Box,
  Button,
  Container,
  Grid,
  GridItem,
  Heading,
  HStack,
  Input,
  SimpleGrid,
  Text,
  VStack,
} from "@chakra-ui/react";
import {
  Users,
  Plus,
  Search,
  Pencil,
  ShieldCheck,
  ShieldX,
  Mail,
  Home,
  MapPin,
} from "lucide-react";

import { useMyContext } from "../../hooks/useMyContext";
import { useResidents } from "../../hooks/useResidents";
import CreateUserModal from "../../components/admin/CreateUserModal";

function InlineAlert({ status = "info", children }) {
  const styles =
    status === "success"
      ? { bg: "green.50", borderColor: "green.200", color: "green.900" }
      : status === "error"
      ? { bg: "red.50", borderColor: "red.200", color: "red.900" }
      : { bg: "gray.50", borderColor: "gray.200", color: "gray.900" };

  return (
    <Box p="3" borderRadius="xl" borderWidth="1px" {...styles}>
      <Text fontSize="sm">{children}</Text>
    </Box>
  );
}

function SectionCard({ icon: Icon, title, description, action, children, h = "auto" }) {
  return (
    <Box
      bg="white"
      border="1px solid"
      borderColor="gray.200"
      borderRadius="2xl"
      p="5"
      shadow="sm"
      h={h}
    >
      <HStack mb="4" justify="space-between" align="start" wrap="wrap">
        <HStack align="start" gap="3">
          <Box
            w="42px"
            h="42px"
            borderRadius="xl"
            bg="blue.50"
            color="blue.700"
            display="flex"
            alignItems="center"
            justifyContent="center"
            flexShrink={0}
          >
            {Icon ? <Icon size={18} /> : null}
          </Box>

          <Box>
            <Heading size="sm">{title}</Heading>
            {description ? (
              <Text fontSize="sm" color="gray.600" mt="1">
                {description}
              </Text>
            ) : null}
          </Box>
        </HStack>

        {action ? <Box>{action}</Box> : null}
      </HStack>

      {children}
    </Box>
  );
}

function normalizeSearch(value) {
  return String(value || "").toLowerCase().trim();
}

function matchesResident(r, term) {
  if (!term) return true;

  const fullName = normalizeSearch(r.full_name);
  const email = normalizeSearch(r.email);
  const street = normalizeSearch(r.street);
  const homeCode = normalizeSearch(r.home_code);
  const roles = normalizeSearch((r.roles || []).join(" "));

  return (
    fullName.includes(term) ||
    email.includes(term) ||
    street.includes(term) ||
    homeCode.includes(term) ||
    roles.includes(term)
  );
}

function RoleBadges({ resident }) {
  const roles = Array.isArray(resident?.roles) ? resident.roles : [];

  if (roles.length === 0) return null;

  return (
    <HStack wrap="wrap">
      {roles.map((role) => (
        <Badge
          key={role}
          colorPalette={role === "admin" ? "purple" : "blue"}
          variant="subtle"
        >
          {role}
        </Badge>
      ))}
    </HStack>
  );
}

function ResidentMiniCard({ resident, onToggle, onEdit, isPending }) {
  return (
    <Box
      bg="white"
      border="1px solid"
      borderColor="gray.200"
      borderRadius="2xl"
      p="4"
      shadow="sm"
    >
      <VStack align="stretch" gap="4">
        <HStack justify="space-between" align="start" gap="3" wrap="wrap">
          <Box flex="1" minW="220px">
            <HStack mb="2" wrap="wrap">
              <Text fontWeight="semibold" color="gray.900">
                {resident.full_name || resident.email || resident.user_id}
              </Text>

              <Badge
                colorPalette={resident.is_active ? "green" : "red"}
                variant="subtle"
              >
                {resident.is_active ? "Activo" : "Bloqueado"}
              </Badge>
            </HStack>

            <HStack gap="2" color="gray.600" mb="2" align="center">
              <Mail size={14} />
              <Text fontSize="sm">{resident.email || "Sin correo"}</Text>
            </HStack>

            <RoleBadges resident={resident} />
          </Box>
        </HStack>

        <SimpleGrid columns={{ base: 1, md: 2 }} gap="3">
          <Box>
            <Text fontSize="xs" color="gray.500" textTransform="uppercase">
              Calle
            </Text>
            <HStack mt="1" align="center">
              <MapPin size={14} />
              <Text fontSize="sm" color="gray.800" fontWeight="medium">
                {resident.street || "Sin calle"}
              </Text>
            </HStack>
          </Box>

          <Box>
            <Text fontSize="xs" color="gray.500" textTransform="uppercase">
              Número / Casa
            </Text>
            <HStack mt="1" align="center">
              <Home size={14} />
              <Text fontSize="sm" color="gray.800" fontWeight="medium">
                {resident.home_code || "—"}
              </Text>
            </HStack>
          </Box>
        </SimpleGrid>

        <HStack justify="flex-end" wrap="wrap">
          <Button size="sm" variant="outline" onClick={() => onEdit?.(resident)}>
            <Pencil size={14} style={{ marginRight: 8 }} />
            Editar
          </Button>

          <Button
            size="sm"
            variant={resident.is_active ? "outline" : "solid"}
            colorPalette={resident.is_active ? "red" : "green"}
            onClick={() => onToggle(resident)}
            loading={isPending}
          >
            {resident.is_active ? (
              <>
                <ShieldX size={14} style={{ marginRight: 8 }} />
                Bloquear
              </>
            ) : (
              <>
                <ShieldCheck size={14} style={{ marginRight: 8 }} />
                Activar
              </>
            )}
          </Button>
        </HStack>
      </VStack>
    </Box>
  );
}

export default function ResidentsPage() {
  const { data: ctx } = useMyContext();
  const [open, setOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [search, setSearch] = useState("");

  const isSuperAdmin = !!ctx?.isSuperAdmin;
  const selectedFranId = ctx?.selectedFranId ?? null;

  const { data, isLoading, error, setActive, refetch } = useResidents(selectedFranId);

  const residents = data || [];

  const filteredResidents = useMemo(() => {
    const term = normalizeSearch(search);
    return residents.filter((r) => matchesResident(r, term));
  }, [residents, search]);

  const activeCount = residents.filter((r) => r.is_active).length;
  const blockedCount = residents.filter((r) => !r.is_active).length;

  const onToggle = (r) => {
    setActive.mutate(
      { userId: r.user_id, isActive: !r.is_active },
      {
        onSuccess: () => refetch(),
      }
    );
  };

  const onEdit = (resident) => {
    setEditingUser(resident);
    setOpen(true);
  };

  if (isSuperAdmin && !selectedFranId) {
    return (
      <Container maxW="6xl" py="8">
        <VStack align="stretch" gap="6">
          <Box>
            <Heading size="lg">Usuarios</Heading>
            <Text fontSize="sm" color="gray.600" mt="1">
              Administra residentes y usuarios del fraccionamiento seleccionado.
            </Text>
          </Box>

          <SectionCard
            icon={Users}
            title="Contexto requerido"
            description="Como superadmin, primero debes seleccionar un fraccionamiento."
            action={
              <Button colorPalette="blue" isDisabled>
                <Plus size={16} style={{ marginRight: 8 }} />
                Crear usuario
              </Button>
            }
          >
            <InlineAlert>
              Como superadmin necesitas elegir un fraccionamiento en la barra superior para administrar residentes.
            </InlineAlert>
          </SectionCard>
        </VStack>
      </Container>
    );
  }

  return (
    <Container maxW="6xl" py="8">
      <VStack align="stretch" gap="6">
        <Box>
          <Heading size="lg">Usuarios</Heading>
          <Text fontSize="sm" color="gray.600" mt="1">
            Consulta, busca y administra residentes del contexto actual.
          </Text>
        </Box>

        <Grid templateColumns={{ base: "1fr", xl: "1.2fr 1fr" }} gap="6">
          <GridItem>
            <SectionCard
              icon={Users}
              title="Listado de usuarios"
              description="Busca por nombre, correo, calle, número o rol."
              action={
                <Button
                  colorPalette="blue"
                  onClick={() => {
                    setEditingUser(null);
                    setOpen(true);
                  }}
                >
                  <Plus size={16} style={{ marginRight: 8 }} />
                  Crear usuario
                </Button>
              }
            >
              <VStack align="stretch" gap="4">
                <Box>
                  <Text fontSize="sm" fontWeight="semibold" mb="2">
                    Buscar usuario
                  </Text>
                  <Input
                    placeholder="Ej. Juan, correo@dominio.com, Riviera, 32, admin..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </Box>

                <SimpleGrid columns={{ base: 1, md: 3 }} gap="3">
                  <Box
                    border="1px solid"
                    borderColor="gray.200"
                    borderRadius="2xl"
                    p="4"
                    bg="gray.50"
                  >
                    <Text fontSize="sm" color="gray.500" mb="1">
                      Total usuarios
                    </Text>
                    <Heading size="md">{isLoading ? "..." : residents.length}</Heading>
                  </Box>

                  <Box
                    border="1px solid"
                    borderColor="gray.200"
                    borderRadius="2xl"
                    p="4"
                    bg="gray.50"
                  >
                    <Text fontSize="sm" color="gray.500" mb="1">
                      Activos
                    </Text>
                    <Heading size="md">{isLoading ? "..." : activeCount}</Heading>
                  </Box>

                  <Box
                    border="1px solid"
                    borderColor="gray.200"
                    borderRadius="2xl"
                    p="4"
                    bg="gray.50"
                  >
                    <Text fontSize="sm" color="gray.500" mb="1">
                      Bloqueados
                    </Text>
                    <Heading size="md">{isLoading ? "..." : blockedCount}</Heading>
                  </Box>
                </SimpleGrid>
              </VStack>
            </SectionCard>
          </GridItem>

          <GridItem>
            <SectionCard
              icon={Search}
              title="Ayuda de búsqueda"
              description="Puedes localizar usuarios escribiendo parte de sus datos."
              h="100%"
            >
              <VStack align="stretch" gap="2">
                <Text fontSize="sm" color="gray.600">• Nombre completo</Text>
                <Text fontSize="sm" color="gray.600">• Correo electrónico</Text>
                <Text fontSize="sm" color="gray.600">• Calle</Text>
                <Text fontSize="sm" color="gray.600">• Número o código de vivienda</Text>
                <Text fontSize="sm" color="gray.600">• Rol</Text>
              </VStack>
            </SectionCard>
          </GridItem>
        </Grid>

        <CreateUserModal
          isOpen={open}
          onClose={() => {
            setOpen(false);
            setEditingUser(null);
          }}
          initialData={editingUser}
          onCreated={() => {
            refetch();
            setEditingUser(null);
          }}
        />

        {isLoading ? (
          <InlineAlert>Cargando usuarios…</InlineAlert>
        ) : error ? (
          <InlineAlert status="error">{error.message}</InlineAlert>
        ) : filteredResidents.length === 0 ? (
          <InlineAlert>
            {search
              ? "No se encontraron usuarios con ese criterio de búsqueda."
              : "No hay usuarios todavía."}
          </InlineAlert>
        ) : (
          <Box>
            <HStack justify="space-between" mb="3" wrap="wrap">
              <Box>
                <Heading size="md">Usuarios registrados</Heading>
                <Text fontSize="sm" color="gray.600" mt="1">
                  {filteredResidents.length} resultado
                  {filteredResidents.length === 1 ? "" : "s"} mostrado
                  {filteredResidents.length === 1 ? "" : "s"}.
                </Text>
              </Box>
            </HStack>

            <SimpleGrid columns={{ base: 1, md: 2, xl: 3 }} gap="4">
              {filteredResidents.map((r) => (
                <ResidentMiniCard
                  key={r.user_id}
                  resident={r}
                  onToggle={onToggle}
                  onEdit={onEdit}
                  isPending={setActive.isPending}
                />
              ))}
            </SimpleGrid>
          </Box>
        )}
      </VStack>
    </Container>
  );
}
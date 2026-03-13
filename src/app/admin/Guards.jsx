import { useMemo, useState } from "react";
import {
  Box,
  Button,
  Container,
  Flex,
  Heading,
  HStack,
  Input,
  Separator,
  Text,
  VStack,
} from "@chakra-ui/react";
import {
  Shield,
  Plus,
  Search,
  Pencil,
  UserCheck,
  ShieldX,
  Mail,
  Building2,
} from "lucide-react";

import { useMyContext } from "../../hooks/useMyContext";
import CreateUserModal from "../../components/admin/CreateUserModal";
import AssignGuardFranModal from "../../components/admin/AssignFranGuardModal";
import { useGuards } from "../../hooks/useGuards";
import { useBlockGuard } from "../../hooks/useBlockGuard";
import { useDebounce } from "../../hooks/useDebounce";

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

function StatusPill({ color = "gray", children }) {
  const map = {
    green: {
      bg: "green.50",
      borderColor: "green.200",
      color: "green.700",
    },
    red: {
      bg: "red.50",
      borderColor: "red.200",
      color: "red.700",
    },
    blue: {
      bg: "blue.50",
      borderColor: "blue.200",
      color: "blue.700",
    },
    orange: {
      bg: "orange.50",
      borderColor: "orange.200",
      color: "orange.700",
    },
    gray: {
      bg: "gray.50",
      borderColor: "gray.200",
      color: "gray.700",
    },
  };

  const s = map[color] || map.gray;

  return (
    <Box
      px="2.5"
      py="1"
      borderRadius="full"
      bg={s.bg}
      border="1px solid"
      borderColor={s.borderColor}
    >
      <Text fontSize="xs" fontWeight="semibold" color={s.color}>
        {children}
      </Text>
    </Box>
  );
}

function GuardRow({ guard, onEdit, onAssign, onToggleBlock, isToggling }) {
  const isAssigned = guard.assignment_status === "assigned";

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
        <Flex
          justify="space-between"
          align={{ base: "start", md: "start" }}
          direction={{ base: "column", md: "row" }}
          gap="4"
        >
          <Box flex="1" minW="240px">
            <Text fontWeight="semibold" color="gray.900">
              {guard.full_name || "Sin nombre"}
            </Text>

            <HStack gap="2" color="gray.600" mt="1" align="center">
              <Mail size={14} />
              <Text fontSize="sm">{guard.email || "Sin correo"}</Text>
            </HStack>

            <HStack mt="3" spacing="2" wrap="wrap">
              <StatusPill color={guard.is_active ? "green" : "red"}>
                {guard.is_active ? "Activo" : "Bloqueado"}
              </StatusPill>

              <StatusPill color={isAssigned ? "blue" : "orange"}>
                {guard.assignment_label || "Sin asignación"}
              </StatusPill>
            </HStack>

            <HStack mt="3" gap="2" align="start">
              <Building2 size={14} style={{ marginTop: 2 }} />
              <Text fontSize="xs" color="gray.500">
                {guard.current_fran_name
                  ? `Fraccionamiento actual: ${guard.current_fran_name}`
                  : "Este guardia todavía no tiene un fraccionamiento asignado."}
              </Text>
            </HStack>
          </Box>

          <VStack
            align="stretch"
            gap="2"
            minW={{ base: "full", md: "190px" }}
          >
            <Button size="sm" variant="outline" onClick={() => onEdit(guard)}>
              <Pencil size={14} style={{ marginRight: 8 }} />
              Editar
            </Button>

            <Button
              size="sm"
              colorPalette="blue"
              variant="outline"
              onClick={() => onAssign(guard)}
            >
              <UserCheck size={14} style={{ marginRight: 8 }} />
              {isAssigned ? "Reasignar" : "Asignar fracc."}
            </Button>

            {guard.is_active ? (
              <Button
                size="sm"
                colorPalette="red"
                onClick={() => onToggleBlock(guard)}
                loading={isToggling}
              >
                <ShieldX size={14} style={{ marginRight: 8 }} />
                Bloquear
              </Button>
            ) : null}
          </VStack>
        </Flex>
      </VStack>
    </Box>
  );
}

function GuardSection({
  title,
  description,
  guards,
  emptyTitle,
  emptyDescription,
  onEdit,
  onAssign,
  onToggleBlock,
  isToggling,
}) {
  return (
    <Box>
      <Box mb="3">
        <Heading size="md">{title}</Heading>
        <Text fontSize="sm" color="gray.600" mt="1">
          {description}
        </Text>
      </Box>

      {guards.length === 0 ? (
        <Box
          p="4"
          border="1px solid"
          borderColor="gray.200"
          borderRadius="2xl"
          bg="white"
          shadow="sm"
        >
          <Text fontWeight="semibold">{emptyTitle}</Text>
          <Text fontSize="sm" color="gray.600" mt="1">
            {emptyDescription}
          </Text>
        </Box>
      ) : (
        <VStack align="stretch" gap="3">
          {guards.map((guard) => (
            <GuardRow
              key={guard.user_id || guard.email}
              guard={guard}
              onEdit={onEdit}
              onAssign={onAssign}
              onToggleBlock={onToggleBlock}
              isToggling={isToggling}
            />
          ))}
        </VStack>
      )}
    </Box>
  );
}

export default function GuardsPage() {
  const { data: ctx } = useMyContext();
  const isSuperAdmin = !!ctx?.isSuperAdmin;

  const [open, setOpen] = useState(false);
  const [editingGuard, setEditingGuard] = useState(null);

  const [assignOpen, setAssignOpen] = useState(false);
  const [assigningGuard, setAssigningGuard] = useState(null);

  const [search, setSearch] = useState("");

  const debouncedSearch = useDebounce(search, 400);
  const trimmedSearch = debouncedSearch.trim();
  const canSearch = trimmedSearch.length === 0 || trimmedSearch.length >= 3;

  const { data: guards = [], isLoading, error, refetch } = useGuards(debouncedSearch);
  const blockGuard = useBlockGuard();

  const { assignedGuards, unassignedGuards } = useMemo(() => {
    const assigned = [];
    const unassigned = [];

    for (const guard of guards) {
      if (guard.assignment_status === "assigned") {
        assigned.push(guard);
      } else {
        unassigned.push(guard);
      }
    }

    return {
      assignedGuards: assigned,
      unassignedGuards: unassigned,
    };
  }, [guards]);

  const handleEdit = (guard) => {
    setEditingGuard(guard);
    setOpen(true);
  };

  const handleAssign = (guard) => {
    setAssigningGuard(guard);
    setAssignOpen(true);
  };

  const handleToggleBlock = async (guard) => {
    try {
      await blockGuard.mutateAsync({
        user_id: guard.user_id,
        block: true,
      });
      refetch();
    } catch {}
  };

  if (!isSuperAdmin) {
    return (
      <Container maxW="6xl" py="8">
        <InlineAlert status="error">
          Solo el superadmin puede administrar guardias.
        </InlineAlert>
      </Container>
    );
  }

  return (
    <Container maxW="6xl" py="8">
      <VStack align="stretch" gap="6">
        <Box>
          <Heading size="lg">Guardias</Heading>
          <Text fontSize="sm" color="gray.600" mt="1">
            Aquí podrás crear, buscar, editar, asignar y bloquear guardias.
          </Text>
        </Box>

        <SectionCard
          icon={Shield}
          title="Gestión de guardias"
          description="Busca por correo y administra guardias asignados o pendientes."
          action={
            <Button
              colorPalette="blue"
              onClick={() => {
                setEditingGuard(null);
                setOpen(true);
              }}
            >
              <Plus size={16} style={{ marginRight: 8 }} />
              Nuevo guardia
            </Button>
          }
        >
          <VStack align="stretch" gap="4">
            <Box>
              <Text fontSize="sm" fontWeight="semibold" mb="2">
                Buscar guardia
              </Text>
              <Input
                placeholder="Buscar por correo..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </Box>

            {search.trim().length > 0 && search.trim().length < 3 ? (
              <InlineAlert>
                Escribe al menos 3 letras para buscar.
              </InlineAlert>
            ) : null}
          </VStack>
        </SectionCard>

        <CreateUserModal
          isOpen={open}
          onClose={() => setOpen(false)}
          onCreated={() => {
            setOpen(false);
            setEditingGuard(null);
            refetch();
          }}
          mode="guard"
          initialData={editingGuard}
        />

        <AssignGuardFranModal
          isOpen={assignOpen}
          onClose={() => {
            setAssignOpen(false);
            setAssigningGuard(null);
          }}
          guard={assigningGuard}
          onAssigned={() => {
            setAssignOpen(false);
            setAssigningGuard(null);
            refetch();
          }}
        />

        {!canSearch ? null : isLoading ? (
          <InlineAlert>Cargando guardias…</InlineAlert>
        ) : null}

        {canSearch && error ? (
          <InlineAlert status="error">{error.message}</InlineAlert>
        ) : null}

        {!canSearch ? null : !isLoading && !error ? (
          <VStack align="stretch" gap="6">
            <GuardSection
              title={`Sin asignación (${unassignedGuards.length})`}
              description="Guardias creados que todavía no tienen fraccionamiento asignado."
              guards={unassignedGuards}
              emptyTitle="No hay guardias pendientes de asignación"
              emptyDescription="Todos los guardias creados ya tienen un fraccionamiento asignado."
              onEdit={handleEdit}
              onAssign={handleAssign}
              onToggleBlock={handleToggleBlock}
              isToggling={blockGuard.isPending}
            />

            <Separator />

            <GuardSection
              title={`Asignados (${assignedGuards.length})`}
              description="Guardias que actualmente ya tienen un fraccionamiento asignado."
              guards={assignedGuards}
              emptyTitle="No hay guardias asignados"
              emptyDescription="Asigna un fraccionamiento a un guardia para que aparezca aquí."
              onEdit={handleEdit}
              onAssign={handleAssign}
              onToggleBlock={handleToggleBlock}
              isToggling={blockGuard.isPending}
            />
          </VStack>
        ) : null}
      </VStack>
    </Container>
  );
}
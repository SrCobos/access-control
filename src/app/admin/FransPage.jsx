import { useMemo, useState } from "react";
import {
  Box,
  Button,
  Code,
  Container,
  Grid,
  GridItem,
  Heading,
  HStack,
  SimpleGrid,
  Text,
  VStack,
  Badge,
} from "@chakra-ui/react";
import {
  Building2,
  MapPin,
  Copy,
  Plus,
  Pencil,
  ChevronRight,
  Lock,
  LockOpen,
} from "lucide-react";

import { useFrans } from "../../hooks/useFrans";
import { useCotosManage } from "../../hooks/useCotosManage";
import { useMyContext } from "../../hooks/useMyContext";
import { useSetFranServiceBlock } from "../../hooks/useSetFranServiceBlock";
import { useSetCotoServiceBlock } from "../../hooks/useSetCotoServiceBlock";

import FranModal from "../../components/admin/FranModal";
import CotoModal from "../../components/admin/CotoModal";

/* ===================== helpers ===================== */

async function copyToClipboard(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

function InlineAlert({ status = "info", children }) {
  const styles =
    status === "success"
      ? { bg: "green.50", borderColor: "green.200", color: "green.900" }
      : status === "error"
      ? { bg: "red.50", borderColor: "red.200", color: "red.900" }
      : status === "warning"
      ? { bg: "orange.50", borderColor: "orange.200", color: "orange.900" }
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

function StatusBadge({ blocked }) {
  return blocked ? (
    <Badge colorPalette="red" variant="subtle">
      Bloqueado
    </Badge>
  ) : (
    <Badge colorPalette="green" variant="subtle">
      Activo
    </Badge>
  );
}

function FranRow({
  fran,
  isActive,
  onSelect,
  onEdit,
  onCopy,
  onToggleBlock,
  isBlocking,
}) {
  return (
    <Box
      bg={isActive ? "blue.50" : "white"}
      border="1px solid"
      borderColor={isActive ? "blue.200" : "gray.200"}
      borderRadius="2xl"
      p="4"
      shadow="sm"
      cursor="pointer"
      transition="all 0.2s ease"
      _hover={{
        borderColor: isActive ? "blue.300" : "gray.300",
      }}
      onClick={onSelect}
    >
      <HStack justify="space-between" align="start" gap="4" wrap="wrap">
        <Box flex="1" minW="260px">
          <HStack mb="2" wrap="wrap">
            <Text fontWeight="semibold" color="gray.900">
              {fran.name}
            </Text>

            {isActive ? (
              <Badge colorPalette="blue" variant="subtle">
                Seleccionado
              </Badge>
            ) : null}

            <StatusBadge blocked={!!fran.service_blocked} />
          </HStack>

          <HStack align="start" gap="2" mb="3">
            <MapPin size={14} />
            <Text fontSize="sm" color="gray.600">
              {fran.address || "Sin dirección registrada"}
            </Text>
          </HStack>

          <HStack wrap="wrap" mb="2">
            <Code fontSize="xs">{fran.id}</Code>
          </HStack>

          {fran.service_blocked ? (
            <Text fontSize="xs" color="red.700">
              El residente no podrá generar códigos y el guardia no podrá validar accesos.
            </Text>
          ) : null}
        </Box>

        <VStack align="stretch" gap="2" minW={{ base: "full", md: "180px" }}>
          <Button
            size="sm"
            variant="outline"
            onClick={(e) => {
              e.stopPropagation();
              onEdit();
            }}
          >
            <Pencil size={14} style={{ marginRight: 8 }} />
            Editar
          </Button>

          <Button
            size="sm"
            variant="outline"
            colorPalette={fran.service_blocked ? "green" : "red"}
            onClick={(e) => {
              e.stopPropagation();
              onToggleBlock();
            }}
            loading={isBlocking}
          >
            {fran.service_blocked ? (
              <LockOpen size={14} style={{ marginRight: 8 }} />
            ) : (
              <Lock size={14} style={{ marginRight: 8 }} />
            )}
            {fran.service_blocked ? "Desbloquear" : "Bloquear"}
          </Button>

          <Button
            size="sm"
            variant="outline"
            onClick={async (e) => {
              e.stopPropagation();
              await onCopy();
            }}
          >
            <Copy size={14} style={{ marginRight: 8 }} />
            Copiar ID
          </Button>
        </VStack>
      </HStack>
    </Box>
  );
}

function CotoRow({ coto, onEdit, onCopy, onToggleBlock, isBlocking }) {
  return (
    <Box
      bg="white"
      border="1px solid"
      borderColor="gray.200"
      borderRadius="2xl"
      p="4"
      shadow="sm"
    >
      <HStack justify="space-between" align="start" gap="4" wrap="wrap">
        <Box flex="1" minW="260px">
          <HStack mb="2" wrap="wrap">
            <Text fontWeight="semibold" color="gray.900">
              {coto.name}
            </Text>

            <Badge colorPalette="purple" variant="subtle">
              Coto
            </Badge>

            <StatusBadge blocked={!!coto.service_blocked} />
          </HStack>

          <Text fontSize="sm" color="gray.600" mb="3">
            {coto.notes || "Sin notas registradas"}
          </Text>

          <Code fontSize="xs">{coto.id}</Code>

          {coto.service_blocked ? (
            <Text fontSize="xs" color="red.700" mt="2">
              Los residentes de este coto no podrán generar códigos y el guardia no podrá validar accesos.
            </Text>
          ) : null}
        </Box>

        <VStack align="stretch" gap="2" minW={{ base: "full", md: "180px" }}>
          <Button size="sm" variant="outline" onClick={onEdit}>
            <Pencil size={14} style={{ marginRight: 8 }} />
            Editar
          </Button>

          <Button
            size="sm"
            variant="outline"
            colorPalette={coto.service_blocked ? "green" : "red"}
            onClick={onToggleBlock}
            loading={isBlocking}
          >
            {coto.service_blocked ? (
              <LockOpen size={14} style={{ marginRight: 8 }} />
            ) : (
              <Lock size={14} style={{ marginRight: 8 }} />
            )}
            {coto.service_blocked ? "Desbloquear" : "Bloquear"}
          </Button>

          <Button size="sm" variant="outline" onClick={onCopy}>
            <Copy size={14} style={{ marginRight: 8 }} />
            Copiar ID
          </Button>
        </VStack>
      </HStack>
    </Box>
  );
}

/* ===================== Page ===================== */

export default function FransPage() {
  const { data: ctx } = useMyContext();
  const isSuperadmin = ctx?.primaryRole === "superadmin";

  const {
    data: frans = [],
    isLoading: fransLoading,
    error: fransError,
  } = useFrans();

  const [selectedFranId, setSelectedFranId] = useState(null);

  const selectedFran = useMemo(
    () => frans.find((f) => f.id === selectedFranId) || null,
    [frans, selectedFranId]
  );

  const {
    data: cotos = [],
    isLoading: cotosLoading,
    error: cotosError,
    refetch: refetchCotos,
  } = useCotosManage(selectedFranId);

  const setFranBlock = useSetFranServiceBlock();
  const setCotoBlock = useSetCotoServiceBlock();

  const [openFran, setOpenFran] = useState(false);
  const [editFran, setEditFran] = useState(null);

  const [openCoto, setOpenCoto] = useState(false);
  const [editCoto, setEditCoto] = useState(null);

  const [copiedMsg, setCopiedMsg] = useState(null);
  const [actionMsg, setActionMsg] = useState(null);

  function showCopied(msg) {
    setCopiedMsg(msg);
    setTimeout(() => setCopiedMsg(null), 1500);
  }

  function showAction(msg) {
    setActionMsg(msg);
    setTimeout(() => setActionMsg(null), 2000);
  }

  async function handleToggleFranBlock(fran) {
    try {
      const nextBlocked = !fran.service_blocked;

      await setFranBlock.mutateAsync({
        franId: fran.id,
        blocked: nextBlocked,
        reason: nextBlocked ? "service_blocked" : null,
      });

      showAction(
        nextBlocked
          ? `Fraccionamiento "${fran.name}" bloqueado correctamente.`
          : `Fraccionamiento "${fran.name}" desbloqueado correctamente.`
      );
    } catch (err) {
      showAction(
        err?.message || "No fue posible actualizar el bloqueo del fraccionamiento."
      );
    }
  }

  async function handleToggleCotoBlock(coto) {
    try {
      const nextBlocked = !coto.service_blocked;

      await setCotoBlock.mutateAsync({
        cotoId: coto.id,
        franId: selectedFranId,
        blocked: nextBlocked,
        reason: nextBlocked ? "service_blocked" : null,
      });

      showAction(
        nextBlocked
          ? `Coto "${coto.name}" bloqueado correctamente.`
          : `Coto "${coto.name}" desbloqueado correctamente.`
      );

      refetchCotos();
    } catch (err) {
      showAction(err?.message || "No fue posible actualizar el bloqueo del coto.");
    }
  }

  if (!isSuperadmin) {
    return (
      <Container maxW="6xl" py="8">
        <InlineAlert status="error">
          Solo superadmin puede administrar fraccionamientos.
        </InlineAlert>
      </Container>
    );
  }

  return (
    <Container maxW="6xl" py="8">
      <VStack align="stretch" gap="6">
        <Box>
          <Heading size="lg">Fraccionamientos</Heading>
          <Text fontSize="sm" color="gray.600" mt="1">
            Gestiona fraccionamientos y los cotos asociados dentro del sistema.
          </Text>
        </Box>

        {copiedMsg ? <InlineAlert status="success">{copiedMsg}</InlineAlert> : null}
        {actionMsg ? <InlineAlert status="success">{actionMsg}</InlineAlert> : null}
        {fransError ? <InlineAlert status="error">{fransError.message}</InlineAlert> : null}
        {cotosError ? <InlineAlert status="error">{cotosError.message}</InlineAlert> : null}

        <Grid templateColumns={{ base: "1fr", xl: "1.1fr 1fr" }} gap="6">
          <GridItem>
            <SectionCard
              icon={Building2}
              title="Listado de fraccionamientos"
              description="Selecciona un fraccionamiento para consultar o administrar sus cotos."
              action={
                <Button
                  colorPalette="blue"
                  onClick={() => {
                    setEditFran(null);
                    setOpenFran(true);
                  }}
                >
                  <Plus size={16} style={{ marginRight: 8 }} />
                  Nuevo
                </Button>
              }
            >
              {fransLoading ? (
                <InlineAlert>Cargando fraccionamientos…</InlineAlert>
              ) : frans.length === 0 ? (
                <InlineAlert>No hay fraccionamientos registrados.</InlineAlert>
              ) : (
                <VStack align="stretch" gap="4">
                  {frans.map((fran) => (
                    <FranRow
                      key={fran.id}
                      fran={fran}
                      isActive={fran.id === selectedFranId}
                      onSelect={() => setSelectedFranId(fran.id)}
                      onEdit={() => {
                        setEditFran(fran);
                        setOpenFran(true);
                      }}
                      onToggleBlock={() => handleToggleFranBlock(fran)}
                      isBlocking={setFranBlock.isPending}
                      onCopy={async () => {
                        const ok = await copyToClipboard(fran.id);
                        showCopied(
                          ok
                            ? "UUID de fraccionamiento copiado ✅"
                            : "No se pudo copiar ❌"
                        );
                      }}
                    />
                  ))}
                </VStack>
              )}
            </SectionCard>
          </GridItem>

          <GridItem>
            <VStack align="stretch" gap="6" h="100%">
              <SectionCard
                icon={MapPin}
                title="Fraccionamiento seleccionado"
                description={
                  selectedFran
                    ? "Contexto activo para administrar cotos."
                    : "Selecciona un fraccionamiento del listado."
                }
              >
                {!selectedFran ? (
                  <InlineAlert>
                    Selecciona un fraccionamiento para ver sus datos y sus cotos.
                  </InlineAlert>
                ) : (
                  <VStack align="stretch" gap="4">
                    <Box
                      border="1px solid"
                      borderColor="gray.200"
                      borderRadius="2xl"
                      p="4"
                      bg="gray.50"
                    >
                      <HStack justify="space-between" align="start" gap="4" wrap="wrap">
                        <Box>
                          <HStack mb="2" wrap="wrap">
                            <ChevronRight size={16} />
                            <Text fontWeight="semibold" color="gray.900">
                              {selectedFran.name}
                            </Text>
                            <Badge colorPalette="blue" variant="subtle">
                              Activo
                            </Badge>
                            <StatusBadge blocked={!!selectedFran.service_blocked} />
                          </HStack>

                          <Text fontSize="sm" color="gray.600" mb="3">
                            {selectedFran.address || "Sin dirección registrada"}
                          </Text>

                          <Code fontSize="xs">{selectedFran.id}</Code>

                          {selectedFran.service_blocked ? (
                            <Text fontSize="xs" color="red.700" mt="2">
                              El servicio del fraccionamiento está bloqueado.
                            </Text>
                          ) : null}
                        </Box>

                        <VStack align="stretch" minW={{ base: "full", md: "200px" }}>
                          <Button
                            size="sm"
                            variant="outline"
                            colorPalette={selectedFran.service_blocked ? "green" : "red"}
                            onClick={() => handleToggleFranBlock(selectedFran)}
                            loading={setFranBlock.isPending}
                          >
                            {selectedFran.service_blocked ? (
                              <LockOpen size={14} style={{ marginRight: 8 }} />
                            ) : (
                              <Lock size={14} style={{ marginRight: 8 }} />
                            )}
                            {selectedFran.service_blocked ? "Desbloquear" : "Bloquear"}
                          </Button>

                          <Button
                            size="sm"
                            variant="outline"
                            onClick={async () => {
                              const ok = await copyToClipboard(selectedFran.id);
                              showCopied(
                                ok
                                  ? "UUID de fraccionamiento copiado ✅"
                                  : "No se pudo copiar ❌"
                              );
                            }}
                          >
                            <Copy size={14} style={{ marginRight: 8 }} />
                            Copiar UUID
                          </Button>
                        </VStack>
                      </HStack>
                    </Box>

                    <SimpleGrid columns={{ base: 1, md: 2 }} gap="4">
                      <Box
                        border="1px solid"
                        borderColor="gray.200"
                        borderRadius="2xl"
                        p="4"
                        bg="white"
                      >
                        <Text fontSize="sm" color="gray.500" mb="1">
                          Nombre
                        </Text>
                        <Text fontWeight="medium" color="gray.900">
                          {selectedFran.name}
                        </Text>
                      </Box>

                      <Box
                        border="1px solid"
                        borderColor="gray.200"
                        borderRadius="2xl"
                        p="4"
                        bg="white"
                      >
                        <Text fontSize="sm" color="gray.500" mb="1">
                          Total de cotos
                        </Text>
                        <Text fontWeight="medium" color="gray.900">
                          {cotosLoading ? "Cargando..." : cotos.length}
                        </Text>
                      </Box>
                    </SimpleGrid>
                  </VStack>
                )}
              </SectionCard>

              <SectionCard
                icon={MapPin}
                title="Cotos"
                description="Administra los cotos del fraccionamiento seleccionado."
                action={
                  <Button
                    colorPalette="blue"
                    variant="outline"
                    disabled={!selectedFranId}
                    onClick={() => {
                      setEditCoto(null);
                      setOpenCoto(true);
                    }}
                  >
                    <Plus size={16} style={{ marginRight: 8 }} />
                    Nuevo coto
                  </Button>
                }
              >
                {!selectedFranId ? (
                  <InlineAlert>
                    Primero selecciona un fraccionamiento para consultar sus cotos.
                  </InlineAlert>
                ) : cotosLoading ? (
                  <InlineAlert>Cargando cotos…</InlineAlert>
                ) : cotos.length === 0 ? (
                  <InlineAlert>
                    Este fraccionamiento no tiene cotos registrados.
                  </InlineAlert>
                ) : (
                  <VStack align="stretch" gap="4">
                    {cotos.map((coto) => (
                      <CotoRow
                        key={coto.id}
                        coto={coto}
                        onEdit={() => {
                          setEditCoto(coto);
                          setOpenCoto(true);
                        }}
                        onToggleBlock={() => handleToggleCotoBlock(coto)}
                        isBlocking={setCotoBlock.isPending}
                        onCopy={async () => {
                          const ok = await copyToClipboard(coto.id);
                          showCopied(
                            ok ? "UUID de coto copiado ✅" : "No se pudo copiar ❌"
                          );
                        }}
                      />
                    ))}
                  </VStack>
                )}
              </SectionCard>
            </VStack>
          </GridItem>
        </Grid>

        <FranModal
          isOpen={openFran}
          onClose={() => setOpenFran(false)}
          initial={editFran}
          onSaved={(saved) => {
            if (saved?.id) setSelectedFranId(saved.id);
          }}
        />

        <CotoModal
          isOpen={openCoto}
          onClose={() => setOpenCoto(false)}
          franId={selectedFranId}
          initial={editCoto}
          onSaved={() => refetchCotos()}
        />
      </VStack>
    </Container>
  );
}
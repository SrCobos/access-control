// src/components/admin/CotoModal.jsx
import { useEffect, useState } from "react";
import { Box, Button, Flex, Heading, Input, Text, VStack } from "@chakra-ui/react";
import { useUpsertCoto } from "../../hooks/useUpsertCoto";

export default function CotoModal({ isOpen, onClose, franId, initial, onSaved }) {
  const upsert = useUpsertCoto();

  const [name, setName] = useState("");
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (!isOpen) return;
    setName(initial?.name ?? "");
    setNotes(initial?.notes ?? "");
  }, [isOpen, initial]);

  if (!isOpen) return null;

  const canSubmit = !!franId && !!name.trim();

  const onSubmit = async () => {
    const res = await upsert.mutateAsync({
      id: initial?.id ?? null,
      franId,
      name: name.trim(),
      notes: notes.trim() || null,
    });
    onSaved?.(res);
    onClose();
  };

  return (
    <Box position="fixed" inset="0" bg="blackAlpha.600" zIndex="1000" onClick={onClose} py="12" overflowY="auto">
      <Box
        maxW="560px"
        w="full"
        bg="white"
        borderRadius="lg"
        mx="auto"
        p="5"
        onClick={(e) => e.stopPropagation()}
      >
        <Flex justify="space-between" align="center" mb="4">
          <Heading size="md">{initial ? "Editar coto" : "Nuevo coto"}</Heading>
          <Button variant="ghost" onClick={onClose}>✕</Button>
        </Flex>

        <VStack align="stretch" gap="3">
          <Box>
            <Text fontSize="sm" mb="1" color="gray.600">Nombre *</Text>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Ej. Coto 1" />
          </Box>

          <Box>
            <Text fontSize="sm" mb="1" color="gray.600">Notas (opcional)</Text>
            <Input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Ej. Acceso por caseta norte" />
          </Box>

          {upsert.error ? (
            <Box p="3" border="1px solid" borderColor="red.300" borderRadius="md">
              <Text color="red.600" fontWeight="semibold">Error:</Text>
              <Text fontSize="sm">{String(upsert.error.message || upsert.error)}</Text>
            </Box>
          ) : null}

          <Flex justify="flex-end" gap="2" mt="2">
            <Button variant="outline" onClick={onClose}>Cancelar</Button>
            <Button colorScheme="blue" onClick={onSubmit} isLoading={upsert.isPending} disabled={!canSubmit}>
              Guardar
            </Button>
          </Flex>
        </VStack>
      </Box>
    </Box>
  );
}
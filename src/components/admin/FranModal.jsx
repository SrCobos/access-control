// src/components/admin/FranModal.jsx
import { useEffect, useState } from "react";
import { Box, Button, Flex, Heading, Input, Text, VStack } from "@chakra-ui/react";
import { useUpsertFran } from "../../hooks/useUpsertFran";

export default function FranModal({ isOpen, onClose, initial, onSaved }) {
  const upsert = useUpsertFran();

  const [name, setName] = useState("");
  const [address, setAddress] = useState("");

  useEffect(() => {
    if (!isOpen) return;
    setName(initial?.name ?? "");
    setAddress(initial?.address ?? "");
  }, [isOpen, initial]);

  if (!isOpen) return null;

  const canSubmit = !!name.trim();

  const onSubmit = async () => {
    const res = await upsert.mutateAsync({
      id: initial?.id ?? null,
      name: name.trim(),
      address: address.trim() || null,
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
          <Heading size="md">{initial ? "Editar fraccionamiento" : "Nuevo fraccionamiento"}</Heading>
          <Button variant="ghost" onClick={onClose}>✕</Button>
        </Flex>

        <VStack align="stretch" gap="3">
          <Box>
            <Text fontSize="sm" mb="1" color="gray.600">Nombre *</Text>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Ej. Villas del Paraíso" />
          </Box>

          <Box>
            <Text fontSize="sm" mb="1" color="gray.600">Dirección (opcional)</Text>
            <Input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Ej. Tepic, Nayarit" />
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
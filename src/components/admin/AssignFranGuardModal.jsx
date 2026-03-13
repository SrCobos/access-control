import { useEffect, useState } from "react";
import {
  Box,
  Button,
  Flex,
  Heading,
  NativeSelect,
  Spinner,
  Text,
  VStack,
} from "@chakra-ui/react";
import { useFrans } from "../../hooks/useFrans";
import { useAssignGuard } from "../../hooks/useAssignGuard";

export default function AssignGuardFranModal({
  isOpen,
  onClose,
  guard,
  onAssigned,
}) {
  const { data: frans = [], isLoading: fransLoading } = useFrans();
  const assignGuard = useAssignGuard();
  const [franId, setFranId] = useState("");

  const isSaving = assignGuard.isPending;

  useEffect(() => {
    if (!isOpen) return;
    setFranId(guard?.current_fran_id || "");
  }, [isOpen, guard]);

  const handleClose = () => {
    if (isSaving) return;
    onClose?.();
  };

  const onSubmit = async () => {
    if (!franId || isSaving) return;

    try {
      await assignGuard.mutateAsync({
        user_id: guard.user_id,
        fran_id: franId,
      });

      onAssigned?.();
    } catch {
      // el error ya lo pinta assignGuard.error
    }
  };

  if (!isOpen || !guard) return null;

  return (
    <Box
      position="fixed"
      inset="0"
      bg="blackAlpha.600"
      zIndex="1000"
      onClick={handleClose}
    >
      <Box
        position="relative"
        maxW="520px"
        w="full"
        bg="white"
        borderRadius="lg"
        mx="auto"
        mt="20"
        p="5"
        onClick={(e) => e.stopPropagation()}
      >
        {isSaving && (
          <Flex
            position="absolute"
            inset="0"
            bg="whiteAlpha.800"
            zIndex="10"
            align="center"
            justify="center"
            direction="column"
            gap="3"
            borderRadius="lg"
          >
            <Spinner size="lg" thickness="4px" />
            <Text color="gray.700" fontWeight="medium">
              Guardando asignación...
            </Text>
          </Flex>
        )}

        <Flex justify="space-between" align="center" mb="4">
          <Heading size="md">Asignar guardia</Heading>
          <Button variant="ghost" onClick={handleClose} isDisabled={isSaving}>
            ✕
          </Button>
        </Flex>

        <VStack align="stretch" gap="3">
          <Box>
            <Text fontSize="sm" mb="1">
              Guardia
            </Text>
            <Text fontWeight="semibold">{guard.full_name}</Text>
            <Text fontSize="sm" color="gray.600">
              {guard.email}
            </Text>
          </Box>

          <Box>
            <Text fontSize="sm" mb="1">
              Fraccionamiento
            </Text>
            <NativeSelect.Root disabled={isSaving || fransLoading}>
              <NativeSelect.Field
                value={franId}
                onChange={(e) => setFranId(e.target.value)}
              >
                <option value="" disabled>
                  Selecciona un fraccionamiento
                </option>
                {frans.map((fran) => (
                  <option key={fran.id} value={fran.id}>
                    {fran.name}
                  </option>
                ))}
              </NativeSelect.Field>
              <NativeSelect.Indicator />
            </NativeSelect.Root>
          </Box>

          {assignGuard.error ? (
            <Box p="3" border="1px solid" borderColor="red.300" borderRadius="md">
              <Text color="red.600" fontWeight="semibold">
                Error:
              </Text>
              <Text fontSize="sm">
                {String(assignGuard.error.message || assignGuard.error)}
              </Text>
            </Box>
          ) : null}

          <Flex justify="flex-end" gap="2">
            <Button variant="outline" onClick={handleClose} isDisabled={isSaving}>
              Cancelar
            </Button>
            <Button
              colorScheme="blue"
              onClick={onSubmit}
              loading={isSaving}
              isDisabled={!franId || isSaving || fransLoading}
            >
              Guardar asignación
            </Button>
          </Flex>
        </VStack>
      </Box>
    </Box>
  );
}
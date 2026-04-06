import { useState } from "react";
import {
  Box,
  Button,
  Field,
  Heading,
  HStack,
  Input,
  NativeSelect,
  Text,
  Textarea,
  VStack,
} from "@chakra-ui/react";
import {
  FileText,
  LoaderCircle,
  Phone,
  Plus,
  Shapes,
  UserRound,
} from "lucide-react";

export default function CreateInviteCard({
  homeId,
  onCreate,
  isLoading = false,
}) {
  const [inviteType, setInviteType] = useState("visitor");
  const [guestName, setGuestName] = useState("");
  const [guestPhone, setGuestPhone] = useState("");
  const [note, setNote] = useState("");

  const isVisitor = inviteType === "visitor";

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }

    const ok = await onCreate({
      homeId,
      inviteType,
      guestName,
      guestPhone,
      note,
    });

    if (ok) {
      setInviteType("visitor");
      setGuestName("");
      setGuestPhone("");
      setNote("");
    }
  };

  return (
    <Box
      as="form"
      onSubmit={handleSubmit}
      bg="white"
      border="1px solid"
      borderColor="orange.100"
      borderRadius="2xl"
      p={{ base: "5", md: "6" }}
      shadow="sm"
    >
      <HStack justify="space-between" align="start" mb="5">
        <Box>
          <Heading size="md" color="gray.800">
            Nueva invitación
          </Heading>
          <Text mt="1" fontSize="sm" color="gray.600">
            La invitación dura 24 horas desde su creación e incluye QR y PIN.
          </Text>
        </Box>

        <Box
          w="44px"
          h="44px"
          borderRadius="xl"
          bg="orange.50"
          color="orange.700"
          display="flex"
          alignItems="center"
          justifyContent="center"
          flexShrink={0}
          border="1px solid"
          borderColor="orange.100"
        >
          <Plus size={18} />
        </Box>
      </HStack>

      <VStack align="stretch" gap="4">
        <Field.Root>
          <Field.Label fontWeight="semibold" color="gray.700">
            <HStack gap="2">
              <Shapes size={15} />
              <Text as="span">Tipo de invitación</Text>
            </HStack>
          </Field.Label>

          <NativeSelect.Root size="lg">
            <NativeSelect.Field
              value={inviteType}
              onChange={(e) => setInviteType(e.target.value)}
              bg="orange.50"
              borderColor="orange.200"
              color="gray.800"
              _focusVisible={{
                borderColor: "orange.400",
                boxShadow: "0 0 0 1px var(--chakra-colors-orange-400)",
              }}
            >
              <option value="visitor">Visitante</option>
              <option value="delivery">Repartidor</option>
              <option value="service">Servicio</option>
            </NativeSelect.Field>
            <NativeSelect.Indicator />
          </NativeSelect.Root>
        </Field.Root>

        <Field.Root>
          <Field.Label fontWeight="semibold" color="gray.700">
            <HStack gap="2">
              <UserRound size={15} />
              <Text as="span">
                {isVisitor ? "Nombre del visitante" : "Nombre o referencia"}
              </Text>
            </HStack>
          </Field.Label>

          <Input
            size="lg"
            placeholder={
              isVisitor
                ? "Ej. Juan Pérez"
                : "Ej. Repartidor de agua / Gas / Uber Eats"
            }
            value={guestName}
            onChange={(e) => setGuestName(e.target.value)}
            bg="orange.50"
            borderColor="orange.200"
            color="gray.800"
            _placeholder={{ color: "gray.500" }}
            _focusVisible={{
              borderColor: "orange.400",
              boxShadow: "0 0 0 1px var(--chakra-colors-orange-400)",
            }}
          />
        </Field.Root>

        <Field.Root>
          <Field.Label fontWeight="semibold" color="gray.700">
            <HStack gap="2">
              <Phone size={15} />
              <Text as="span">Teléfono</Text>
            </HStack>
          </Field.Label>

          <Input
            size="lg"
            placeholder="Opcional"
            value={guestPhone}
            onChange={(e) => setGuestPhone(e.target.value)}
            bg="orange.50"
            borderColor="orange.200"
            color="gray.800"
            _placeholder={{ color: "gray.500" }}
            _focusVisible={{
              borderColor: "orange.400",
              boxShadow: "0 0 0 1px var(--chakra-colors-orange-400)",
            }}
          />
        </Field.Root>

        <Field.Root>
          <Field.Label fontWeight="semibold" color="gray.700">
            <HStack gap="2">
              <FileText size={15} />
              <Text as="span">Nota</Text>
            </HStack>
          </Field.Label>

          <Textarea
            placeholder="Opcional. Ej. Entrega de paquete, mantenimiento, visita familiar..."
            value={note}
            onChange={(e) => setNote(e.target.value)}
            minH="96px"
            resize="vertical"
            bg="orange.50"
            borderColor="orange.200"
            color="gray.800"
            _placeholder={{ color: "gray.500" }}
            _focusVisible={{
              borderColor: "orange.400",
              boxShadow: "0 0 0 1px var(--chakra-colors-orange-400)",
            }}
          />
        </Field.Root>

        <Box
          p="3"
          borderRadius="xl"
          bg="blue.50"
          border="1px solid"
          borderColor="blue.100"
        >
          <Text fontSize="sm" color="blue.800">
            Al generarla podrás compartir el QR o el PIN manual con tu invitado.
          </Text>
        </Box>

        <Button
          type="submit"
          colorPalette="orange"
          size="lg"
          disabled={!homeId || isLoading}
          fontWeight="bold"
        >
          {isLoading ? (
            <>
              <LoaderCircle size={16} style={{ marginRight: 8 }} />
              Generando...
            </>
          ) : (
            "Generar invitación"
          )}
        </Button>
      </VStack>
    </Box>
  );
}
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
import { Plus, LoaderCircle } from "lucide-react";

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

    await onCreate({
      homeId,
      inviteType,
      guestName,
      guestPhone,
      note,
    });

    setInviteType("visitor");
    setGuestName("");
    setGuestPhone("");
    setNote("");
  };

  return (
    <Box
      as="form"
      onSubmit={handleSubmit}
      bg="white"
      border="1px solid"
      borderColor="gray.200"
      borderRadius="2xl"
      p={{ base: "5", md: "6" }}
      shadow="sm"
    >
      <HStack justify="space-between" align="start" mb="5">
        <Box>
          <Heading size="md">Nueva invitación</Heading>
          <Text mt="1" fontSize="sm" color="gray.600">
            La invitación dura 24 horas desde su creación e incluye QR y PIN.
          </Text>
        </Box>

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
          <Plus size={18} />
        </Box>
      </HStack>

      <VStack align="stretch" gap="4">
        <Field.Root>
          <Field.Label>Tipo de invitación</Field.Label>
          <NativeSelect.Root>
            <NativeSelect.Field
              value={inviteType}
              onChange={(e) => setInviteType(e.target.value)}
            >
              <option value="visitor">Visitante</option>
              <option value="delivery">Repartidor</option>
              <option value="service">Servicio</option>
            </NativeSelect.Field>
          </NativeSelect.Root>
        </Field.Root>

        <Field.Root>
          <Field.Label>
            {isVisitor ? "Nombre del visitante" : "Nombre o referencia"}
          </Field.Label>
          <Input
            placeholder={
              isVisitor
                ? "Ej. Juan Pérez"
                : "Ej. Repartidor de agua / Gas / Uber Eats"
            }
            value={guestName}
            onChange={(e) => setGuestName(e.target.value)}
          />
        </Field.Root>

        <Field.Root>
          <Field.Label>Teléfono</Field.Label>
          <Input
            placeholder="Opcional"
            value={guestPhone}
            onChange={(e) => setGuestPhone(e.target.value)}
          />
        </Field.Root>

        <Field.Root>
          <Field.Label>Nota</Field.Label>
          <Textarea
            placeholder="Opcional. Ej. Entrega de paquete, mantenimiento, visita familiar..."
            value={note}
            onChange={(e) => setNote(e.target.value)}
            minH="96px"
            resize="vertical"
          />
        </Field.Root>

        <Button
          type="submit"
          colorPalette="blue"
          size="lg"
          disabled={!homeId || isLoading}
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
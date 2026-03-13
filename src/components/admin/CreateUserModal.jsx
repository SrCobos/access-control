import { useEffect, useMemo, useRef, useState } from "react";
import {
  Box,
  Button,
  Flex,
  Heading,
  Input,
  Text,
  VStack,
  NativeSelect,
  Spinner,
} from "@chakra-ui/react";

import { useMyContext } from "../../hooks/useMyContext";
import { useFrans } from "../../hooks/useFrans";
import { useCotos } from "../../hooks/useCotos";
import { useCreateUser } from "../../hooks/useCreateUser";
import { useSaveGuard } from "../../hooks/useSaveGuard";
import { useUpdateUser } from "../../hooks/useUpdateUser";

function SelectField({ value, onChange, disabled, placeholder, children }) {
  return (
    <NativeSelect.Root disabled={disabled}>
      <NativeSelect.Field value={value} onChange={onChange}>
        {placeholder ? (
          <option value="" disabled>
            {placeholder}
          </option>
        ) : null}
        {children}
      </NativeSelect.Field>
      <NativeSelect.Indicator />
    </NativeSelect.Root>
  );
}

export default function CreateUserModal({
  isOpen,
  onClose,
  onCreated,
  mode = "default",
  initialData = null,
}) {
  const isGuardMode = mode === "guard";
  const isEditMode = !!initialData;

  const { data: ctx, setSelectedFranId: setGlobalSelectedFranId } = useMyContext();

  const isSuperAdmin = ctx?.primaryRole === "superadmin";
  const isAdmin = ctx?.primaryRole === "admin" || isSuperAdmin;

  const { data: frans = [], isLoading: fransLoading } = useFrans();

  const [selectedFranId, setSelectedFranId] = useState("");
  const effectiveFranId = isSuperAdmin ? selectedFranId : ctx?.selectedFranId ?? "";
  const { data: cotos = [], isLoading: cotosLoading } = useCotos(effectiveFranId);
  const hasCotos = (cotos?.length ?? 0) > 0;
  const [selectedCotoId, setSelectedCotoId] = useState("");

  const [email, setEmail] = useState("");
  const [userRole, setUserRole] = useState("resident");

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [street, setStreet] = useState("");
  const [homeCode, setHomeCode] = useState("");
  const [password, setPassword] = useState("");

  const createUser = useCreateUser();
  const saveGuard = useSaveGuard();
  const updateUser = useUpdateUser();

  const mutation = isGuardMode
    ? saveGuard
    : isEditMode
    ? updateUser
    : createUser;

  const isSaving = mutation.isPending;

  const [createdInfo, setCreatedInfo] = useState(null);

  const finalRole = isGuardMode ? "guard" : isSuperAdmin ? userRole : "resident";
  const isResident = finalRole === "resident";

  useEffect(() => {
    if (!isOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [isOpen]);

  const prevOpenRef = useRef(false);
  useEffect(() => {
    const wasOpen = prevOpenRef.current;
    prevOpenRef.current = isOpen;

    if (!isOpen || wasOpen) return;

    setCreatedInfo(null);
    setEmail("");
    setUserRole("resident");
    setSelectedCotoId("");
    setFullName("");
    setPhone("");
    setStreet("");
    setHomeCode("");
    setPassword(isGuardMode ? "Guard1234!" : "");
  }, [isOpen, isGuardMode]);

  useEffect(() => {
    if (!isOpen || !initialData) return;

    setEmail(initialData.email || "");
    setFullName(initialData.full_name || "");
    setPhone(initialData.phone || "");
    setStreet(initialData.street || "");
    setHomeCode(initialData.home_code || "");
    setPassword("");

    if (initialData.scope_coto_id) {
      setSelectedCotoId(initialData.scope_coto_id);
    } else {
      setSelectedCotoId("");
    }

    if (initialData.fran_id) {
      setSelectedFranId(initialData.fran_id);
    }
  }, [isOpen, initialData]);

  useEffect(() => {
    if (!isOpen || isGuardMode || isEditMode) return;

    if (!isSuperAdmin) {
      const fixed = ctx?.selectedFranId ?? "";
      if (fixed && selectedFranId !== fixed) setSelectedFranId(fixed);
      return;
    }

    if (!selectedFranId) {
      const fromCtx = ctx?.selectedFranId ?? "";
      const first = frans?.[0]?.id ?? "";
      const useFran = fromCtx || first || "";
      if (useFran) {
        setSelectedFranId(useFran);
        setGlobalSelectedFranId?.(useFran);
      }
    }
  }, [
    isOpen,
    isGuardMode,
    isEditMode,
    isSuperAdmin,
    ctx?.selectedFranId,
    frans,
    selectedFranId,
    setGlobalSelectedFranId,
  ]);

  useEffect(() => {
    if (!hasCotos) setSelectedCotoId("");
  }, [hasCotos]);

  const franIdToSend = useMemo(() => {
    if (!isSuperAdmin || isGuardMode) return null;
    return selectedFranId || null;
  }, [isSuperAdmin, selectedFranId, isGuardMode]);

  const cotoIdToSend = useMemo(() => {
    if (!isSuperAdmin || isGuardMode) return null;
    if (!hasCotos) return null;
    return selectedCotoId || null;
  }, [isSuperAdmin, hasCotos, selectedCotoId, isGuardMode]);

  const canSubmit = isGuardMode
    ? !!email && !!fullName && isSuperAdmin
    : isEditMode
    ? !!email && !!fullName && !!street && !!homeCode
    : !!email &&
      isAdmin &&
      (isSuperAdmin ? !!selectedFranId : true) &&
      (isSuperAdmin && hasCotos ? !!selectedCotoId : true) &&
      (!isResident ? true : !!fullName && !!street && !!homeCode);

  const handleClose = () => {
    if (isSaving) return;
    onClose?.();
  };

  const onSubmit = async () => {
    setCreatedInfo(null);

    try {
      let res;

      if (isGuardMode) {
        res = await saveGuard.mutateAsync({
          user_id: initialData?.user_id || null,
          email,
          full_name: fullName,
          password: password || undefined,
        });
      } else if (isEditMode) {
        res = await updateUser.mutateAsync({
          user_id: initialData.user_id,
          email,
          full_name: fullName,
          phone: phone || null,
          street,
          home_code: homeCode,
          fran_id: initialData.fran_id || selectedFranId || null,
          scope_coto_id: selectedCotoId || null,
        });
      } else {
        const payload = {
          email,
          role: finalRole,
          fran_id: franIdToSend,
          scope_coto_id: cotoIdToSend,
          ...(isResident
            ? {
                profile: {
                  full_name: fullName,
                  phone: phone || null,
                },
                home: {
                  street,
                  code: homeCode,
                },
              }
            : {}),
        };

        res = await createUser.mutateAsync(payload);
      }

      setCreatedInfo(res);
      onCreated?.(res);
    } catch {
      // el error ya lo pinta mutation.error
    }
  };

  if (!isOpen) return null;

  return (
    <Box
      position="fixed"
      inset="0"
      bg="blackAlpha.600"
      zIndex="1000"
      overflowY="auto"
      py={{ base: "10", md: "16" }}
      onClick={handleClose}
    >
      <Box
        position="relative"
        maxW="560px"
        w="full"
        bg="white"
        borderRadius="lg"
        mx="auto"
        p="5"
        maxH="calc(100vh - 80px)"
        overflowY="auto"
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
              Guardando información...
            </Text>
          </Flex>
        )}

        <Flex justify="space-between" align="center" mb="4">
          <Heading size="md">
            {isGuardMode
              ? isEditMode
                ? "Editar guardia"
                : "Crear guardia"
              : isEditMode
              ? "Editar usuario"
              : "Crear usuario"}
          </Heading>

          <Button variant="ghost" onClick={handleClose} disabled={isSaving}>
            ✕
          </Button>
        </Flex>

        <VStack align="stretch" gap="3">
          {!isGuardMode && isSuperAdmin && !isEditMode && (
            <>
              <Box>
                <Text fontSize="sm" mb="1" color="gray.600">
                  Tipo
                </Text>
                <SelectField
                  value={userRole}
                  onChange={(e) => setUserRole(e.target.value)}
                >
                  <option value="resident">Residente</option>
                  <option value="admin">Admin</option>
                </SelectField>
              </Box>

              <Box>
                <Text fontSize="sm" mb="1" color="gray.600">
                  Fraccionamiento
                </Text>
                <SelectField
                  value={selectedFranId}
                  onChange={(e) => {
                    const newFran = e.target.value;
                    setSelectedFranId(newFran);
                    setGlobalSelectedFranId?.(newFran || null);
                    setSelectedCotoId("");
                  }}
                  disabled={fransLoading || frans.length === 0}
                  placeholder={frans.length === 0 ? "No hay fraccionamientos" : "Selecciona"}
                >
                  {frans.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name}
                    </option>
                  ))}
                </SelectField>
              </Box>

              <Box>
                <Text fontSize="sm" mb="1" color="gray.600">
                  Coto
                </Text>
                <SelectField
                  value={selectedCotoId}
                  onChange={(e) => setSelectedCotoId(e.target.value)}
                  disabled={cotosLoading || !hasCotos}
                  placeholder={hasCotos ? "Selecciona un coto" : "Este fracc no tiene cotos"}
                >
                  {cotos.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </SelectField>
              </Box>
            </>
          )}

          {!isGuardMode && isSuperAdmin && isEditMode && (
            <Box>
              <Text fontSize="sm" mb="1" color="gray.600">
                Coto
              </Text>
              <SelectField
                value={selectedCotoId}
                onChange={(e) => setSelectedCotoId(e.target.value)}
                disabled={cotosLoading || !hasCotos}
                placeholder={hasCotos ? "Selecciona un coto" : "Este fracc no tiene cotos"}
              >
                {cotos.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </SelectField>
            </Box>
          )}

          <Box>
            <Text fontSize="sm" mb="1" color="gray.600">
              Email
            </Text>
            <Input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="correo@dominio.com"
              disabled={isSaving}
            />
          </Box>

          {isGuardMode ? (
            <>
              <Box>
                <Text fontSize="sm" mb="1" color="gray.600">
                  Nombre completo *
                </Text>
                <Input
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Ej. José Martínez"
                  disabled={isSaving}
                />
              </Box>

              <Box>
                <Text fontSize="sm" mb="1" color="gray.600">
                  {isEditMode ? "Nueva contraseña (opcional)" : "Contraseña temporal *"}
                </Text>
                <Input
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Guard1234!"
                  disabled={isSaving}
                />
              </Box>
            </>
          ) : (
            <>
              <Box>
                <Text fontSize="sm" mb="1" color="gray.600">
                  Nombre completo *
                </Text>
                <Input
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  disabled={isSaving}
                />
              </Box>

              <Box>
                <Text fontSize="sm" mb="1" color="gray.600">
                  Teléfono
                </Text>
                <Input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  disabled={isSaving}
                />
              </Box>

              <Box>
                <Text fontSize="sm" mb="1" color="gray.600">
                  Calle *
                </Text>
                <Input
                  value={street}
                  onChange={(e) => setStreet(e.target.value)}
                  disabled={isSaving}
                />
              </Box>

              <Box>
                <Text fontSize="sm" mb="1" color="gray.600">
                  Número de casa *
                </Text>
                <Input
                  value={homeCode}
                  onChange={(e) => setHomeCode(e.target.value)}
                  disabled={isSaving}
                />
              </Box>
            </>
          )}

          {mutation.error ? (
            <Box p="3" border="1px solid" borderColor="red.300" borderRadius="md">
              <Text color="red.600" fontWeight="semibold">
                Error:
              </Text>
              <Text fontSize="sm">
                {String(mutation.error.message || mutation.error)}
              </Text>
            </Box>
          ) : null}

          {createdInfo ? (
            <Box p="3" border="1px solid" borderColor="green.300" borderRadius="md">
              <Text fontWeight="semibold" color="green.700" mb="2">
                {isEditMode ? "Cambios guardados ✅" : "Usuario guardado ✅"}
              </Text>

              {createdInfo?.email ? (
                <Text fontSize="sm" color="gray.700">
                  Correo: <strong>{createdInfo.email}</strong>
                </Text>
              ) : null}

              {createdInfo?.role ? (
                <Text fontSize="sm" color="gray.700">
                  Rol: <strong>{createdInfo.role}</strong>
                </Text>
              ) : null}

              {createdInfo?.temp_password ? (
                <Box
                  mt="3"
                  p="3"
                  border="1px solid"
                  borderColor="green.200"
                  borderRadius="md"
                  bg="green.50"
                >
                  <Text fontSize="sm" fontWeight="semibold" color="green.700" mb="1">
                    Contraseña temporal
                  </Text>
                  <Text fontSize="md" fontWeight="bold" color="gray.800">
                    {createdInfo.temp_password}
                  </Text>
                </Box>
              ) : createdInfo?.mode === "existing_user_role_added" ? (
                <Text fontSize="sm" color="gray.600" mt="2">
                  Se agregó el nuevo rol a un usuario existente. La contraseña no cambió.
                </Text>
              ) : null}
            </Box>
          ) : null}

          <Flex justify="flex-end" gap="2" mt="2">
            <Button variant="outline" onClick={handleClose} disabled={isSaving}>
              {createdInfo ? "Cerrar" : "Cancelar"}
            </Button>

            {!createdInfo && (
              <Button
                colorScheme="blue"
                onClick={onSubmit}
                isLoading={isSaving}
                disabled={!canSubmit || isSaving}
              >
                {isEditMode ? "Guardar cambios" : "Crear"}
              </Button>
            )}
          </Flex>
        </VStack>
      </Box>
    </Box>
  );
}
import { useEffect, useState } from "react";
import {
  Box,
  Button,
  Flex,
  Heading,
  Image,
  Input,
  Text,
  VStack,
} from "@chakra-ui/react";
import { supabase } from "../../lib/supabaseClient";
import { useUpsertFran } from "../../hooks/useUpsertFran";

const BUCKET = "fran-images";
const MAX_FILE_SIZE = 2 * 1024 * 1024;

function getExt(fileName = "") {
  const parts = fileName.split(".");
  return parts.length > 1 ? parts.pop().toLowerCase() : "jpg";
}

function buildPublicUrl(path) {
  if (!path) return "";
  const { data } = supabase.storage.from(BUCKET).getPublicUrl(path);
  return data?.publicUrl || "";
}

async function uploadFranImage(file) {
  const ext = getExt(file.name);
  const fileName = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
  const filePath = `fran/${fileName}`;

  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(filePath, file, { upsert: false });

  if (error) throw error;
  return filePath;
}

export default function FranModal({ isOpen, onClose, initial, onSaved }) {
  const upsert = useUpsertFran();

  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [removeImage, setRemoveImage] = useState(false);
  const [localError, setLocalError] = useState("");

  useEffect(() => {
    if (!isOpen) return;

    setName(initial?.name ?? "");
    setAddress(initial?.address ?? "");
    setFile(null);
    setRemoveImage(false);
    setLocalError("");
    setPreviewUrl(buildPublicUrl(initial?.image_path ?? ""));
  }, [isOpen, initial]);

  if (!isOpen) return null;

  const canSubmit = !!name.trim() && !upsert.isPending;

  const onFileChange = (e) => {
    const selected = e.target.files?.[0] || null;
    setLocalError("");

    if (!selected) {
      setFile(null);
      setPreviewUrl(buildPublicUrl(initial?.image_path ?? ""));
      return;
    }

    if (!selected.type.startsWith("image/")) {
      setLocalError("El archivo debe ser una imagen.");
      return;
    }

    if (selected.size > MAX_FILE_SIZE) {
      setLocalError("La imagen no debe pesar más de 2 MB.");
      return;
    }

    setFile(selected);
    setRemoveImage(false);
    setPreviewUrl(URL.createObjectURL(selected));
  };

  const onSubmit = async () => {
    setLocalError("");

    let nextImagePath = initial?.image_path ?? null;
    let uploadedPath = null;

    try {
      if (removeImage) {
        nextImagePath = null;
      }

      if (file) {
        uploadedPath = await uploadFranImage(file);
        nextImagePath = uploadedPath;
      }

      const res = await upsert.mutateAsync({
        id: initial?.id ?? null,
        name: name.trim(),
        address: address.trim() || null,
        image_path: nextImagePath,
      });

      if (removeImage && initial?.image_path) {
        await supabase.storage.from(BUCKET).remove([initial.image_path]);
      }

      if (file && initial?.image_path) {
        await supabase.storage.from(BUCKET).remove([initial.image_path]);
      }

      onSaved?.(res);
      onClose();
    } catch (err) {
      if (uploadedPath) {
        await supabase.storage.from(BUCKET).remove([uploadedPath]);
      }
      setLocalError(String(err?.message || err));
    }
  };

  return (
    <Box
      position="fixed"
      inset="0"
      bg="blackAlpha.600"
      zIndex="1000"
      onClick={onClose}
      py="12"
      overflowY="auto"
    >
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
          <Heading size="md">
            {initial ? "Editar fraccionamiento" : "Nuevo fraccionamiento"}
          </Heading>
          <Button variant="ghost" onClick={onClose}>✕</Button>
        </Flex>

        <VStack align="stretch" gap="3">
          <Box>
            <Text fontSize="sm" mb="1" color="gray.600">Nombre *</Text>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej. Villas del Paraíso"
            />
          </Box>

          <Box>
            <Text fontSize="sm" mb="1" color="gray.600">Dirección (opcional)</Text>
            <Input
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Ej. Tepic, Nayarit"
            />
          </Box>

          <Box>
            <Text fontSize="sm" mb="1" color="gray.600">Imagen del fraccionamiento (opcional)</Text>
            <Input
              type="file"
              accept="image/*"
              p="1"
              onChange={onFileChange}
            />

            <Text fontSize="xs" color="gray.500" mt="2">
              Formatos recomendados: JPG o PNG. Máximo 2 MB.
            </Text>

            {previewUrl ? (
              <Box mt="3">
                <Image
                  src={previewUrl}
                  alt="Vista previa"
                  maxH="160px"
                  borderRadius="md"
                  border="1px solid"
                  borderColor="gray.200"
                  objectFit="cover"
                />

                <Flex gap="2" mt="2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setFile(null);
                      setRemoveImage(false);
                      setPreviewUrl(buildPublicUrl(initial?.image_path ?? ""));
                    }}
                  >
                    Restablecer
                  </Button>

                  {initial?.image_path ? (
                    <Button
                      size="sm"
                      colorScheme="red"
                      variant="outline"
                      onClick={() => {
                        setFile(null);
                        setRemoveImage(true);
                        setPreviewUrl("");
                      }}
                    >
                      Quitar imagen
                    </Button>
                  ) : null}
                </Flex>
              </Box>
            ) : null}
          </Box>

          {(localError || upsert.error) ? (
            <Box p="3" border="1px solid" borderColor="red.300" borderRadius="md">
              <Text color="red.600" fontWeight="semibold">Error:</Text>
              <Text fontSize="sm">{localError || String(upsert.error.message || upsert.error)}</Text>
            </Box>
          ) : null}

          <Flex justify="flex-end" gap="2" mt="2">
            <Button variant="outline" onClick={onClose}>Cancelar</Button>
            <Button colorScheme="blue" onClick={onSubmit} loading={upsert.isPending} disabled={!canSubmit}>
              Guardar
            </Button>
          </Flex>
        </VStack>
      </Box>
    </Box>
  );
}
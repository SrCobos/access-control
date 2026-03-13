import { Flex, Box, Button, Text } from "@chakra-ui/react";
import { supabase } from "../../lib/supabaseClient";
import { useMyContext } from "../../hooks/useMyContext";

export default function Topbar() {
  const { data } = useMyContext();
  const email = data?.user?.email ?? "";
  const role = data?.primaryRole ?? "";

  const logout = async () => {
    await supabase.auth.signOut();
    window.location.href = "/login"; // simple y efectivo
  };

  return (
    <Flex
      align="center"
      justify="space-between"
      px="6"
      py="4"
      borderBottom="1px solid"
      borderColor="gray.200"
    >
      <Box>
        <Text fontWeight="bold">Control de Acceso</Text>
        <Text fontSize="sm" color="gray.600">
          {email} {role ? `· ${role}` : ""}
        </Text>
      </Box>

      <Button onClick={logout} variant="outline">
        Cerrar sesión
      </Button>
    </Flex>
  );
}
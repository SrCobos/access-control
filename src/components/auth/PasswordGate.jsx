import { Navigate, Outlet, useLocation } from "react-router-dom";
import { Box, Spinner, Text, VStack } from "@chakra-ui/react";
import { useAuth } from "../../hooks/useAuth";
import { useMyContext } from "../../hooks/useMyContext";

export default function PasswordGate() {
  const { session, loading: authLoading } = useAuth();
  const { data: ctx, isLoading: ctxLoading } = useMyContext();
  const location = useLocation();

  if (authLoading || (session && ctxLoading)) {
    return (
      <Box minH="100vh" display="flex" alignItems="center" justifyContent="center">
        <VStack gap="3">
          <Spinner size="lg" thickness="4px" />
          <Text color="gray.600">Cargando contexto...</Text>
        </VStack>
      </Box>
    );
  }

  if (!session) {
    return <Navigate to="/login" replace />;
  }

  const mustChangePassword = !!ctx?.profile?.must_change_password;
  const isChangePasswordRoute = location.pathname === "/change-password";

  if (mustChangePassword && !isChangePasswordRoute) {
    return <Navigate to="/change-password" replace />;
  }

  if (!mustChangePassword && isChangePasswordRoute) {
    return <Navigate to="/app" replace />;
  }

  return <Outlet />;
}
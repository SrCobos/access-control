import { Routes, Route, Navigate } from "react-router-dom";
import RoleRedirect from "./components/RoleRedirect";
import AppShell from "./components/layout/AppShell";
import PasswordGate from "./components/auth/PasswordGate";

import AdminHome from "./app/admin/AdminHome";
import ResidentsPage from "./app/admin/ResidentsPage";
import FransPage from "./app/admin/FransPage";
import DeviceActivatePage from "./pages/Activar-Equipo";
import DevicesPage from "./app/admin/DevicesPage";
import GuardPage from "./app/admin/Guards";
import AccessReports from "./app/admin/AccessReports";

import GuardScanner from "./app/guard/GuardScanner";
import ResidentDashboard from "./app/resident/ResidentDashboard";
import Invites from "./app/resident/Invites";
import Login from "./pages/Login";
import ChangePasswordPage from "./pages/ChangePasswordPage";
import { useAuth } from "./hooks/useAuth";

export default function App() {
  const { session, loading } = useAuth();

  if (loading) return <div>Cargando...</div>;

  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/device/activate" element={<DeviceActivatePage />} />

      {/* Todo lo autenticado pasa por aquí */}
      <Route element={<PasswordGate />}>
        <Route path="/change-password" element={<ChangePasswordPage />} />

        <Route path="/app" element={<RoleRedirect />} />

        <Route path="/app/admin" element={<AppShell />}>
          <Route index element={<AdminHome />} />
          <Route path="users" element={<ResidentsPage />} />
          <Route path="fran" element={<FransPage />} />
          <Route path="devices" element={<DevicesPage />} />
          <Route path="guards" element={<GuardPage />} />
          <Route path="reports" element={<AccessReports />} />
        </Route>

        <Route path="/app/guard" element={<AppShell />}>
          <Route index element={<GuardScanner />} />
        </Route>

        <Route path="/app/resident" element={<AppShell />}>
          <Route index element={<ResidentDashboard />} />
          <Route path="invites" element={<Invites />} />
        </Route>
      </Route>

      {!session && <Route path="/app/*" element={<Navigate to="/login" replace />} />}

      <Route path="*" element={<Navigate to="/app" replace />} />
    </Routes>
  );
}
import { Navigate } from "react-router-dom";
import { useMyContext } from "../hooks/useMyContext";

const LS_LAST_APP_SECTION = "ca_last_app_section";

function readLastSection() {
  try {
    return localStorage.getItem(LS_LAST_APP_SECTION);
  } catch {
    return null;
  }
}

function pickDefaultRoute(roles) {
  const last = readLastSection();

  if (last === "admin" && (roles.has("superadmin") || roles.has("admin"))) {
    return "/app/admin";
  }

  if (last === "resident" && roles.has("resident")) {
    return "/app/resident";
  }

  if (last === "guard" && roles.has("guard")) {
    return "/app/guard";
  }

  if (roles.has("superadmin") || roles.has("admin")) return "/app/admin";
  if (roles.has("guard")) return "/app/guard";
  if (roles.has("resident")) return "/app/resident";

  return "/login";
}

export default function RoleRedirect() {
  const { data, isLoading } = useMyContext();

  if (isLoading) return <div>Cargando...</div>;

  const roles = data?.roles ?? new Set();
  const to = pickDefaultRoute(roles);

  return <Navigate to={to} replace />;
}
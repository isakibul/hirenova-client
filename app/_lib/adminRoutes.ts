export const ADMIN_WORKSPACE_PREFIXES = [
  "/dashboard",
  "/manage-jobs",
  "/manage-users",
  "/manage-newsletter",
  "/candidates",
  "/operations",
  "/system-monitor",
];

export function isAdminWorkspacePath(pathname = "") {
  if (!pathname) {
    return false;
  }

  return ADMIN_WORKSPACE_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

export function isPanelRole(role) {
  return role === "admin" || role === "superadmin" || role === "employer";
}

export function getPanelLabel(role) {
  if (role === "superadmin") return "Super Admin";
  if (role === "admin") return "Admin Panel";
  if (role === "employer") return "Employer Panel";
  return "Panel";
}

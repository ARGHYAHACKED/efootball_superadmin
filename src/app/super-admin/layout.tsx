"use client";

import { AppShell, RoleGuard } from "@/components/shell/app-shell";
import { SUPER_ADMIN_NAV } from "@/components/shell/nav-config";

export default function SuperAdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <RoleGuard workspace="super_admin">
      <AppShell sections={SUPER_ADMIN_NAV} workspaceLabel="Super Admin">{children}</AppShell>
    </RoleGuard>
  );
}

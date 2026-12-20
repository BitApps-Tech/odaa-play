import { createFileRoute, Outlet, redirect, useRouterState } from "@tanstack/react-router";
import { AdminShell } from "@/components/admin/AdminShell";
import { getAdminSession } from "@/lib/admin-fns";

export const Route = createFileRoute("/admin")({
  beforeLoad: async ({ location }) => {
    const admin = await getAdminSession();
    if (location.pathname === "/admin/login") {
      if (admin) throw redirect({ to: "/admin" });
      return { admin: null };
    }
    if (!admin) throw redirect({ to: "/admin/login" });
    return { admin };
  },
  component: AdminLayout,
});

function AdminLayout() {
  const { admin } = Route.useRouteContext();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  if (pathname === "/admin/login" || !admin) return <Outlet />;
  return <AdminShell email={admin.email} />;
}

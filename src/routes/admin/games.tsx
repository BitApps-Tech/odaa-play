import { createFileRoute, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/admin/games")({
  component: AdminGamesLayout,
});

function AdminGamesLayout() {
  return <Outlet />;
}

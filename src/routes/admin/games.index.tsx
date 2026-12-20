import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Pencil } from "lucide-react";
import { listAdminGames } from "@/lib/admin-fns";
import { adminGameLabel, adminGameMeta, isAdminGameId, sortAdminGames } from "@/lib/admin-games";
import {
  AdminBadge,
  AdminDataTable,
  AdminPageHeader,
  AdminToolbar,
  matchesQuery,
} from "@/components/admin/AdminUi";

export const Route = createFileRoute("/admin/games/")({
  loader: () => listAdminGames(),
  component: AdminGamesPage,
});

function AdminGamesPage() {
  const games = sortAdminGames(Route.useLoaderData());
  const [query, setQuery] = useState("");
  const rows = useMemo(
    () =>
      games.filter((game) => {
        const meta = isAdminGameId(game.id) ? adminGameMeta[game.id] : null;
        return matchesQuery(query, adminGameLabel(game.id), game.id, meta?.category, meta?.blurb);
      }),
    [games, query],
  );

  return (
    <div>
      <AdminPageHeader
        title="Games"
        description="Browse every playable module, then open a game to edit timer, XP, and win rules."
      />
      <AdminToolbar search={query} onSearch={setQuery} placeholder="Search games" />
      <AdminDataTable
        rows={rows}
        rowKey={(row) => row.id}
        resetKey={query}
        empty="No games match that search."
        columns={[
          {
            key: "game",
            header: "Game",
            render: (game) => {
              const meta = isAdminGameId(game.id) ? adminGameMeta[game.id] : null;
              return (
                <div>
                  <p className="font-semibold text-[#e8f5e9]">{adminGameLabel(game.id)}</p>
                  <p className="text-xs text-[#e8f5e9]/50">{meta?.blurb ?? game.id}</p>
                </div>
              );
            },
          },
          {
            key: "category",
            header: "Category",
            render: (game) => (isAdminGameId(game.id) ? adminGameMeta[game.id].category : game.category),
          },
          {
            key: "status",
            header: "Status",
            render: (game) => (
              <AdminBadge tone={game.enabled ? "success" : "neutral"}>{game.enabled ? "Visible" : "Hidden"}</AdminBadge>
            ),
          },
          { key: "timer", header: "Timer", render: (game) => `${game.timerSeconds}s` },
          { key: "xp", header: "XP", className: "whitespace-nowrap", render: (game) => `${game.settings?.winXp ?? game.xp} XP` },
          {
            key: "actions",
            header: "Actions",
            className: "text-right",
            render: (game) => (
              <Link
                to="/admin/games/$gameId"
                params={{ gameId: game.id }}
                className="inline-flex h-8 items-center justify-center gap-1.5 rounded-lg border border-[#d4af37]/30 bg-[#d4af37]/10 px-2.5 text-xs font-semibold text-[#e4c15a] transition hover:bg-[#d4af37]/20"
              >
                <Pencil className="h-3.5 w-3.5" />
                Edit
              </Link>
            ),
          },
        ]}
      />
    </div>
  );
}

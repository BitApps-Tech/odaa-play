import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import {
  AdminActionButton,
  AdminBadge,
  AdminConfirm,
  AdminDataTable,
  AdminPageHeader,
  AdminToolbar,
  matchesQuery,
} from "@/components/admin/AdminUi";
import { adminButtonClass } from "@/components/admin/AdminShell";
import { listAdminLeaderboard, startNewSeason, updatePlayerAdmin } from "@/lib/admin-fns";

export const Route = createFileRoute("/admin/leaderboard")({
  loader: () => listAdminLeaderboard(),
  component: AdminLeaderboardPage,
});

function AdminLeaderboardPage() {
  const rows = Route.useLoaderData();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [confirmSeason, setConfirmSeason] = useState(false);
  const filtered = useMemo(
    () => rows.filter((row) => matchesQuery(query, row.displayName, row.phone, row.xp, row.region)),
    [rows, query],
  );

  return (
    <div>
      <AdminPageHeader
        title="Leaderboard"
        description="Review standings and hide players from the public board."
        actions={
          <button type="button" className={adminButtonClass} onClick={() => setConfirmSeason(true)}>
            Start new season
          </button>
        }
      />
      <AdminToolbar search={query} onSearch={setQuery} placeholder="Search players" />
      <AdminDataTable
        rows={filtered}
        rowKey={(row) => row.id}
        resetKey={query}
        empty="No leaderboard rows match that search."
        columns={[
          { key: "rank", header: "#", render: (_row, index) => index + 1 },
          {
            key: "player",
            header: "Player",
            render: (row) => (
              <div>
                <p className="font-semibold">{row.displayName}</p>
                <p className="text-xs text-[#e8f5e9]/50">{row.phone}</p>
              </div>
            ),
          },
          { key: "xp", header: "XP", render: (row) => row.xp.toLocaleString() },
          { key: "level", header: "Level", render: (row) => row.level },
          {
            key: "hidden",
            header: "Visibility",
            render: (row) => (
              <AdminBadge tone={row.hiddenFromLeaderboard ? "warning" : "success"}>
                {row.hiddenFromLeaderboard ? "Hidden" : "Visible"}
              </AdminBadge>
            ),
          },
          {
            key: "actions",
            header: "Actions",
            render: (row) => (
              <AdminActionButton
                onClick={() =>
                  void updatePlayerAdmin({
                    data: { id: row.id, hiddenFromLeaderboard: !row.hiddenFromLeaderboard },
                  }).then(() => router.invalidate())
                }
              >
                {row.hiddenFromLeaderboard ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                {row.hiddenFromLeaderboard ? "Show" : "Hide"}
              </AdminActionButton>
            ),
          },
        ]}
      />
      <AdminConfirm
        open={confirmSeason}
        title="Start a new season?"
        description="Every player XP will reset to 0 and the season number will increase."
        confirmLabel="Reset season"
        danger
        onCancel={() => setConfirmSeason(false)}
        onConfirm={() => {
          setConfirmSeason(false);
          void startNewSeason().then(() => router.invalidate());
        }}
      />
    </div>
  );
}

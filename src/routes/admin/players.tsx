import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Pencil } from "lucide-react";
import { AdminField, adminButtonClass, adminInputClass } from "@/components/admin/AdminShell";
import {
  AdminActionButton,
  AdminBadge,
  AdminDataTable,
  AdminModal,
  AdminPageHeader,
  AdminToolbar,
  adminGhostButtonClass,
  matchesQuery,
} from "@/components/admin/AdminUi";
import { listPlayers, updatePlayerAdmin } from "@/lib/admin-fns";

export const Route = createFileRoute("/admin/players")({
  loader: () => listPlayers({ data: {} }),
  component: AdminPlayersPage,
});

type PlayerRow = Awaited<ReturnType<typeof listPlayers>>[number];

function AdminPlayersPage() {
  const players = Route.useLoaderData();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<"all" | "active" | "banned">("all");
  const [editing, setEditing] = useState<PlayerRow | null>(null);
  const rows = useMemo(
    () =>
      players.filter(
        (player) =>
          (status === "all" || player.status === status) &&
          matchesQuery(query, player.displayName, player.phone, player.region, player.status),
      ),
    [players, query, status],
  );

  return (
    <div>
      <AdminPageHeader title="Players" description="Search player accounts, then open a row to update XP, status, or password." />
      <AdminToolbar search={query} onSearch={setQuery} placeholder="Search name, phone, or region">
        {(["all", "active", "banned"] as const).map((id) => (
          <button
            key={id}
            type="button"
            onClick={() => setStatus(id)}
            className={`rounded-full px-3 py-1.5 text-xs capitalize ${
              status === id ? "bg-[#d4af37] font-semibold text-[#1a1404]" : "bg-white/5 text-[#e8f5e9]/75"
            }`}
          >
            {id}
          </button>
        ))}
      </AdminToolbar>
      <AdminDataTable
        rows={rows}
        rowKey={(row) => row.id}
        resetKey={`${query}-${status}`}
        empty="No players match those filters."
        columns={[
          {
            key: "player",
            header: "Player",
            render: (player) => (
              <div>
                <p className="font-semibold">{player.displayName}</p>
                <p className="text-xs text-[#e8f5e9]/50">{player.phone}</p>
              </div>
            ),
          },
          { key: "region", header: "Region", render: (player) => player.region },
          { key: "level", header: "Level", render: (player) => player.level },
          { key: "xp", header: "XP", render: (player) => player.xp.toLocaleString() },
          {
            key: "status",
            header: "Status",
            render: (player) => (
              <AdminBadge tone={player.status === "banned" ? "danger" : "success"}>{player.status}</AdminBadge>
            ),
          },
          {
            key: "board",
            header: "Leaderboard",
            render: (player) => (player.hiddenFromLeaderboard ? "Hidden" : "Visible"),
          },
          {
            key: "actions",
            header: "Actions",
            render: (player) => (
              <AdminActionButton onClick={() => setEditing(player)}>
                <Pencil className="h-3.5 w-3.5" />
                Edit
              </AdminActionButton>
            ),
          },
        ]}
      />
      {editing ? (
        <PlayerEditor
          player={editing}
          onClose={() => setEditing(null)}
          onSaved={async () => {
            setEditing(null);
            await router.invalidate();
          }}
        />
      ) : null}
    </div>
  );
}

function PlayerEditor({
  player,
  onClose,
  onSaved,
}: {
  player: PlayerRow;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const [xp, setXp] = useState(player.xp);
  const [status, setStatus] = useState(player.status);
  const [hidden, setHidden] = useState(player.hiddenFromLeaderboard);
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState(player.displayName);
  const [busy, setBusy] = useState(false);

  return (
    <AdminModal
      open
      title={player.displayName}
      description={`${player.phone} · Level ${player.level} · ${player.puzzlesCompleted} rounds won`}
      onClose={onClose}
      footer={
        <>
          <button type="button" className={adminGhostButtonClass} onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className={adminButtonClass}
            disabled={busy}
            onClick={() => {
              setBusy(true);
              void updatePlayerAdmin({
                data: {
                  id: player.id,
                  xp,
                  status,
                  hiddenFromLeaderboard: hidden,
                  displayName,
                  ...(password ? { password } : {}),
                },
              }).then(onSaved);
            }}
          >
            {busy ? "Saving…" : "Save player"}
          </button>
        </>
      }
    >
      <div className="grid gap-3 md:grid-cols-2">
        <AdminField label="Display name">
          <input className={adminInputClass} value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
        </AdminField>
        <AdminField label="XP">
          <input className={adminInputClass} type="number" value={xp} onChange={(e) => setXp(Number(e.target.value))} />
        </AdminField>
        <AdminField label="Status">
          <select className={adminInputClass} value={status} onChange={(e) => setStatus(e.target.value as "active" | "banned")}>
            <option value="active">active</option>
            <option value="banned">banned</option>
          </select>
        </AdminField>
        <AdminField label="Reset password">
          <input className={adminInputClass} type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </AdminField>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={hidden} onChange={(e) => setHidden(e.target.checked)} />
          Hide from leaderboard
        </label>
      </div>
    </AdminModal>
  );
}

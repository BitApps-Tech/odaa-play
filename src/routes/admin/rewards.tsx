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
import { listRewardsAdmin, saveRewardAdmin } from "@/lib/admin-fns";

export const Route = createFileRoute("/admin/rewards")({
  loader: () => listRewardsAdmin(),
  component: AdminRewardsPage,
});

type RewardRow = Awaited<ReturnType<typeof listRewardsAdmin>>[number];

function AdminRewardsPage() {
  const rewards = Route.useLoaderData();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<RewardRow | null>(null);
  const rows = useMemo(
    () => rewards.filter((reward) => matchesQuery(query, reward.id, reward.cost, reward.stock, reward.active)),
    [rewards, query],
  );

  return (
    <div>
      <AdminPageHeader title="Rewards" description="Review shop items, then edit XP cost, stock, and visibility." />
      <AdminToolbar search={query} onSearch={setQuery} placeholder="Search rewards" />
      <AdminDataTable
        rows={rows}
        rowKey={(row) => row.id}
        resetKey={query}
        empty="No rewards match that search."
        columns={[
          { key: "id", header: "Reward", render: (reward) => <span className="font-semibold">{reward.id}</span> },
          { key: "cost", header: "XP cost", render: (reward) => reward.cost },
          { key: "stock", header: "Stock", render: (reward) => reward.stock },
          {
            key: "status",
            header: "Status",
            render: (reward) => <AdminBadge tone={reward.active ? "success" : "neutral"}>{reward.active ? "Active" : "Hidden"}</AdminBadge>,
          },
          {
            key: "actions",
            header: "Actions",
            render: (reward) => (
              <AdminActionButton onClick={() => setEditing(reward)}>
                <Pencil className="h-3.5 w-3.5" />
                Edit
              </AdminActionButton>
            ),
          },
        ]}
      />
      {editing ? (
        <RewardEditor
          reward={editing}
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

function RewardEditor({
  reward,
  onClose,
  onSaved,
}: {
  reward: RewardRow;
  onClose: () => void;
  onSaved: () => Promise<unknown>;
}) {
  const [cost, setCost] = useState(reward.cost);
  const [stock, setStock] = useState(reward.stock);
  const [active, setActive] = useState(reward.active);
  return (
    <AdminModal
      open
      title={reward.id}
      description="Update this reward shop item."
      onClose={onClose}
      footer={
        <>
          <button type="button" className={adminGhostButtonClass} onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className={adminButtonClass}
            onClick={() => void saveRewardAdmin({ data: { id: reward.id, cost, stock, active } }).then(onSaved)}
          >
            Save reward
          </button>
        </>
      }
    >
      <div className="grid gap-3 md:grid-cols-2">
        <AdminField label="XP cost">
          <input className={adminInputClass} type="number" value={cost} onChange={(e) => setCost(Number(e.target.value))} />
        </AdminField>
        <AdminField label="Stock">
          <input className={adminInputClass} type="number" value={stock} onChange={(e) => setStock(Number(e.target.value))} />
        </AdminField>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} /> Active
        </label>
      </div>
    </AdminModal>
  );
}

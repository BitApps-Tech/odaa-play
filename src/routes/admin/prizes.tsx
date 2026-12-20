import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Pencil } from "lucide-react";
import { AdminCard, AdminField, adminButtonClass, adminInputClass } from "@/components/admin/AdminShell";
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
import { questGameIds } from "@/lib/quest-games";
import { adminGameLabel } from "@/lib/admin-games";
import { listPrizeAdmin, savePrizeCampaign, savePrizeTier, updatePayoutStatus } from "@/lib/admin-fns";

export const Route = createFileRoute("/admin/prizes")({
  loader: () => listPrizeAdmin(),
  component: AdminPrizesPage,
});

type PrizeData = Awaited<ReturnType<typeof listPrizeAdmin>>;

function AdminPrizesPage() {
  const data = Route.useLoaderData();
  const router = useRouter();
  const campaign = data.campaigns[0];
  const [tierQuery, setTierQuery] = useState("");
  const [drawQuery, setDrawQuery] = useState("");
  const [editingTier, setEditingTier] = useState<PrizeData["tiers"][number] | null>(null);
  const tiers = useMemo(
    () => data.tiers.filter((tier) => matchesQuery(tierQuery, tier.name, tier.valueEtb, tier.winChancePercent)),
    [data.tiers, tierQuery],
  );
  const draws = useMemo(
    () => data.draws.filter((draw) => matchesQuery(drawQuery, draw.id, draw.userId, draw.payoutStatus, draw.won)),
    [data.draws, drawQuery],
  );

  async function refresh() {
    await router.invalidate();
  }

  return (
    <div className="grid gap-8">
      <AdminPageHeader
        title="Odds & prizes"
        description="Skill wins come from game settings. After a win, the server rolls prize tiers by chance and remaining stock."
      />
      {campaign ? <CampaignEditor campaign={campaign} onSaved={refresh} /> : null}
      <section>
        <h2 className="font-display text-xl font-bold text-[#e4c15a]">Prize tiers</h2>
        <AdminToolbar search={tierQuery} onSearch={setTierQuery} placeholder="Search prize tiers" />
        <AdminDataTable
          rows={tiers}
          rowKey={(row) => row.id}
          resetKey={tierQuery}
          empty="No prize tiers yet."
          columns={[
            { key: "name", header: "Prize", render: (tier) => <span className="font-semibold">{tier.name}</span> },
            { key: "etb", header: "ETB", render: (tier) => tier.valueEtb },
            { key: "xp", header: "XP", render: (tier) => tier.valueXp },
            { key: "chance", header: "Chance", render: (tier) => `${tier.winChancePercent}%` },
            { key: "stock", header: "Stock", render: (tier) => `${tier.remainingStock} / ${tier.dailyStock}` },
            {
              key: "actions",
              header: "Actions",
              render: (tier) => (
                <AdminActionButton onClick={() => setEditingTier(tier)}>
                  <Pencil className="h-3.5 w-3.5" />
                  Edit
                </AdminActionButton>
              ),
            },
          ]}
        />
      </section>
      <section>
        <h2 className="font-display text-xl font-bold text-[#e4c15a]">Draw log and payouts</h2>
        <AdminToolbar search={drawQuery} onSearch={setDrawQuery} placeholder="Search draws" />
        <AdminDataTable
          rows={draws}
          rowKey={(row) => row.id}
          resetKey={drawQuery}
          empty="No prize draws yet."
          columns={[
            { key: "id", header: "ID", render: (draw) => draw.id },
            { key: "user", header: "User", render: (draw) => `#${draw.userId}` },
            {
              key: "won",
              header: "Result",
              render: (draw) => <AdminBadge tone={draw.won ? "success" : "neutral"}>{draw.won ? "Won" : "Miss"}</AdminBadge>,
            },
            {
              key: "status",
              header: "Payout",
              render: (draw) => (
                <AdminBadge
                  tone={
                    draw.payoutStatus === "paid"
                      ? "success"
                      : draw.payoutStatus === "pending"
                        ? "warning"
                        : draw.payoutStatus === "rejected"
                          ? "danger"
                          : "neutral"
                  }
                >
                  {draw.payoutStatus}
                </AdminBadge>
              ),
            },
            {
              key: "actions",
              header: "Actions",
              render: (draw) =>
                draw.payoutStatus === "pending" ? (
                  <div className="flex flex-wrap gap-2">
                    <AdminActionButton
                      onClick={() => void updatePayoutStatus({ data: { id: draw.id, payoutStatus: "paid" } }).then(refresh)}
                    >
                      Mark paid
                    </AdminActionButton>
                    <AdminActionButton
                      tone="danger"
                      onClick={() =>
                        void updatePayoutStatus({ data: { id: draw.id, payoutStatus: "rejected" } }).then(refresh)
                      }
                    >
                      Reject
                    </AdminActionButton>
                  </div>
                ) : (
                  <span className="text-xs text-[#e8f5e9]/40">—</span>
                ),
            },
          ]}
        />
      </section>
      {editingTier ? (
        <TierEditor
          tier={editingTier}
          onClose={() => setEditingTier(null)}
          onSaved={async () => {
            setEditingTier(null);
            await refresh();
          }}
        />
      ) : null}
    </div>
  );
}

function CampaignEditor({
  campaign,
  onSaved,
}: {
  campaign: PrizeData["campaigns"][number];
  onSaved: () => Promise<void>;
}) {
  const [name, setName] = useState(campaign.name);
  const [active, setActive] = useState(campaign.active);
  const [entryFeeEtb, setEntryFeeEtb] = useState(campaign.entryFeeEtb);
  const [dailyPlayCap, setDailyPlayCap] = useState(campaign.dailyPlayCap);
  const [qualifyingGames, setQualifyingGames] = useState<string[]>(campaign.qualifyingGames);

  return (
    <AdminCard title="Prize campaign">
      <div className="grid gap-3 md:grid-cols-2">
        <AdminField label="Name">
          <input className={adminInputClass} value={name} onChange={(e) => setName(e.target.value)} />
        </AdminField>
        <AdminField label="Entry fee ETB">
          <input className={adminInputClass} type="number" value={entryFeeEtb} onChange={(e) => setEntryFeeEtb(Number(e.target.value))} />
        </AdminField>
        <AdminField label="Daily play cap">
          <input className={adminInputClass} type="number" value={dailyPlayCap} onChange={(e) => setDailyPlayCap(Number(e.target.value))} />
        </AdminField>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} />
          Campaign live
        </label>
      </div>
      <p className="mt-4 text-sm text-[#e8f5e9]/70">Qualifying games</p>
      <div className="mt-2 flex flex-wrap gap-3">
        {questGameIds.map((id) => (
          <label key={id} className="flex items-center gap-2 rounded-full bg-white/5 px-3 py-1 text-sm">
            <input
              type="checkbox"
              checked={qualifyingGames.includes(id)}
              onChange={(e) =>
                setQualifyingGames((current) =>
                  e.target.checked ? [...current, id] : current.filter((game) => game !== id),
                )
              }
            />
            {adminGameLabel(id)}
          </label>
        ))}
      </div>
      <button
        type="button"
        className={`${adminButtonClass} mt-4`}
        onClick={() =>
          void savePrizeCampaign({
            data: { id: campaign.id, name, active, entryFeeEtb, dailyPlayCap, qualifyingGames },
          }).then(onSaved)
        }
      >
        Save campaign
      </button>
    </AdminCard>
  );
}

function TierEditor({
  tier,
  onClose,
  onSaved,
}: {
  tier: PrizeData["tiers"][number];
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const [name, setName] = useState(tier.name);
  const [valueEtb, setValueEtb] = useState(tier.valueEtb);
  const [valueXp, setValueXp] = useState(tier.valueXp);
  const [winChancePercent, setWinChancePercent] = useState(tier.winChancePercent);
  const [dailyStock, setDailyStock] = useState(tier.dailyStock);
  const [remainingStock, setRemainingStock] = useState(tier.remainingStock);

  return (
    <AdminModal
      open
      title={tier.name}
      description="Update prize value, chance, and stock."
      onClose={onClose}
      footer={
        <>
          <button type="button" className={adminGhostButtonClass} onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className={adminButtonClass}
            onClick={() =>
              void savePrizeTier({
                data: {
                  id: tier.id,
                  campaignId: tier.campaignId,
                  name,
                  valueEtb,
                  valueXp,
                  winChancePercent,
                  dailyStock,
                  remainingStock,
                },
              }).then(onSaved)
            }
          >
            Save tier
          </button>
        </>
      }
    >
      <div className="grid gap-3 md:grid-cols-2">
        <AdminField label="Prize name">
          <input className={adminInputClass} value={name} onChange={(e) => setName(e.target.value)} />
        </AdminField>
        <AdminField label="Value ETB">
          <input className={adminInputClass} type="number" value={valueEtb} onChange={(e) => setValueEtb(Number(e.target.value))} />
        </AdminField>
        <AdminField label="Value XP">
          <input className={adminInputClass} type="number" value={valueXp} onChange={(e) => setValueXp(Number(e.target.value))} />
        </AdminField>
        <AdminField label="Win chance %">
          <input
            className={adminInputClass}
            type="number"
            value={winChancePercent}
            onChange={(e) => setWinChancePercent(Number(e.target.value))}
          />
        </AdminField>
        <AdminField label="Daily stock">
          <input className={adminInputClass} type="number" value={dailyStock} onChange={(e) => setDailyStock(Number(e.target.value))} />
        </AdminField>
        <AdminField label="Remaining stock">
          <input
            className={adminInputClass}
            type="number"
            value={remainingStock}
            onChange={(e) => setRemainingStock(Number(e.target.value))}
          />
        </AdminField>
      </div>
    </AdminModal>
  );
}

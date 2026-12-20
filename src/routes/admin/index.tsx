import { createFileRoute, Link } from "@tanstack/react-router";
import { AdminCard } from "@/components/admin/AdminShell";
import { AdminBadge, AdminDataTable, AdminPageHeader } from "@/components/admin/AdminUi";
import { getAdminDashboard, listAuditLogs } from "@/lib/admin-fns";

export const Route = createFileRoute("/admin/")({
  loader: async () => ({
    stats: await getAdminDashboard(),
    logs: await listAuditLogs(),
  }),
  component: AdminDashboard,
});

function AdminDashboard() {
  const { stats, logs } = Route.useLoaderData();
  const cards = [
    { label: "Active players today", value: stats.activeToday },
    { label: "Rounds played", value: stats.rounds },
    { label: "Win rate", value: `${stats.winRate}%` },
    { label: "XP issued", value: stats.xpIssued.toLocaleString() },
    { label: "Prize draws", value: stats.draws },
    { label: "Pending payouts", value: stats.pendingPayouts },
    { label: "Registered players", value: stats.players },
  ];

  return (
    <div>
      <AdminPageHeader
        title="Dashboard"
        description="Live totals and the latest admin activity from the Odaa Play database."
        actions={
          <Link to="/admin/games" className="inline-flex h-10 items-center rounded-xl bg-[#d4af37] px-4 text-sm font-semibold text-[#1a1404]">
            Manage games
          </Link>
        }
      />
      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <AdminCard key={card.label}>
            <p className="text-xs tracking-widest text-[#e8f5e9]/50 uppercase">{card.label}</p>
            <p className="mt-2 font-display text-3xl font-bold">{card.value}</p>
          </AdminCard>
        ))}
      </div>
      <div className="mt-8">
        <h2 className="font-display text-xl font-bold text-[#e4c15a]">Recent activity</h2>
        <AdminDataTable
          rows={logs}
          rowKey={(row) => row.id}
          empty="No admin changes yet."
          pageSize={8}
          columns={[
            { key: "when", header: "When", render: (row) => new Date(row.createdAt).toLocaleString() },
            {
              key: "action",
              header: "Action",
              render: (row) => <AdminBadge tone="gold">{row.action}</AdminBadge>,
            },
            { key: "table", header: "Module", render: (row) => row.tableName },
            { key: "admin", header: "Admin", render: (row) => `#${row.adminId}` },
          ]}
        />
      </div>
    </div>
  );
}

import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Eye } from "lucide-react";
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
import { listAuditLogs } from "@/lib/admin-fns";

export const Route = createFileRoute("/admin/audit")({
  loader: () => listAuditLogs(),
  component: AdminAuditPage,
});

type AuditRow = Awaited<ReturnType<typeof listAuditLogs>>[number];

function AdminAuditPage() {
  const logs = Route.useLoaderData();
  const [query, setQuery] = useState("");
  const [viewing, setViewing] = useState<AuditRow | null>(null);
  const rows = useMemo(
    () => logs.filter((row) => matchesQuery(query, row.action, row.tableName, row.adminId, row.createdAt)),
    [logs, query],
  );

  return (
    <div>
      <AdminPageHeader title="Audit log" description="Review every admin change. Open a row to inspect before and after values." />
      <AdminToolbar search={query} onSearch={setQuery} placeholder="Search action or module" />
      <AdminDataTable
        rows={rows}
        rowKey={(row) => row.id}
        resetKey={query}
        empty="No admin changes yet."
        columns={[
          { key: "when", header: "When", render: (row) => new Date(row.createdAt).toLocaleString() },
          { key: "action", header: "Action", render: (row) => <AdminBadge tone="gold">{row.action}</AdminBadge> },
          { key: "table", header: "Module", render: (row) => row.tableName },
          { key: "admin", header: "Admin", render: (row) => `#${row.adminId}` },
          {
            key: "actions",
            header: "Actions",
            render: (row) => (
              <AdminActionButton onClick={() => setViewing(row)}>
                <Eye className="h-3.5 w-3.5" />
                View
              </AdminActionButton>
            ),
          },
        ]}
      />
      {viewing ? (
        <AdminModal
          open
          wide
          title={`${viewing.action} · ${viewing.tableName}`}
          description={`${new Date(viewing.createdAt).toLocaleString()} · admin #${viewing.adminId}`}
          onClose={() => setViewing(null)}
          footer={
            <button type="button" className={adminGhostButtonClass} onClick={() => setViewing(null)}>
              Close
            </button>
          }
        >
          <pre className="overflow-x-auto rounded-xl border border-[#d4af37]/15 bg-[#07140e] p-4 text-xs text-[#e8f5e9]/75">
            {JSON.stringify({ before: JSON.parse(viewing.beforeJson), after: JSON.parse(viewing.afterJson) }, null, 2)}
          </pre>
        </AdminModal>
      ) : null}
    </div>
  );
}

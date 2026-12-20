import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { AdminCard, AdminField, adminButtonClass, adminInputClass } from "@/components/admin/AdminShell";
import { AdminPageHeader } from "@/components/admin/AdminUi";
import { listAdminContent, saveSiteSettings } from "@/lib/admin-fns";

export const Route = createFileRoute("/admin/settings")({
  loader: () => listAdminContent(),
  component: AdminSettingsPage,
});

function AdminSettingsPage() {
  const data = Route.useLoaderData();
  const settings = data.settings;
  const router = useRouter();
  const [bannerEnabled, setBannerEnabled] = useState(settings?.bannerEnabled ?? true);
  const [maintenance, setMaintenance] = useState(settings?.maintenance ?? false);
  const [slogan, setSlogan] = useState(settings?.slogan ?? "");
  const [sourceLine, setSourceLine] = useState(settings?.sourceLine ?? "");
  const [wordSearchSize, setWordSearchSize] = useState(settings?.wordSearchSize ?? 10);
  const [saved, setSaved] = useState(false);

  return (
    <div>
      <AdminPageHeader title="Site settings" description="Control the public banner, maintenance mode, and shared game copy." />
      <div className="mt-6 max-w-2xl">
        <AdminCard>
          <div className="grid gap-4">
            <label className="flex items-center justify-between gap-3 rounded-xl border border-[#d4af37]/15 bg-[#07140e] px-4 py-3 text-sm">
              Show games banner
              <input type="checkbox" checked={bannerEnabled} onChange={(e) => setBannerEnabled(e.target.checked)} />
            </label>
            <label className="flex items-center justify-between gap-3 rounded-xl border border-[#d4af37]/15 bg-[#07140e] px-4 py-3 text-sm">
              Maintenance mode
              <input type="checkbox" checked={maintenance} onChange={(e) => setMaintenance(e.target.checked)} />
            </label>
            <AdminField label="Slogan">
              <input className={adminInputClass} value={slogan} onChange={(e) => setSlogan(e.target.value)} />
            </AdminField>
            <AdminField label="OCTB source line">
              <input className={adminInputClass} value={sourceLine} onChange={(e) => setSourceLine(e.target.value)} />
            </AdminField>
            <AdminField label="Word search grid size">
              <input
                className={adminInputClass}
                type="number"
                value={wordSearchSize}
                onChange={(e) => setWordSearchSize(Number(e.target.value))}
              />
            </AdminField>
            <button
              type="button"
              className={adminButtonClass}
              onClick={() =>
                void saveSiteSettings({
                  data: { bannerEnabled, maintenance, slogan, sourceLine, wordSearchSize },
                }).then(async () => {
                  setSaved(true);
                  await router.invalidate();
                })
              }
            >
              Save settings
            </button>
            {saved ? <p className="text-sm text-[#e4c15a]">Saved.</p> : null}
          </div>
        </AdminCard>
      </div>
    </div>
  );
}

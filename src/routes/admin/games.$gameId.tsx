import { createFileRoute, Link, redirect, useRouter } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { useState } from "react";
import { GameEditor } from "@/components/admin/GameEditor";
import { AdminPageHeader } from "@/components/admin/AdminUi";
import { adminGameLabel } from "@/lib/admin-games";
import { getAdminGame, updateAdminGame } from "@/lib/admin-fns";

export const Route = createFileRoute("/admin/games/$gameId")({
  loader: async ({ params }) => {
    const game = await getAdminGame({ data: { id: params.gameId } });
    if (!game) throw redirect({ to: "/admin/games" });
    return game;
  },
  component: AdminGameDetailPage,
});

function AdminGameDetailPage() {
  const game = Route.useLoaderData();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);

  return (
    <div>
      <Link
        to="/admin/games"
        activeOptions={{ exact: true }}
        className="inline-flex items-center gap-2 text-sm text-[#e8f5e9]/70 hover:text-[#e4c15a]"
      >
        <ArrowLeft className="h-4 w-4" />
        All games
      </Link>
      <div className="mt-4">
        <AdminPageHeader
          title={adminGameLabel(game.id)}
          description="Edit this game’s availability, timer, XP, and win rules."
        />
      </div>
      {saved ? <p className="mt-3 text-sm text-[#b7f0c6]">Game settings saved.</p> : null}
      <div className="mt-6">
        <GameEditor
          key={game.id}
          game={game}
          busy={busy}
          onSave={async (payload) => {
            setBusy(true);
            setSaved(false);
            await updateAdminGame({ data: payload });
            await router.invalidate();
            setBusy(false);
            setSaved(true);
          }}
        />
      </div>
    </div>
  );
}

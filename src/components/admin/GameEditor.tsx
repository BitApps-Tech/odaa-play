import { useState } from "react";
import { AdminCard, AdminField, adminButtonClass, adminInputClass } from "@/components/admin/AdminShell";
import { adminGameLabel, adminGameMeta, isAdminGameId } from "@/lib/admin-games";
import type { listAdminGames } from "@/lib/admin-fns";

export type AdminGame = Awaited<ReturnType<typeof listAdminGames>>[number];

export function GameEditor({
  game,
  busy,
  onSave,
}: {
  game: AdminGame;
  busy: boolean;
  onSave: (payload: {
    id: string;
    enabled: boolean;
    timerSeconds: number;
    xp: number;
    winXp: number;
    timeoutXp: number;
    minCorrect: number;
    requireFullComplete: boolean;
    difficulty: Record<string, number | string | boolean>;
  }) => Promise<void>;
}) {
  const meta = isAdminGameId(game.id) ? adminGameMeta[game.id] : null;
  const [enabled, setEnabled] = useState(Boolean(game.enabled));
  const [timerSeconds, setTimerSeconds] = useState(game.timerSeconds);
  const [xp, setXp] = useState(game.xp);
  const [winXp, setWinXp] = useState(game.settings?.winXp ?? game.xp);
  const [timeoutXp, setTimeoutXp] = useState(game.settings?.timeoutXp ?? 0);
  const [minCorrect, setMinCorrect] = useState(game.settings?.minCorrect ?? 0);
  const [requireFullComplete, setRequireFullComplete] = useState(game.settings?.requireFullComplete ?? true);
  const [difficultyText, setDifficultyText] = useState(JSON.stringify(game.difficulty ?? {}, null, 2));
  const [error, setError] = useState<string | null>(null);

  return (
    <AdminCard>
      <div className="mb-5">
        <p className="text-xs tracking-widest text-[#e8f5e9]/50 uppercase">{meta?.category ?? game.category}</p>
        <p className="mt-1 text-sm text-[#e8f5e9]/65">{meta?.blurb ?? "Game settings and win rules."}</p>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} />
          Enabled
        </label>
        <AdminField label="Timer seconds">
          <input
            className={adminInputClass}
            type="number"
            value={timerSeconds}
            onChange={(e) => setTimerSeconds(Number(e.target.value))}
          />
        </AdminField>
        <AdminField label="Card XP">
          <input className={adminInputClass} type="number" value={xp} onChange={(e) => setXp(Number(e.target.value))} />
        </AdminField>
        <AdminField label="XP on win">
          <input className={adminInputClass} type="number" value={winXp} onChange={(e) => setWinXp(Number(e.target.value))} />
        </AdminField>
        <AdminField label="XP on timeout">
          <input
            className={adminInputClass}
            type="number"
            value={timeoutXp}
            onChange={(e) => setTimeoutXp(Number(e.target.value))}
          />
        </AdminField>
        <AdminField label="Minimum correct to win">
          <input
            className={adminInputClass}
            type="number"
            value={minCorrect}
            onChange={(e) => setMinCorrect(Number(e.target.value))}
          />
        </AdminField>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={requireFullComplete}
            onChange={(e) => setRequireFullComplete(e.target.checked)}
          />
          Require full complete
        </label>
        <AdminField label="Difficulty JSON">
          <textarea
            className={`${adminInputClass} h-24 py-2`}
            value={difficultyText}
            onChange={(e) => setDifficultyText(e.target.value)}
          />
        </AdminField>
      </div>
      <div className="mt-4 rounded-xl border border-[#d4af37]/20 p-4">
        <p className="text-xs tracking-widest text-[#e8f5e9]/50 uppercase">Picker preview</p>
        <p className="mt-2 font-display text-xl font-bold">{adminGameLabel(game.id)}</p>
        <p className="text-sm text-[#e8f5e9]/70">
          {winXp} XP · {timerSeconds}s · {enabled ? "Visible" : "Hidden"}
        </p>
      </div>
      {error ? <p className="mt-3 text-sm text-[#f0b4b4]">{error}</p> : null}
      <button
        type="button"
        disabled={busy}
        className={`${adminButtonClass} mt-4`}
        onClick={() => {
          let difficulty: Record<string, number | string | boolean> = {};
          try {
            const parsed = JSON.parse(difficultyText) as unknown;
            if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
              setError("Difficulty JSON must be an object.");
              return;
            }
            difficulty = parsed as Record<string, number | string | boolean>;
          } catch {
            setError("Difficulty JSON is invalid.");
            return;
          }
          setError(null);
          void onSave({
            id: game.id,
            enabled,
            timerSeconds,
            xp,
            winXp,
            timeoutXp,
            minCorrect,
            requireFullComplete,
            difficulty,
          });
        }}
      >
        {busy ? "Saving…" : "Save game"}
      </button>
    </AdminCard>
  );
}

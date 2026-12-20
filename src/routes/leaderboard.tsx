import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { Gift, Sparkles } from "lucide-react";
import { Page } from "@/components/gadaa/Page";
import { regionIds } from "@/lib/gadaa-data";
import { fill, useI18n } from "@/lib/i18n";
import { getLeaderboardData, redeemReward } from "@/lib/player-fns";

export const Route = createFileRoute("/leaderboard")({
  head: () => ({
    meta: [{ title: "Leaderboard — Odaa Play" }],
  }),
  loader: () => getLeaderboardData(),
  component: Leaderboard,
});

function badgeForLevel(level: number) {
  if (level >= 12) return "Abbaa Gadaa";
  if (level >= 10) return "Odaa Keeper";
  if (level >= 8) return "Buna Master";
  if (level >= 6) return "Irreechaa Guide";
  if (level >= 4) return "Lake Walker";
  return "Odaa Explorer";
}

function Leaderboard() {
  const { t } = useI18n();
  const router = useRouter();
  const data = Route.useLoaderData();
  const [region, setRegion] = useState<string>("all");
  const [busy, setBusy] = useState<string | null>(null);
  const rows = data.rows.filter((r) => region === "all" || r.region === region);
  const xp = data.player?.xp ?? 0;

  return (
    <Page
      eyebrow={t.leaderboard.eyebrow}
      title={t.leaderboard.title}
      intro={t.leaderboard.intro}
    >
      <section>
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 sm:flex sm:justify-between">
          <h2 className="truncate text-xl font-bold">{t.leaderboard.standings}</h2>
          <div className="flex flex-wrap gap-2">
            {regionIds.map((r) => (
              <button
                key={r}
                onClick={() => setRegion(r)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  region === r
                    ? "bg-primary text-primary-foreground"
                    : "glass text-muted-foreground hover:text-foreground"
                }`}
              >
                {t.leaderboard.regions[r] ?? r}
              </button>
            ))}
          </div>
        </div>

        <div className="glass mt-5 overflow-hidden rounded-2xl">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[34rem] text-sm">
              <thead>
                <tr className="border-b border-border text-left text-[11px] tracking-widest text-muted-foreground uppercase">
                  <th className="px-4 py-3">#</th>
                  <th className="px-4 py-3">{t.leaderboard.player}</th>
                  <th className="px-4 py-3">{t.leaderboard.region}</th>
                  <th className="px-4 py-3">{t.leaderboard.titleCol}</th>
                  <th className="px-4 py-3 text-right">XP</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => {
                  const badge = badgeForLevel(r.level);
                  return (
                    <tr
                      key={r.id}
                      className={`border-b border-border/60 last:border-0 ${
                        r.me ? "bg-primary/12 ring-1 ring-primary/40 ring-inset" : ""
                      }`}
                    >
                      <td className="px-4 py-3 font-display font-bold text-gold">{r.rank}</td>
                      <td className="px-4 py-3 font-medium">
                        {r.name}
                        {r.me && (
                          <span className="ml-2 rounded-full bg-primary px-2 py-0.5 text-[10px] text-primary-foreground">
                            {t.common.you}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {t.leaderboard.regions[r.region] ?? r.region}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        Lv{r.level} · {t.leaderboard.badges[badge] ?? badge}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold">
                        {r.xp.toLocaleString()}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
        <p className="mt-3 text-xs text-muted-foreground">
          {data.player
            ? fill(t.leaderboard.rankNote, { rank: data.rank, xp: xp.toLocaleString() })
            : t.leaderboard.guestRankNote}
        </p>
      </section>

      <section>
        <h2 className="text-xl font-bold">{t.leaderboard.store}</h2>
        <div className="mt-5 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {data.rewards.map((r) => {
            const copy = t.leaderboard.rewards[r.id];
            if (!copy) return null;
            const affordable = Boolean(data.player) && xp >= r.cost;
            return (
              <div key={r.id} className="glass hover-lift rounded-2xl p-6">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-gold/15 text-gold ring-1 ring-gold/40">
                  <Gift className="h-5 w-5" />
                </span>
                <p className="mt-4 text-[11px] tracking-widest text-muted-foreground uppercase">
                  {copy.kind}
                </p>
                <h3 className="mt-1 text-base font-bold">{copy.name}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{copy.note}</p>
                <div className="mt-5 flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-sm font-semibold text-gold">
                    <Sparkles className="h-4 w-4" />
                    {r.cost.toLocaleString()} XP
                  </span>
                  {data.player ? (
                    <button
                      disabled={!affordable || busy === r.id}
                      onClick={() => {
                        setBusy(r.id);
                        void redeemReward({ data: { id: r.id } })
                          .then(() => router.invalidate())
                          .finally(() => setBusy(null));
                      }}
                      className="rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground transition-transform hover:scale-105 disabled:cursor-not-allowed disabled:bg-secondary disabled:text-muted-foreground disabled:hover:scale-100"
                    >
                      {affordable ? t.leaderboard.redeem : t.leaderboard.locked}
                    </button>
                  ) : (
                    <Link
                      to="/login"
                      className="rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground"
                    >
                      {t.nav.signIn}
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </Page>
  );
}

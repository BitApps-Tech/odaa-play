import { useMemo, useState } from "react";
import { Check, X } from "lucide-react";
import { GameRound } from "./GameRound";
import { factChecks as fallbackFacts } from "@/lib/gadaa-data";
import { fill, useI18n } from "@/lib/i18n";
import { useGameConfig, usePlayCatalog } from "@/lib/play-catalog";
import { difficultyNumber, pickRound, useRoundSeed } from "@/lib/play-round";
import { localized } from "@/lib/play-types";

export function FactCheck() {
  const { t, locale } = useI18n();
  const g = t.quests.factCheck;
  const catalog = usePlayCatalog();
  const config = useGameConfig("facts");
  const allFacts =
    catalog?.facts.length
      ? catalog.facts
      : fallbackFacts.map((item) => ({
          id: item.id,
          statementEn: t.quests.factCheckItems[item.id] ?? item.id,
          statementOm: t.quests.factCheckItems[item.id] ?? item.id,
          statementAm: t.quests.factCheckItems[item.id] ?? item.id,
          truth: item.truth,
          xp: 10,
        }));
  const { seed, reroll } = useRoundSeed("facts");
  const factChecks = useMemo(
    () => pickRound(allFacts, difficultyNumber(config.difficulty, "roundSize", 8), seed),
    [allFacts, config.difficulty, seed],
  );
  const [index, setIndex] = useState(0);
  const [choice, setChoice] = useState<boolean | null>(null);
  const [right, setRight] = useState(0);
  const item = factChecks[index];
  const done = index >= factChecks.length;
  const statement = item
    ? localized(locale, item.statementEn, item.statementOm, item.statementAm)
    : "";
  const correct = item ? choice === item.truth : false;
  const xpEach = item?.xp ?? 10;

  function pick(value: boolean) {
    if (!item || choice !== null) return;
    setChoice(value);
    if (value === item.truth) setRight((n) => n + 1);
  }

  function next() {
    setChoice(null);
    setIndex((n) => n + 1);
  }

  function reset() {
    setIndex(0);
    setChoice(null);
    setRight(0);
    reroll();
  }

  return (
    <GameRound id="facts" won={done} xp={right * xpEach} score={right} onReset={reset}>
    {item ? (
    <section className="mx-auto max-w-lg">
      <p className="text-sm text-muted-foreground">{g.intro}</p>
      <p className="mt-2 text-xs text-muted-foreground">
        {fill(g.progress, { n: index + 1, total: factChecks.length })}
      </p>

      <div className="glass mt-4 rounded-2xl p-6">
        <p className="font-display text-lg font-bold leading-snug">{statement}</p>
        <div className="mt-6 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => pick(true)}
            disabled={choice !== null}
            className={`rounded-xl px-4 py-3 text-sm font-semibold ${
              choice === null
                ? "bg-secondary hover:bg-accent"
                : item?.truth
                  ? "bg-gold/20 text-gold ring-1 ring-gold/60"
                  : choice === true
                    ? "bg-primary/20 ring-1 ring-primary/60"
                    : "bg-secondary opacity-60"
            }`}
          >
            {g.trueLabel}
          </button>
          <button
            type="button"
            onClick={() => pick(false)}
            disabled={choice !== null}
            className={`rounded-xl px-4 py-3 text-sm font-semibold ${
              choice === null
                ? "bg-secondary hover:bg-accent"
                : item && !item.truth
                  ? "bg-gold/20 text-gold ring-1 ring-gold/60"
                  : choice === false
                    ? "bg-primary/20 ring-1 ring-primary/60"
                    : "bg-secondary opacity-60"
            }`}
          >
            {g.falseLabel}
          </button>
        </div>

        {choice !== null && (
          <div className="mt-5 flex items-center justify-between gap-3">
            <p
              className={`flex items-center gap-1.5 text-xs font-semibold ${
                correct ? "text-gold" : "text-muted-foreground"
              }`}
            >
              {correct ? <Check className="h-4 w-4" /> : <X className="h-4 w-4" />}
              {correct ? g.trueLabel : t.map.wrong}
            </p>
            <button
              onClick={next}
              className="rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground"
            >
              {g.next}
            </button>
          </div>
        )}
      </div>
    </section>
    ) : (
      <div className="min-h-48" />
    )}
    </GameRound>
  );
}

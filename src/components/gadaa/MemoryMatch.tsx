import { useEffect, useMemo, useState } from "react";
import { Sparkles } from "lucide-react";
import { SiteScene, sceneType } from "./SiteScene";
import { seededShuffle } from "@/lib/site-games";
import type { MapSiteType } from "@/lib/oromia-map";

export type MemoryCardSource = {
  id: string;
  photoKey: string;
  label: string;
  imageUrl?: string;
};

type Card = MemoryCardSource & { key: string };

export function MemoryMatch({
  types,
  cards,
  seed,
  labels,
  prompt,
  wonLabel,
  xp,
  onWon,
}: {
  types?: MapSiteType[];
  cards?: MemoryCardSource[];
  seed: string;
  labels: Record<string, string>;
  prompt: string;
  wonLabel: string;
  xp: number;
  onWon?: () => void;
}) {
  const sources = useMemo<MemoryCardSource[]>(() => {
    if (cards?.length) return cards;
    return (types ?? []).map((type) => ({
      id: type,
      photoKey: type,
      label: labels[type] ?? type,
    }));
  }, [cards, labels, types]);

  const deck = useMemo<Card[]>(() => {
    const pairs = sources.flatMap((item) => [
      { ...item, key: `${item.id}-a` },
      { ...item, key: `${item.id}-b` },
    ]);
    return seededShuffle(pairs, seed);
  }, [seed, sources]);

  const [open, setOpen] = useState<string[]>([]);
  const [matched, setMatched] = useState<string[]>([]);
  const [lock, setLock] = useState(false);

  useEffect(() => {
    setOpen([]);
    setMatched([]);
    setLock(false);
  }, [seed]);

  const won = deck.length > 0 && matched.length === deck.length;

  useEffect(() => {
    if (won) onWon?.();
  }, [won, onWon]);

  function flip(card: Card) {
    if (lock || won || open.includes(card.key) || matched.includes(card.key)) return;
    const next = [...open, card.key];
    setOpen(next);
    if (next.length < 2) return;

    const [firstKey, secondKey] = next;
    const first = deck.find((c) => c.key === firstKey);
    const second = deck.find((c) => c.key === secondKey);
    if (first && second && first.id === second.id) {
      setMatched((m) => [...m, first.key, second.key]);
      setOpen([]);
      return;
    }
    setLock(true);
    window.setTimeout(() => {
      setOpen([]);
      setLock(false);
    }, 700);
  }

  return (
    <div>
      <p className="text-sm text-muted-foreground">{prompt}</p>
      <div className="mt-3 grid grid-cols-4 gap-2">
        {deck.map((card) => {
          const faceUp = open.includes(card.key) || matched.includes(card.key);
          return (
            <button
              key={card.key}
              onClick={() => flip(card)}
              aria-label={faceUp ? card.label : "card"}
              className={`aspect-square overflow-hidden rounded-xl ring-1 transition-transform ${
                matched.includes(card.key) ? "ring-gold/70" : "ring-border"
              } ${faceUp ? "" : "bg-primary/90"}`}
            >
              {faceUp ? (
                <SiteScene
                  type={sceneType(card.photoKey)}
                  title={card.label}
                  className="h-full w-full"
                  {...(card.imageUrl ? { imageUrl: card.imageUrl } : {})}
                />
              ) : (
                <span className="grid h-full place-items-center font-display text-lg font-bold text-primary-foreground">
                  ?
                </span>
              )}
            </button>
          );
        })}
      </div>
      {won && !onWon && (
        <p className="animate-rise mt-3 flex items-center gap-1.5 text-xs font-semibold text-gold">
          <Sparkles className="h-3.5 w-3.5" />
          {wonLabel.replace("{xp}", String(xp))}
        </p>
      )}
    </div>
  );
}

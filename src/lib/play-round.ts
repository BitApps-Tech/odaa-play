import { useCallback, useEffect, useState } from "react";
import { seededShuffle } from "@/lib/site-games";

export function freshSeed(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function pickRound<T>(items: readonly T[], count: number, seed: string): T[] {
  const shuffled = seededShuffle([...items], seed);
  if (count <= 0 || shuffled.length <= count) return shuffled;
  return shuffled.slice(0, count);
}

export function difficultyNumber(
  difficulty: Record<string, number | string | boolean> | undefined,
  key: string,
  fallback: number,
) {
  const value = difficulty?.[key];
  return typeof value === "number" && Number.isFinite(value) && value > 0 ? value : fallback;
}

export function useRoundSeed(prefix: string) {
  const [seed, setSeed] = useState(`${prefix}-boot`);
  useEffect(() => {
    setSeed(freshSeed(prefix));
  }, [prefix]);
  const reroll = useCallback(() => setSeed(freshSeed(prefix)), [prefix]);
  return { seed, reroll };
}

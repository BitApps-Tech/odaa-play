import { createContext, useContext, type ReactNode } from "react";
import type { PlayCatalog, PlayGame } from "@/lib/play-types";
import type { QuestGameId } from "@/lib/quest-games";
import { gameSeconds, gameXp } from "@/lib/game-clock";

const PlayCatalogContext = createContext<PlayCatalog | null>(null);

export function PlayCatalogProvider({
  catalog,
  children,
}: {
  catalog: PlayCatalog;
  children: ReactNode;
}) {
  return <PlayCatalogContext.Provider value={catalog}>{children}</PlayCatalogContext.Provider>;
}

export function usePlayCatalog() {
  return useContext(PlayCatalogContext);
}

export function useGameConfig(id: QuestGameId): PlayGame {
  const catalog = usePlayCatalog();
  const found = catalog?.games.find((game) => game.id === id);
  if (found) return found;
  return {
    id,
    category: "",
    enabled: true,
    timerSeconds: gameSeconds[id],
    xp: gameXp[id],
    winXp: gameXp[id],
    timeoutXp: 0,
    minCorrect: 0,
    requireFullComplete: true,
    difficulty: {},
  };
}

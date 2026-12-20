import { createContext, useContext, type ReactNode } from "react";
import type { PlayerSession } from "@/lib/session-types";

const PlayerContext = createContext<PlayerSession | null>(null);

export function PlayerProvider({
  player,
  children,
}: {
  player: PlayerSession | null;
  children: ReactNode;
}) {
  return <PlayerContext.Provider value={player}>{children}</PlayerContext.Provider>;
}

export function usePlayer() {
  return useContext(PlayerContext);
}

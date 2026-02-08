"use client";

import { createContext, useContext, useMemo } from "react";
import { CLIENT_GAME_REGISTRY } from "@/gameConfigs/clientRegistry";
import type { GameType } from "@/gameConfigs/serverRegistry";

const GameConfigContext = createContext<any>(null);

export function GameConfigProvider({
  gameType,
  children,
}: {
  gameType: GameType;
  children: React.ReactNode;
}) {
  const value = useMemo(() => {
    const entry = CLIENT_GAME_REGISTRY[gameType];
    if (!entry) {
      throw new Error(`Missing client config for ${gameType}`);
    }
    return entry;
  }, [gameType]);

  return (
    <GameConfigContext.Provider value={value}>
      {children}
    </GameConfigContext.Provider>
  );
}

export function useGameConfig() {
  const ctx = useContext(GameConfigContext);
  if (!ctx) {
    throw new Error("useGameConfig must be used within GameConfigProvider");
  }
  return ctx;
}

"use client";

import { fantasyFootballConfig } from "./fantasyFootball";
import { FantasyFootballFetcher } from "@/lib/fetchers";
import type { GameType } from "@/gameConfigs/serverRegistry";

export const CLIENT_GAME_REGISTRY: Record<GameType, {
  config: typeof fantasyFootballConfig;
  fetcher: () => FantasyFootballFetcher;
}> = {
  "fantasy-football": {
    config: fantasyFootballConfig,
    fetcher: () => new FantasyFootballFetcher(),
  },
};
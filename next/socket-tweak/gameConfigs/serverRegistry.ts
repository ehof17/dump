export const SERVER_GAME_REGISTRY = {
  "fantasy-football": {
    gameType: "fantasy-football",
    label: "Fantasy Football",
  },
} as const;

export type GameType = keyof typeof SERVER_GAME_REGISTRY;
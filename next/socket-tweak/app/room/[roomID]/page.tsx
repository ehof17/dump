import { notFound } from "next/navigation";
import { redis } from "@/lib/redis";
import { SERVER_GAME_REGISTRY } from "@/gameConfigs/serverRegistry";
import { GameConfigProvider } from "@/components/GameConfigProvider";
import RoomPage from "@/components/RoomPage";
import type { GameType } from "@/gameConfigs/serverRegistry";

type PageProps = {
  params: Promise<{ roomID: string }>;
};

export default async function RoomPageWrapper({ params }: PageProps) {
  const { roomID: gameId } = await params;

  const gameType = (await redis.get(`game:${gameId}`)) as GameType | null;

  if (!gameType || !SERVER_GAME_REGISTRY[gameType]) {
    notFound();
  }

  return (
    <GameConfigProvider gameType={gameType}>
      <RoomPage />
    </GameConfigProvider>
  );
}

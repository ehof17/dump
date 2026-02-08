import { NextResponse } from "next/server";
import type { GameType } from "@/gameConfigs/serverRegistry";
import { redis } from "@/lib/redis";

type CreateGamePayload = {
  gameId: string;
  gameType: GameType;
};

export async function POST(req: Request) {
  const body = (await req.json()) as CreateGamePayload;
  const { gameId, gameType } = body;

  if (!gameId || !gameType) {
    return NextResponse.json(
      { error: "Missing gameId or gameType" },
      { status: 400 }
    );
  }

  // Store mapping: game:{id} → gameType
  await redis.set(`game:${gameId}`, gameType);

  return NextResponse.json({ gameId });
}

"use client";

import { useState } from "react";
import type { GameType } from "@/gameConfigs/serverRegistry";
import { PushButton } from "./PushButton";

type CreateGameResponse = {
  gameId: string;
};

function generateGUID() {
  return crypto.randomUUID();
}

export default function CreateGamePanel() {
  const [gameType, setGameType] = useState<GameType>("fantasy-football");
  const [gameId, setGameId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const createGame = async () => {
    setLoading(true);
    setError(null);

    const id = generateGUID();
    console.log("Generated Game ID:", id);

    try {
      const res = await fetch("/api/games", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          gameId: id,
          gameType,
        }),
      });

      if (!res.ok) {
        console.log(res)
        throw new Error("Failed to create game");
      }

      const data: CreateGameResponse = await res.json();
      setGameId(data.gameId);
    } catch (err) {
      setError("Could not create game");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-4 bg-slate-800 p-6 rounded-xl w-96">
      <h2 className="text-xl font-bold text-white">Create Game</h2>

      <select
        value={gameType}
        onChange={(e) => setGameType(e.target.value as GameType)}
        className="px-3 py-2 rounded bg-slate-700 border border-slate-600 text-white"
      >
        <option value="fantasy-football">Fantasy Football</option>
      </select>

      <PushButton color="green" onClick={createGame} disabled={loading}>
        {loading ? "Creating..." : "Create Game"}
      </PushButton>

      {gameId && (
        <div className="text-sm text-green-400 break-all">
          Game ID:
          <div className="font-mono">{gameId}</div>
        </div>
      )}

      {error && <div className="text-red-400">{error}</div>}
    </div>
  );
}

"use client";

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import { PushButton } from "./PushButton";

export default function JoinGamePanel() {
  const [gameId, setGameId] = useState("");
  const [name, setName] = useState("");
  const router = useRouter();

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();

    const trimmed = gameId.trim();
    if (!trimmed) return;

    router.push(`/room/${encodeURIComponent(trimmed)}?name=${encodeURIComponent(name)}`);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-4 bg-slate-800 p-6 rounded-xl w-96"
    >
      <h2 className="text-xl font-bold text-white">Join Game</h2>

      <input
        value={gameId}
        onChange={(e) => setGameId(e.target.value)}
        placeholder="Game ID"
        className="px-3 py-2 rounded bg-slate-700 border border-slate-600 text-white"
      />
      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Display Name"
        className="px-3 py-2 rounded bg-slate-700 border border-slate-600 text-white"
      />

    <PushButton color="blue" type="submit">
      Join Game
    </PushButton>
    </form>
  );
}

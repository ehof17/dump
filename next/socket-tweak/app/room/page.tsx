"use client";

import { useState } from "react";
import CreateGamePanel from "@/components/CreateGamePanel";
import JoinGamePanel from "@/components/JoinGamePanel";
import { PushButton } from "@/components/PushButton";

type Mode = "select" | "host" | "join";

export default function HomePage() {
  const [mode, setMode] = useState<Mode>("select");

  return (
    <main className="min-h-screen flex items-center justify-center bg-slate-900 text-white">
      <div className="w-full max-w-md p-6 rounded-xl bg-slate-800 shadow-lg">

        {mode === "select" && (
          <div className="flex flex-col gap-4 text-center">
            <PushButton color="green" onClick={() => setMode("host")}>
              Host a Game
            </PushButton>

            <PushButton color="blue" onClick={() => setMode("join")}>
              Join a Game
            </PushButton>
          </div>
        )}

        {mode === "host" && (
          <>
            <CreateGamePanel />
            <BackButton onClick={() => setMode("select")} />
          </>
        )}

        {mode === "join" && (
          <>
            <JoinGamePanel />
            <BackButton onClick={() => setMode("select")} />
          </>
        )}

      </div>
    </main>
  );
}

function BackButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="mt-4 text-sm text-slate-300 hover:text-white underline"
    >
      ← Back
    </button>
  );
}

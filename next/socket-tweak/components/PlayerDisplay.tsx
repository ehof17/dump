"use client"
import React from 'react'


import {JoinRoomPayload, LeaveRoomPayload, ReadyStartPayload, Submission, SubmitNumPayload, StartGamePayload, Player, GameInformation} from "@/lib/types"

interface playerDisplayProps{
  players: Player[],
  playerMap: Map<string, string>
}
export const PlayerDisplay: React.FC<playerDisplayProps> = ({players, playerMap}) => {
  return (
    <section className="border rounded p-4 w-64">
        <h2 className="font-semibold mb-2">players in this room</h2>
        {players.length === 0 ? (
          <p className="text-sm text-gray-500">No one here yet…</p>
        ) : (
          <ul className="list-disc list-inside text-sm">
            {players.map((player) => (
              <li key={player.playerId}>{player.userName} 
                <span>{player.isReady ? "👍" : "👎"}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
 )
}

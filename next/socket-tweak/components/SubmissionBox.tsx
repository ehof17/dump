"use client"
import React from 'react'


import {JoinRoomPayload, LeaveRoomPayload, ReadyStartPayload, Submission, SubmitNumPayload, StartGamePayload, Player, GameInformation} from "@/lib/types"

interface subBoxProps {
  submissions: Submission[],
  playerMap: Map<string, string>
}
export const SubmissionBox: React.FC<subBoxProps> = ({submissions, playerMap}) => {
return (
  <section className="border rounded p-4 w-64">
        <h2 className="font-semibold mb-2">Submissions so far</h2>
        {submissions.length === 0 ? (
          <p className="text-sm text-gray-500">No submissions yet</p>
        ) : (
          <ul className="list-disc list-inside text-sm">
            {submissions.map((sub) => (
              <li key={sub.uniqueIdentifier}>{playerMap.get(sub.playerId)} {sub.roundNum} {sub.uniqueIdentifier} {sub.score} </li>
            ))}
          </ul>
        )}
      </section>
)
}

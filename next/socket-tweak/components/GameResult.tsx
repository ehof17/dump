"use client"
import React from 'react'


import {JoinRoomPayload, PlayerId, LeaveRoomPayload, ReadyStartPayload, Submission, SubmitNumPayload, StartGamePayload, Player, GameInformation} from "@/lib/types"

interface gameResultProps {
  playerMap: Map<string, string>,
  submissions: Submission[]
}
export const GameResult: React.FC<gameResultProps> = ({  playerMap, submissions }) => {

  function getTotalScores(submissions: Submission[]): Map<PlayerId, number> {
    return submissions.reduce((map, sub) => {
      const current = map.get(sub.playerId) ?? 0;
      map.set(sub.playerId, current + sub.score);
      return map;
    }, new Map<PlayerId, number>());
  }

  const totalScores = getTotalScores(submissions);

  const sortedScores = Array.from(totalScores.entries())
    .sort((a, b) => b[1] - a[1]);

  const top3 = sortedScores.slice(0, 3);

  const placeNames = ["🥇 First", "🥈 Second", "🥉 Third"];

  return (
    <div>
      <h5>Final Results</h5>

      {top3.map(([playerId, score], index) => (
        <p key={playerId}>
          {placeNames[index]}: {playerMap.get(playerId)} — {score} points
        </p>
      ))}

    </div>
  );
};

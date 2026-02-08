"use client"
import React from 'react'


import {JoinRoomPayload, LeaveRoomPayload, ReadyStartPayload, Submission, SubmitNumPayload, StartGamePayload, Player, GameInformation} from "@/lib/types"

interface gameInfoProps {
  isCurrentPlayer?: boolean
  gameInfo: GameInformation,
  playerMap: Map<string, string>
}
export const GameInfoDisplay: React.FC<gameInfoProps> = ({isCurrentPlayer, gameInfo, playerMap}) => {
  return (
    
    <div>
      <h5>Game information </h5>
      <p>Round {gameInfo.currentRound} / {gameInfo.totalRounds}</p>
      {
      isCurrentPlayer? 
      gameInfo.currentPlayer && <p>Current Player: YOU!!!! </p>:
      <p>Current Player: {gameInfo.currentPlayer ? playerMap.get(gameInfo.currentPlayer) : "N/A"} </p>
      }

    </div>
  )
}

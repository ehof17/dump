"use client"
import React, { FormEvent, useEffect, useState, useMemo} from 'react';
import {DataFetcher} from '@/lib/types'
import {JoinRoomPayload, LeaveRoomPayload, ReadyStartPayload, Submission, SubmitNumPayload, StartGamePayload, Player, GameInformation} from "@/lib/types"

interface subFormProps {
  fetcher: DataFetcher;
  value: string;
}
export const SubmissionForm: React.FC<subFormProps> = ({fetcher, value}) => {
  const [calcScore, setCalcScore] = useState<number>(0);
  const getPoints = async () =>{
    const points = await fetcher.getScore(value)
    setCalcScore(points)
  }
  return (
  <section className="border rounded p-4 w-64">
        <h2 className="font-semibold mb-2">Score Board</h2>
        <p> value is {value} </p>
        <p>Calc score is {calcScore}</p>
        <button onClick = {getPoints}> Click to get the points </button> 
    </section>
)
}

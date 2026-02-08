"use client";
import { useSocket, useUserId } from '@/components/SocketProvider';
import React, { FormEvent, useEffect, useState, useMemo} from 'react';
import { useParams, useSearchParams } from 'next/navigation'
import {getStarResult, type StarResult} from "@/api/dwts"
import {DataFetcher, JoinRoomPayload, LeaveRoomPayload, ReadyStartPayload, Submission, SubmitNumPayload, StartGamePayload, Player, GameInformation} from "@/lib/types"
import {GameInfoDisplay} from '@/components/GameInfoDisplay';
import {SubmissionBox} from '@/components/SubmissionBox';
import {PlayerDisplay} from '@/components/PlayerDisplay';
import {SubmissionForm} from '@/components/SubmissionForm';
import {GameResult} from '@/components/GameResult';

import {DWTSFetcher,FantasyFootballFetcher  } from '@/lib/fetchers'
import { RowContext, FieldConfig, DynamicSeasonTable } from '@/components/AISlop3Restriction';
import { FantasyFootballSeason } from '@/api/customScraper';
import { useGameConfig } from "@/components/GameConfigProvider";



type newSubmitPayload = {
    context: RowContext;
    values: Partial<FantasyFootballSeason>;
    result?: FantasyFootballSeason[];
};



export default function RoomPage()  {
  const { config } = useGameConfig();
  const { restrictions, inputFields } = config;
  
  const params = useParams<{ roomID: string}>()
  const searchParams = useSearchParams()
  const userName = searchParams.get('name');
  const { roomID } = params
  const socket = useSocket("main");
  const userId = useUserId();
  const [players, setPlayers] = useState<Player[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);

  //TODO: Make this dynamic so players can choose the game they want to play
  const [gameFetcher, setGameFetcher] = useState<DataFetcher>(new FantasyFootballFetcher());
  const [starNameInput, setStarNameInput] = useState("");
  const [allReady, setAllReady] = useState<boolean>(false);
  const [currentGameInfo, setCurrentGameInfo] = useState<GameInformation | null>(null);

  const [displayResult, setDisplayResult] = useState<boolean>(false);


  const userMap = useMemo(() => {
    console.log("hydrating the players here")
    console.log(players)
    return new Map(players.map(u => [u.playerId, u.userName]));
  }, [players]);

  useEffect(() => {
    if (!socket || !roomID || !userId ||!userName) return;

    const jrPayload:JoinRoomPayload = {
      roomId:roomID,
      userId: userId,
      userName: userName
    }

    socket.emit("join_room",jrPayload);

    socket.emit("request_prev_subs", {
      room_id:roomID
    })

    const handleRoomPlayers = (playersList: Player[]) => {
      console.log("Received room players call of")
      console.log(playersList)
      setPlayers(playersList);
    };

    // example listener for messages
    const handleMessage = (message: string) => {
      console.log("received message in client:", message);
    };

    const handleAllPlayersReady = ()=>{
      console.log("All players are now ready");
      // bad logic i thing
      setAllReady(true);
    }
    const handleGameStarted = (gameInfo: GameInformation) =>{
      console.log("Client received the game info of")
      console.log(gameInfo)
      setCurrentGameInfo(gameInfo)
    }

    const handleReceiveSubs= (prevSubs:Submission[]) =>{
      console.log(`Client received in handle receive subs`)
      setSubmissions(prevSubs);
    }
    const handleSubmissionAccepted = (sub:Submission) =>{
      // add the sub to the submissions
      // move the currentPlayer to the next one
      //
      
      console.log("submission was accepted in client")
      //setSubmissions(prev => [...prev, sub]);

    }
    const handleGameStateUpdate = (info: GameInformation) => {
      console.log("got the update to set the gameState to ", info)
      setCurrentGameInfo(info)
    }
    const handleGameFinished = () => {
      console.log("Finshed the game")
      setDisplayResult(true);
    }
   
    socket.on("room_users", handleRoomPlayers);
    socket.on("send_message", handleMessage);
    socket.on("receive_subs", handleReceiveSubs);
    socket.on("all_players_ready", handleAllPlayersReady);
    socket.on("game_started", handleGameStarted);
    socket.on("submission_accepted", handleSubmissionAccepted);
    socket.on("game_state_update", handleGameStateUpdate);
    socket.on("game_finished", handleGameFinished);
    // cleanup on unmount / room change
    return () => {
      socket.off("room_users", handleRoomPlayers);
      socket.off("send_message", handleMessage);
      socket.off("receive_subs", handleReceiveSubs);
      socket.off("all_players_ready", handleAllPlayersReady);
      socket.off("game_started", handleGameStarted);
      socket.off("submission_accepted", handleSubmissionAccepted);
      socket.off("game_state_update", handleGameStateUpdate);
      socket.off("send_message", handleMessage);
      socket.off("game_finished", handleGameFinished);
      socket.emit("leave_room", { room_id: roomID, user_id: userId });
      console.log("Leaving room", roomID);
    };
  }, [socket, roomID, userId, userName]);


  const sendReadyMessage = () => {
    console.log("SendReadyMessageClicked")
    console.log(`Room id ${roomID} userid ${userId}`)
    if (!socket || !roomID || !userId ||!userName) return;
    const payload:ReadyStartPayload = {
      roomId: roomID,
      userId: userId
    }
    console.log("Sending the ready message")
    console.log(payload)

    // emit start_game thing
    socket.emit('ready_start', payload);
  }

  const sendStartMessage = () => {
    console.log("StartMessageGameClicked")
    const dummyTotalRounds = 5;
    if (!socket || !roomID || !userId ||!userName) return;
    const payload:StartGamePayload = {
      roomId: roomID,
      totalRounds: dummyTotalRounds
    }
    socket.emit("start_game", payload);

  }

    const sendMessage = async (e: FormEvent<HTMLFormElement>) => {
        if (!socket) {
            alert('Socket not connected');
            return;
        }
    if (!socket || !roomID || !userId || !currentGameInfo) return;
        e.preventDefault();
        const form = e.currentTarget
        const formData = new FormData(form);
        const message = formData.get('message') as string
    //const messageInt = parseInt(message);
    // just use this as a dummy unique value
    // check if the uniqueIdentifier was already used in the submissions
    // and display error if it is
    //
    
    if (currentGameInfo && currentGameInfo.currentPlayer != userId){
      alert("Not your turn yet");
      return;
    }
    const exists = submissions.some(s=> s.uniqueIdentifier == message);
    if (exists){
      alert("This submission was already made")
      return;
    }
    const val = await gameFetcher.getScore(message);
    const roundNum = currentGameInfo.currentRound;

    // check on client if value is good
    const submitPayload:SubmitNumPayload = {
      roomId: roomID,
      userId: userId,
      roundNum: roundNum,
      uniqueIdentifier: message,
      score: val
    } 

    socket.emit('submit_num', submitPayload);
    }

  const newSubmittionHandler = (payload:newSubmitPayload) => {
    if (!socket) {
            alert('Socket not connected');
            return;
        }
    if (!socket || !roomID || !userId || !currentGameInfo) return;
    // uniqueNess is playerName-Year-FantPos
    const uniqueIdentifer = `${payload.values.playerName}-${payload.values.Year}-${payload.context.value}`;
    if (currentGameInfo && currentGameInfo.currentPlayer != userId){
      alert("Not your turn yet");
      return;
    }
    const exists = submissions.some(s=> s.uniqueIdentifier == uniqueIdentifer);
    if (exists){
      alert("This submission was already made")
      return;
    }
    const roundNum = currentGameInfo.currentRound;
    // for other games, we might want to sum this up
    const val = payload.result && payload.result.length >0 ? payload.result[0].FantPt : 0;

    const submitPayload:SubmitNumPayload = {
      roomId: roomID,
      userId: userId,
      roundNum: roundNum,
      uniqueIdentifier: uniqueIdentifer,
      score: val
    } 
    socket.emit('submit_num', submitPayload);
  }

 
  return (
<main className="min-h-screen bg-gradient-to-br from-slate-900 to-slate-800 text-white px-6 py-6">
  <div className="mx-auto max-w-7xl flex flex-col lg:flex-row gap-6">

    <div className="flex-1 flex flex-col gap-6">
      {/* Game Info */}
      {currentGameInfo && (
        <div className="bg-slate-700/50 rounded-xl p-4 shadow">
          <GameInfoDisplay
            isCurrentPlayer={currentGameInfo.currentPlayer === userId}
            gameInfo={currentGameInfo}
            playerMap={userMap}
          />
        </div>
      )}

      {/* Restrictions Table */}
      <DynamicSeasonTable
        title="Lineup Restrictions"
        rowContexts={restrictions}
        fields={inputFields}
        onSubmitRow={newSubmittionHandler}
      />

      {/* Submissions */}
      <div className="bg-slate-700/50 rounded-xl p-4 shadow">
        <SubmissionBox submissions={submissions} playerMap={userMap} />
      </div>
    </div>
   <div className="w-full lg:w-80 flex flex-col gap-6">
  {/* Player List */}
  <div className="bg-slate-700/50 rounded-xl p-4 shadow">
    <PlayerDisplay players={players} playerMap={userMap} />
  </div>

  {/* Ready Button */}
  <button
    onClick={sendReadyMessage}
    className="pushable blue"
  >
    <span className="btn-shadow"></span>
    <span className="edge"></span>
    <span className="front">Ready</span>
  </button>

    {/* Start Game */}
    {allReady && !currentGameInfo && (
      <button onClick={sendStartMessage} className="pushable green">
        <span className="btn-shadow"></span>
        <span className="edge"></span>
        <span className="front">Start Game</span>
      </button>
    )}
  </div>
  </div>
</main>

  );
  }

"use client";

import { useState, FormEvent, useEffect } from "react";
import { useSocket } from '@/components/SocketProvider';
import { JoinRoomPayload, RoomId, PlayerId, StartScatGamePayload, ScattegorySubmission, ReadyStartPayload, ScattegoryGameInformation, PlayerQuery} from "@/lib/types";



export default function HomePage() {
  const gameType = "fantasy-football-points";
  const roomID: RoomId = "1";
  const socket = useSocket("scattegory");

  // ---- fake test users ----
  const player1: PlayerId = "1";
  const player2: PlayerId = "2";

  useEffect(() => {
    if (!socket) return;

    socket.emit("join_room", {
      roomId: roomID,
      userId: player1,
      userName: "bob",
    } as JoinRoomPayload);

    socket.emit("join_room", {
      roomId: roomID,
      userId: player2,
      userName: "alice",
    } as JoinRoomPayload);

    socket.emit("ready_start", {
      roomId: roomID,
      userId: player2,
    } as ReadyStartPayload)

    socket.emit("ready_start", {
      roomId: roomID,
      userId: player1,
    } as ReadyStartPayload)

    socket.emit("start_game", {
      roomId: roomID,
      totalRounds: 3,
      gameTypes: ["tds", "fantasy", "yardage"]
    } as StartScatGamePayload)

    socket.on("receive_subs", handleReceiveSubs);
    socket.on("game_state_update", handleGameStateUpdate);
    socket.on("game_started", handleGameStateUpdate);

    return () => {
      socket.off("receive_subs", handleReceiveSubs);
      socket.off("game_state_update", handleGameStateUpdate);
      socket.off("game_started", handleGameStateUpdate)
    };

  }, [socket]);

  // ---- inputs per player ----
  const [inputs1, setInputs1] = useState(["", "", "", ""]);
  const [inputs2, setInputs2] = useState(["", "", "", ""]);
  const [submissions, setSubmissions] = useState<ScattegorySubmission[]>([]);
  const [currentGameInfo, setCurrentGameInfo] = useState<ScattegoryGameInformation | null>(null);

  const handleChange = (
    setter: React.Dispatch<React.SetStateAction<string[]>>,
    index: number,
    value: string
  ) => {
    setter(prev => {
      const copy = [...prev];
      copy[index] = value;
      return copy;
    });
  };

  const handleReceiveSubs= (prevSubs:ScattegorySubmission[]) =>{
        console.log(`Client received in handle receive subs`)
        setSubmissions(prevSubs);
    }
  const handleGameStateUpdate = (info: ScattegoryGameInformation) => {
      console.log("got the update to set the gameState to ", info)
      setCurrentGameInfo(info)
    }
    

  const submitPlayer = (playerId: PlayerId, inputs: string[]) => {
    if (!socket) return;
    const payload: PlayerQuery =  {
      roomId: roomID,
      roundNum: currentGameInfo ? currentGameInfo.currentRound : 1,
      userId: playerId,
      uniqueIdentifers: inputs,
    }


    socket.emit("submit_single_player", payload);
    console.log("Sent:", payload);
  };

  return (
    <>
      <h3>Welcome to Scattergory</h3>
      <p>Room: {roomID}</p>
      {currentGameInfo && <p>Current Round: {currentGameInfo.currentRound} Topic: {currentGameInfo.roundGameTypes[currentGameInfo.currentRound-1]}</p>}

      {/* ---------- PLAYER 1 FORM ---------- */}
      <h4>Player 1 (bob)</h4>
      <form onSubmit={(e) => {
        e.preventDefault();
        submitPlayer(player1, inputs1);
      }}>
        {inputs1.map((val, i) => (
          <input
            key={i}
            type="text"
            placeholder={`P1 Answer ${i + 1}`}
            value={val}
            onChange={(e) => handleChange(setInputs1, i, e.target.value)}
          />
        ))}
        <button type="submit">Submit Player 1</button>
      </form>

      <hr />

      {/* ---------- PLAYER 2 FORM ---------- */}
      <h4>Player 2 (alice)</h4>
      <form onSubmit={(e) => {
        e.preventDefault();
        submitPlayer(player2, inputs2);
      }}>
        {inputs2.map((val, i) => (
          <input
            key={i}
            type="text"
            placeholder={`P2 Answer ${i + 1}`}
            value={val}
            onChange={(e) => handleChange(setInputs2, i, e.target.value)}
          />
        ))}
        <button type="submit">Submit Player 2</button>
      </form>
<div
  style={{
    display: "flex",
    gap: "20px",
    marginTop: "24px",
  }}
>

  <div
    style={{
      flex: 1,
      border: "1px solid #ccc",
      borderRadius: "8px",
      padding: "12px",
      overflowY: "auto",
    }}
  >
    <h3 style={{ textAlign: "center" }}>Player 1 (bob)</h3>

    {submissions
      .filter(s => s.playerId === player1)
      .map((sub, i) => (
        <div
          key={i}
          style={{
            padding: "10px",
            borderRadius: "6px",
            marginBottom: "10px",
          }}
        >
          <div><strong>Round:</strong> {sub.roundNum}</div>
          <div><strong>Answer:</strong> {sub.uniqueIdentifier}</div>
          <div><strong>Type:</strong> {sub.roundType}</div>
          <div><strong>Score:</strong> {sub.score}</div>
        </div>
      ))}
  </div>

  {/* -------- Player 2 Column -------- */}
  <div
    style={{
      flex: 1,
      border: "1px solid #ccc",
      borderRadius: "8px",
      padding: "12px",
      overflowY: "auto",
    }}
  >
    <h3 style={{ textAlign: "center" }}>Player 2 (alice)</h3>

    {submissions
      .filter(s => s.playerId === player2)
      .map((sub, i) => (
        <div
          key={i}
          style={{
            padding: "10px",
            borderRadius: "6px",
            marginBottom: "10px",
          }}
        >
          <div><strong>Round:</strong> {sub.roundNum}</div>
          <div><strong>Answer:</strong> {sub.uniqueIdentifier}</div>
          <div><strong>Type:</strong> {sub.roundType}</div>
          <div><strong>Score:</strong> {sub.score}</div>
        </div>
      ))}
  </div>

</div>

    </>
  );
}

// game server
import express from "express";
import http from "http";
import { Server, Socket } from "socket.io";
import cors from "cors";
import e from "express";

// ---------- Domain types ----------

type RoomId = string;
type PlayerId = string;

interface Player {
  playerId: PlayerId;
  userName: string;
  isReady: boolean;
  socketId: string;
}

interface Submission {
  playerId: PlayerId;
  roundNum: number;
  uniqueIdentifier: string; // e.g. "Iman Shumpert"
  score: number;
}

interface GameInformation {
  totalRounds: number;
  currentRound: number;
}

interface RoomState {
  players: Map<PlayerId, Player>;
  submissions: Submission[];
  gameInfo: GameInformation;
}

// payloads from client
interface JoinRoomPayload {
  roomId: RoomId;
  userId: PlayerId;
  userName: string;
}

interface LeaveRoomPayload {
  roomId: RoomId;
  userId: PlayerId;
}

interface ReadyStartPayload {
  roomId: RoomId;
  userId: PlayerId;
}

interface StartGamePayload {
  roomId: RoomId;
  totalRounds: number;
}

interface SubmitScattegoryPayload {
  roomId: RoomId;
  // userID -> their list of submissions
  submissions: PlayerQuery[];
}
interface PlayerQuery {
    userId: PlayerId;
    uniqueIdentifers: string[];
}
interface ScoredSubmission {
  userId: PlayerId;
  scores: { identifier: string; score: number }[];
}

// ---------- Server setup ----------

const app = express();
app.use(cors());

const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: [
      "http://game.elijah-hoffman.org",
      "http://192.168.0.138:3000",
    ],
    methods: ["GET", "POST"],
  },
});

// roomId -> RoomState
const rooms: Map<RoomId, RoomState> = new Map();

// ---------- Helpers ----------
function advanceTurn(room: RoomState) {
  const playerIds = Array.from(room.players.keys());
  const playerCount = playerIds.length;

  if (playerCount === 0) return; 

  let nextRound = room.gameInfo.currentRound;

  room.gameInfo.currentRound = nextRound + 1;

}

function getOrCreateRoom(roomId: RoomId): RoomState {
  let room = rooms.get(roomId);
  if (!room) {
    room = {
      players: new Map<PlayerId, Player>(),
      submissions: [],
      gameInfo: {
        totalRounds: 0,
        currentRound: 0,
      },
    };
    rooms.set(roomId, room);
  }
  return room;
}

function allPlayersReady(room: RoomState): boolean {
  if (room.players.size === 0) return false;
  for (const player of room.players.values()) {
    if (!player.isReady) return false;
  }
  return true;
}
//function getNextPlayer
function isUniqueIdentifierFree(room: RoomState, identifier: string): boolean {
  return !room.submissions.some(
    (s) => s.uniqueIdentifier === identifier,
  );
}

// send simple list to clients
function broadcastPlayers(roomId: RoomId, room: RoomState) {
  // map from userId ->
  const userMap = room.players;
  const users = Array.from(userMap.values());

  io.to(roomId).emit("room_users", users);
}

// ---------- Socket handlers ----------

io.on("connection", (socket: Socket) => {
  const userIdFromAuth = socket.handshake.auth.userId as string | undefined;
  console.log("client connected", userIdFromAuth, socket.id);

  socket.on("join_room", (payload: JoinRoomPayload) => {
    const { roomId, userId, userName } = payload;

    socket.join(roomId);

    if (userIdFromAuth && userIdFromAuth !== userId) {
      console.warn("userId mismatch between auth and payload");
    }

    const room = getOrCreateRoom(roomId);

    const existing = room.players.get(userId);
    room.players.set(userId, {
      playerId: userId,
      userName: userName || existing?.userName || `User-${userId}`,
      isReady: existing?.isReady ?? false,
      socketId: socket.id,
    });


    broadcastPlayers(roomId, room);
  });

  socket.on("leave_room", (payload: LeaveRoomPayload) => {
    const { roomId, userId } = payload;
    const room = rooms.get(roomId);
    if (!room) return;

    room.players.delete(userId);
    socket.leave(roomId);

    if (room.players.size === 0) {
      rooms.delete(roomId);
    } else {
      broadcastPlayers(roomId, room);
    }
  });

  socket.on("ready_start", (payload: ReadyStartPayload) => {
    
    const { roomId, userId } = payload;
    const room = rooms.get(roomId);
    if (!room) return;

    const player = room.players.get(userId);
    if (!player) return;

    player.isReady = true;
    broadcastPlayers(roomId, room);
    console.log(allPlayersReady(room))
    if (allPlayersReady(room)) {
      // notify that game is allowed to start
      io.to(roomId).emit("all_players_ready");
    }
  });

  socket.on("start_game", (payload: StartGamePayload) => {
    const { roomId, totalRounds } = payload;
    
    const room = rooms.get(roomId);
    if (!room) return;
    
    if (!allPlayersReady(room)) {
      // could send an error event instead
      return;
    }

    room.gameInfo.totalRounds = totalRounds;
    room.gameInfo.currentRound = 1;

    io.to(roomId).emit("game_started", {
      totalRounds: room.gameInfo.totalRounds,
      currentRound: room.gameInfo.currentRound,
    });
  });

  socket.on("submit_num", (payload: SubmitScattegoryPayload) => {
    const { roomId, submissions } = payload;

    const room = rooms.get(roomId);
    if (!room) return;

    // check each submission for uniqueness
    const allThisRound: string[] = [];

    for (const sub of submissions) {
        for (const id of sub.uniqueIdentifers) {
            allThisRound.push(id.toLowerCase().trim());
        }
    }

    const freq = new Map<string, number>();
    for (const id of allThisRound) {
        freq.set(id, (freq.get(id) ?? 0) + 1);
    }
    const scored: ScoredSubmission[] = [];

    for (const submission of submissions) {
        const { userId, uniqueIdentifers } = submission;

        const scores = uniqueIdentifers.map(identifier => {
            const key = identifier.toLowerCase().trim();

            const usedBefore = !isUniqueIdentifierFree(room, key);
            const usedThisRoundMoreThanOnce = (freq.get(key) ?? 0) > 1;

            const isUnique = !usedBefore && !usedThisRoundMoreThanOnce;

            return {
            identifier,
            score: isUnique ? 1 : 0
            };
        });

        scored.push({ userId, scores });
    }

    // check uniqueness of the submissions Passed in
    // Score a 0

    // then get the actual scores and push to room.submissions

    // Get actual scores ------ 
    const needScoresForMap: Map<PlayerId, string[]> = new Map();
    for (const scoredSub of scored) {
        const { userId, scores } = scoredSub;

        for (const scoreEntry of scores) {
            const { identifier, score } = scoreEntry;
            if (score === 1) {
                if (!needScoresForMap.has(userId)) {
                    needScoresForMap.set(userId, []);
                }
                needScoresForMap.get(userId)!.push(identifier);
            }
            else{
                room.submissions.push({
                    playerId: userId,
                    roundNum: room.gameInfo.currentRound,
                    uniqueIdentifier: identifier.toLowerCase().trim(),
                    score,
                });
            }
        }
    }

    for (const [userId, identifiers] of needScoresForMap.entries()) {
        console.log(`Requesting scores from user ${userId} for identifiers:`, identifiers);
    }

    io.to(roomId).emit("receive_subs", room.submissions)
    advanceTurn(room)
    if (room.gameInfo.currentRound > room.gameInfo.totalRounds){
      io.to(roomId).emit("game_finished")
    }
    else {
      io.to(roomId).emit("game_state_update", room.gameInfo)
    }
  });

  socket.on("request_prev_subs", (roomId: RoomId) => {
    const room = rooms.get(roomId);
    if (!room) return;
    io.to(roomId).emit("receive_subs", room.submissions);
  });

  socket.on("disconnect", () => {
    console.log("client disconnected", socket.id);

    for (const [roomId, room] of rooms.entries()) {
      let changed = false;
      for (const [playerId, player] of room.players.entries()) {
        if (player.socketId === socket.id) {
          room.players.delete(playerId);
          changed = true;
        }
      }
      if (room.players.size === 0) {
        rooms.delete(roomId);
      } else if (changed) {
        broadcastPlayers(roomId, room);
      }
    }
  });
});

// ---------- Start server ----------

server.listen(3002, () => {
  console.log("SERVER IS RUNNING on :3002");
});


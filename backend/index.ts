// game server
import express from "express";
import http from "http";
import { Server, Socket } from "socket.io";
import cors from "cors";

type GameType = "fantasy" | "yardage" | "tds";
type ScoreFn = (data: any[]) => number;

export interface FootballYardage {
  playerName: string;
  Year: number;
  TeamAtYear: string;
  RushingYds: number;
  ReceivingYds: number;
  PassingYds: number;
}
export interface FootballTDs {
  playerName: string;
  Year: number;
  TeamAtYear: string;
  RushingTDs: number;
  ReceivingTDs: number;
  PassingTDs: number;
}


export interface ScrapeRequest {
  query: string;
  scraper: string;               
  gameType: GameType;               
  additionalRestrict: Record<string, string | number>;
}
const scoringStrategies: Record<GameType, ScoreFn> = {

  fantasy: (data) => {
    return data[0]?.FantPt ?? 0;
  },

  tds: (data) => {
    const row = data[0] as FootballTDs | undefined;
    if (!row) return 0;

    return (
      row.RushingTDs +
      row.ReceivingTDs  +
      row.PassingTDs 
    );
  },
  yardage: (data) => {
    const row = data[0] as FootballYardage | undefined;
    if (!row) return 0;

    return (
      row.RushingYds +
      row.ReceivingYds  +
      row.PassingYds 
    );
  }
};

// ---------- Domain types ----------
function identifierToPFRPayload(identifier: string, gameType:GameType):ScrapeRequest {
  //identifer = name-year
  const split = identifier.split("-");
  const name = split[0];
  const year = split[1];
  let req: ScrapeRequest;
  switch (gameType)
  {
    case "fantasy":
    case "yardage":
    case "tds":
      req = {
        query: name,
        scraper: "profootballreference",
        gameType: gameType,
        additionalRestrict: {
          Year: parseInt(year),
        },
    };
      break;
    default:
      throw new Error(`Unknown gameType: ${gameType satisfies never}`);
  }
  return req;
}
async function fetchPPRData(identifier:string, gameType: GameType) {
  const payload = identifierToPFRPayload(identifier, gameType)

  const res = await fetch("http://localhost:4320/scrape", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(payload)
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Scraper API failed: ${text}`);
  }
  console.log("Fetched data for", identifier)

  return res.json();
}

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
  uniqueIdentifier: string; 
  score: number;
}

interface ScattegorySubmission {
  playerId: PlayerId;
  roundNum: number;
  uniqueIdentifier: string; 
  score: number;
  roundType: GameType
}

interface GameInformation {
  totalRounds: number;
  currentRound: number;
  currentPlayer: PlayerId | null;
}

interface ScattegoryGameInformation{
  totalRounds: number;
  currentRound: number;
  roundGameTypes: GameType[];
}


type scattegoryRoundType = "pprFantasyPoints" | "passingTDS" | "rushingYards" | "receivingYards";
interface roundInformation {
  roundType: scattegoryRoundType;
  roundNum: number;
}

interface RoomState {
  roomId: RoomId;
  players: Map<PlayerId, Player>;
  submissions: Submission[];
  gameInfo: GameInformation;
  pendingSubmissions?: Map<PlayerId, PlayerQuery>;

}

interface ScattegoryRoomState {
  roomId: RoomId;
  players: Map<PlayerId, Player>;
  submissions: ScattegorySubmission[];
  gameInfo: ScattegoryGameInformation;
  pendingSubmissions: Map<PlayerId, PlayerQuery>;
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
interface StartScatGamePayload {
  roomId: RoomId;
  totalRounds: number;
  gameTypes: GameType[];
}

interface SubmitNumPayload {
  roomId: RoomId;
  userId: PlayerId;
  roundNum: number;
  uniqueIdentifier: string;
  score: number;
}

interface SubmitScattegoryPayload {
  roomId: RoomId;
  // userID -> their list of submissions
  submissions: PlayerQuery[];
}
interface PlayerQuery {
    roomId: RoomId;
    roundNum: number;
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
const mainIo = io.of("/");


// Scattegory namespace
const scattegoryIo = io.of("/scattegory");

// roomId -> RoomState
const rooms: Map<RoomId, RoomState> = new Map();
const scatRooms: Map<RoomId, ScattegoryRoomState> = new Map();


// ---------- Helpers ----------
function advanceTurn(room: RoomState, submittingPlayerId: PlayerId) {
  const playerIds = Array.from(room.players.keys());
  const playerCount = playerIds.length;

  if (playerCount === 0) return; // nothing to do

  const currentIndex = playerIds.indexOf(submittingPlayerId);
  if (currentIndex === -1) {
    console.warn("Player not found in room.players:", submittingPlayerId);
    return;
  }

  let nextPlayerId: PlayerId;
  let nextRound = room.gameInfo.currentRound;

  // last valid index is playerCount - 1
  if (currentIndex < playerCount - 1) {
    // go to next player
    nextPlayerId = playerIds[currentIndex + 1];
  } else {
    // we were at the last player, wrap to first and increment round
    nextPlayerId = playerIds[0];
    nextRound = room.gameInfo.currentRound + 1;
  }

  room.gameInfo.currentPlayer = nextPlayerId;
  room.gameInfo.currentRound = nextRound;


  // emit event to clients if you want
  // mainIoto(roomId).emit("turn_changed", {
  //   currentPlayerId: nextPlayerId,
  //   currentRound: nextRound,
  // });
}

function advanceTurn2(room: ScattegoryRoomState) {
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
      roomId,
      players: new Map<PlayerId, Player>(),
      submissions: [],
      
      gameInfo: {
        totalRounds: 0,
        currentRound: 0,
        currentPlayer: null,
      },
    };
    rooms.set(roomId, room);
  }
  return room;
}
function getOrCreateScatRoom(roomId: RoomId): ScattegoryRoomState {
  let room = scatRooms.get(roomId);
  if (!room) {
    room = {
      roomId,
      players: new Map<PlayerId, Player>(),
      pendingSubmissions: new Map<PlayerId, PlayerQuery>(),
      submissions: [],
      gameInfo: {
        totalRounds: 0,
        currentRound: 0,
        roundGameTypes: []
      },
    };
    scatRooms.set(roomId, room);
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
function allScattegoryPlayersReady(room: ScattegoryRoomState): boolean {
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
function isUniqueScattegoryIdentifierFree(room: ScattegoryRoomState, identifier: string, gameType: GameType): boolean {
  return !room.submissions.some(
    (s) => s.uniqueIdentifier === identifier, // and the same GameType
  );
}
// send simple list to clients
function broadcastPlayers(roomId: RoomId, room: RoomState) {
  // map from userId ->
  const userMap = room.players;
  const users = Array.from(userMap.values());

  mainIo.to(roomId).emit("room_users", users);
}

function broadcastScattegoryPlayers(roomId: RoomId, room: ScattegoryRoomState) {
  // map from userId ->
  const userMap = room.players;
  const users = Array.from(userMap.values());

  scattegoryIo.to(roomId).emit("room_users", users);
}

// ---------- Socket handlers ----------

mainIo.on("connection", (socket: Socket) => {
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
      mainIo.to(roomId).emit("all_players_ready");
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
    const firstPlayer = [...room.players.keys()][0] ?? null;
    room.gameInfo.currentPlayer = firstPlayer;

    mainIo.to(roomId).emit("game_started", {
      totalRounds: room.gameInfo.totalRounds,
      currentRound: room.gameInfo.currentRound,
      currentPlayer: room.gameInfo.currentPlayer,
    });
  });

  socket.on("submit_num", (payload: SubmitNumPayload) => {
    const { roomId, userId, roundNum, uniqueIdentifier, score } = payload;
    const room = rooms.get(roomId);
    if (!room) return;
    // check if it is the playersTurn
    if (room.gameInfo.currentPlayer != userId){
      console.log("gameInfo doesn't match the userID")
      console.log(userId)
      console.log(room.gameInfo.currentPlayer)
      return;
    }
    if (roundNum != room.gameInfo.currentRound){
      console.log("Round passed in doesn't match the currentRound")
      console.log(`Passed in ${roundNum}, currentRound is ${room.gameInfo.currentRound}`)
    }


    // enforce unique identifier within the room
    if (!isUniqueIdentifierFree(room, uniqueIdentifier)) {
      socket.emit("submit_rejected", {
        reason: "identifier_taken",
        uniqueIdentifier,
      });
      return;
    }

    const submission: Submission = {
      playerId: userId,
      roundNum,
      uniqueIdentifier,
      score,
    };
    room.submissions.push(submission);
    // handleNextTurn
    // either go to the next player and keep same roundNum
    // or go to the first player with next round num
    // go
    //
    mainIo.to(roomId).emit("receive_subs", room.submissions)
    advanceTurn(room, userId)
    
    if (room.gameInfo.currentRound > room.gameInfo.totalRounds){
      mainIo.to(roomId).emit("game_finished")
    }
    else {
      mainIo.to(roomId).emit("game_state_update", room.gameInfo)
    }
  });

  socket.on("request_prev_subs", (roomId: RoomId) => {
    const room = rooms.get(roomId);
    if (!room) return;
    mainIo.to(roomId).emit("receive_subs", room.submissions);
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

function getGameType(room: ScattegoryRoomState): GameType {
  return room.gameInfo.roundGameTypes[room.gameInfo.currentRound-1];
}

scattegoryIo.on("connection", (socket: Socket) => {
  const userIdFromAuth = socket.handshake.auth.userId as string | undefined;
  console.log("client connected", userIdFromAuth, socket.id);

  socket.on("join_room", (payload: JoinRoomPayload) => {
    const { roomId, userId, userName } = payload;

    socket.join(roomId);

    if (userIdFromAuth && userIdFromAuth !== userId) {
      console.warn("userId mismatch between auth and payload");
    }

    const room = getOrCreateScatRoom(roomId);

    const existing = room.players.get(userId);
    room.players.set(userId, {
      playerId: userId,
      userName: userName || existing?.userName || `User-${userId}`,
      isReady: existing?.isReady ?? false,
      socketId: socket.id,
    });


    broadcastScattegoryPlayers(roomId, room);
  });

  socket.on("leave_room", (payload: LeaveRoomPayload) => {
    const { roomId, userId } = payload;
    const room = scatRooms.get(roomId);
    if (!room) return;

    room.players.delete(userId);
    socket.leave(roomId);

    if (room.players.size === 0) {
      scatRooms.delete(roomId);
    } else {
      broadcastScattegoryPlayers(roomId, room);
    }
  });

  socket.on("ready_start", (payload: ReadyStartPayload) => {
    
    const { roomId, userId } = payload;
    const room = scatRooms.get(roomId);
    if (!room) return;

    const player = room.players.get(userId);
    if (!player) return;

    player.isReady = true;
    broadcastScattegoryPlayers(roomId, room);
    console.log(allScattegoryPlayersReady(room))
    if (allScattegoryPlayersReady(room)) {
      // notify that game is allowed to start
      scattegoryIo.to(roomId).emit("all_players_ready");
    }
  });

  socket.on("start_game", (payload: StartScatGamePayload) => {
    const { roomId, totalRounds, gameTypes } = payload;
    
    const room = scatRooms.get(roomId);
    if (!room) return;
    
    if (!allScattegoryPlayersReady(room)) {
      // could send an error event instead
      return;
    }

    room.gameInfo.totalRounds = totalRounds;
    room.gameInfo.currentRound = 1;
    room.gameInfo.roundGameTypes = gameTypes;

    scattegoryIo.to(roomId).emit("game_started", {
      totalRounds: room.gameInfo.totalRounds,
      currentRound: room.gameInfo.currentRound,
      roundGameTypes: room.gameInfo.roundGameTypes,

    });
  });

socket.on("submit_single_player", (payload: PlayerQuery) => {

  const { roomId, roundNum, userId, uniqueIdentifers } = payload;

  const room = scatRooms.get(roomId);
  if (!room) return;

  // Make sure submission is for current round
  if (roundNum !== room.gameInfo.currentRound) {
    console.log("Ignoring stale submission", payload);
    return;
  }

  // Store or overwrite (handles resubmits)
  room.pendingSubmissions.set(userId, payload);

  console.log(
    `Round ${roundNum}: ${room.pendingSubmissions.size}/${room.players.size} submitted`
  );

  // Optional: progress update
  scattegoryIo.to(roomId).emit("round_progress", {
    submitted: room.pendingSubmissions.size,
    total: room.players.size
  });

  // Wait until all players submit
  if (room.pendingSubmissions.size < room.players.size) return;

  // Everyone submitted → process
  const submissions = Array.from(room.pendingSubmissions.values());

  room.pendingSubmissions.clear();

  handleRoundScoring(room, submissions);
});

async function requestScores(
  room: ScattegoryRoomState,
  needScoresForMap: Map<PlayerId, string[]>,
  gameType: GameType
) {
  console.log("Passed in GameType:", gameType)
  const gameTypeGrabbed = getGameType(room);
  console.log("Grabbed GameType for", gameTypeGrabbed);

  const requests: Promise<{
    userId: PlayerId;
    identifier: string;
    result: any[];
  }>[] = [];

  for (const [userId, identifiers] of needScoresForMap.entries()) {
    for (const identifier of identifiers) {
      requests.push(
        fetchPPRData(identifier, gameType).then(result => ({
          userId,
          identifier,
          result
        }))
      );
    }
  }

  const results = await Promise.all(requests);

  const scoreFn = scoringStrategies[gameType];

  for (const { userId, identifier, result } of results) {

    const score = scoreFn(result);

    room.submissions.push({
      playerId: userId,
      roundNum: room.gameInfo.currentRound,
      uniqueIdentifier: identifier.toLowerCase().trim(),
      score,
      roundType: gameType
    });
  }
}


async function handleRoundScoring(
  room: ScattegoryRoomState,
  submissions: PlayerQuery[]
) {
  const gt = room.gameInfo.roundGameTypes[room.gameInfo.currentRound - 1];

  console.log(`Scoring round ${room.gameInfo.currentRound} (${gt})`);
  // ---- FLATTEN ----
  const allThisRound: string[] = [];

  for (const sub of submissions) {
    for (const id of sub.uniqueIdentifers) {
      allThisRound.push(id.toLowerCase().trim());
    }
  }

  // ---- FREQUENCY MAP ----
  const freq = new Map<string, number>();

  for (const id of allThisRound) {
    freq.set(id, (freq.get(id) ?? 0) + 1);
  }

  const scored: ScoredSubmission[] = [];

  for (const submission of submissions) {
    const { userId, uniqueIdentifers } = submission;

    const scores = uniqueIdentifers.map(identifier => {
      const key = identifier.toLowerCase().trim();

      const usedBefore = !isUniqueScattegoryIdentifierFree(room, key, gt);
      const usedThisRoundMoreThanOnce = (freq.get(key) ?? 0) > 1;

      return {
        identifier,
        score: !usedBefore && !usedThisRoundMoreThanOnce ? 1 : 0
      };
    });

    scored.push({ userId, scores });
  }

  // ---- PUSH FINAL SCORES ----
  const needScoresForMap = new Map<PlayerId, string[]>();

  for (const scoredSub of scored) {
    const { userId, scores } = scoredSub;

    for (const { identifier, score } of scores) {
      // 0 = invalid, 1 = needs scoring
      if (score === 1) {
        if (!needScoresForMap.has(userId)) {
          needScoresForMap.set(userId, []);
        }
        needScoresForMap.get(userId)!.push(identifier);
      } else {
        room.submissions.push({
          playerId: userId,
          roundNum: room.gameInfo.currentRound,
          uniqueIdentifier: identifier.toLowerCase().trim(),
          score,
          roundType: gt
        });
      }
    }
  }

  // ---- REQUEST REAL SCORES ----
   for (const [userId, identifiers] of needScoresForMap.entries()) {
    console.log(`Requesting scores from ${userId}:`, identifiers);
  }
  console.log(`Prior to requestiing scores, gt is ${gt}`)
  await requestScores(room, needScoresForMap, gt)
 

  // ---- EMIT + ADVANCE ----
  scattegoryIo.to(room.roomId).emit("receive_subs", room.submissions);

  advanceTurn2(room);

  if (room.gameInfo.currentRound > room.gameInfo.totalRounds) {
    scattegoryIo.to(room.roomId).emit("game_finished");
  } else {
    scattegoryIo.to(room.roomId).emit("game_state_update", room.gameInfo);
  }
}

            

  socket.on("request_prev_subs", (roomId: RoomId) => {
    const room = scatRooms.get(roomId);
    if (!room) return;
    scattegoryIo.to(roomId).emit("receive_subs", room.submissions);
  });

  socket.on("disconnect", () => {
    console.log("client disconnected", socket.id);

    for (const [roomId, room] of scatRooms.entries()) {
      let changed = false;
      for (const [playerId, player] of room.players.entries()) {
        if (player.socketId === socket.id) {
          room.players.delete(playerId);
          changed = true;
        }
      }
      if (room.players.size === 0) {
        scatRooms.delete(roomId);
      } else if (changed) {
        broadcastScattegoryPlayers(roomId, room);
      }
    }
  });
});

// ---------- Start server ----------

server.listen(3001, () => {
  console.log("SERVER IS RUNNING on :3001");
});


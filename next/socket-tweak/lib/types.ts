
export type RoomId = string;
export type PlayerId = string;


export interface SubmitScattegoryPayload {
  roomId: RoomId;
  submissions: PlayerQuery[];
}

export interface PlayerQuery {
    roomId: RoomId;
    roundNum: number;
    userId: PlayerId;
    uniqueIdentifers: string[];
}
export type GameType =  "fantasy" | "yardage" | "tds";

export interface Player {
  playerId: PlayerId;
  userName: string;
  isReady: boolean;
  socketId: string;
}

export interface Submission {
  playerId: PlayerId;
  roundNum: number;
  uniqueIdentifier: string; // e.g. "Iman Shumpert"
  score: number;
}

export interface GameInformation {
  totalRounds: number;
  currentRound: number;
  currentPlayer: PlayerId | null;
}

export interface StartScatGamePayload {
  roomId: RoomId;
  totalRounds: number;
  gameTypes: GameType[];
}

export interface RoomState {
  players: Map<PlayerId, Player>;
  submissions: Submission[];
  gameInfo: GameInformation;
}

// payloads from client
export interface JoinRoomPayload {
  roomId: RoomId;
  userId: PlayerId;
  userName: string;
}

export interface LeaveRoomPayload {
  roomId: RoomId;
  userId: PlayerId;
}

export interface ReadyStartPayload {
  roomId: RoomId;
  userId: PlayerId;
}

export interface StartGamePayload {
  roomId: RoomId;
  totalRounds: number;
}

export interface SubmitNumPayload {
  roomId: RoomId;
  userId: PlayerId;
  roundNum: number;
  uniqueIdentifier: string;
  score: number;
}

export abstract class DataFetcher {
  abstract getScore(uniqueIdentifier: string): Promise<number>;
}

export interface StartScatGamePayload {
  roomId: RoomId;
  totalRounds: number;
  gameTypes: GameType[];
}

export interface ScattegoryRoomState {
  roomId: RoomId;
  players: Map<PlayerId, Player>;
  submissions: ScattegorySubmission[];
  gameInfo: ScattegoryGameInformation;
  pendingSubmissions: Map<PlayerId, PlayerQuery>;
}

export interface ScattegorySubmission {
  playerId: PlayerId;
  roundNum: number;
  uniqueIdentifier: string; 
  score: number;
  roundType: GameType
}

export interface ScattegoryGameInformation{
  totalRounds: number;
  currentRound: number;
  roundGameTypes: GameType[];
}

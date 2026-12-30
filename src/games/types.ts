import type { Env } from "../env";
import type { EncodedTile } from "./droewgoem/raster";

export type Outcome = "ignore" | "save" | "volatile" | { error: string };

export interface Actor {
  userId: string;
  username: string;
  isHost: boolean;
  isAdmin: boolean;
}

// Who is currently connected to the lobby (user id -> username).
export interface Context {
  connected: Map<string, string>;
  drawing?: DrawingContext;
}

export interface DrawingAction {
  id: string;
  color: string;
  width: number;
  points: [number, number][];
  tool?: "fill";
}

export interface DrawingEvent {
  boardId: string;
  actorId: string;
  mode: "rounds" | "telephone";
  revision: number;
  undoCount: number;
  hasDrawing: boolean;
  stroke?: DrawingAction;
  // Undo: the tiles it changed. Clear: the whole drawing is blank.
  tiles?: EncodedTile[];
  cleared?: boolean;
}

export interface DrawingContext {
  apply(boardId: string, stroke: DrawingAction, width?: number, height?: number): { revision: number; undoCount: number; hasDrawing: boolean };
  undo(boardId: string): { revision: number; undoCount: number; hasDrawing: boolean; changedTiles: EncodedTile[] } | null;
  clear(boardId: string): number;
  emit(event: DrawingEvent): void;
}

// A game plugs into the generic Lobby Durable Object, which owns sockets, the host and broadcasting.
export interface GameInfo {
  id: string;
  name: string;
  description: string;
  maxPlayers: number;
  // Most users (players and spectators) allowed in the lobby at once; unlimited when omitted.
  maxUsers?: number;
}

export interface GameModule<S> {
  info: GameInfo;
  getMaxPlayers?(state: S): number;
  // True when snapshot() output depends on who is looking (e.g. hidden information).
  perViewer: boolean;
  create(): S;
  // Fills in fields missing from state saved by an older version of the game.
  migrate?(state: S): void;
  // Loads authoritative game content before a match starts.
  prepare?(state: S, actor: Actor, message: Record<string, unknown>, env: Env): Promise<void>;
  // Loads and persists per-user state before an authenticated connection is activated.
  prepareConnection?(state: S, userId: string, env: Env): Promise<boolean>;
  // Called when a user's authenticated connection is activated.
  connect?(state: S, userId: string): boolean;
  handle(state: S, actor: Actor, message: Record<string, unknown>, context: Context): Outcome;
  // Legacy hook for game-local reconnect state. Socket closure must not remove
  // a participant; only a host's kick action or an explicit leave/unseat action may do that.
  disconnect(state: S, userId: string): boolean;
  // Removes a user from all game status and seat membership. Used for explicit hub/host kick.
  kick?(state: S, userId: string): boolean;
  // Join messages (one per open spot) that would seat this user right now; empty when they can't join. Used by admin test bots.
  openSpots?(state: S, userId: string): Record<string, unknown>[];
  // Next move an autopiloted test bot would make right now, or null to wait.
  botMove?(state: S, botId: string, options?: { forcePass: boolean }): Record<string, unknown> | null;
  participants(state: S): Set<string>;
  // Optional real-time loop: ms until the next tick, or null when nothing needs ticking right now.
  tickMs?(state: S): number | null;
  // connected() lists who is in the lobby right now, test bots included.
  tick?(state: S, connected?: () => Set<string>): Outcome;
  // Minimum gap between "volatile" broadcasts (default 100).
  volatileMs?: number | ((state: S) => number);
  // Autopiloted bots are also asked for a move on every tick; botMove() must then pace itself.
  realtimeBots?: boolean;
  // Turns a saved game that a player uploaded into a new state, or explains what is wrong with it. `people` are the users
  // (id -> username) who may take a seat. The data comes from a file anyone can edit, so nothing in it can be trusted.
  load?(data: unknown, people: Map<string, string>, actor: { userId: string; username: string }): { state: S } | { error: string };
  // Returns the finished game's per-player results once, then marks them as recorded.
  takeResult?(state: S): GameResult | null;
  snapshot(state: S, viewerId: string, connected: Set<string>): Record<string, unknown>;
  // For games with a lot to work out: the snapshots of this moment for any number of viewers, sharing what is the same for all of them.
  // Used for one broadcast and then thrown away.
  views?(state: S, connected: Set<string>): (viewerId: string) => Record<string, unknown>;
  // Everything a save file needs, for a player who asks for it.
  save?(state: S): unknown;
  // Large snapshot fields that rarely change and are the same for every viewer. snapshot() must return the same
  // object for as long as the value is unchanged; the lobby then sends it to each connection only once.
  stableFields?: readonly string[];
  // Snapshot fields with a list of unchanging entries in order of their numeric id, such as messages.
  // The lobby then sends each connection only the entries that were added or removed.
  logFields?: readonly string[];
}

export interface CookaloorHighScore {
  kitchenId: string;
  score: number;
  players: { id: string; username: string }[];
}

export interface GameResult {
  cookaloorHighScore?: CookaloorHighScore;
  // Set when the same game can finish more than once, for example after loading a save: only the first result counts.
  resultId?: string;
  // flag, score and extra are game-specific (see stats.ts for what each game stores in them).
  players: {
    userId: string;
    role: string;
    won: boolean;
    flag?: boolean;
    score?: number;
    extra?: number;
    guesses?: number;
    yellow?: number;
    green?: number;
  }[];
}

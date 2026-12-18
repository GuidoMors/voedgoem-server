import type { GameModule, Outcome } from "../types";
import { botAction } from "./bot";
import { ACTIONS, ROWS, act, createTeam, ghostOf, incomingRows, pieceCells, removeMember, teamLevel, tickTeam, upcoming, type Action, type Change, type Team } from "./team";

type Phase = "lobby" | "playing" | "results";

interface Player {
  id: string;
  username: string;
  alive: boolean;
  order: number;
  // Lobby team (0-based) when the game is played in teams; null in free-for-all.
  team: number | null;
  // Left through the hub during or after a match: still in the results, no longer a member.
  left?: boolean;
}

interface TeamResult {
  index: number;
  score: number;
  lines: number;
  level: number;
  members: { id: string; username: string }[];
}

export interface TetrisState {
  version?: number;
  phase: Phase;
  round: number;
  nextOrder: number;
  players: Record<string, Player>;
  // 0 = free-for-all: everyone plays their own board.
  teamCount: number;
  battleEnabled: boolean;
  // The boards in play. In free-for-all this is one single-member team per player.
  teams: Team[];
  teamResults: TeamResult[];
  startsAt: number;
  disconnects: Record<string, number>;
  recorded?: boolean;
}

export const MAX_TEAMS = 8;
const STATE_VERSION = 2;
const TICK_MS = 50;
export const COUNTDOWN_MS = 3000;
export const DISCONNECT_GRACE_MS = 30_000;
const CONNECTION_CHECK_MS = 500;
const SAVE_INTERVAL_MS = 2000;
const BOT_THINK_MS = 350;
const BOT_STEP_MS = 110;
// Upcoming pieces a free-for-all client gets, so it can predict quick drops on a slow connection.
const PREDICTION_QUEUE = 4;

// Bookkeeping that may be lost on a restart, so it stays out of the saved state.
interface Runtime {
  savedAt: number;
  checkedAt: number;
  bots: Map<string, { next: number; serial: number; last: string }>;
}
const runtimes = new WeakMap<TetrisState, Runtime>();
function runtimeOf(state: TetrisState) {
  let runtime = runtimes.get(state);
  if (!runtime) runtimes.set(state, runtime = { savedAt: 0, checkedAt: 0, bots: new Map() });
  return runtime;
}

const isBattle = (state: TetrisState) => state.battleEnabled && state.teams.length > 1;
const ranking = (a: Team, b: Team) => b.score - a.score || b.lines - a.lines || a.index - b.index;
const members = (state: TetrisState) => Object.values(state.players).filter(player => !player.left).sort((a, b) => a.order - b.order);
const teamOf = (state: TetrisState, id: string) => state.teams.find(team => team.memberIds.includes(id));

function finish(state: TetrisState) {
  state.phase = "results";
  state.disconnects = {};
  state.teamResults = [...state.teams].sort(ranking).map(team => ({
    index: team.index, score: team.score, lines: team.lines, level: teamLevel(team),
    members: team.memberIds.map(id => ({ id, username: state.players[id]?.username ?? "Player" }))
  }));
}

// Those who stay keep their place and team, everyone else becomes a spectator. The host's settings stay.
function backToLobby(state: TetrisState, staying: Player[] = []) {
  state.phase = "lobby";
  for (const player of staying) player.alive = true;
  state.players = Object.fromEntries(staying.map(player => [player.id, player]));
  state.teams = [];
  state.teamResults = [];
  state.disconnects = {};
  if (staying.length === 0) state.nextOrder = 0;
}

const mayReturn = (state: TetrisState, actor: { isHost: boolean; isAdmin: boolean }) =>
  (state.phase === "results" && actor.isHost) || (state.phase === "playing" && (actor.isHost || actor.isAdmin));

function finishIfOver(state: TetrisState) {
  if (state.phase !== "playing") return;
  const alive = state.teams.filter(team => team.alive);
  if (alive.length === 0) finish(state);
  // The last one standing in a battle plays on only until they have the highest score.
  else if (isBattle(state) && alive.length === 1 && state.teams.every(team => team === alive[0] || team.score < alive[0].score)) finish(state);
}

// Locks happen several times a second with many boards, so they are broadcast at once but saved at intervals.
function outcomeOf(state: TetrisState, change: Change): Outcome {
  if (state.phase !== "playing") return "save";
  if (change === "none") return "ignore";
  const runtime = runtimeOf(state);
  const now = Date.now();
  if (change === "moved" || now - runtime.savedAt < SAVE_INTERVAL_MS) return "volatile";
  runtime.savedAt = now;
  return "save";
}

function smallestTeam(state: TetrisState) {
  const sizes = Array<number>(state.teamCount).fill(0);
  for (const player of members(state)) if (player.team !== null && player.team < state.teamCount) sizes[player.team]++;
  return sizes.indexOf(Math.min(...sizes));
}

function shuffled<T>(items: T[]) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function dropPlayer(state: TetrisState, id: string) {
  const player = state.players[id];
  if (player) player.alive = false;
  delete state.disconnects[id];
  const team = teamOf(state, id);
  if (team) removeMember(team, id);
}

function start(state: TetrisState) {
  const now = Date.now();
  const seed = crypto.getRandomValues(new Uint32Array(1))[0];
  const players = members(state);
  state.phase = "playing";
  state.round += 1;
  state.recorded = false;
  state.startsAt = now + COUNTDOWN_MS;
  state.teamResults = [];
  state.disconnects = {};
  for (const player of players) player.alive = true;
  const boards = state.teamCount === 0
    ? players.map((player, index) => ({ index, ids: [player.id] }))
    : Array.from({ length: state.teamCount }, (_, index) => ({ index, ids: players.filter(player => player.team === index).map(player => player.id) }));
  state.teams = boards.filter(board => board.ids.length > 0).map(board => createTeam(board.index, board.ids, state.startsAt, seed));
}

// Starts and ends grace periods. Returns whether anybody's status changed.
function checkConnections(state: TetrisState, connected: ReadonlySet<string>, now: number) {
  let changed = false;
  for (const team of state.teams) {
    for (const id of team.memberIds) {
      if (!team.alive || team.out.includes(id)) {
        delete state.disconnects[id];
      } else if (connected.has(id)) {
        if (id in state.disconnects) changed = reconnect(state, id) || changed;
      } else if (!(id in state.disconnects)) {
        state.disconnects[id] = now;
        changed = true;
      } else if (now - state.disconnects[id] >= DISCONNECT_GRACE_MS) {
        dropPlayer(state, id);
        changed = true;
      }
    }
  }
  return changed;
}

function reconnect(state: TetrisState, id: string) {
  if (!(id in state.disconnects)) return false;
  delete state.disconnects[id];
  // A paused team piece gets its full lock delay again.
  const piece = state.teamCount > 0 ? teamOf(state, id)?.pieces[id] : null;
  if (piece) piece.lockAt = null;
  return true;
}

export const tetris: GameModule<TetrisState> = {
  info: {
    id: "tetris",
    name: "Tetrys",
    description: "Play tetrys in teams or free for all.",
    maxPlayers: 20
  },
  perViewer: false,
  // Free-for-all players see their own moves at once, so big games can update less often.
  volatileMs: state => (state.teamCount === 0 && state.teams.length > 6 ? 100 : 40),
  realtimeBots: true,

  create: () => ({
    version: STATE_VERSION, phase: "lobby", round: 0, nextOrder: 0, players: {}, teamCount: 0, battleEnabled: false,
    teams: [], teamResults: [], startsAt: 0, disconnects: {}
  }),

  migrate(state) {
    if (state.version === STATE_VERSION) return;
    // Older rounds were simulated differently and cannot continue: everyone stays seated for a new one.
    state.version = STATE_VERSION;
    state.phase = "lobby";
    state.teamCount ??= 0;
    state.battleEnabled ??= false;
    state.teams = [];
    state.teamResults = [];
    state.startsAt = 0;
    state.disconnects = {};
    for (const player of Object.values(state.players)) player.team ??= null;
  },

  tickMs: state => (state.phase === "playing" ? TICK_MS : null),

  tick(state, connected) {
    if (state.phase !== "playing") return "ignore";
    const now = Date.now();
    const runtime = runtimeOf(state);
    let change: Change = "none";
    if (connected && now - runtime.checkedAt >= CONNECTION_CHECK_MS) {
      runtime.checkedAt = now;
      if (checkConnections(state, connected(), now)) change = "moved";
    }
    // Only team pieces wait for a disconnected player; in free-for-all they keep falling.
    const paused = new Set(state.teamCount > 0 ? Object.keys(state.disconnects) : []);
    const world = { now, teams: state.teams, battle: isBattle(state) };
    for (const team of state.teams) {
      const result = tickTeam(team, world, paused);
      if (result === "locked" || change === "none") change = result;
    }
    finishIfOver(state);
    return outcomeOf(state, change);
  },

  handle(state, actor, message, context) {
    const me = state.players[actor.userId];

    switch (message.type) {
      case "config": {
        if (!actor.isHost || state.phase !== "lobby") return "ignore";
        const { teams } = message;
        if (typeof teams !== "number" || !Number.isInteger(teams) || teams < 0 || teams > MAX_TEAMS) return { error: `Teams must be between 0 and ${MAX_TEAMS}.` };
        state.teamCount = teams;
        if (typeof message.battle === "boolean") state.battleEnabled = message.battle;
        // Everyone keeps their team while it exists.
        for (const player of members(state)) if (teams === 0 || (player.team !== null && player.team >= teams)) player.team = null;
        if (teams > 0) for (const player of members(state)) player.team ??= smallestTeam(state);
        break;
      }
      case "join": {
        if (state.phase !== "lobby" || me || Object.keys(state.players).length >= tetris.info.maxPlayers) return "ignore";
        const wanted = message.team;
        const team = state.teamCount === 0 ? null
          : typeof wanted === "number" && Number.isInteger(wanted) && wanted >= 0 && wanted < state.teamCount ? wanted : smallestTeam(state);
        state.players[actor.userId] = { id: actor.userId, username: actor.username, alive: true, order: state.nextOrder++, team };
        break;
      }
      case "leave":
        if (state.phase !== "lobby" || !me) return "ignore";
        delete state.players[actor.userId];
        break;
      case "team": {
        const { team } = message;
        if (state.phase !== "lobby" || !me || state.teamCount === 0) return "ignore";
        if (typeof team !== "number" || !Number.isInteger(team) || team < 0 || team >= state.teamCount) return "ignore";
        me.team = team;
        break;
      }
      case "shuffle":
        if (!actor.isHost || state.phase !== "lobby" || state.teamCount === 0) return "ignore";
        shuffled(members(state)).forEach((player, index) => { player.team = index % state.teamCount; });
        break;
      case "start":
        if (!actor.isHost || state.phase !== "lobby" || members(state).length === 0) return "ignore";
        start(state);
        break;
      // Both work after a game and during one. A game stopped early has no results and no statistics.
      case "again":
        if (!mayReturn(state, actor)) return "ignore";
        backToLobby(state, members(state).filter(player => context.connected.has(player.id)));
        break;
      case "exit":
        if (!mayReturn(state, actor)) return "ignore";
        backToLobby(state);
        break;
      case "input": {
        const { action, seq, serial } = message;
        if (state.phase !== "playing" || !me?.alive || Date.now() < state.startsAt) return "ignore";
        if (typeof action !== "string" || !ACTIONS.includes(action as Action)) return "ignore";
        const team = teamOf(state, me.id);
        if (!team?.alive) return "ignore";
        // Predicting clients number their key presses; always confirm them, so a refused move is undone on screen.
        let confirmed = false;
        if (typeof seq === "number" && Number.isSafeInteger(seq) && seq > (team.acks[me.id] ?? 0)) {
          team.acks[me.id] = seq;
          confirmed = true;
        }
        const late = typeof serial === "number" && serial !== team.serials[me.id];
        const change = late ? "none" : act(team, me.id, action as Action, { now: Date.now(), teams: state.teams, battle: isBattle(state) });
        finishIfOver(state);
        return outcomeOf(state, change === "none" && confirmed ? "moved" : change);
      }
      default:
        return "ignore";
    }
    return "save";
  },

  openSpots(state, userId) {
    if (state.phase !== "lobby" || state.players[userId] || Object.keys(state.players).length >= tetris.info.maxPlayers) return [];
    if (state.teamCount === 0) return [{ type: "join" }];
    return Array.from({ length: state.teamCount }, (_, team) => ({ type: "join", team }));
  },

  botMove(state, botId) {
    const now = Date.now();
    if (state.phase !== "playing" || now < state.startsAt) return null;
    const team = teamOf(state, botId);
    const piece = team?.alive ? team.pieces[botId] : null;
    if (!team || !piece) return null;
    const { bots } = runtimeOf(state);
    const memory = bots.get(botId);
    if (!memory || memory.serial !== piece.serial) {
      bots.set(botId, { next: now + BOT_THINK_MS, serial: piece.serial, last: "" });
      return null;
    }
    if (now < memory.next) return null;
    memory.next = now + BOT_STEP_MS;
    const action = botAction(team, botId);
    // Drop when the previous step changed nothing, e.g. because a teammate's piece is in the way.
    const position = `${piece.x},${piece.rotation}`;
    const stuck = memory.last === position;
    memory.last = position;
    return action ? { type: "input", action: stuck ? "hard" : action } : null;
  },

  // Dropped connections are noticed in tick(), which also ends the grace period.
  disconnect: () => false,

  connect: (state, userId) => reconnect(state, userId),

  // Used by the hub's Leave button, host kicks and removed bots.
  kick(state, userId) {
    const player = state.players[userId];
    if (!player || player.left) return false;
    if (state.phase === "lobby") {
      delete state.players[userId];
      return true;
    }
    player.left = true;
    if (state.phase === "playing") {
      dropPlayer(state, userId);
      finishIfOver(state);
    }
    return true;
  },

  participants: state => new Set(members(state).map(player => player.id)),

  // Free-for-all ranks players and team rounds rank teams; either way the top rank wins.
  takeResult(state) {
    if (state.phase !== "results" || state.recorded) return null;
    state.recorded = true;
    const best = state.teamResults[0]?.index;
    // Games without an opponent have no winner: their "alone" role keeps them out of the win rate.
    const alone = state.teams.length < 2;
    return {
      players: state.teams.flatMap(team => team.memberIds.map(id => ({
        userId: id, role: alone ? "alone" : state.teamCount > 0 ? "team" : "solo",
        won: !alone && team.index === best, score: team.score, extra: team.lines
      })))
    };
  },

  snapshot(state, _viewerId, connected) {
    const freeForAll = state.teamCount === 0;
    return {
      phase: state.phase,
      round: state.round,
      teamCount: state.teamCount,
      battleEnabled: state.battleEnabled,
      battle: isBattle(state),
      // Time left rather than a moment in time, so viewers' clocks don't matter.
      countdownMs: state.phase === "playing" ? Math.max(0, state.startsAt - Date.now()) : 0,
      players: Object.values(state.players).filter(player => !player.left || state.phase !== "lobby").sort((a, b) => a.order - b.order)
        .map(({ id, username, alive, team }) => ({ id, username, alive: alive && (teamOf(state, id)?.alive ?? true), connected: connected.has(id), team })),
      teams: state.phase === "playing" ? state.teams.map(team => ({
        index: team.index,
        width: team.width,
        rows: ROWS,
        board: team.board.join(""),
        alive: team.alive,
        score: team.score,
        lines: team.lines,
        level: teamLevel(team),
        incoming: incomingRows(team),
        pieces: team.memberIds.flatMap(id => {
          const piece = team.pieces[id];
          if (!piece) return [];
          const { type, rotation, x, y, serial } = piece;
          return [{
            id, type, rotation, x, y, serial,
            cells: pieceCells(piece).filter(([, cy]) => cy >= 0),
            // Free-for-all clients work out their own ghost.
            ghost: freeForAll ? [] : pieceCells(ghostOf(team, id, piece)).filter(([, cy]) => cy >= 0)
          }];
        }),
        members: team.memberIds.map(id => ({
          id, username: state.players[id]?.username ?? "Player", connected: connected.has(id), out: team.out.includes(id), next: upcoming(team, id),
          ...(freeForAll ? { queue: (team.queues[id] ?? []).slice(0, PREDICTION_QUEUE), ack: team.acks[id] ?? 0 } : {})
        }))
      })) : [],
      teamResults: state.phase === "results" ? state.teamResults : []
    };
  }
};

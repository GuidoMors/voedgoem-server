import type { GameModule } from "../types";
import { WORDLE_GUESSES, WORDLE_GUESSES_DE, WORDLE_WORDS, WORDLE_WORDS_DE } from "./words.generated";

type TeamId = "red" | "blue";
type Phase = "lobby" | "playing" | "ending" | "results";
type Language = "en" | "de";

interface Seat {
  id: string;
  username: string;
  team: TeamId;
  order: number;
}

interface GuessRecord {
  guess: string;
  result: ("correct" | "present" | "absent")[];
  playerId?: string;
  username?: string;
  connected?: boolean;
}

interface Feedback {
  puzzleId: number;
  guess: string;
  result: GuessRecord["result"];
  solved: boolean;
  resolveAt: number;
}

interface TeamState {
  locked: boolean;
  graceDeadlineMs: number | null;
  solved: number[];
  guesses: number;
  positions: Record<string, number>;
  waiting: Record<string, number>;
  waitingSince: Record<string, number>;
  history: Record<string, GuessRecord[]>;
  solvedBy: Record<string, string>;
  feedback: Record<string, Feedback | null>;
  playerStats: Record<string, { guesses: number; yellow: number; green: number; solved: number }>;
  yellowLetters: Record<string, string[]>;
  greenPositions: Record<string, number[]>;
  queues?: Record<string, number[]>;
  current?: Record<string, number | null>;
}

interface WordleState {
  phase: Phase;
  /** Which words the game uses. The host chooses it in the lobby. */
  language: Language;
  nextOrder: number;
  singleTeam: boolean;
  singleTeamId: TeamId | null;
  seats: Record<string, Seat>;
  words: string[];
  startingGuesses: Record<string, string>;
  teams: Record<TeamId, TeamState>;
  resultAt: number | null;
  /** When the current game started and when it ended, for a one-team game's duration. */
  startedAt: number | null;
  finishedAt: number | null;
  /** Always null in a one-team game: there is nobody to win against. */
  winner: TeamId | "draw" | null;
  resultRecorded: boolean;
}

const TEAM_IDS: TeamId[] = ["red", "blue"];
const WORD_LISTS: Record<Language, { name: string; answers: string[]; guesses: string[] }> = {
  en: { name: "English", answers: WORDLE_WORDS, guesses: WORDLE_GUESSES },
  de: { name: "German", answers: WORDLE_WORDS_DE, guesses: WORDLE_GUESSES_DE }
};
const GRACE_MS = 60_000;
const FEEDBACK_MS = 1_500;
const END_REVEAL_MS = 5_000;
const WAIT_MS = 10_000;
const PUZZLE_COUNT = 10;
const TEAM_SIZE = 10;

function emptyTeam(now: number): TeamState {
  return {
    locked: false,
    graceDeadlineMs: null,
    solved: [],
    guesses: 0,
    positions: {},
    waiting: {},
    waitingSince: {},
    history: {},
    solvedBy: {},
    feedback: {},
    playerStats: {},
    yellowLetters: {},
    greenPositions: {}
  };
}

function shuffled<T>(items: readonly T[]): T[] {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index--) {
    const other = Math.floor(Math.random() * (index + 1));
    [result[index], result[other]] = [result[other], result[index]];
  }
  return result;
}

function startingGuess(answer: string, guesses: string[]): string {
  const candidates = guesses.filter(word =>
    word !== answer && evaluateGuess(answer, word).every(feedback => feedback !== "correct")
  );
  if (candidates.length === 0) return shuffled(guesses).find(word => word !== answer)!;
  return candidates[Math.floor(Math.random() * candidates.length)];
}

function teamMembers(state: WordleState, team: TeamId): Seat[] {
  return Object.values(state.seats).filter(seat => seat.team === team).sort((a, b) => a.order - b.order);
}

function lockTeam(team: TeamState) {
  team.locked = true;
  team.graceDeadlineMs = null;
}

function graceRemaining(team: TeamState, now: number): number {
  if (team.graceDeadlineMs === null) return 0;
  return Math.max(0, team.graceDeadlineMs - now);
}

function evaluateGuess(answer: string, guess: string): GuessRecord["result"] {
  const result: GuessRecord["result"] = Array(5).fill("absent");
  const remaining = new Map<string, number>();
  for (let index = 0; index < 5; index++) {
    if (guess[index] === answer[index]) result[index] = "correct";
    else remaining.set(answer[index], (remaining.get(answer[index]) ?? 0) + 1);
  }
  for (let index = 0; index < 5; index++) {
    if (result[index] === "correct") continue;
    const count = remaining.get(guess[index]) ?? 0;
    if (count > 0) {
      result[index] = "present";
      remaining.set(guess[index], count - 1);
    }
  }
  return result;
}

function nextUnsolved(team: TeamState, start: number, puzzleCount: number): number | null {
  if (puzzleCount === 0) return null;
  for (let offset = 0; offset < puzzleCount; offset++) {
    const puzzleId = (start + offset) % puzzleCount;
    if (!team.solved.includes(puzzleId)) return puzzleId;
  }
  return null;
}

/** How long a waiting player still waits before moving on; null when there is no other Wordle to move to. */
function waitRemaining(state: WordleState, team: TeamState, userId: string, now: number): number | null {
  const target = team.waiting[userId];
  if (target === undefined || nextUnsolved(team, target + 1, state.words.length) === target) return null;
  return Math.max(0, (team.waitingSince[userId] ?? now) + WAIT_MS - now);
}

function assignTeam(state: WordleState, teamId: TeamId) {
  const team = state.teams[teamId];
  const members = teamMembers(state, teamId);
  team.positions = {};
  team.waiting = {};
  team.waitingSince = {};
  members.forEach((member, index) => {
    team.positions[member.id] = Math.floor(index * state.words.length / members.length);
    team.feedback[member.id] = null;
  });
}

function activateWaiting(state: WordleState, teamId: TeamId, now: number) {
  const team = state.teams[teamId];
  const members = teamMembers(state, teamId);
  let activated: boolean;
  do {
    activated = false;
    const waiters = members
      .filter(member => team.waiting[member.id] !== undefined)
      .sort((a, b) =>
        (team.waitingSince[a.id] ?? Number.MAX_SAFE_INTEGER)
        - (team.waitingSince[b.id] ?? Number.MAX_SAFE_INTEGER)
        || a.order - b.order
      );
    for (const member of waiters) {
      const target = team.waiting[member.id];
      if (target === undefined) continue;
      const waitedSince = team.waitingSince[member.id] ?? now;
      if (team.waitingSince[member.id] === undefined) team.waitingSince[member.id] = waitedSince;
      if (now - waitedSince >= WAIT_MS) {
        const next = nextUnsolved(team, target + 1, state.words.length);
        if (next === null) {
          delete team.waiting[member.id];
          delete team.waitingSince[member.id];
        } else {
          team.waiting[member.id] = next;
          team.waitingSince[member.id] = now;
        }
        activated = true;
        continue;
      }
      const next = nextUnsolved(team, target, state.words.length);
      if (next === null) {
        delete team.waiting[member.id];
        delete team.waitingSince[member.id];
        activated = true;
        continue;
      }
      team.waiting[member.id] = next;
      const occupied = Object.values(team.positions).includes(next);
      if (occupied) continue;
      team.positions[member.id] = next;
      delete team.waiting[member.id];
      delete team.waitingSince[member.id];
      activated = true;
    }
  } while (activated && members.some(member => team.waiting[member.id] !== undefined));
}

function advancePlayer(state: WordleState, teamId: TeamId, userId: string, puzzleId: number, now: number) {
  const team = state.teams[teamId];
  delete team.positions[userId];
  team.feedback[userId] = null;
  const next = nextUnsolved(team, puzzleId + 1, state.words.length);
  if (next !== null) {
    team.waiting[userId] = next;
    team.waitingSince[userId] = team.waitingSince[userId] ?? now;
  }
  activateWaiting(state, teamId, now);
}

function finishMatch(state: WordleState, now: number) {
  if (state.singleTeam && state.singleTeamId) {
    if (!state.teams[state.singleTeamId].locked) return;
  } else {
    if (TEAM_IDS.some(id => !state.teams[id].locked)) return;
  }
  if (state.phase !== "playing") return;
  state.finishedAt = now;
  const [red, blue] = TEAM_IDS.map(id => state.teams[id]);
  state.winner = state.singleTeam ? null : red.solved.length !== blue.solved.length
    ? red.solved.length > blue.solved.length ? "red" : "blue"
    : red.guesses !== blue.guesses
      ? red.guesses < blue.guesses ? "red" : "blue"
      : "draw";
  state.phase = "ending";
  state.resultAt = now + END_REVEAL_MS;
}

function advance(state: WordleState, now: number): boolean {
  let changed = false;
  if (state.phase === "playing") {
    for (const id of TEAM_IDS) {
      const team = state.teams[id];
      if (team.locked) continue;
      if (team.graceDeadlineMs !== null && team.graceDeadlineMs <= now) {
        lockTeam(team);
        changed = true;
      }
    }
    for (const id of TEAM_IDS) {
      const team = state.teams[id];
      activateWaiting(state, id, now);
      for (const [userId, feedback] of Object.entries(team.feedback)) {
        if (feedback && feedback.resolveAt <= now) {
          advancePlayer(state, id, userId, feedback.puzzleId, now);
          changed = true;
        }
      }
    }
    finishMatch(state, now);
  } else if (state.phase === "ending" && state.resultAt !== null && state.resultAt <= now) {
    state.phase = "results";
    changed = true;
  }
  return changed;
}

/** Teams with at least one player. One filled team makes a one-team game. */
function filledTeams(state: WordleState): TeamId[] {
  return TEAM_IDS.filter(team => teamMembers(state, team).length > 0);
}

/** Everyone a scramble puts in a team: the seated players, also when briefly disconnected, and all connected spectators. */
function scrambleIds(state: WordleState, connectedIds: Iterable<string>): string[] {
  return [...new Set([...Object.keys(state.seats), ...connectedIds])];
}

function startError(state: WordleState): string | null {
  if (filledTeams(state).length === 0) return "At least one team needs a player.";
  for (const team of TEAM_IDS) {
    if (teamMembers(state, team).length > 10) return `The ${team} team may have at most 10 players.`;
  }
  return null;
}

export function wordleResult(answer: string, guess: string) {
  return evaluateGuess(answer, guess);
}

export const wordlePvp: GameModule<WordleState> = {
  info: {
    id: "wordle-pvp",
    name: "Wordle PvP",
    description: "Race as a team to solve the same ten Wordle puzzles. The first team to finish gives the other team 60 seconds to catch up.",
    maxPlayers: 20,
    maxUsers: 20
  },
  perViewer: true,

  create: () => ({
    phase: "lobby",
    language: "en",
    nextOrder: 0,
    singleTeam: false,
    singleTeamId: null,
    seats: {},
    words: [],
    startingGuesses: {},
    teams: { red: emptyTeam(Date.now()), blue: emptyTeam(Date.now()) },
    resultAt: null,
    startedAt: null,
    finishedAt: null,
    winner: null,
    resultRecorded: false
  }),

  migrate(state) {
    state.language ??= "en";
    state.singleTeam ??= false;
    state.singleTeamId ??= null;
    state.startedAt ??= null;
    state.finishedAt ??= null;
    if (state.phase === "lobby") {
      state.singleTeam = false;
      state.singleTeamId = null;
    }
    state.seats ??= {};
    state.words ??= [];
    state.startingGuesses ??= {};
    state.teams ??= { red: emptyTeam(Date.now()), blue: emptyTeam(Date.now()) };
    for (const id of TEAM_IDS) {
      state.teams[id] ??= emptyTeam(Date.now());
      const team = state.teams[id];
      team.graceDeadlineMs ??= null;
      team.guesses ??= 0;
      team.solved ??= [];
      team.history ??= {};
      team.solvedBy ??= {};
      team.feedback ??= {};
      team.playerStats ??= {};
      for (const stats of Object.values(team.playerStats)) stats.solved ??= 0;
      team.yellowLetters ??= {};
      team.greenPositions ??= {};
      team.locked ??= false;
      const oldCurrent = team.current ?? {};
      if (!team.positions) {
        team.positions = {};
        team.waiting = {};
        const occupied = new Set<number>();
        for (const member of teamMembers(state, id)) {
          const previous = oldCurrent[member.id];
          if (previous !== null && previous !== undefined && previous >= 0 && previous < state.words.length
            && !team.solved.includes(previous) && !occupied.has(previous)) {
            team.positions[member.id] = previous;
            occupied.add(previous);
          } else if (state.phase === "playing") {
            const available = Array.from({ length: state.words.length }, (_, puzzleId) => puzzleId)
              .find(puzzleId => !team.solved.includes(puzzleId) && !occupied.has(puzzleId));
            if (available !== undefined) {
              team.positions[member.id] = available;
              occupied.add(available);
            }
          }
        }
      }
      team.waiting ??= {};
      team.waitingSince ??= {};
      for (const userId of Object.keys(team.waiting)) {
        team.waitingSince[userId] ??= Date.now();
      }
      delete team.queues;
      delete team.current;
    }
    state.resultAt ??= null;
    state.resultRecorded ??= false;
  },

  tickMs(state) {
    if (state.phase === "playing") {
      const deadlines: number[] = [];
      const graceTeams = TEAM_IDS
        .map(id => state.teams[id])
        .filter(team => team.graceDeadlineMs !== null && !team.locked);
      if (graceTeams.length > 0) {
        deadlines.push(...graceTeams.map(team => team.graceDeadlineMs!));
      }
      for (const id of TEAM_IDS) {
        const team = state.teams[id];
        deadlines.push(...Object.entries(team.waitingSince).map(([userId, since]) =>
          team.waiting[userId] !== undefined ? since + WAIT_MS : 0
        ).filter(deadline => deadline > 0));
        deadlines.push(...Object.values(team.feedback)
          .filter((feedback): feedback is Feedback => feedback !== null)
          .map(feedback => feedback.resolveAt));
      }
      if (deadlines.length > 0) {
        const earliest = Math.min(...deadlines);
        return Math.max(1, earliest - Date.now());
      }
      return null;
    }
    if (state.phase === "ending" && state.resultAt !== null) return Math.max(1, state.resultAt - Date.now());
    return null;
  },

  tick(state) {
    return advance(state, Date.now()) ? "save" : "volatile";
  },

  handle(state, actor, message, context) {
    const now = Date.now();
    advance(state, now);
    const seat = state.seats[actor.userId];

    switch (message.type) {
      case "join": {
        if (state.phase !== "lobby" || !context.connected.has(actor.userId)) return "ignore";
        const team = message.team;
        if (team !== "red" && team !== "blue") return { error: "Choose the red or blue team." };
        const teamSize = teamMembers(state, team).filter(member => member.id !== actor.userId).length;
        if (teamSize >= 10) return { error: `The ${team} team is full.` };
        const order = seat?.order ?? state.nextOrder++;
        state.seats[actor.userId] = { id: actor.userId, username: actor.username, team, order };
        return "save";
      }
      case "leave": {
        // Back to spectating: only in the lobby, never during a game.
        if (state.phase !== "lobby" || !seat) return "ignore";
        delete state.seats[actor.userId];
        return "save";
      }
      case "scramble_teams": {
        if (!actor.isHost || state.phase !== "lobby") return "ignore";
        const ids = shuffled(scrambleIds(state, context.connected.keys()));
        if (ids.length < 2) return { error: "At least two players are needed to scramble teams." };
        if (ids.length > TEAM_IDS.length * TEAM_SIZE) return { error: `At most ${TEAM_IDS.length * TEAM_SIZE} people can be assigned to teams.` };
        // Dealt out in turns, so the teams differ by one player at most. Chance decides who gets the extra one.
        const teams = shuffled(TEAM_IDS);
        state.seats = Object.fromEntries(ids.map((id, index) => [id, {
          id,
          username: context.connected.get(id) ?? state.seats[id].username,
          team: teams[index % teams.length],
          order: state.nextOrder++
        }]));
        return "save";
      }
      case "set_language": {
        if (!actor.isHost || state.phase !== "lobby") return "ignore";
        const language = message.language;
        if (language !== "en" && language !== "de") return { error: "Choose English or German." };
        state.language = language;
        return "save";
      }
      case "start": {
        if (!actor.isHost || state.phase !== "lobby") return "ignore";
        const error = startError(state);
        if (error) return { error };
        const filled = filledTeams(state);
        state.singleTeam = filled.length === 1;
        state.singleTeamId = state.singleTeam ? filled[0] : null;
        const list = WORD_LISTS[state.language];
        const words = shuffled(list.answers).slice(0, PUZZLE_COUNT);
        if (words.length !== PUZZLE_COUNT) return { error: `The Wordle word list needs at least ${PUZZLE_COUNT} valid words.` };
        state.words = words;
        state.startingGuesses = Object.fromEntries(words.map((answer, puzzleId) => {
          const guess = startingGuess(answer, list.guesses);
          return [puzzleId, guess];
        }));
        for (const id of TEAM_IDS) {
          state.teams[id] = emptyTeam(now);
          for (let puzzleId = 0; puzzleId < words.length; puzzleId++) {
            const guess = state.startingGuesses[puzzleId];
            const result = evaluateGuess(words[puzzleId], guess);
            state.teams[id].history[puzzleId] = [{
              guess,
              result
            }];
          }
          state.teams[id].yellowLetters = {};
          state.teams[id].greenPositions = {};
          assignTeam(state, id);
        }
        state.resultAt = null;
        state.startedAt = now;
        state.finishedAt = null;
        state.winner = null;
        state.resultRecorded = false;
        state.phase = "playing";
        return "save";
      }
      case "guess": {
        if (state.phase !== "playing" || !seat) return "ignore";
        const team = state.teams[seat.team];
        const puzzleId = team.positions[actor.userId];
        const guess = typeof message.word === "string" ? message.word.trim().toLowerCase().normalize("NFC") : "";
        if (team.locked || team.feedback[actor.userId] || puzzleId === undefined) return "ignore";
        const list = WORD_LISTS[state.language];
        if (!list.guesses.includes(guess)) return { error: `That guess is not in the ${list.name} word list.` };
        const answer = state.words[puzzleId];
        const result = evaluateGuess(answer, guess);
        const solved = guess === answer;
        team.guesses++;
        team.history[puzzleId] ??= [];
        team.history[puzzleId].push({
          guess,
          result,
          playerId: actor.userId,
          username: actor.username
        });
        const stats = team.playerStats[actor.userId] ??= { guesses: 0, yellow: 0, green: 0, solved: 0 };
        stats.solved ??= 0;
        stats.guesses++;
        if (solved) stats.solved++;
        const yellowLetters = new Set(team.yellowLetters[puzzleId] ?? []);
        const greenPositions = new Set(team.greenPositions[puzzleId] ?? []);
        for (let index = 0; index < result.length; index++) {
          if (result[index] === "present" && !yellowLetters.has(guess[index])) {
            yellowLetters.add(guess[index]);
            stats.yellow++;
          } else if (result[index] === "correct" && !greenPositions.has(index)) {
            greenPositions.add(index);
            stats.green++;
          }
        }
        team.yellowLetters[puzzleId] = [...yellowLetters];
        team.greenPositions[puzzleId] = [...greenPositions];
        team.feedback[actor.userId] = { puzzleId, guess, result, solved, resolveAt: now + FEEDBACK_MS };
        if (solved) {
          team.solved.push(puzzleId);
          team.solvedBy[puzzleId] = actor.userId;
          activateWaiting(state, seat.team, now);
          if (team.solved.length === PUZZLE_COUNT) {
            lockTeam(team);
            if (!state.singleTeam) {
              const opponent = state.teams[seat.team === "red" ? "blue" : "red"];
              if (!opponent.locked) opponent.graceDeadlineMs = now + GRACE_MS;
            }
          }
          finishMatch(state, now);
        }
        return "save";
      }
      case "end_game": {
        if (!actor.isHost || state.phase !== "playing") return "ignore";
        for (const id of TEAM_IDS) {
          const team = state.teams[id];
          lockTeam(team);
        }
        finishMatch(state, now);
        return "save";
      }
      case "close_results": {
        if (!actor.isHost || state.phase !== "results") return "ignore";
        state.phase = "lobby";
        state.singleTeam = false;
        state.singleTeamId = null;
        state.seats = {};
        state.words = [];
        state.teams = {
          red: emptyTeam(now),
          blue: emptyTeam(now)
        };
        state.resultAt = null;
        state.startedAt = null;
        state.finishedAt = null;
        state.winner = null;
        state.resultRecorded = false;
        state.nextOrder = 0;
        return "save";
      }
      default:
        return "ignore";
    }
  },

  disconnect(state, userId) {
    void state;
    void userId;
    return false;
  },

  kick(state, userId) {
    const seat = state.seats[userId];
    if (!seat) return false;
    delete state.seats[userId];
    const team = state.teams[seat.team];
    delete team.positions[userId];
    delete team.waiting[userId];
    delete team.waitingSince[userId];
    delete team.feedback[userId];
    return true;
  },

  openSpots(state, userId) {
    if (state.phase !== "lobby" || state.seats[userId]) return [];
    return TEAM_IDS
      .filter(team => teamMembers(state, team).length < 10)
      .map(team => ({ type: "join", team }));
  },

  botMove(state, botId) {
    if (state.phase !== "playing" || !state.seats[botId]) return null;
    const seat = state.seats[botId];
    const team = state.teams[seat.team];
    if (team.locked || team.feedback[botId]) return null;
    const puzzleId = team.positions[botId];
    if (puzzleId === undefined) return null;
    return { type: "guess", word: state.words[puzzleId] };
  },

  participants: state => new Set(Object.keys(state.seats)),

  takeResult(state) {
    if (state.phase !== "results" || state.resultRecorded || (!state.singleTeam && !state.winner)) return null;
    state.resultRecorded = true;
    return {
      players: Object.values(state.seats).map(player => ({
        userId: player.id,
        // One-team games have no opponent: they are kept out of the win rate by their "solo" role.
        role: state.singleTeam ? "solo" : player.team,
        won: !state.singleTeam && state.winner === player.team,
        score: state.teams[player.team].solved.length,
        extra: state.teams[player.team].guesses,
        guesses: state.teams[player.team].playerStats[player.id]?.guesses ?? 0,
        yellow: state.teams[player.team].playerStats[player.id]?.yellow ?? 0,
        green: state.teams[player.team].playerStats[player.id]?.green ?? 0
      }))
    };
  },

  snapshot(state, viewerId, connected) {
    const viewer = state.seats[viewerId];
    const now = Date.now();
    const teams = Object.fromEntries(TEAM_IDS.map(id => {
      const team = state.teams[id];
      return [id, {
        solved: team.solved.length,
        total: PUZZLE_COUNT,
        guesses: team.guesses,
        remainingMs: team.graceDeadlineMs !== null && !team.locked ? graceRemaining(team, now) : 0,
        graceActive: team.graceDeadlineMs !== null && !team.locked,
        locked: team.locked,
        puzzles: state.words.map((_, puzzleId) => {
          const owner = teamMembers(state, id).find(player => team.positions[player.id] === puzzleId);
          const solverId = team.solvedBy[puzzleId];
          const solver = solverId ? teamMembers(state, id).find(player => player.id === solverId) : undefined;
          return {
            id: puzzleId,
            solved: team.solved.includes(puzzleId),
            history: (team.history[puzzleId] ?? []).map(item => ({
              ...item,
              connected: item.playerId ? connected.has(item.playerId) : true
            })),
            answer: state.phase === "results" || (viewer?.team === id && team.solved.includes(puzzleId))
              ? state.words[puzzleId]
              : null,
            solver: state.phase === "results" && team.solved.includes(puzzleId) && solver
              ? { id: solver.id, username: solver.username, connected: connected.has(solver.id) }
              : null,
            player: owner ? {
              id: owner.id,
              username: owner.username,
              connected: connected.has(owner.id)
            } : null,
            waitingPlayers: teamMembers(state, id)
              .filter(player => team.waiting[player.id] === puzzleId)
              .map(player => ({ id: player.id, username: player.username, connected: connected.has(player.id) }))
          };
        }),
        players: teamMembers(state, id).map(player => {
          const stats = team.playerStats[player.id] ??= { guesses: 0, yellow: 0, green: 0, solved: 0 };
          stats.solved ??= 0;
          return {
            id: player.id,
            username: player.username,
            connected: connected.has(player.id),
            position: team.positions[player.id] ?? null,
            waitingFor: team.waiting[player.id] ?? null,
            stats,
            isYou: player.id === viewerId
          };
        })
      }];
    })) as unknown as Record<TeamId, {
      solved: number; total: number; guesses: number; remainingMs: number; graceActive: boolean; locked: boolean;
      puzzles: {
        id: number;
        solved: boolean;
        history: GuessRecord[];
        answer: string | null;
        solver: { id: string; username: string; connected: boolean } | null;
        player: { id: string; username: string; connected: boolean } | null;
        waitingPlayers: { id: string; username: string; connected: boolean }[];
      }[];
      players: { id: string; username: string; connected: boolean; position: number | null; waitingFor: number | null; stats: { guesses: number; yellow: number; green: number; solved: number }; isYou: boolean }[];
    }>;
    const team = viewer ? state.teams[viewer.team] : null;
    const puzzleId = viewer ? team?.positions[viewerId] ?? null : null;
    const waitingPuzzleId = viewer && team ? team.waiting[viewerId] ?? null : null;
    const feedback = viewer && team ? team.feedback[viewerId] : null;
    const activePuzzleId = waitingPuzzleId ?? feedback?.puzzleId ?? puzzleId;
    return {
      phase: state.phase === "ending" ? "playing" : state.phase,
      language: state.language,
      matchOver: state.phase === "ending",
      seats: Object.values(state.seats).sort((a, b) => a.order - b.order).map(player => ({
        ...player,
        connected: connected.has(player.id)
      })),
      viewer: viewer ? { id: viewer.id, team: viewer.team } : null,
      teams,
      current: viewer && team && activePuzzleId !== null && activePuzzleId !== undefined
        ? {
            puzzleId: activePuzzleId,
            history: team.history[activePuzzleId] ?? [],
            waiting: waitingPuzzleId !== null,
            waitingMs: waitRemaining(state, team, viewerId, now),
            feedback: feedback ? {
              guess: feedback.guess,
              result: feedback.result,
              solved: feedback.solved,
              remainingMs: Math.max(0, feedback.resolveAt - now)
            } : null
          }
        : null,
      now,
      singleTeam: state.singleTeam,
      singleTeamId: state.singleTeamId,
      durationMs: (state.phase === "ending" || state.phase === "results") && state.startedAt !== null && state.finishedAt !== null
        ? state.finishedAt - state.startedAt
        : null,
      winner: state.phase === "results" ? state.winner : null,
      resultsAt: state.phase === "ending" ? state.resultAt : null,
      options: {
        join: state.phase === "lobby" && TEAM_IDS.some(id => id !== viewer?.team && teamMembers(state, id).length < 10),
        leave: state.phase === "lobby" && !!viewer,
        setLanguage: state.phase === "lobby",
        scramble: state.phase === "lobby" && scrambleIds(state, connected.keys()).length >= 2,
        start: state.phase === "lobby" && startError(state) === null,
        guess: state.phase === "playing" && !!viewer && !!team && !team.locked && !feedback && waitingPuzzleId === null && puzzleId !== null && puzzleId !== undefined,
        endGame: state.phase === "playing",
        closeResults: state.phase === "results"
      }
    };
  }
};

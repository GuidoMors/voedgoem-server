// The Tetris simulation. Every member controls their own falling piece on one board that is
// 10 columns wide per member. Free-for-all players each get a one-member team.
import { COLS, ROWS, dropped, hitsBoard, moved, pieceCells, spawnShape, withoutFullRows, type Action, type Shape } from "./core";

export { ACTIONS, COLS, ROWS, pieceCells, type Action } from "./core";

const LINE_SCORES = [0, 100, 300, 500, 800];
export const GARBAGE = 8;
export const LOCK_DELAY_MS = 500;
export const MAX_LOCK_RESETS = 15;
export const GARBAGE_WARNING_MS = 1000;
// Most gravity steps one tick may catch up on, so a stalled server does not slam pieces down.
const MAX_CATCH_UP = 3;

export interface Piece extends Shape {
  // Counts up per member, so late key presses never move the next piece.
  serial: number;
  // When a landed piece locks; null while it is in the air.
  lockAt: number | null;
  resets: number;
  // Lowest y reached; going lower gives the piece fresh lock resets.
  lowest: number;
}

export interface Attack {
  rows: number;
  readyAt: number;
}

export interface Team {
  index: number;
  memberIds: string[];
  width: number;
  // Locked cells, row by row (0 = empty, 1..7 = piece type, 8 = garbage).
  board: number[];
  pieces: Record<string, Piece | null>;
  queues: Record<string, number[]>;
  // Bags drawn so far per member; together with the seed this fixes the piece order.
  bags: Record<string, number>;
  serials: Record<string, number>;
  // Last handled key press per member, for the client's move prediction.
  acks: Record<string, number>;
  seed: number;
  out: string[];
  score: number;
  lines: number;
  alive: boolean;
  nextDropAt: number;
  incoming: Attack[];
}

export type Change = "none" | "moved" | "locked";

export interface World {
  now: number;
  teams?: readonly Team[];
  battle?: boolean;
}

export const teamLevel = (team: Team) => Math.floor(team.lines / 10) + 1;
export const gravityMs = (team: Team) => Math.max(70, 800 - (teamLevel(team) - 1) * 65);

const blockedByBoard = (team: Team, piece: Shape) => hitsBoard(team.board, team.width, piece);

function blockedByPieces(team: Team, piece: Shape, others: Iterable<Shape | null>) {
  const taken = new Set<number>();
  for (const other of others) if (other) for (const [x, y] of pieceCells(other)) if (y >= 0) taken.add(y * team.width + x);
  return taken.size > 0 && pieceCells(piece).some(([x, y]) => y >= 0 && taken.has(y * team.width + x));
}

const othersOf = (team: Team, id: string) => team.memberIds.filter(other => other !== id).map(other => team.pieces[other]);

export const isFree = (team: Team, id: string, piece: Shape) => !blockedByBoard(team, piece) && !blockedByPieces(team, piece, othersOf(team, id));

export const ghostOf = (team: Team, id: string, piece: Shape) => dropped(piece, candidate => isFree(team, id, candidate));

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// The same seed, position and bag number always give the same pieces, so every team's
// first player gets one order, every second player another, and so on.
export function pieceBag(seed: number, position: number, number: number) {
  const random = mulberry32((seed + Math.imul(position + 1, 0x9e3779b1) + Math.imul(number + 1, 0x85ebca6b)) >>> 0);
  const bag = [1, 2, 3, 4, 5, 6, 7];
  for (let i = bag.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [bag[i], bag[j]] = [bag[j], bag[i]];
  }
  return bag;
}

function refill(team: Team, id: string) {
  const queue = (team.queues[id] ??= []);
  while (queue.length < 7) {
    queue.push(...pieceBag(team.seed, team.memberIds.indexOf(id), team.bags[id] ?? 0));
    team.bags[id] = (team.bags[id] ?? 0) + 1;
  }
  return queue;
}

export const upcoming = (team: Team, id: string) => team.queues[id]?.[0] ?? null;

// Each member's pieces enter at their own lane, e.g. the usual column 3 becomes 3, 13, 23, ...
function spawn(team: Team, id: string) {
  const queue = refill(team, id);
  const shape = spawnShape(queue[0], team.memberIds.indexOf(id));
  if (blockedByBoard(team, shape)) {
    team.alive = false;
    return;
  }
  // Another member's piece is still in the way; try again on the next tick.
  if (blockedByPieces(team, shape, othersOf(team, id))) return;
  queue.shift();
  refill(team, id);
  team.serials[id] = (team.serials[id] ?? 0) + 1;
  team.pieces[id] = { ...shape, serial: team.serials[id], lockAt: null, resets: 0, lowest: shape.y };
}

export function createTeam(index: number, memberIds: string[], startsAt: number, seed = 0): Team {
  const width = COLS * memberIds.length;
  const team: Team = {
    index, memberIds: [...memberIds], width,
    board: Array<number>(ROWS * width).fill(0),
    pieces: {}, queues: {}, bags: {}, serials: {}, acks: {}, seed, out: [],
    score: 0, lines: 0, alive: true, nextDropAt: 0, incoming: []
  };
  team.nextDropAt = startsAt + gravityMs(team);
  for (const id of memberIds) team.pieces[id] = null;
  for (const id of memberIds) spawn(team, id);
  return team;
}

export const garbageForClearedLines = (cleared: number) => (cleared >= 4 ? 4 : cleared === 3 ? 2 : cleared === 2 ? 1 : 0);

// Attacks go round in team order; teams that are out are skipped.
export function nextBattleTarget(source: Team, teams: readonly Team[]): Team | null {
  const ordered = teams.filter(team => team.alive && team !== source).sort((a, b) => a.index - b.index);
  return ordered.find(team => team.index > source.index) ?? ordered[0] ?? null;
}

export const incomingRows = (team: Team) => team.incoming.reduce((sum, attack) => sum + attack.rows, 0);

// Raises the stack and puts the garbage underneath it.
export function addGarbage(team: Team, count: number) {
  if (!team.alive || count <= 0) return;
  const rows = Math.min(count, ROWS);
  const pushedOff = team.board.slice(0, rows * team.width).some(cell => cell !== 0);
  const garbage: number[] = [];
  for (let row = 0; row < rows; row++) {
    const hole = Math.floor(Math.random() * team.width);
    for (let x = 0; x < team.width; x++) garbage.push(x === hole ? 0 : GARBAGE);
  }
  team.board = [...team.board.slice(rows * team.width), ...garbage];
  if (pushedOff || rows === ROWS) {
    team.alive = false;
    return;
  }
  // Falling pieces stay put unless the rising stack, or a piece it pushes up, reaches them.
  const settled: Piece[] = [];
  const bottom = (piece: Piece) => Math.max(...pieceCells(piece).map(([, y]) => y));
  const falling = Object.values(team.pieces).filter(piece => piece !== null).sort((a, b) => bottom(b) - bottom(a));
  for (const piece of falling) {
    while (blockedByBoard(team, piece) || blockedByPieces(team, piece, settled)) {
      piece.y--;
      piece.lowest = Math.min(piece.lowest, piece.y);
    }
    settled.push(piece);
  }
}

// Cancels incoming rows first; whatever is left goes to the next team.
function attack(team: Team, rows: number, world: World) {
  let left = rows;
  while (left > 0 && team.incoming.length > 0) {
    const first = team.incoming[0];
    const cancelled = Math.min(left, first.rows);
    first.rows -= cancelled;
    left -= cancelled;
    if (first.rows === 0) team.incoming.shift();
  }
  if (left > 0) nextBattleTarget(team, world.teams ?? [])?.incoming.push({ rows: left, readyAt: world.now + GARBAGE_WARNING_MS });
}

function clearLines(team: Team) {
  const { board, full } = withoutFullRows(team.board, team.width);
  if (full.length === 0) return 0;
  team.score += LINE_SCORES[Math.min(full.length, 4)] * teamLevel(team);
  team.lines += full.length;
  team.board = board;
  // Everything above a cleared row moves down, so falling pieces above it move along
  // to stay clear of the shifted blocks.
  for (const piece of Object.values(team.pieces)) {
    if (!piece) continue;
    const bottom = Math.max(...pieceCells(piece).map(([, y]) => y));
    piece.y += full.filter(row => row > bottom).length;
    piece.lowest = Math.max(piece.lowest, piece.y);
  }
  return full.length;
}

function lock(team: Team, id: string, world: World) {
  const piece = team.pieces[id];
  if (!piece) return;
  team.pieces[id] = null;
  const cells = pieceCells(piece);
  for (const [x, y] of cells) if (y >= 0) team.board[y * team.width + x] = piece.type;
  if (cells.some(([, y]) => y < 0)) {
    team.alive = false;
    return;
  }
  const cleared = clearLines(team);
  if (world.battle) {
    if (cleared > 0) attack(team, garbageForClearedLines(cleared), world);
    else {
      const landing = team.incoming.filter(item => item.readyAt <= world.now).reduce((sum, item) => sum + item.rows, 0);
      team.incoming = team.incoming.filter(item => item.readyAt > world.now);
      addGarbage(team, landing);
    }
  }
  if (team.alive && !team.out.includes(id)) spawn(team, id);
}

const landed = (team: Team, piece: Piece) => blockedByBoard(team, { ...piece, y: piece.y + 1 });

function place(team: Team, id: string, shape: Shape, now: number) {
  const before = team.pieces[id]!;
  const piece: Piece = { ...before, ...shape };
  if (piece.y > before.lowest) {
    piece.lowest = piece.y;
    piece.resets = 0;
    piece.lockAt = null;
  } else if (before.lockAt !== null || before.resets > 0) {
    piece.resets++;
    // Out of resets: the running timer keeps going, so nobody can stall forever.
    if (piece.resets <= MAX_LOCK_RESETS) piece.lockAt = null;
  }
  if (!landed(team, piece)) piece.lockAt = null;
  else piece.lockAt ??= piece.resets > MAX_LOCK_RESETS ? now : now + LOCK_DELAY_MS;
  team.pieces[id] = piece;
}

export function act(team: Team, id: string, action: Action, world: World): Change {
  const piece = team.pieces[id];
  if (!piece || !team.alive) return "none";
  const free = (candidate: Shape) => isFree(team, id, candidate);
  if (action !== "hard") {
    const next = moved(piece, action, free);
    if (!next) return "none";
    if (action === "down") team.score += 1;
    place(team, id, next, world.now);
    return "moved";
  }
  const next = dropped(piece, free);
  const distance = next.y - piece.y;
  team.score += distance * 2;
  if (distance > 0) place(team, id, next, world.now);
  // Resting on another falling piece isn't a landing; it only locks on the stack or floor.
  if (landed(team, team.pieces[id]!)) {
    lock(team, id, world);
    return "locked";
  }
  return distance > 0 ? "moved" : "none";
}

export function tickTeam(team: Team, world: World, paused: ReadonlySet<string> = new Set()): Change {
  if (!team.alive) return "none";
  const { now } = world;
  const active = team.memberIds.filter(id => !paused.has(id) && !team.out.includes(id));
  let change: Change = "none";

  for (let step = 0; step < MAX_CATCH_UP && now >= team.nextDropAt; step++) {
    team.nextDropAt += gravityMs(team);
    for (const id of active) {
      const piece = team.pieces[id];
      if (!piece) continue;
      const down = { type: piece.type, rotation: piece.rotation, x: piece.x, y: piece.y + 1 };
      if (!isFree(team, id, down)) continue;
      place(team, id, down, now);
      change = "moved";
    }
  }
  if (now >= team.nextDropAt) team.nextDropAt = now + gravityMs(team);

  for (const id of active) {
    const piece = team.pieces[id];
    if (!piece) {
      spawn(team, id);
      if (!team.alive) return "locked";
      if (team.pieces[id] && change === "none") change = "moved";
    } else if (!landed(team, piece)) {
      piece.lockAt = null;
    } else if (piece.lockAt === null) {
      // The stack rose, or a line clear changed it, underneath a piece that did not move itself.
      piece.lockAt = piece.resets > MAX_LOCK_RESETS ? now : now + LOCK_DELAY_MS;
    } else if (now >= piece.lockAt) {
      lock(team, id, world);
      change = "locked";
      if (!team.alive) return change;
    }
  }
  return change;
}

// Takes a member out for good. They keep their lane, so teammates stay where they are.
export function removeMember(team: Team, id: string) {
  if (!team.memberIds.includes(id) || team.out.includes(id)) return;
  team.out.push(id);
  team.pieces[id] = null;
  if (team.out.length >= team.memberIds.length) team.alive = false;
}

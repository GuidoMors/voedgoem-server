import assert from "node:assert/strict";
import test, { type TestContext } from "node:test";
import { moved } from "./core";
import { COUNTDOWN_MS, DISCONNECT_GRACE_MS, tetris, type TetrisState } from "./index";
import {
  GARBAGE, GARBAGE_WARNING_MS, LOCK_DELAY_MS, MAX_LOCK_RESETS, act, addGarbage, createTeam, garbageForClearedLines, incomingRows,
  nextBattleTarget, pieceCells, removeMember, teamLevel, tickTeam, type Piece, type Team
} from "./team";

const piece = (type: number, x: number, y: number, rotation = 0): Piece => ({ type, rotation, x, y, serial: 1, lockAt: null, resets: 0, lowest: y });
const row = (team: Team, y: number) => team.board.slice(y * team.width, (y + 1) * team.width);
const fill = (team: Team, y: number, from: number, to: number) => { for (let x = from; x < to; x++) team.board[y * team.width + x] = 1; };
const at = (now: number, teams?: Team[]) => ({ now, teams, battle: !!teams });

// ---- engine ----

test("team Tetris creates a shared board with one 10-column lane per member", () => {
  const team = createTeam(0, ["alice", "bob"], 1000);
  assert.equal(team.width, 20);
  assert.equal(team.board.length, 400);
  assert.ok(pieceCells(team.pieces.alice!).every(([x, y]) => y >= 0 && x < 10));
  assert.ok(pieceCells(team.pieces.bob!).every(([x, y]) => y >= 0 && x >= 10));
  assert.equal(teamLevel(team), 1);
});

test("team Tetris keeps pieces on the board and scores soft drops", () => {
  const team = createTeam(0, ["alice"], 1000);
  team.pieces.alice = piece(2, 8, 5);
  assert.equal(act(team, "alice", "right", at(0)), "none");
  assert.equal(act(team, "alice", "left", at(0)), "moved");
  assert.equal(act(team, "alice", "down", at(0)), "moved");
  assert.equal(team.score, 1);
});

test("team Tetris hard drops lock, and clear and score full lines", () => {
  const team = createTeam(0, ["alice"], 1000);
  fill(team, 19, 0, 8);
  team.pieces.alice = piece(2, 8, 17);
  assert.equal(act(team, "alice", "hard", at(0)), "locked");
  assert.equal(team.lines, 1);
  assert.equal(team.score, 102);
  assert.deepEqual(row(team, 19), [0, 0, 0, 0, 0, 0, 0, 0, 2, 2]);
});

test("a hard drop onto a teammate's falling piece does not lock", () => {
  const team = createTeam(0, ["alice", "bob"], 1000);
  team.pieces.bob = piece(2, 4, 10);
  team.pieces.alice = piece(2, 4, 2);
  assert.equal(act(team, "alice", "hard", at(0)), "moved");
  assert.equal(team.pieces.alice!.y, 8);
});

test("rotation uses the standard kicks", () => {
  const board = Array<number>(200).fill(0);
  const free = (candidate: { type: number; rotation: number; x: number; y: number }) =>
    pieceCells(candidate).every(([x, y]) => x >= 0 && x < 10 && y < 20 && (y < 0 || !board[y * 10 + x]));
  // An upright I against the left wall kicks two columns in.
  assert.deepEqual(moved({ type: 1, rotation: 1, x: -2, y: 5 }, "rotateBack", free), { type: 1, rotation: 0, x: 0, y: 5 });
  // A T can drop two rows into a slot, which is what makes T-spins possible.
  assert.deepEqual(moved({ type: 3, rotation: 0, x: 4, y: 5 }, "rotate", spot => spot.x === 4 && spot.y === 7), { type: 3, rotation: 1, x: 4, y: 7 });
  // An O piece never moves when rotated.
  assert.deepEqual(moved({ type: 2, rotation: 0, x: 4, y: 5 }, "rotate", free), { type: 2, rotation: 1, x: 4, y: 5 });
});

test("a landed piece locks after the lock delay, and moving restarts it a limited number of times", () => {
  const team = createTeam(0, ["alice"], 0);
  team.nextDropAt = Infinity;
  team.pieces.alice = piece(2, 4, 18);
  tickTeam(team, at(1000));
  assert.equal(tickTeam(team, at(1000 + LOCK_DELAY_MS - 1)), "none");
  assert.equal(act(team, "alice", "left", at(1400)), "moved");
  assert.equal(tickTeam(team, at(1400 + LOCK_DELAY_MS - 1)), "none");
  assert.equal(tickTeam(team, at(1400 + LOCK_DELAY_MS)), "locked");

  team.board.fill(0);
  team.pieces.alice = piece(2, 4, 18);
  tickTeam(team, at(5000));
  let now = 5000;
  for (let i = 0; i < MAX_LOCK_RESETS + 10; i++) act(team, "alice", i % 2 ? "left" : "right", at(now += 100));
  assert.equal(tickTeam(team, at(now)), "locked", "stalling forever is impossible");
});

test("teams get the same piece order per position, teammates get different ones", () => {
  const first = createTeam(0, ["a", "b"], 0, 99);
  const second = createTeam(1, ["c", "d"], 0, 99);
  assert.deepEqual(first.queues.a, second.queues.c);
  assert.deepEqual(first.queues.b, second.queues.d);
  assert.notDeepEqual(first.queues.a, first.queues.b);
});

test("removing a member keeps teammates' lanes, and the last one ends the team", () => {
  const team = createTeam(0, ["alice", "bob"], 0);
  removeMember(team, "alice");
  assert.equal(team.alive, true);
  assert.equal(team.pieces.alice, null);
  team.pieces.bob = null;
  tickTeam(team, at(0));
  assert.ok(pieceCells(team.pieces.bob!).every(([x]) => x >= 10));
  assert.equal(team.pieces.alice, null, "no new pieces for a member who is out");
  removeMember(team, "bob");
  assert.equal(team.alive, false);
});

// ---- garbage ----

test("garbage raises the stack and leaves falling pieces where they are", () => {
  for (let i = 0; i < 50; i++) {
    const team = createTeam(0, ["alice"], 0, i);
    const before = { ...team.pieces.alice! };
    fill(team, 19, 0, 9);
    addGarbage(team, 2);
    assert.equal(team.alive, true);
    assert.deepEqual(team.pieces.alice, before);
    assert.deepEqual(row(team, 17), [1, 1, 1, 1, 1, 1, 1, 1, 1, 0]);
    for (const y of [18, 19]) {
      assert.equal(row(team, y).filter(cell => cell === GARBAGE).length, 9);
      assert.equal(row(team, y).filter(cell => cell === 0).length, 1);
    }
  }
});

test("garbage pushes a falling piece up only as far as the stack reaches, along with pieces on top of it", () => {
  const team = createTeam(0, ["alice", "bob"], 0);
  fill(team, 12, 0, 10);
  team.pieces.alice = piece(2, 4, 9);
  team.pieces.bob = piece(2, 4, 7);
  addGarbage(team, 2);
  assert.equal(team.pieces.alice!.y, 8);
  assert.equal(team.pieces.bob!.y, 6);
});

test("garbage ends a team only when its blocks are pushed off the top", () => {
  const team = createTeam(0, ["alice"], 0);
  team.pieces.alice = null;
  fill(team, 1, 0, 1);
  addGarbage(team, 1);
  assert.equal(team.alive, true);
  addGarbage(team, 1);
  assert.equal(team.alive, false);
});

test("attacks go to the next team still alive", () => {
  assert.deepEqual([1, 2, 3, 4].map(garbageForClearedLines), [0, 1, 2, 4]);
  const [a, b, c] = [0, 1, 2].map(index => createTeam(index, [`p${index}`], 0));
  b.alive = false;
  assert.equal(nextBattleTarget(a, [a, b, c]), c);
  assert.equal(nextBattleTarget(c, [a, b, c]), a);
  a.alive = false;
  assert.equal(nextBattleTarget(c, [a, b, c]), null);
});

test("an attack is announced, waits for a lock without a clear, and can be cancelled", () => {
  const [a, b] = [0, 1].map(index => createTeam(index, [`p${index}`], 0));
  const teams = [a, b];
  const clearTwo = (team: Team, id: string, now: number) => {
    team.board.fill(0);
    fill(team, 18, 0, 8);
    fill(team, 19, 0, 8);
    team.pieces[id] = piece(2, 8, 18);
    act(team, id, "hard", at(now, teams));
  };
  clearTwo(a, "p0", 1000);
  assert.equal(incomingRows(b), 1);
  assert.ok(!b.board.includes(GARBAGE));

  b.pieces.p1 = piece(2, 0, 18);
  act(b, "p1", "hard", at(1000 + GARBAGE_WARNING_MS - 1, teams));
  assert.equal(incomingRows(b), 1, "too early to land");

  b.incoming[0].rows = 3;
  clearTwo(b, "p1", 5000);
  assert.equal(incomingRows(b), 2, "one row cancelled, clearing lines delays the rest");
  assert.equal(incomingRows(a), 0, "a cancelling attack is not sent too");

  b.pieces.p1 = piece(2, 0, 18);
  act(b, "p1", "hard", at(5000, teams));
  assert.equal(incomingRows(b), 0);
  assert.equal(b.board.filter(cell => cell === GARBAGE).length, 18);

  b.incoming = [{ rows: 1, readyAt: 0 }];
  b.board.fill(0);
  for (const y of [16, 17, 18, 19]) fill(b, y, 1, 10);
  b.pieces.p1 = piece(1, -2, 16, 1);
  act(b, "p1", "hard", at(6000, teams));
  assert.equal(incomingRows(b), 0);
  assert.equal(incomingRows(a), 3, "four rows minus the one cancelled");
});

// ---- rules ----

const actor = (userId: string, isHost = false, isAdmin = false) => ({ userId, username: userId, isHost, isAdmin });
const context = (...ids: string[]) => ({ connected: new Map(ids.map(id => [id, id] as [string, string])) });
const send = (state: TetrisState, id: string, message: Record<string, unknown>, ...connected: string[]) =>
  tetris.handle(state, actor(id, id === "a"), message, context(...connected));
function lobby(ids: string[], teams = 0, battle = false) {
  const state = tetris.create();
  send(state, "a", { type: "config", teams, battle });
  ids.forEach((id, index) => send(state, id, { type: "join", team: teams ? index % teams : undefined }));
  return state;
}
function playing(t: TestContext, ids: string[], teams = 0, battle = false) {
  t.mock.timers.enable({ apis: ["Date"], now: 1_000_000 });
  const state = lobby(ids, teams, battle);
  send(state, "a", { type: "start" });
  t.mock.timers.tick(COUNTDOWN_MS);
  return state;
}
const teamsOf = (state: TetrisState) => Object.values(state.players).map(player => `${player.id}${player.team}`).join(" ");
const run = (t: TestContext, state: TetrisState, ms: number, ...connected: string[]) => {
  for (let passed = 0; passed < ms && state.phase === "playing"; passed += 50) {
    t.mock.timers.tick(50);
    tetris.tick!(state, () => new Set(connected));
  }
};

test("host settings only move players whose team is gone", () => {
  const state = lobby(["a", "b", "c", "d"], 3);
  for (const id of ["a", "b", "c"]) send(state, id, { type: "team", team: 0 });
  send(state, "d", { type: "team", team: 2 });
  send(state, "a", { type: "config", teams: 3, battle: true });
  assert.equal(teamsOf(state), "a0 b0 c0 d2");
  assert.equal(state.battleEnabled, true);
  send(state, "a", { type: "config", teams: 2, battle: true });
  assert.equal(teamsOf(state), "a0 b0 c0 d1");
});

test("players can give up their seat in the lobby only", t => {
  const state = playing(t, ["a", "b"]);
  assert.equal(send(state, "b", { type: "leave" }), "ignore");
  const waiting = lobby(["a", "b"]);
  assert.equal(send(waiting, "b", { type: "leave" }), "save");
  assert.deepEqual([...tetris.participants(waiting)], ["a"]);
});

test("nothing moves during the countdown", t => {
  t.mock.timers.enable({ apis: ["Date"], now: 1_000_000 });
  const state = lobby(["a"]);
  send(state, "a", { type: "start" });
  const before = JSON.stringify(state.teams);
  assert.equal(send(state, "a", { type: "input", action: "left" }), "ignore");
  run(t, state, COUNTDOWN_MS - 50, "a");
  assert.equal(JSON.stringify(state.teams), before);
  assert.equal(tetris.snapshot(state, "a", new Set()).countdownMs, 50);
  t.mock.timers.tick(50);
  assert.equal(send(state, "a", { type: "input", action: "left" }), "volatile");
});

test("free-for-all gives everyone their own board and the same pieces, and confirms key presses", t => {
  const state = playing(t, ["a", "b"]);
  assert.equal(state.teams.length, 2);
  assert.deepEqual(state.teams[0].queues.a, state.teams[1].queues.b);
  const serial = state.teams[0].serials.a;
  const x = state.teams[0].pieces.a!.x;
  send(state, "a", { type: "input", action: "left", seq: 1, serial });
  assert.equal(state.teams[0].pieces.a!.x, x - 1);
  assert.equal(send(state, "a", { type: "input", action: "left", seq: 2, serial: serial - 1 }), "volatile");
  assert.equal(state.teams[0].pieces.a!.x, x - 1, "a key press for an earlier piece does nothing");
  assert.equal(state.teams[0].acks.a, 2);
});

test("clients cannot report their own score or game over", t => {
  const state = playing(t, ["a", "b"]);
  assert.equal(send(state, "a", { type: "gameover", score: 99_999_999 }), "ignore");
  assert.equal(send(state, "a", { type: "state", score: 99_999_999 }), "ignore");
  assert.equal(state.teams[0].score, 0);
});

test("a disconnected free-for-all player keeps falling and is out after the grace period", t => {
  const state = playing(t, ["a", "b"]);
  const y = state.teams[1].pieces.b!.y;
  run(t, state, 2000, "a");
  assert.notEqual(state.teams[1].pieces.b!.y, y);
  assert.ok("b" in state.disconnects);
  tetris.connect!(state, "b");
  run(t, state, 1000, "a", "b");
  assert.deepEqual(state.disconnects, {});
  // Keep both boards from topping out while the clock runs.
  for (let passed = 0; passed < DISCONNECT_GRACE_MS + 1000; passed += 1000) {
    for (const team of state.teams) team.board.fill(0);
    run(t, state, 1000, "a");
  }
  assert.equal(state.teams[1].alive, false);
  assert.equal(state.teams[1].pieces.b, null);
  assert.equal(state.phase, "playing");
});

test("a disconnected team player's piece pauses, then disappears", t => {
  const state = playing(t, ["a", "b"], 1);
  run(t, state, 600, "a");
  const held = { ...state.teams[0].pieces.b! };
  run(t, state, 5000, "a");
  assert.deepEqual({ ...state.teams[0].pieces.b! }, held);
  for (let passed = 0; passed < DISCONNECT_GRACE_MS; passed += 1000) {
    state.teams[0].board.fill(0);
    run(t, state, 1000, "a");
  }
  assert.equal(state.teams[0].pieces.b, null);
  assert.deepEqual(state.teams[0].out, ["b"]);
  assert.equal(state.phase, "playing");
});

test("the game ends by itself when everybody is gone", t => {
  const state = playing(t, ["a", "b"], 1);
  run(t, state, DISCONNECT_GRACE_MS + 2000);
  assert.equal(state.phase, "results");
});

test("leaving mid-match puts you out but keeps you in the results", t => {
  const state = playing(t, ["a", "b"], 1);
  state.teams[0].score = 70;
  assert.equal(tetris.kick!(state, "b"), true);
  assert.equal(state.teams[0].pieces.b, null);
  assert.deepEqual([...tetris.participants(state)], ["a"]);
  assert.equal(tetris.kick!(state, "a"), true);
  assert.equal(state.phase, "results");
  assert.deepEqual(state.teamResults[0].members.map(member => member.username), ["a", "b"]);
  assert.equal(tetris.takeResult!(state)!.players.length, 2);
});

test("the host or an admin can stop a game, with everyone in place or as spectators", t => {
  for (const by of [actor("a", true, false), actor("x", false, true)]) for (const type of ["again", "exit"]) {
    const state = playing(t, ["a", "b"], 2, true);
    assert.equal(send(state, "b", { type }, "a", "b"), "ignore");
    assert.equal(state.phase, "playing");
    assert.equal(tetris.handle(state, by, { type }, context("a", "b")), "save");
    assert.equal(state.phase, "lobby");
    assert.deepEqual(Object.values(state.players).map(player => player.id + player.team), type === "again" ? ["a0", "b1"] : []);
    assert.deepEqual([state.teams, state.teamResults], [[], []]);
    assert.deepEqual([state.teamCount, state.battleEnabled], [2, true], "the settings stay");
    assert.equal(tetris.takeResult!(state), null, "nothing is recorded");
    assert.equal(send(state, "a", { type }, "a", "b"), "ignore", "there is no game to leave");
    t.mock.timers.reset();
  }
});

test("the last one standing in a battle wins on reaching the highest score", t => {
  for (const teams of [0, 2]) {
    const state = playing(t, ["a", "b"], teams, true);
    state.teams[0].score = 500;
    state.teams[0].alive = false;
    tetris.tick!(state);
    assert.equal(state.phase, "playing", "still behind");
    state.teams[1].score = 500;
    tetris.tick!(state);
    assert.equal(state.phase, "playing", "level is not ahead");
    state.teams[1].score = 501;
    tetris.tick!(state);
    assert.equal(state.phase, "results");
    assert.deepEqual(tetris.takeResult!(state)!.players.filter(player => player.won).map(player => player.userId), ["b"]);
    t.mock.timers.reset();
  }
});

test("a survivor who tops out first loses to the higher score", t => {
  const state = playing(t, ["a", "b"], 0, true);
  state.teams[0].score = 500;
  state.teams[0].alive = state.teams[1].alive = false;
  tetris.tick!(state);
  assert.deepEqual(tetris.takeResult!(state)!.players.filter(player => player.won).map(player => player.userId), ["a"]);
});

test("a game without battle goes on until everybody is out", t => {
  const state = playing(t, ["a", "b"]);
  state.teams[0].alive = false;
  state.teams[1].score = 10;
  tetris.tick!(state);
  assert.equal(state.phase, "playing");
});

function everyoneOut(state: TetrisState) {
  for (const team of state.teams) team.alive = false;
  tetris.tick!(state);
  assert.equal(state.phase, "results");
}

test("games without an opponent have no winner", t => {
  for (const teams of [0, 1]) {
    const state = playing(t, teams ? ["a", "b"] : ["a"], teams);
    everyoneOut(state);
    assert.ok(tetris.takeResult!(state)!.players.every(player => player.role === "alone" && !player.won));
    assert.equal(tetris.takeResult!(state), null, "results are recorded once");
    t.mock.timers.reset();
  }
});

test("go again returns to the lobby with the same teams, without players who left or are offline", t => {
  const state = playing(t, ["a", "b", "c", "d"], 2);
  tetris.kick!(state, "c");
  everyoneOut(state);
  assert.equal(send(state, "b", { type: "again" }, "a", "b", "c"), "ignore");
  assert.equal(tetris.handle(state, actor("x", false, true), { type: "again" }, context("a", "b")), "ignore", "after a game only the host decides");
  assert.equal(send(state, "a", { type: "again" }, "a", "b", "c"), "save");
  assert.equal(state.phase, "lobby");
  assert.deepEqual(Object.values(state.players).map(player => [player.id, player.team, player.alive]), [["a", 0, true], ["b", 1, true]]);
  send(state, "c", { type: "join" }, "a", "b", "c");
  assert.ok(state.players.c.order > state.players.b.order, "newcomers come after those who stayed");
  assert.equal(send(state, "a", { type: "start" }, "a", "b", "c"), "save");
  assert.equal(teamsOf(state), "a0 b1 c0");
  assert.equal(state.round, 2);
  assert.equal(state.recorded, false);
});

test("autopiloted bots play at a human pace and clear lines", t => {
  const state = playing(t, ["a", "bot-1"]);
  let moves = 0;
  for (let passed = 0; passed < 120_000 && state.phase === "playing"; passed += 50) {
    t.mock.timers.tick(50);
    const move = tetris.botMove!(state, "bot-1");
    if (move) {
      moves++;
      send(state, "bot-1", move);
    }
    tetris.tick!(state);
  }
  assert.ok(moves < 1200, `${moves} key presses in two minutes`);
  assert.ok(state.teams[1].lines >= 20, `cleared ${state.teams[1].lines} lines`);
  assert.equal(state.teams[1].alive, true);
});

test("rounds saved by the old engine return to the lobby with everyone seated", () => {
  const old = { phase: "playing", seed: 1, round: 3, nextOrder: 1, players: { a: { id: "a", username: "a", alive: true, order: 0 } }, results: [], teamCount: 0 } as unknown as TetrisState;
  tetris.migrate!(old);
  assert.equal(old.phase, "lobby");
  assert.equal(send(old, "a", { type: "start" }), "save");
  assert.equal(old.teams.length, 1);
});

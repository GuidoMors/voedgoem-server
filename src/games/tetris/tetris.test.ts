import assert from "node:assert/strict";
import test from "node:test";
import { GARBAGE, act, addGarbage, createTeam, garbageForClearedLines, nextBattleTarget, pieceCells, removeMember, teamLevel, tickTeam } from "./team";

test("team Tetris creates a shared board with one 10-column lane per member", () => {
  const team = createTeam(0, ["alice", "bob"], 1000);

  assert.equal(team.width, 20);
  assert.equal(team.board.length, 20 * 20);
  assert.equal(team.memberIds.length, 2);
  assert.ok(team.pieces.alice);
  assert.ok(team.pieces.bob);
  assert.ok(pieceCells(team.pieces.alice!).every(([, y]) => y >= 0));
  assert.ok(pieceCells(team.pieces.bob!).every(([, y]) => y >= 0));
  assert.equal(teamLevel(team), 1);
});

test("team Tetris rejects movement outside the lane and shared board", () => {
  const team = createTeam(0, ["alice"], 1000);
  team.pieces.alice = { type: 1, rotation: 0, x: 0, y: 5 };

  assert.equal(act(team, "alice", "left"), "none");
  assert.equal(act(team, "alice", "right"), "moved");
  assert.equal(act(team, "alice", "rotateBack"), "moved");

  team.pieces.alice = { type: 2, rotation: 0, x: 8, y: 5 };
  assert.equal(act(team, "alice", "right"), "none");
});

test("team Tetris soft drops add score and gravity drops active pieces", () => {
  const team = createTeam(0, ["alice"], 1000);
  team.pieces.alice = { type: 3, rotation: 0, x: 3, y: 0 };

  assert.equal(act(team, "alice", "down"), "moved");
  assert.equal(team.score, 1);

  team.nextDropAt = 1000;
  assert.equal(tickTeam(team, 1000), "moved");
  assert.equal(team.pieces.alice?.y, 2);
});

test("team Tetris hard drops only lock on the board or floor", () => {
  const team = createTeam(0, ["alice"], 1000);
  team.pieces.alice = { type: 2, rotation: 0, x: 4, y: 18 };

  assert.equal(act(team, "alice", "hard"), "locked");
  assert.equal(team.board[19 * 10 + 4], 2);
  assert.equal(team.board[19 * 10 + 5], 2);
  assert.equal(team.score, 0);
});

test("team Tetris clears complete rows and awards line score", () => {
  const team = createTeam(0, ["alice"], 1000);
  team.pieces.alice = null;
  for (let x = 0; x < 8; x++) team.board[19 * team.width + x] = 1;
  team.pieces.alice = { type: 2, rotation: 0, x: 8, y: 18 };

  assert.equal(act(team, "alice", "hard"), "locked");
  assert.equal(team.lines, 1);
  assert.equal(team.score, 100);
  assert.equal(team.board[19 * team.width + 8], 2);
  assert.equal(team.board[19 * team.width + 9], 2);
});

test("team Tetris removing the final member ends the team", () => {
  const team = createTeam(0, ["alice", "bob"], 1000);

  removeMember(team, "alice");
  assert.equal(team.alive, true);
  assert.equal(team.out.includes("alice"), true);

  removeMember(team, "bob");
  assert.equal(team.alive, false);
  assert.equal(team.out.includes("bob"), true);
});

test("battle Tetris maps 2 to 4 cleared lines to garbage attacks", () => {
  assert.equal(garbageForClearedLines(1), 0);
  assert.equal(garbageForClearedLines(2), 1);
  assert.equal(garbageForClearedLines(3), 2);
  assert.equal(garbageForClearedLines(4), 4);
});

test("battle Tetris targets the next alive team and skips eliminated teams", () => {
  const team1 = createTeam(0, ["alice"], 1000);
  const team2 = createTeam(1, ["bob"], 1000);
  const team3 = createTeam(2, ["carol"], 1000);
  team2.alive = false;

  assert.equal(nextBattleTarget(team1, [team1, team2, team3]), team3);
  team1.alive = false;
  assert.equal(nextBattleTarget(team3, [team1, team2, team3]), null);
});

test("battle Tetris garbage enters from the bottom with one open gap", () => {
  const team = createTeam(0, ["alice"], 1000);

  addGarbage(team, 1);

  let garbageCells = 0;
  let holes = 0;
  for (let x = 0; x < team.width; x++) {
    const cell = team.board[19 * team.width + x];
    if (cell === GARBAGE) garbageCells++;
    if (cell === 0) holes++;
  }
  assert.equal(garbageCells, team.width - 1);
  assert.equal(holes, 1);
});

test("battle Tetris sends garbage when a team clears two lines", () => {
  const source = createTeam(0, ["alice"], 1000);
  const target = createTeam(1, ["bob"], 1000);
  source.pieces.alice = null;
  for (const y of [18, 19]) {
    for (let x = 0; x < 8; x++) source.board[y * source.width + x] = 1;
  }
  source.pieces.alice = { type: 2, rotation: 0, x: 8, y: 18 };

  assert.equal(act(source, "alice", "hard", [source, target], true), "locked");
  assert.equal(target.board.slice(19 * target.width, 20 * target.width).filter(cell => cell === GARBAGE).length, target.width - 1);
});

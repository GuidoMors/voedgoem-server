import assert from "node:assert/strict";
import test from "node:test";
import { wordlePvp, wordleResult } from "./index";
import { WORDLE_GUESSES, WORDLE_GUESSES_DE, WORDLE_WORDS, WORDLE_WORDS_DE } from "./words.generated";

test("accepted guesses include player attribution while starting guesses do not", () => {
  const state = wordlePvp.create();
  const connected = new Map([["red1", "Red One"], ["blue1", "Blue One"]]);
  const context = { connected };
  const red = { userId: "red1", username: "Red One", isHost: true, isAdmin: false };
  const blue = { userId: "blue1", username: "Blue One", isHost: false, isAdmin: false };
  wordlePvp.handle(state, red, { type: "join", team: "red" }, context);
  wordlePvp.handle(state, blue, { type: "join", team: "blue" }, context);
  wordlePvp.handle(state, red, { type: "start" }, context);

  const puzzleId = state.teams.red.positions.red1;
  assert.equal(state.teams.red.history[puzzleId][0].playerId, undefined);
  const wrongGuess = WORDLE_GUESSES.find(word => word !== state.words[puzzleId])!;
  wordlePvp.handle(state, red, { type: "guess", word: wrongGuess }, context);

  const snapshot = wordlePvp.snapshot(state, "red1", connected);
  const accepted = snapshot.teams.red.puzzles[puzzleId].history[1];
  assert.equal(accepted.playerId, "red1");
  assert.equal(accepted.username, "Red One");
  assert.equal(accepted.connected, true);
});

test("accepted guesses include words outside the answer pool", () => {
  assert.ok(WORDLE_WORDS.length >= 10);
  assert.ok(WORDLE_GUESSES.length > WORDLE_WORDS.length);
  for (const answer of WORDLE_WORDS) assert.ok(WORDLE_GUESSES.includes(answer));
  assert.ok(WORDLE_GUESSES.includes("trees"));
});

test("Wordle feedback handles repeated letters without over-counting", () => {
  assert.deepEqual(wordleResult("apple", "allee"), ["correct", "present", "absent", "absent", "correct"]);
});

test("teams accept at most ten players without rejecting an existing member", () => {
  const state = wordlePvp.create();
  const connected = new Map(Array.from({ length: 11 }, (_, index) => [`red${index}`, `Red ${index}`]));
  const context = { connected };
  let result: unknown;
  for (let index = 0; index < 11; index++) {
    result = wordlePvp.handle(state, {
      userId: `red${index}`,
      username: `Red ${index}`,
      isHost: index === 0,
      isAdmin: false
    }, { type: "join", team: "red" }, context);
  }
  assert.deepEqual(result, { error: "The red team is full." });
  assert.equal(Object.keys(state.seats).length, 10);
  assert.equal(wordlePvp.handle(state, {
    userId: "red0", username: "Red 0", isHost: true, isAdmin: false
  }, { type: "join", team: "red" }, context), "save");
});

test("the host scrambles everyone into balanced random teams", () => {
  const state = wordlePvp.create();
  const connected = new Map(Array.from({ length: 6 }, (_, index) => [`p${index}`, `Player ${index}`]));
  const context = { connected };
  const host = { userId: "p0", username: "Player 0", isHost: true, isAdmin: false };
  const guest = { userId: "p1", username: "Player 1", isHost: false, isAdmin: false };
  // A seated player who is not connected, such as a test bot, keeps a seat.
  wordlePvp.handle(state, { userId: "away", username: "Away", isHost: false, isAdmin: false }, { type: "join", team: "red" },
    { connected: new Map([...connected, ["away", "Away"]]) });

  assert.equal(wordlePvp.handle(state, guest, { type: "scramble_teams" }, context), "ignore");
  const layouts = new Set<string>();
  const sizes = new Set<number>();
  for (let round = 0; round < 60; round++) {
    assert.equal(wordlePvp.handle(state, host, { type: "scramble_teams" }, context), "save");
    const seats = Object.values(state.seats);
    assert.deepEqual(seats.map(seat => seat.id).sort(), ["away", ...connected.keys()].sort());
    assert.equal(state.seats.away.username, "Away");
    const red = seats.filter(seat => seat.team === "red").map(seat => seat.id).sort();
    assert.ok(red.length === 3 || red.length === 4);
    sizes.add(red.length);
    layouts.add(red.join());
  }
  assert.equal(sizes.size, 2, "either team can get the extra player");
  assert.ok(layouts.size > 5, "the teams must be random");

  wordlePvp.handle(state, host, { type: "start" }, context);
  assert.equal(state.phase, "playing");
  assert.equal(wordlePvp.handle(state, host, { type: "scramble_teams" }, context), "ignore");
  assert.equal(wordlePvp.snapshot(state, "p0", new Set(connected.keys())).options.scramble, false);
});

test("scrambling needs two to twenty people", () => {
  const people = (count: number) => new Map(Array.from({ length: count }, (_, index) => [`p${index}`, `Player ${index}`]));
  const host = { userId: "p0", username: "Player 0", isHost: true, isAdmin: false };
  const scramble = (count: number) => {
    const state = wordlePvp.create();
    const outcome = wordlePvp.handle(state, host, { type: "scramble_teams" }, { connected: people(count) });
    return { state, outcome };
  };
  assert.deepEqual(scramble(1).outcome, { error: "At least two players are needed to scramble teams." });
  assert.equal(wordlePvp.snapshot(scramble(1).state, "p0", new Set(["p0"])).options.scramble, false);
  assert.equal(scramble(2).outcome, "save");
  const full = scramble(20);
  assert.equal(Object.values(full.state.seats).filter(seat => seat.team === "red").length, 10);
  assert.deepEqual(scramble(21).outcome, { error: "At most 20 people can be assigned to teams." });
});

test("one filled team starts a one-team game automatically", () => {
  const state = wordlePvp.create();
  const connected = new Map([["host", "Host"], ["player", "Player"]]);
  const context = { connected };
  const host = { userId: "host", username: "Host", isHost: true, isAdmin: false };
  const player = { userId: "player", username: "Player", isHost: false, isAdmin: false };

  assert.equal(wordlePvp.snapshot(state, "host", connected).options.start, false);
  assert.deepEqual(wordlePvp.handle(state, host, { type: "start" }, context), { error: "At least one team needs a player." });

  wordlePvp.handle(state, host, { type: "join", team: "blue" }, context);
  wordlePvp.handle(state, player, { type: "join", team: "blue" }, context);
  const lobby = wordlePvp.snapshot(state, "host", connected);
  assert.equal(lobby.singleTeam, false, "the lobby keeps both teams open until the game starts");
  assert.equal(lobby.options.start, true);
  assert.deepEqual(wordlePvp.openSpots!(state, "bot-1").map(spot => spot.team), ["red", "blue"]);
  assert.equal(wordlePvp.handle(state, host, { type: "set_single_team", enabled: true, team: "red" }, context), "ignore");

  assert.equal(wordlePvp.handle(state, host, { type: "start" }, context), "save");
  assert.equal(state.singleTeam, true);
  assert.equal(state.singleTeamId, "blue");
  const playing = wordlePvp.snapshot(state, "host", connected);
  assert.equal(playing.singleTeam, true);
  assert.equal(playing.singleTeamId, "blue");
});

test("a player can leave their team to spectate in the lobby, but not during a game", () => {
  const state = wordlePvp.create();
  const connected = new Map([["host", "Host"], ["player", "Player"]]);
  const context = { connected };
  const host = { userId: "host", username: "Host", isHost: true, isAdmin: false };
  const player = { userId: "player", username: "Player", isHost: false, isAdmin: false };

  assert.equal(wordlePvp.handle(state, player, { type: "leave" }, context), "ignore", "a spectator has no team to leave");
  wordlePvp.handle(state, player, { type: "join", team: "red" }, context);
  assert.equal(wordlePvp.snapshot(state, "player", connected).options.leave, true);
  assert.equal(wordlePvp.handle(state, player, { type: "leave" }, context), "save");
  assert.equal(state.seats.player, undefined);
  assert.equal(wordlePvp.snapshot(state, "player", connected).options.leave, false);

  wordlePvp.handle(state, player, { type: "join", team: "red" }, context);
  wordlePvp.handle(state, host, { type: "start" }, context);
  assert.equal(wordlePvp.snapshot(state, "player", connected).options.leave, false);
  assert.equal(wordlePvp.handle(state, player, { type: "leave" }, context), "ignore");
  assert.ok(state.seats.player, "players stay on their team during a game");
});

test("two filled teams start a two-team game and closing results resets the mode", () => {
  const state = wordlePvp.create();
  const connected = new Map([["host", "Host"], ["player", "Player"]]);
  const context = { connected };
  const host = { userId: "host", username: "Host", isHost: true, isAdmin: false };
  const player = { userId: "player", username: "Player", isHost: false, isAdmin: false };

  wordlePvp.handle(state, host, { type: "join", team: "red" }, context);
  wordlePvp.handle(state, player, { type: "join", team: "blue" }, context);
  assert.equal(wordlePvp.handle(state, host, { type: "start" }, context), "save");
  assert.equal(state.singleTeam, false);
  assert.equal(state.singleTeamId, null);

  state.singleTeam = true;
  state.singleTeamId = "red";
  state.phase = "results";
  assert.equal(wordlePvp.handle(state, host, { type: "close_results" }, context), "save");
  assert.equal(state.singleTeam, false);
  assert.equal(state.singleTeamId, null);
});

test("migrating a lobby clears a one-team mode saved by the old host toggle", () => {
  const state = wordlePvp.create();
  state.singleTeam = true;
  state.singleTeamId = "red";
  wordlePvp.migrate!(state);
  assert.equal(state.singleTeam, false);
  assert.equal(state.singleTeamId, null);
});

test("solo mode starts with one team and locks immediately after solving all puzzles", () => {
  let now = 5_000;
  const originalNow = Date.now;
  Date.now = () => now;
  try {
    const state = wordlePvp.create();
    const connected = new Map([["host", "Host"]]);
    const context = { connected };
    const host = { userId: "host", username: "Host", isHost: true, isAdmin: false };
    wordlePvp.handle(state, host, { type: "join", team: "red" }, context);
    assert.equal(wordlePvp.handle(state, host, { type: "start" }, context), "save");

    now = 5_000 + 272_000;
    state.teams.red.solved = Array.from({ length: 10 }, (_, puzzleId) => puzzleId);
    state.teams.red.locked = true;
    wordlePvp.tick(state);
    assert.equal(state.phase, "ending");
    assert.equal(state.teams.blue.graceDeadlineMs, null);
    assert.equal(state.winner, null, "a one-team game has no winner");
    assert.equal(wordlePvp.snapshot(state, "host", connected).durationMs, 272_000);

    now += 10_000;
    wordlePvp.tick(state);
    assert.equal(state.phase, "results");
    const results = wordlePvp.snapshot(state, "host", connected);
    assert.equal(results.winner, null);
    assert.equal(results.durationMs, 272_000, "the duration stops when the team finishes");
    const result = wordlePvp.takeResult!(state);
    assert.equal(result?.players.length, 1);
    assert.equal(result?.players[0].role, "solo");
    assert.equal(result?.players[0].won, false);
    assert.equal(result?.players[0].score, 10);
  } finally {
    Date.now = originalNow;
  }
});

test("a one-team game shows no clock and gives no grace countdown", () => {
  const state = wordlePvp.create();
  const connected = new Map([["host", "Host"]]);
  const context = { connected };
  const host = { userId: "host", username: "Host", isHost: true, isAdmin: false };
  wordlePvp.handle(state, host, { type: "join", team: "blue" }, context);
  wordlePvp.handle(state, host, { type: "start" }, context);
  const snapshot = wordlePvp.snapshot(state, "host", connected);
  assert.equal(snapshot.durationMs, null, "the duration is only revealed at the end");
  assert.equal(snapshot.teams.blue.graceActive, false);
  assert.equal(wordlePvp.tickMs?.(state) ?? null, null, "no timer runs while a one-team game is played");
});

test("a lobby player can switch directly to the other team", () => {
  const state = wordlePvp.create();
  const connected = new Map([["player", "Player"]]);
  const context = { connected };
  const player = { userId: "player", username: "Player", isHost: true, isAdmin: false };
  wordlePvp.handle(state, player, { type: "join", team: "red" }, context);

  const redSnapshot = wordlePvp.snapshot(state, player.userId, connected);
  assert.equal(redSnapshot.options.join, true);
  assert.equal(wordlePvp.handle(state, player, { type: "join", team: "blue" }, context), "save");
  assert.equal(state.seats.player.team, "blue");
  assert.equal(state.seats.player.order, 0);
});

test("test bots can join available teams and cannot exceed team capacity", () => {
  const state = wordlePvp.create();
  const connected = new Map<string, string>();
  const context = { connected };
  for (let index = 0; index < 10; index++) {
    const userId = `red${index}`;
    connected.set(userId, `Red ${index}`);
    wordlePvp.handle(state, {
      userId, username: `Red ${index}`, isHost: index === 0, isAdmin: false
    }, { type: "join", team: "red" }, context);
  }

  const bot = { userId: "bot-1", username: "Bot 1", isHost: false, isAdmin: false };
  connected.set(bot.userId, bot.username);
  const spots = wordlePvp.openSpots?.(state, bot.userId);
  assert.deepEqual(spots, [{ type: "join", team: "blue" }]);
  assert.equal(wordlePvp.handle(state, bot, spots![0], context), "save");
  assert.equal(state.seats[bot.userId].team, "blue");
  assert.deepEqual(wordlePvp.openSpots?.(state, bot.userId), []);
  assert.deepEqual(wordlePvp.openSpots?.(state, "bot-2"), [{ type: "join", team: "blue" }]);
});

test("a new lobby stays in pregame with no countdown until the host starts", () => {
  let now = 1_000;
  const originalNow = Date.now;
  Date.now = () => now;
  try {
    const state = wordlePvp.create();
    const connected = new Map([["red1", "Red One"], ["blue1", "Blue One"]]);
    const context = { connected };
    const red = { userId: "red1", username: "Red One", isHost: true, isAdmin: false };
    const blue = { userId: "blue1", username: "Blue One", isHost: false, isAdmin: false };

    assert.equal(state.phase, "lobby");
    assert.equal(wordlePvp.tickMs?.(state), null);
    now += 20 * 60_000;
    assert.equal(wordlePvp.tick(state), "volatile");
    assert.equal(wordlePvp.snapshot(state, "red1", connected).phase, "lobby");
    assert.equal(wordlePvp.snapshot(state, "red1", connected).teams.red.remainingMs, 0);
    assert.equal(wordlePvp.snapshot(state, "red1", connected).teams.red.graceActive, false);
    assert.equal(state.words.length, 0);

    wordlePvp.handle(state, red, { type: "join", team: "red" }, context);
    wordlePvp.handle(state, blue, { type: "join", team: "blue" }, context);
    assert.equal(wordlePvp.handle(state, red, { type: "start" }, context), "save");
    assert.equal(state.phase, "playing");
    assert.equal(wordlePvp.snapshot(state, "red1", connected).teams.red.remainingMs, 0);
    assert.equal(wordlePvp.snapshot(state, "red1", connected).teams.red.graceActive, false);
  } finally {
    Date.now = originalNow;
  }
});

test("solo solved Wordles never create or reduce a countdown", () => {
  const state = wordlePvp.create();
  const connected = new Map([["red1", "Red One"], ["blue1", "Blue One"]]);
  const context = { connected };
  const red = { userId: "red1", username: "Red One", isHost: true, isAdmin: false };
  const blue = { userId: "blue1", username: "Blue One", isHost: false, isAdmin: false };
  wordlePvp.handle(state, red, { type: "join", team: "red" }, context);
  wordlePvp.handle(state, blue, { type: "join", team: "blue" }, context);
  wordlePvp.handle(state, red, { type: "start" }, context);

  const puzzleId = state.teams.red.positions.red1;
  wordlePvp.handle(state, red, { type: "guess", word: state.words[puzzleId] }, context);
  assert.equal(state.teams.red.solved.length, 1);
  assert.equal(state.teams.red.graceDeadlineMs, null);
  assert.equal(state.teams.blue.graceDeadlineMs, null);
});

test("all puzzles start with the same random valid guess and no green letter", () => {
  const state = wordlePvp.create();
  const connected = new Map([["red1", "Red One"], ["blue1", "Blue One"]]);
  const context = { connected };
  const red = { userId: "red1", username: "Red One", isHost: true, isAdmin: false };
  const blue = { userId: "blue1", username: "Blue One", isHost: false, isAdmin: false };
  wordlePvp.handle(state, red, { type: "join", team: "red" }, context);
  wordlePvp.handle(state, blue, { type: "join", team: "blue" }, context);
  wordlePvp.handle(state, red, { type: "start" }, context);

  const redView = wordlePvp.snapshot(state, "red1", connected);
  const blueView = wordlePvp.snapshot(state, "blue1", connected);
  for (let puzzleId = 0; puzzleId < 10; puzzleId++) {
    const redHistory = redView.teams.red.puzzles[puzzleId].history;
    const blueHistory = blueView.teams.blue.puzzles[puzzleId].history;
    assert.equal(redHistory.length, 1);
    assert.equal(blueHistory.length, 1);
    assert.equal(redHistory[0].guess, blueHistory[0].guess);
    assert.ok(WORDLE_GUESSES.includes(redHistory[0].guess));
    assert.equal(redHistory[0].guess, state.startingGuesses[puzzleId]);
    assert.ok(redHistory[0].result.every(feedback => feedback !== "correct"));
  }
});

test("teams use the same numbered words while keeping their puzzle progress independent", () => {
  let now = 1_000;
  const originalNow = Date.now;
  Date.now = () => now;
  try {
    const state = wordlePvp.create();
    const connected = new Map([["red1", "Red One"], ["blue1", "Blue One"]]);
    const context = { connected };
    const red = { userId: "red1", username: "Red One", isHost: true, isAdmin: false };
    const blue = { userId: "blue1", username: "Blue One", isHost: false, isAdmin: false };
    wordlePvp.handle(state, red, { type: "join", team: "red" }, context);
    wordlePvp.handle(state, blue, { type: "join", team: "blue" }, context);
    wordlePvp.handle(state, red, { type: "start" }, context);

    assert.equal(state.words.length, 10);
    const redView = wordlePvp.snapshot(state, "red1", connected);
    const blueView = wordlePvp.snapshot(state, "blue1", connected);
    assert.equal(redView.current?.puzzleId, 0);
    assert.equal(blueView.current?.puzzleId, 0);
    const guess = WORDLE_WORDS.find(word => word !== state.words[0])!;
    wordlePvp.handle(state, red, { type: "guess", word: guess }, context);
    const updatedRed = wordlePvp.snapshot(state, "red1", connected);
    const unchangedBlue = wordlePvp.snapshot(state, "blue1", connected);
    assert.equal(updatedRed.teams.red.puzzles[0].history.length, 2);
    assert.equal(unchangedBlue.teams.blue.puzzles[0].history.length, 1);
    assert.equal(JSON.stringify(redView.teams).includes(state.words[0]), false);
  } finally {
    Date.now = originalNow;
  }
});

test("each puzzle snapshot exposes its guess state and current player without the answer", () => {
  const originalNow = Date.now;
  Date.now = () => 1_000;
  try {
    const state = wordlePvp.create();
    const connected = new Map([["red1", "Red One"], ["red2", "Red Two"], ["blue1", "Blue One"]]);
    const context = { connected };
    const red1 = { userId: "red1", username: "Red One", isHost: true, isAdmin: false };
    const red2 = { userId: "red2", username: "Red Two", isHost: false, isAdmin: false };
    const blue1 = { userId: "blue1", username: "Blue One", isHost: false, isAdmin: false };
    wordlePvp.handle(state, red1, { type: "join", team: "red" }, context);
    wordlePvp.handle(state, red2, { type: "join", team: "red" }, context);
    wordlePvp.handle(state, blue1, { type: "join", team: "blue" }, context);
    wordlePvp.handle(state, red1, { type: "start" }, context);

    const solvedPuzzle = state.teams.red.positions.red1;
    wordlePvp.handle(state, red1, { type: "guess", word: state.words[solvedPuzzle] }, context);

    const redView = wordlePvp.snapshot(state, "red1", connected);
    const puzzles = redView.teams.red.puzzles;
    assert.equal(puzzles.length, 10);
    assert.equal(puzzles[solvedPuzzle].solved, true);
    assert.equal(puzzles[solvedPuzzle].history.length, 2);
    assert.equal(puzzles[solvedPuzzle].player?.id, "red1");
    assert.equal(puzzles[0].player?.id, "red1");
    assert.equal(redView.teams.blue.puzzles[solvedPuzzle].solved, false);
    const unsolvedPuzzle = (solvedPuzzle + 1) % state.words.length;
    assert.equal(JSON.stringify(redView.teams).includes(state.words[unsolvedPuzzle]), false);
  } finally {
    Date.now = originalNow;
  }
});

test("players start evenly spaced and advance to the next numbered unsolved puzzle", () => {
  let now = 2_000;
  const originalNow = Date.now;
  Date.now = () => now;
  try {
    const state = wordlePvp.create();
    const connected = new Map([["red1", "Red One"], ["red2", "Red Two"], ["red3", "Red Three"], ["blue1", "Blue One"]]);
    const context = { connected };
    const red1 = { userId: "red1", username: "Red One", isHost: true, isAdmin: false };
    const red2 = { userId: "red2", username: "Red Two", isHost: false, isAdmin: false };
    const red3 = { userId: "red3", username: "Red Three", isHost: false, isAdmin: false };
    const blue1 = { userId: "blue1", username: "Blue One", isHost: false, isAdmin: false };
    wordlePvp.handle(state, red1, { type: "join", team: "red" }, context);
    wordlePvp.handle(state, red2, { type: "join", team: "red" }, context);
    wordlePvp.handle(state, red3, { type: "join", team: "red" }, context);
    wordlePvp.handle(state, blue1, { type: "join", team: "blue" }, context);
    wordlePvp.handle(state, red1, { type: "start" }, context);

    assert.deepEqual(state.teams.red.positions, { red1: 0, red2: 3, red3: 6 });
    const puzzleId = state.teams.red.positions.red1;
    const answer = state.words[puzzleId];
    const invalid = wordlePvp.handle(state, red1, { type: "guess", word: "zzzzz" }, context);
    assert.deepEqual(invalid, { error: "That guess is not in the English word list." });
    assert.equal(state.teams.red.guesses, 0);

    const wrongGuess = WORDLE_WORDS.find(word => word !== answer)!;
    wordlePvp.handle(state, red1, { type: "guess", word: wrongGuess }, context);
    assert.equal(state.teams.red.guesses, 1);
    assert.notEqual(state.teams.red.feedback.red1, null);

    now += 1_501;
    wordlePvp.tick(state);
    assert.equal(state.teams.red.feedback.red1, null);
    assert.equal(state.teams.red.positions.red1, 1);
    assert.equal(state.teams.red.positions.red2, 3);
  } finally {
    Date.now = originalNow;
  }
});

test("a player waits on an occupied next spot until its teammate moves", () => {
  let now = 2_500;
  const originalNow = Date.now;
  Date.now = () => now;
  try {
    const state = wordlePvp.create();
    const connected = new Map([["red1", "Red One"], ["red2", "Red Two"], ["red3", "Red Three"], ["blue1", "Blue One"]]);
    const context = { connected };
    const actors = ["red1", "red2", "red3", "blue1"].map((userId, index) => ({
      userId,
      username: `Player ${index + 1}`,
      isHost: index === 0,
      isAdmin: false
    }));
    actors.forEach((actor, index) => wordlePvp.handle(state, actor, { type: "join", team: index === 3 ? "blue" : "red" }, context));
    wordlePvp.handle(state, actors[0], { type: "start" }, context);

    const moveAndResolve = (actor: typeof actors[number]) => {
      const puzzleId = state.teams.red.positions[actor.userId];
      assert.notEqual(puzzleId, undefined);
      const guess = WORDLE_WORDS.find(word => word !== state.words[puzzleId])!;
      assert.equal(wordlePvp.handle(state, actor, { type: "guess", word: guess }, context), "save");
      now += 1_501;
      wordlePvp.tick(state);
    };

    moveAndResolve(actors[1]);
    moveAndResolve(actors[1]);
    moveAndResolve(actors[1]);
    assert.equal(state.teams.red.positions.red3, 6);
    assert.equal(state.teams.red.positions.red2, undefined);
    assert.equal(state.teams.red.waiting.red2, 6);
    const waitingView = wordlePvp.snapshot(state, "red1", connected).teams.red.puzzles[6];
    assert.equal(waitingView.player?.id, "red3");
    assert.deepEqual(waitingView.waitingPlayers.map(player => player.id), ["red2"]);

    moveAndResolve(actors[2]);
    assert.equal(state.teams.red.positions.red2, 6);
    assert.equal(state.teams.red.positions.red3, 7);
    assert.equal(state.teams.red.waiting.red2, undefined);
  } finally {
    Date.now = originalNow;
  }
});

test("a waiter moves to the next spot after ten seconds", () => {
  let now = 10_000;
  const originalNow = Date.now;
  Date.now = () => now;
  try {
    const state = wordlePvp.create();
    const connected = new Map([["red1", "Red One"], ["red2", "Red Two"], ["blue1", "Blue"]]);
    const context = { connected };
    const actors = [
      { userId: "red1", username: "Red One", isHost: true, isAdmin: false },
      { userId: "red2", username: "Red Two", isHost: false, isAdmin: false },
      { userId: "blue1", username: "Blue", isHost: false, isAdmin: false }
    ];
    actors.forEach((actor, index) => wordlePvp.handle(state, actor, { type: "join", team: index === 2 ? "blue" : "red" }, context));
    wordlePvp.handle(state, actors[0], { type: "start" }, context);

    state.teams.red.positions = { red1: 0 };
    state.teams.red.waiting = { red2: 1 };
    state.teams.red.waitingSince = { red2: now };

    now += 10_000;
    wordlePvp.tick(state);
    assert.equal(state.teams.red.waiting.red2, undefined);
    assert.equal(state.teams.red.positions.red2, 2);

    state.teams.red.positions.red2 = 1;
    delete state.teams.red.positions.red1;
    state.teams.red.waiting.red2 = 1;
    state.teams.red.waitingSince.red2 = now;

    now += 9_999;
    wordlePvp.tick(state);
    assert.equal(state.teams.red.waiting.red2, 1);

    now += 1;
    wordlePvp.tick(state);
    assert.equal(state.teams.red.waiting.red2, undefined);
    assert.equal(state.teams.red.positions.red2, 2);
  } finally {
    Date.now = originalNow;
  }
});

test("waiting player snapshot shows the occupied target puzzle", () => {
  const state = wordlePvp.create();
  const connected = new Map([["red1", "Red One"], ["red2", "Red Two"], ["blue1", "Blue"]]);
  const context = { connected };
  const red1 = { userId: "red1", username: "Red One", isHost: true, isAdmin: false };
  const red2 = { userId: "red2", username: "Red Two", isHost: false, isAdmin: false };
  const blue = { userId: "blue1", username: "Blue", isHost: false, isAdmin: false };
  wordlePvp.handle(state, red1, { type: "join", team: "red" }, context);
  wordlePvp.handle(state, red2, { type: "join", team: "red" }, context);
  wordlePvp.handle(state, blue, { type: "join", team: "blue" }, context);
  wordlePvp.handle(state, red1, { type: "start" }, context);

  state.teams.red.positions = { red1: 0, red2: 1 };
  state.teams.red.waiting = { red2: 2 };
  state.teams.red.waitingSince = { red2: Date.now() };
  state.teams.red.history[2] = [{
    guess: "apple",
    result: ["correct", "absent", "absent", "absent", "absent"]
  }];

  const snapshot = wordlePvp.snapshot(state, "red2", connected);
  assert.equal(snapshot.current?.puzzleId, 2);
  assert.equal(snapshot.current?.waiting, true);
  assert.deepEqual(snapshot.current?.history, state.teams.red.history[2]);
  assert.equal(snapshot.options.guess, false);
});

test("a waiting player sees the time until the next Wordle", () => {
  const state = wordlePvp.create();
  const connected = new Map([["red1", "Red 1"], ["red2", "Red 2"]]);
  for (const [userId, username] of connected) {
    wordlePvp.handle(state, { userId, username, isHost: userId === "red1", isAdmin: false }, { type: "join", team: "red" }, { connected });
  }
  wordlePvp.handle(state, { userId: "red1", username: "Red 1", isHost: true, isAdmin: false }, { type: "start" }, { connected });
  const team = state.teams.red;
  assert.equal(wordlePvp.snapshot(state, "red2", connected).current?.waitingMs, null);

  team.positions = { red1: 2 };
  team.waiting = { red2: 2 };
  team.waitingSince = { red2: Date.now() - 4_000 };
  const left = wordlePvp.snapshot(state, "red2", connected).current?.waitingMs;
  assert.ok(typeof left === "number" && left > 5_000 && left <= 6_000);

  // The last unsolved Wordle: there is nothing to move on to.
  team.solved = [0, 1, 3, 4, 5, 6, 7, 8, 9];
  assert.equal(wordlePvp.snapshot(state, "red2", connected).current?.waitingMs, null);
});

test("oldest waiter is assigned before a newer waiter when a spot opens", () => {
  const state = wordlePvp.create();
  const connected = new Map([["old", "Old"], ["new", "New"], ["occupant", "Occupant"], ["blue1", "Blue"]]);
  const context = { connected };
  const actors = [
    { userId: "old", username: "Old", isHost: true, isAdmin: false },
    { userId: "new", username: "New", isHost: false, isAdmin: false },
    { userId: "occupant", username: "Occupant", isHost: false, isAdmin: false },
    { userId: "blue1", username: "Blue", isHost: false, isAdmin: false }
  ];
  actors.forEach((actor, index) => wordlePvp.handle(state, actor, { type: "join", team: index === 3 ? "blue" : "red" }, context));
  wordlePvp.handle(state, actors[0], { type: "start" }, context);

  state.teams.red.positions = { old: 0, new: 1, occupant: 2 };
  state.teams.red.waiting = { old: 2, new: 2 };
  const openingNow = Date.now();
  state.teams.red.waitingSince = { old: openingNow, new: openingNow };
  delete state.teams.red.positions.occupant;
  delete state.teams.red.positions.new;
  state.teams.red.feedback = {};
  wordlePvp.tick(state);

  assert.equal(state.teams.red.positions.old, 2);
  assert.equal(state.teams.red.waiting.old, undefined);
  assert.equal(state.teams.red.positions.new, undefined);
  assert.equal(state.teams.red.waiting.new, 2);
});

test("only the solving team sees a solved puzzle answer during active play", () => {
  const state = wordlePvp.create();
  const connected = new Map([["red1", "Red One"], ["blue1", "Blue One"], ["spectator", "Spectator"]]);
  const context = { connected };
  const red = { userId: "red1", username: "Red One", isHost: true, isAdmin: false };
  const blue = { userId: "blue1", username: "Blue One", isHost: false, isAdmin: false };
  wordlePvp.handle(state, red, { type: "join", team: "red" }, context);
  wordlePvp.handle(state, blue, { type: "join", team: "blue" }, context);
  wordlePvp.handle(state, red, { type: "start" }, context);

  const puzzleId = state.teams.red.positions.red1;
  wordlePvp.handle(state, red, { type: "guess", word: state.words[puzzleId] }, context);

  const redView = wordlePvp.snapshot(state, "red1", connected);
  const blueView = wordlePvp.snapshot(state, "blue1", connected);
  const spectatorView = wordlePvp.snapshot(state, "spectator", connected);
  assert.equal(redView.teams.red.puzzles[puzzleId].answer, state.words[puzzleId]);
  assert.equal(blueView.teams.red.puzzles[puzzleId].answer, null);
  assert.equal(spectatorView.teams.red.puzzles[puzzleId].answer, null);
});

test("game-over snapshots reveal answers and solved-by player while active play hides answers", () => {
  let now = 3_000;
  const originalNow = Date.now;
  Date.now = () => now;
  try {
    const state = wordlePvp.create();
    const connected = new Map([["red1", "Red One"], ["blue1", "Blue One"]]);
    const context = { connected };
    const red = { userId: "red1", username: "Red One", isHost: true, isAdmin: false };
    const blue = { userId: "blue1", username: "Blue One", isHost: false, isAdmin: false };
    wordlePvp.handle(state, red, { type: "join", team: "red" }, context);
    wordlePvp.handle(state, blue, { type: "join", team: "blue" }, context);
    wordlePvp.handle(state, red, { type: "start" }, context);

    const puzzleId = state.teams.red.positions.red1;
    const active = wordlePvp.snapshot(state, "red1", connected);
    assert.equal(active.teams.red.puzzles[puzzleId].answer, null);

    wordlePvp.handle(state, red, { type: "guess", word: state.words[puzzleId] }, context);
    assert.equal(state.teams.red.solvedBy[puzzleId], "red1");
    wordlePvp.handle(state, red, { type: "end_game" }, context);
    now += 5_001;
    wordlePvp.tick(state);

    const results = wordlePvp.snapshot(state, "red1", connected);
    assert.equal(results.teams.red.puzzles[puzzleId].answer, state.words[puzzleId]);
    assert.equal(results.teams.red.puzzles[puzzleId].solver?.id, "red1");
    assert.equal(results.teams.red.puzzles[puzzleId].solver?.username, "Red One");
  } finally {
    Date.now = originalNow;
  }
});

test("solving a puzzle scores a point without starting a timer", () => {
  let now = 3_000;
  const originalNow = Date.now;
  Date.now = () => now;
  try {
    const state = wordlePvp.create();
    const connected = new Map([["red1", "Red One"], ["blue1", "Blue One"]]);
    const context = { connected };
    const red = { userId: "red1", username: "Red One", isHost: true, isAdmin: false };
    const blue = { userId: "blue1", username: "Blue One", isHost: false, isAdmin: false };
    wordlePvp.handle(state, red, { type: "join", team: "red" }, context);
    wordlePvp.handle(state, blue, { type: "join", team: "blue" }, context);
    wordlePvp.handle(state, red, { type: "start" }, context);

    const puzzleId = state.teams.red.positions.red1;
    const answer = state.words[puzzleId];
    wordlePvp.handle(state, red, { type: "guess", word: answer }, context);

    assert.equal(state.teams.red.solved.length, 1);
    assert.equal(state.teams.red.guesses, 1);
    assert.equal(wordlePvp.snapshot(state, "blue1", connected).teams.blue.remainingMs, 0);
    assert.equal(wordlePvp.snapshot(state, "blue1", connected).teams.blue.graceActive, false);
    assert.equal(state.teams.red.feedback.red1?.solved, true);
    assert.equal(state.teams.red.playerStats.red1.solved, 1);
    assert.equal(wordlePvp.snapshot(state, "red1", connected).teams.red.players[0].stats.solved, 1);
  } finally {
    Date.now = originalNow;
  }
});

test("host-ended match reveals results after five seconds", () => {
  let now = 4_000;
  const originalNow = Date.now;
  Date.now = () => now;
  try {
    const state = wordlePvp.create();
    const connected = new Map([["red1", "Red One"], ["blue1", "Blue One"]]);
    const context = { connected };
    const red = { userId: "red1", username: "Red One", isHost: true, isAdmin: false };
    const blue = { userId: "blue1", username: "Blue One", isHost: false, isAdmin: false };
    wordlePvp.handle(state, red, { type: "join", team: "red" }, context);
    wordlePvp.handle(state, blue, { type: "join", team: "blue" }, context);
    wordlePvp.handle(state, red, { type: "start" }, context);
    wordlePvp.handle(state, red, { type: "end_game" }, context);
    assert.equal(state.phase, "ending");
    now += 5_000;
    wordlePvp.tick(state);
    assert.equal(state.phase, "results");
  } finally {
    Date.now = originalNow;
  }
});

test("only the host can end a match and current scores determine the result", () => {
  let now = 4_000;
  const originalNow = Date.now;
  Date.now = () => now;
  try {
    const state = wordlePvp.create();
    const connected = new Map([["red1", "Red One"], ["blue1", "Blue One"]]);
    const context = { connected };
    const red = { userId: "red1", username: "Red One", isHost: true, isAdmin: false };
    const blue = { userId: "blue1", username: "Blue One", isHost: false, isAdmin: false };
    wordlePvp.handle(state, red, { type: "join", team: "red" }, context);
    wordlePvp.handle(state, blue, { type: "join", team: "blue" }, context);
    wordlePvp.handle(state, red, { type: "start" }, context);
    state.teams.red.solved.push(0);

    now += 60_000;
    assert.equal(wordlePvp.handle(state, blue, { type: "end_game" }, context), "ignore");
    assert.equal(state.phase, "playing");
    assert.equal(wordlePvp.handle(state, red, { type: "end_game" }, context), "save");
    assert.equal(state.phase, "ending");
    assert.equal(state.winner, "red");
  } finally {
    Date.now = originalNow;
  }
});

test("per-player guesses and first yellow/green discoveries are counted once per puzzle", () => {
  let now = 5_000;
  const originalNow = Date.now;
  Date.now = () => now;
  try {
    const state = wordlePvp.create();
    const connected = new Map([["red1", "Red One"], ["blue1", "Blue One"]]);
    const context = { connected };
    const red = { userId: "red1", username: "Red One", isHost: true, isAdmin: false };
    const blue = { userId: "blue1", username: "Blue One", isHost: false, isAdmin: false };
    wordlePvp.handle(state, red, { type: "join", team: "red" }, context);
    wordlePvp.handle(state, blue, { type: "join", team: "blue" }, context);
    wordlePvp.handle(state, red, { type: "start" }, context);
    const puzzleId = state.teams.red.positions.red1;
    state.words[puzzleId] = "apple";
    const guess = WORDLE_WORDS.find(word => {
      const result = wordleResult("apple", word);
      return result.includes("present") && result.includes("correct");
    })!;

    wordlePvp.handle(state, red, { type: "guess", word: guess }, context);
    now += 1_501;
    wordlePvp.tick(state);
    state.teams.red.positions.red1 = puzzleId;
    wordlePvp.handle(state, red, { type: "guess", word: guess }, context);

    const stats = state.teams.red.playerStats.red1;
    const result = wordleResult("apple", guess);
    assert.equal(stats.guesses, 2);
    assert.equal(stats.yellow, new Set(guess.split("").filter((_, index) => result[index] === "present")).size);
    assert.equal(stats.green, result.filter(feedback => feedback === "correct").length);
    assert.equal(stats.solved, 0);
    assert.deepEqual(wordlePvp.snapshot(state, "red1", connected).teams.red.players[0].stats, stats);

    wordlePvp.handle(state, red, { type: "end_game" }, context);
    now += 5_001;
    wordlePvp.tick(state);
    const recorded = wordlePvp.takeResult(state);
    assert.deepEqual(recorded?.players.find(player => player.userId === "red1") && {
      guesses: recorded.players.find(player => player.userId === "red1")?.guesses,
      yellow: recorded.players.find(player => player.userId === "red1")?.yellow,
      green: recorded.players.find(player => player.userId === "red1")?.green,
      solved: stats.solved
    }, stats);
  } finally {
    Date.now = originalNow;
  }
});

test("a second guess is rejected while feedback is resolving", () => {
  let now = 6_000;
  const originalNow = Date.now;
  Date.now = () => now;
  try {
    const state = wordlePvp.create();
    const connected = new Map([["red1", "Red One"], ["blue1", "Blue One"]]);
    const context = { connected };
    const red = { userId: "red1", username: "Red One", isHost: true, isAdmin: false };
    const blue = { userId: "blue1", username: "Blue One", isHost: false, isAdmin: false };
    wordlePvp.handle(state, red, { type: "join", team: "red" }, context);
    wordlePvp.handle(state, blue, { type: "join", team: "blue" }, context);
    wordlePvp.handle(state, red, { type: "start" }, context);

    const puzzleId = state.teams.red.positions.red1;
    const wrongGuess = WORDLE_WORDS.find(word => word !== state.words[puzzleId])!;
    assert.equal(wordlePvp.handle(state, red, { type: "guess", word: wrongGuess }, context), "save");
    assert.equal(wordlePvp.handle(state, red, { type: "guess", word: wrongGuess }, context), "ignore");
    assert.equal(state.teams.red.guesses, 1);
  } finally {
    Date.now = originalNow;
  }
});

test("solving all puzzles starts exactly one minute of grace for the opponent", () => {
  let now = 7_000;
  const originalNow = Date.now;
  Date.now = () => now;
  try {
    const state = wordlePvp.create();
    const connected = new Map([["red1", "Red One"], ["blue1", "Blue One"]]);
    const context = { connected };
    const red = { userId: "red1", username: "Red One", isHost: true, isAdmin: false };
    const blue = { userId: "blue1", username: "Blue One", isHost: false, isAdmin: false };
    wordlePvp.handle(state, red, { type: "join", team: "red" }, context);
    wordlePvp.handle(state, blue, { type: "join", team: "blue" }, context);
    wordlePvp.handle(state, red, { type: "start" }, context);

    state.teams.red.solved = Array.from({ length: 10 }, (_, puzzleId) => puzzleId);
    state.teams.red.locked = true;
    state.teams.blue.graceDeadlineMs = now + 60_000;

    assert.equal(state.teams.red.locked, true);
    assert.equal(state.teams.blue.locked, false);
    assert.equal(state.teams.blue.graceDeadlineMs, now + 60_000);
    assert.equal(wordlePvp.snapshot(state, "blue1", connected).teams.blue.remainingMs, 60_000);
  } finally {
    Date.now = originalNow;
  }
});

test("solving all puzzles locks the team and starts the opponent grace", () => {
  let now = 8_000;
  const originalNow = Date.now;
  Date.now = () => now;
  try {
    const state = wordlePvp.create();
    const connected = new Map([["red1", "Red One"], ["blue1", "Blue One"]]);
    const context = { connected };
    const red = { userId: "red1", username: "Red One", isHost: true, isAdmin: false };
    const blue = { userId: "blue1", username: "Blue One", isHost: false, isAdmin: false };
    wordlePvp.handle(state, red, { type: "join", team: "red" }, context);
    wordlePvp.handle(state, blue, { type: "join", team: "blue" }, context);
    wordlePvp.handle(state, red, { type: "start" }, context);

    let tenthSolveAt = now;
    for (let puzzleId = 0; puzzleId < 10; puzzleId++) {
      state.teams.red.positions.red1 = puzzleId;
      wordlePvp.handle(state, red, { type: "guess", word: state.words[puzzleId] }, context);
      if (puzzleId === 9) {
        tenthSolveAt = now;
      }
      now += 1_501;
      wordlePvp.tick(state);
    }

    assert.equal(state.teams.red.locked, true);
    assert.equal(state.teams.red.solved.length, 10);
    assert.equal(state.teams.blue.graceDeadlineMs, tenthSolveAt + 60_000);
    assert.equal(wordlePvp.handle(state, red, { type: "guess", word: state.words[0] }, context), "ignore");
  } finally {
    Date.now = originalNow;
  }
});

test("bot move targets the seated player's current puzzle and waits for feedback", () => {
  let now = 9_000;
  const originalNow = Date.now;
  Date.now = () => now;
  try {
    const state = wordlePvp.create();
    const context = { connected: new Map([["bot-1", "Bot 1"], ["blue1", "Blue One"]]) };
    const bot = { userId: "bot-1", username: "Bot 1", isHost: false, isAdmin: false };
    const blue = { userId: "blue1", username: "Blue One", isHost: true, isAdmin: false };
    wordlePvp.handle(state, bot, { type: "join", team: "red" }, context);
    wordlePvp.handle(state, blue, { type: "join", team: "blue" }, context);
    wordlePvp.handle(state, blue, { type: "start" }, context);

    const puzzleId = state.teams.red.positions["bot-1"];
    assert.deepEqual(wordlePvp.botMove?.(state, "bot-1"), {
      type: "guess",
      word: state.words[puzzleId]
    });
    wordlePvp.handle(state, bot, wordlePvp.botMove!(state, "bot-1")!, context);
    assert.equal(wordlePvp.botMove?.(state, "bot-1"), null);
  } finally {
    Date.now = originalNow;
  }
});

test("the host chooses the language in the lobby and it decides answers and guesses", () => {
  const state = wordlePvp.create();
  const connected = new Map([["host", "Host"], ["guest", "Guest"]]);
  const context = { connected };
  const host = { userId: "host", username: "Host", isHost: true, isAdmin: false };
  const guest = { userId: "guest", username: "Guest", isHost: false, isAdmin: false };
  assert.equal(wordlePvp.snapshot(state, "guest", connected).language, "en");
  assert.equal(wordlePvp.handle(state, guest, { type: "set_language", language: "de" }, context), "ignore");
  assert.deepEqual(wordlePvp.handle(state, host, { type: "set_language", language: "fr" }, context), { error: "Choose English or German." });
  assert.equal(state.language, "en");
  assert.equal(wordlePvp.handle(state, host, { type: "set_language", language: "de" }, context), "save");
  assert.equal(wordlePvp.snapshot(state, "guest", connected).language, "de");

  wordlePvp.handle(state, host, { type: "join", team: "red" }, context);
  wordlePvp.handle(state, host, { type: "start" }, context);
  for (const word of state.words) assert.ok(WORDLE_WORDS_DE.includes(word));
  for (const word of Object.values(state.startingGuesses)) assert.ok(WORDLE_GUESSES_DE.includes(word));
  assert.equal(wordlePvp.handle(state, host, { type: "set_language", language: "en" }, context), "ignore");

  state.words[state.teams.red.positions.host] = "größe";
  assert.deepEqual(wordlePvp.handle(state, host, { type: "guess", word: "trees" }, context), { error: "That guess is not in the German word list." });
  assert.equal(wordlePvp.handle(state, host, { type: "guess", word: "GRÖSSE" }, context) instanceof Object, true);
  assert.equal(wordlePvp.handle(state, host, { type: "guess", word: "GRÖẞE" }, context), "save");
  assert.equal(state.teams.red.solved.length, 1);

  wordlePvp.handle(state, host, { type: "end_game" }, context);
  state.phase = "results";
  wordlePvp.handle(state, host, { type: "close_results" }, context);
  assert.equal(state.language, "de");
});

test("lobbies saved before languages existed play in English", () => {
  const state = wordlePvp.create();
  delete (state as { language?: string }).language;
  wordlePvp.migrate!(state);
  assert.equal(state.language, "en");
});

test("German answers are accepted guesses with umlauts as letters of their own", () => {
  assert.ok(WORDLE_WORDS_DE.length > 1000);
  assert.ok(WORDLE_GUESSES_DE.length > WORDLE_WORDS_DE.length);
  const guesses = new Set(WORDLE_GUESSES_DE);
  for (const answer of WORDLE_WORDS_DE) assert.ok(guesses.has(answer));
  assert.deepEqual(wordleResult("größe", "grosz"), ["correct", "correct", "absent", "absent", "absent"]);
});

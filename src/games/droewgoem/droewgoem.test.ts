import test from "node:test";
import assert from "node:assert/strict";
import { droewgoem, type DroewgoemState } from "./index";
import type { Actor, Context } from "../types";
import type { Env } from "../../env";

const actor = (userId: string, host = false): Actor => ({ userId, username: userId.toUpperCase(), isHost: host, isAdmin: host });
const connected = new Map([["a", "A"], ["b", "B"], ["c", "C"], ["d", "D"]]);
const context: Context = { connected };
const handle = (state: DroewgoemState, id: string, message: Record<string, unknown>, host = false) =>
  droewgoem.handle(state, actor(id, host), message, context);

function game(mode: "rounds" | "telephone", ids = ["a", "b", "c"], blindMode = false) {
  const state = droewgoem.create();
  for (const id of ids) assert.equal(handle(state, id, { type: "seat" }), "save");
  state.mode = mode;
  if (blindMode) assert.equal(handle(state, "a", { type: "settings", blindMode: true }, true), "save");
  state.pool = ["apple", "banana", "cat", "dog", "elephant", "frog"].map(word =>
    ({ category: "animals", preSentence: "with", word, current: false }));
  assert.equal(handle(state, "a", { type: "start" }, true), "save");
  return state;
}

function selectAll(state: DroewgoemState, ids: string[]) {
  for (const id of ids) {
    while (state.selections[id].choices.length) assert.equal(handle(state, id, { type: "choose", index: 0 }), "save");
  }
}

test("Blind mode is an admin-only lobby setting and migrates older games to off", () => {
  const state = droewgoem.create();
  assert.equal(state.blindMode, false);
  assert.equal(handle(state, "b", { type: "settings", blindMode: true }), "ignore");
  assert.equal(handle(state, "a", { type: "settings", blindMode: true }, true), "save");
  assert.equal(droewgoem.snapshot(state, "b", new Set(connected.keys())).blindMode, true);
  assert.deepEqual(handle(state, "a", { type: "settings", mode: "telephone", blindMode: "yes" }, true),
    { error: "Blind mode must be on or off." });
  assert.equal(state.mode, "rounds");
  assert.equal(state.blindMode, true);
  assert.equal(handle(state, "a", { type: "settings", blindMode: false }, true), "save");
  Reflect.deleteProperty(state, "blindMode");
  droewgoem.migrate?.(state);
  assert.equal(state.blindMode, false);
  const playing = game("rounds", ["a", "b"], true);
  assert.equal(handle(playing, "a", { type: "settings", blindMode: false }, true), "ignore");
  assert.equal(playing.blindMode, true);
});

test("Blind mode preserves Rounds drawing and Telephone handoff", () => {
  const connectedIds = new Set(connected.keys());
  const stroke = { id: "one", color: "#ffffff", width: 5, points: [[10, 10], [50, 50]] };
  const rounds = game("rounds", ["a", "b"], true);
  selectAll(rounds, ["a"]);
  assert.equal(handle(rounds, "a", { type: "stroke", stroke }), "volatile");
  const guesser = droewgoem.snapshot(rounds, "b", connectedIds);
  assert.equal(guesser.blindMode, true);
  assert.deepEqual(guesser.strokes, [stroke]);

  const telephone = game("telephone", ["a", "b"], true);
  selectAll(telephone, ["a", "b"]);
  assert.equal(handle(telephone, "a", { type: "stroke", stroke }), "volatile");
  for (const id of ["a", "b"]) assert.equal(handle(telephone, id, { type: "finished", done: true }), "save");
  const next = droewgoem.snapshot(telephone, "b", connectedIds);
  assert.equal(next.blindMode, true);
  assert.deepEqual((next.telephone as { source: { strokes: unknown[] } }).source.strokes, [stroke]);
});

test("Selection snapshots identify pending players without exposing their choices", () => {
  const connectedIds = new Set(connected.keys());
  const rounds = game("rounds");
  assert.deepEqual(droewgoem.snapshot(rounds, "b", connectedIds).selectingPlayerIds, ["a"]);
  assert.equal(droewgoem.snapshot(rounds, "b", connectedIds).selection, null);
  selectAll(rounds, ["a"]);
  assert.deepEqual(droewgoem.snapshot(rounds, "b", connectedIds).selectingPlayerIds, []);

  const telephone = game("telephone");
  assert.deepEqual(droewgoem.snapshot(telephone, "d", connectedIds).selectingPlayerIds, ["a", "b", "c"]);
  selectAll(telephone, ["a"]);
  for (const viewer of ["a", "b", "d"]) {
    const snapshot = droewgoem.snapshot(telephone, viewer, connectedIds);
    assert.deepEqual(snapshot.selectingPlayerIds, ["b", "c"]);
    if (viewer === "d") assert.equal(snapshot.selection, null);
  }
  selectAll(telephone, ["b"]);
  assert.deepEqual(droewgoem.snapshot(telephone, "a", connectedIds).selectingPlayerIds, ["c"]);
  selectAll(telephone, ["c"]);
  assert.deepEqual(droewgoem.snapshot(telephone, "d", connectedIds).selectingPlayerIds, []);
});

test("Rounds reactions accept every offered emote and retain validation and rate limits", () => {
  const originalNow = Date.now;
  let now = 100_000;
  Date.now = () => now;
  try {
    const state = game("rounds", ["a", "b"]);
    assert.deepEqual(droewgoem.snapshot(state, "b", new Set(connected.keys())).reactionOptions, []);
    state.drawSeconds = 300;
    selectAll(state, ["a"]);
    const options = droewgoem.snapshot(state, "b", new Set(connected.keys())).reactionOptions as string[];
    assert.equal(options.length, 30);
    assert.equal(new Set(options).size, 30);
    for (const emoji of options) {
      assert.equal(handle(state, "b", { type: "reaction", emoji }), "save");
      assert.equal(state.reactions.at(-1)?.emoji, emoji);
      now += 2_000;
    }
    assert.equal(handle(state, "b", { type: "reaction", emoji: "not-an-emote" }), "ignore");
    assert.equal(handle(state, "d", { type: "reaction", emoji: options[0] }), "save");
    assert.deepEqual(handle(state, "d", { type: "reaction", emoji: options[1] }),
      { error: "Please wait before sending another reaction." });
    assert.equal(state.reactions.length, 10);
  } finally {
    Date.now = originalNow;
  }
});

test("Lobby settings support validated individual updates without overwriting other settings", () => {
  const state = droewgoem.create();
  const original = {
    mode: state.mode, rounds: state.rounds, drawSeconds: state.drawSeconds,
    telephoneDrawSeconds: state.telephoneDrawSeconds, telephoneGuessSeconds: state.telephoneGuessSeconds
  };
  assert.equal(handle(state, "b", { type: "settings", rounds: 5 }), "ignore");
  assert.equal(handle(state, "a", { type: "settings", rounds: 5 }, true), "save");
  assert.equal(handle(state, "a", { type: "settings", drawSeconds: 90 }, true), "save");
  assert.equal(state.rounds, 5);
  assert.equal(state.drawSeconds, 90);
  assert.equal(state.mode, original.mode);
  assert.equal(state.telephoneDrawSeconds, original.telephoneDrawSeconds);
  assert.deepEqual(handle(state, "a", { type: "settings", mode: "telephone", rounds: 0 }, true),
    { error: "Choose 1–10 rounds and timers between 15 and 300 seconds." });
  assert.equal(state.mode, original.mode);
  assert.equal(state.rounds, 5);
  assert.deepEqual(handle(state, "a", { type: "settings" }, true), { error: "Choose a setting to update." });
  assert.equal(handle(state, "a", { type: "settings", ...original }, true), "save");
  assert.equal(state.rounds, original.rounds);
  assert.equal(state.drawSeconds, original.drawSeconds);
});

test("spectators retain their private question and contribute answers after unseating", async () => {
  const db = {
    prepare: () => ({
      bind() { return this; },
      all: async () => ({ results: [] })
    }),
    batch: async (statements: unknown[]) => statements.map(() => ({ results: [] }))
  } as unknown as D1Database;
  const env = { DB: db } as Env;
  const state = droewgoem.create();
  assert.equal(await droewgoem.prepareConnection!(state, "d", env), true);
  const question = state.questions.d;
  assert.ok(droewgoem.snapshot(state, "d", new Set(connected.keys())).myQuestion);
  assert.equal(handle(state, "d", { type: "question_answer", word: "spectator word" }), "save");
  assert.equal(handle(state, "d", { type: "seat" }), "save");
  assert.equal(handle(state, "d", { type: "unseat" }), "save");
  assert.deepEqual(state.questions.d, question);
  assert.equal(await droewgoem.prepareConnection!(state, "d", env), false);
  assert.equal((droewgoem.snapshot(state, "d", new Set(connected.keys())).myQuestion as { answer: string }).answer, "spectator word");
  for (const id of ["a", "b"]) handle(state, id, { type: "seat" });
  await droewgoem.prepare!(state, actor("a", true), { type: "start" }, env);
  assert.ok(state.pool.some(item => item.word === "spectator word" && item.current));
  assert.equal(handle(state, "a", { type: "start" }, true), "save");
  assert.ok(state.recommendations.some(item => item.id === "d" && item.username === "D"));
  assert.equal(droewgoem.snapshot(state, "d", new Set(connected.keys())).myQuestion, null);
  assert.equal(handle(state, "a", { type: "abort" }, true), "save");
  assert.deepEqual(state.questions.d, question);
  assert.deepEqual(state.answers, {});
});

test("Rounds hides answers, scores each distinct word and admits late players", () => {
  const originalNow = Date.now;
  let now = 100_000;
  Date.now = () => now;
  try {
    const state = game("rounds");
    selectAll(state, ["a"]);
    assert.equal(state.step, "draw");
    const word = state.selections.a.selected[0].word;
    const viewer = droewgoem.snapshot(state, "b", new Set(connected.keys()));
    assert.equal(viewer.prompt, null);
    assert.notEqual((viewer.hints as { text: string }[])[0].text, word);
    now += 30_000;
    assert.equal(handle(state, "b", { type: "guess", text: `  ${word.toUpperCase()}  ` }), "save");
    assert.equal(state.players[0].score, 10);
    assert.equal(state.players[1].score, 15);
    assert.equal(state.players[1].correct, 1);
    assert.equal(handle(state, "b", { type: "guess", text: word }), "save");
    assert.equal(state.players[1].score, 15);
    assert.equal(state.victoryMessages.at(-1)?.text, word);
    assert.equal(handle(state, "a", { type: "add_player", userId: "d" }, true), "save");
    assert.equal(state.players.at(-1)?.id, "d");
    assert.equal(handle(state, "d", { type: "guess", text: word }), "save");
    assert.equal(state.players.at(-1)?.score, 15);
  } finally { Date.now = originalNow; }
});

test("Victory chat is restricted to the drawer and players who completed the current sentence", () => {
  const state = game("rounds", ["a", "b", "c"]);
  selectAll(state, ["a"]);
  state.selections.a.selected = ["apple", "banana"].map(word =>
    ({ category: "test", preSentence: "with", word, current: false }));
  const view = (id: string) => droewgoem.snapshot(state, id, new Set(connected.keys())) as {
    victoryChat: boolean; messages: { text: string; channel?: string }[];
  };
  assert.equal(view("a").victoryChat, true);
  assert.equal(view("b").victoryChat, false);
  assert.equal(handle(state, "d", { type: "guess", text: "unauthorized" }), "ignore");
  assert.equal(handle(state, "a", { type: "guess", text: "drawer secret" }, true), "save");
  assert.equal(handle(state, "c", { type: "guess", text: "wrong guess" }), "save");
  assert.ok(view("a").messages.some(message => message.text === "wrong guess" && !message.channel));
  assert.equal(handle(state, "b", { type: "guess", text: "apple" }), "save");
  assert.equal(view("b").messages.at(-1)?.text, "correctly guessed a word!");
  assert.deepEqual(handle(state, "b", { type: "guess", text: "apple" }), { error: "You already guessed that word." });
  assert.ok(!view("b").messages.some(message => message.text === "drawer secret"));
  assert.equal(handle(state, "b", { type: "guess", text: "banana" }), "save");
  assert.equal(view("b").messages.at(-1)?.text, "correctly guessed the sentence!");
  assert.equal(view("b").victoryChat, true);
  assert.ok(view("b").messages.some(message => message.text === "drawer secret" && message.channel === "victory"));
  assert.equal(handle(state, "b", { type: "guess", text: "apple" }), "save");
  assert.ok(view("a").messages.some(message => message.text === "apple" && message.channel === "victory"));
  assert.ok(!view("c").messages.some(message => message.channel === "victory"));
  assert.ok(!view("d").messages.some(message => message.channel === "victory"));
  assert.equal(handle(state, "a", { type: "add_player", userId: "d" }, true), "save");
  assert.equal(handle(state, "d", { type: "guess", text: "apple" }), "save");
  assert.equal(handle(state, "d", { type: "guess", text: "banana" }), "save");
  assert.ok(view("d").messages.some(message => message.text === "drawer secret"));
  assert.ok(view("d").messages.some(message => message.text === "apple" && message.channel === "victory"));
  assert.equal(droewgoem.kick?.(state, "a"), true);
  assert.equal(state.victoryMessages.length, 0);
  assert.equal(view("b").victoryChat, false);
  assert.ok(!view("b").messages.some(message => message.channel === "victory"));
  assert.ok(view("b").messages.some(message => message.text === "correctly guessed the sentence!"));
});

test("Rounds reveal the same balanced random hints progressively until ten seconds remain", () => {
  const originalNow = Date.now;
  let now = 100_000;
  Date.now = () => now;
  try {
    const state = game("rounds");
    selectAll(state, ["a"]);
    state.deadline = state.startedAt + 30_000;
    state.selections.a.selected = ["abcdefghij", "klmnopqrst", "uvwxyzabcd"].map(word =>
      ({ category: "test", preSentence: "with", word, current: false }));
    const snapshot = (id: string) => droewgoem.snapshot(state, id, new Set(connected.keys())).hints as { text: string }[];
    const count = (id: string) => snapshot(id).reduce((sum, hint) => sum + [...hint.text].filter(character => character !== "_").length, 0);
    assert.equal(count("b"), 0);
    assert.equal(droewgoem.tickMs?.(state), 2233);
    now += 2233;
    assert.equal(droewgoem.tick?.(state), "volatile");
    assert.equal(count("b"), 1);
    assert.deepEqual(snapshot("b"), snapshot("c"));
    now = state.startedAt + 10_000;
    assert.equal(count("b"), 4);
    now = state.deadline - 10_000;
    assert.equal(count("b"), 9);
    assert.deepEqual(snapshot("b").map(hint => [...hint.text].filter(character => character !== "_").length), [3, 3, 3]);
    assert.deepEqual(snapshot("b"), snapshot("d"));
    assert.deepEqual(snapshot("b"), droewgoem.snapshot(structuredClone(state), "c", new Set(connected.keys())).hints);
    state.guesses.b = [0];
    assert.equal(snapshot("b")[0].text, "abcdefghij");
    assert.deepEqual(snapshot("b").slice(1), snapshot("c").slice(1));
    now = state.deadline - 1;
    assert.equal(count("c"), 9);
  } finally { Date.now = originalNow; }
});

test("Hint percentage is rounded down across all words, excluding punctuation and digits", () => {
  const originalNow = Date.now;
  let now = 100_000;
  Date.now = () => now;
  try {
    const state = game("rounds", ["a", "b"]);
    selectAll(state, ["a"]);
    state.deadline = state.startedAt + 30_000;
    state.selections.a.selected = [{ category: "test", preSentence: "", word: "cat, pumpkin 123", current: false }];
    now = state.deadline - 10_000;
    const [{ text }] = droewgoem.snapshot(state, "b", new Set(connected.keys())).hints as { text: string }[];
    const [first, second, digits] = text.split(" ");
    const visible = (word: string) => [...word].filter(character => /\p{L}/u.test(character)).length;
    assert.equal(visible(first) + visible(second), 3);
    assert.deepEqual([visible(first), visible(second)].sort(), [1, 2]);
    assert.ok(first.endsWith(","));
    assert.equal(digits, "___");
    state.selections.a.selected[0].word = "Hi!";
    assert.equal((droewgoem.snapshot(state, "b", new Set(connected.keys())).hints as { text: string }[])[0].text, "__!");
  } finally { Date.now = originalNow; }
});

test("Telephone rotates privately and substitutes the last nonempty entry of the same type", () => {
  const state = game("telephone");
  selectAll(state, ["a", "b", "c"]);
  const stroke = { id: "one", color: "#111111", width: 5, points: [[10, 10], [50, 50]] };
  assert.equal(handle(state, "a", { type: "stroke", stroke }), "volatile");
  for (const id of ["a", "b", "c"]) assert.equal(handle(state, id, { type: "finished", done: true }), "save");
  assert.equal(state.stage, 1);
  const b = droewgoem.snapshot(state, "b", new Set(connected.keys()));
  const a = droewgoem.snapshot(state, "a", new Set(connected.keys()));
  assert.deepEqual((b.telephone as { source: { strokes: unknown[] } }).source.strokes, [stroke]);
  assert.equal((a.telephone as { source: unknown }).source, null);
  assert.equal(droewgoem.snapshot(state, "d", new Set(connected.keys())).telephone, null);
  assert.equal(handle(state, "b", { type: "telephone_text", text: "A cat in a hat" }), "volatile");
  for (const id of ["a", "b", "c"]) assert.equal(handle(state, id, { type: "finished", done: true }), "save");
  assert.equal(state.stage, 2);
  const c = droewgoem.snapshot(state, "c", new Set(connected.keys()));
  assert.equal((c.telephone as { source: { text: string } }).source.text, "A cat in a hat");
  const bNext = droewgoem.snapshot(state, "b", new Set(connected.keys()));
  assert.equal((bNext.telephone as { source: { text: string } }).source.text, state.chains[2].prompt);
  for (const id of ["a", "b", "c"]) assert.equal(handle(state, id, { type: "finished", done: true }), "save");
  assert.equal(state.phase, "results");
  assert.deepEqual(state.chains.map(chain => chain.entries.map(entry => entry.playerId)), [
    ["a", "b", "c"], ["b", "c", "a"], ["c", "a", "b"]
  ]);
  assert.ok(droewgoem.takeResult?.(state)?.players.every(result => result.role === "telephone" && !result.won));
});

test("Removed players cannot see their former private Telephone choices or drafts", () => {
  const selecting = game("telephone");
  assert.ok(droewgoem.snapshot(selecting, "b", new Set(connected.keys())).selection);
  assert.equal(droewgoem.kick?.(selecting, "b"), true);
  assert.equal(droewgoem.snapshot(selecting, "b", new Set(connected.keys())).selection, null);

  const drawing = game("telephone");
  selectAll(drawing, ["a", "b", "c"]);
  const stroke = { id: "one", color: "#111111", width: 5, points: [[10, 10]] };
  handle(drawing, "b", { type: "stroke", stroke });
  assert.equal(droewgoem.kick?.(drawing, "b"), true);
  const snapshot = droewgoem.snapshot(drawing, "b", new Set(connected.keys()));
  assert.equal(snapshot.prompt, null);
  assert.equal(snapshot.telephone, null);
  assert.deepEqual(snapshot.strokes, []);
});

test("Drawing rejects invalid or unauthorized strokes and persists a bounded in-progress drawing", () => {
  const state = game("rounds", ["a", "b"]);
  selectAll(state, ["a"]);
  const stroke = { id: "one", color: "#111111", width: 5, points: [[10, 10], [50, 50]] };
  assert.equal(handle(state, "b", { type: "stroke", stroke }), "ignore");
  assert.deepEqual(handle(state, "a", { type: "stroke", stroke: { ...stroke, color: "red" } }), { error: "Invalid drawing stroke." });
  assert.equal(handle(state, "a", { type: "stroke", stroke }), "volatile");
  assert.ok(state.persistAt > 0);
  assert.equal(handle(state, "a", { type: "stroke", stroke: { ...stroke, points: [[50, 50], [60, 60]] } }), "volatile");
  assert.equal(state.strokes.length, 1);
  assert.deepEqual(state.strokes[0].points, [[10, 10], [50, 50], [60, 60]]);
  assert.equal(handle(state, "a", { type: "undo" }), "save");
  assert.equal(state.strokes.length, 0);
});

test("Fill actions are authorized, validated, shared and undone like strokes", () => {
  const state = game("rounds", ["a", "b"]);
  selectAll(state, ["a"]);
  const fill = { id: "fill-1", color: "#ffffff", width: 5, points: [[500, 300]], tool: "fill" };
  assert.equal(handle(state, "b", { type: "stroke", stroke: fill }), "ignore");
  assert.deepEqual(handle(state, "a", { type: "stroke", stroke: { ...fill, points: [[1, 1], [2, 2]] } }),
    { error: "Invalid drawing stroke." });
  assert.equal(handle(state, "a", { type: "stroke", stroke: fill }), "volatile");
  assert.deepEqual(droewgoem.snapshot(state, "b", new Set(connected.keys())).strokes, [fill]);
  assert.deepEqual(handle(state, "a", { type: "stroke", stroke: fill }), { error: "Invalid drawing stroke." });
  assert.equal(handle(state, "a", { type: "undo" }), "save");
  assert.deepEqual(state.strokes, []);
});

test("Telephone fills remain private and survive assignment to the next player", () => {
  const state = game("telephone", ["a", "b"]);
  selectAll(state, ["a", "b"]);
  const fill = { id: "fill", color: "#ffffff", width: 5, points: [[500, 300]], tool: "fill" };
  assert.equal(handle(state, "a", { type: "stroke", stroke: fill }), "volatile");
  assert.deepEqual(droewgoem.snapshot(state, "b", new Set(connected.keys())).strokes, []);
  assert.equal(handle(state, "a", { type: "undo" }), "save");
  assert.equal(handle(state, "a", { type: "stroke", stroke: fill }), "volatile");
  for (const id of ["a", "b"]) assert.equal(handle(state, id, { type: "finished", done: true }), "save");
  const next = droewgoem.snapshot(state, "b", new Set(connected.keys()));
  assert.deepEqual((next.telephone as { source: { strokes: unknown[] } }).source.strokes, [fill]);
});

test("A shortage surfaces an error instead of starting with missing choices", () => {
  const state = droewgoem.create();
  for (const id of ["a", "b"]) handle(state, id, { type: "seat" });
  state.pool = [{ category: "animals", preSentence: "with", word: "cat", current: true }];
  handle(state, "a", { type: "start" }, true);
  assert.equal(state.step, "error");
  assert.match(state.error ?? "", /Not enough eligible distinct words/);
});

test("Twenty-player Telephone assigns every chain once and never awards a win", () => {
  const ids = Array.from({ length: 20 }, (_, index) => `p${index}`);
  const state = game("telephone", ids);
  selectAll(state, ids);
  for (let stage = 0; stage < ids.length; stage++) {
    assert.equal(state.stage, stage);
    for (const id of ids) assert.equal(handle(state, id, { type: "finished", done: true }), "save");
  }
  assert.equal(state.phase, "results");
  for (const chain of state.chains) {
    assert.equal(chain.entries.length, 20);
    assert.equal(new Set(chain.entries.map(entry => entry.playerId)).size, 20);
    assert.ok(chain.entries.every((entry, index) => entry.kind === (index % 2 ? "guess" : "draw")));
  }
  assert.ok(droewgoem.takeResult?.(state)?.players.every(result => !result.won && result.role === "telephone"));
});

test("Selection and drawing deadlines advance even after an early timer callback", () => {
  const originalNow = Date.now;
  let now = 100_000;
  Date.now = () => now;
  try {
    const state = game("rounds", ["a", "b"]);
    state.drawSeconds = 15;
    selectAll(state, ["a"]);
    now += 1_000;
    assert.equal(droewgoem.tick?.(state), "ignore");
    now += 14_000;
    assert.equal(droewgoem.tick?.(state), "save");
    assert.equal(state.step, "select");
    assert.equal(state.drawerIndex, 1);
    now += 30_000;
    assert.equal(droewgoem.tick?.(state), "save");
    assert.equal(state.step, "draw");
  } finally { Date.now = originalNow; }
});

test("Result votes use distinct humans and promote an answer on the third vote", async () => {
  const state = game("rounds");
  state.phase = "results";
  state.recommendations = [{ id: "a", username: "A", category: "animals", question: "Animal?", word: "Red Fox" }];
  const voters = new Set<string>();
  let approved = false;
  type Statement = { sql: string; values: unknown[] };
  const db = {
    prepare(sql: string) {
      const statement = (values: unknown[]) => ({
        sql, values,
        bind: (...args: unknown[]) => statement(args),
        first: async () => sql.includes("COUNT(*)")
          ? { voteCount: voters.size, approved: approved ? 1 : 0 }
          : voters.has(String(values[2])) ? { userId: values[2] } : null
      });
      return statement([]);
    },
    batch: async (statements: Statement[]) => {
      for (const statement of statements) {
        if (statement.sql.includes('INSERT OR IGNORE INTO "favoredWordVotes"')) voters.add(String(statement.values[2]));
        if (statement.sql.includes('INSERT OR IGNORE INTO "favoredWords"') && voters.size >= 3) approved = true;
      }
      return statements.map(() => ({ results: [] }));
    }
  } as unknown as D1Database;
  const env = { DB: db } as Env;
  const action = { type: "recommendation_vote", id: "a" };
  for (const id of ["a", "a", "b", "c"]) {
    await droewgoem.prepare?.(state, actor(id), action, env);
    handle(state, id, action);
  }
  assert.equal(voters.size, 3);
  assert.equal(approved, true);
  const snapshot = droewgoem.snapshot(state, "c", new Set(connected.keys()));
  const recommendation = (snapshot.recommendations as { voteCount: number; approved: boolean; hasVoted: boolean }[])[0];
  assert.deepEqual(recommendation, { ...state.recommendations[0], voteCount: 3, approved: true, hasVoted: true });
  await droewgoem.prepare?.(state, actor("bot-1"), action, env);
  assert.equal(voters.size, 3);
});

test("Choice sets favor new answers without repeating a selected word", () => {
  const state = droewgoem.create();
  for (const id of ["a", "b"]) handle(state, id, { type: "seat" });
  state.pool = ["personal", "apple", "banana", "cat", "dog"].map((word, index) =>
    ({ category: "animals", preSentence: "with", word, current: index === 0 }));
  handle(state, "a", { type: "start" }, true);
  state.round = 2;
  const choiceIndex = state.selections.a.choices.findIndex(choice => choice.word === "personal");
  assert.notEqual(choiceIndex, -1);
  handle(state, "a", { type: "choose", index: choiceIndex });
  assert.equal(state.selections.a.choices.length, 3);
  assert.ok(state.selections.a.choices.every(choice => choice.word !== "personal"));
  assert.equal(droewgoem.snapshot(state, "b", new Set(connected.keys())).selection, null);
});

test("Game preparation excludes banned answers and preserves shared categories", async () => {
  const state = droewgoem.create();
  for (const id of ["a", "b"]) handle(state, id, { type: "seat" });
  state.catalog = [{ category: "animals", preSentence: "next to a", question: "Animal?" }];
  state.questions.a = state.catalog[0];
  state.answers.a = "Red Fox";
  const db = {
    prepare() {
      return {
        bind() { return this; },
        all: async () => ({ results: [
          { category: "animals", word: "red fox", banned: 1 },
          { category: "animals", word: "Blue Whale", banned: 0 }
        ] })
      };
    },
    batch: async (statements: unknown[]) => statements.map(() => ({ results: [] }))
  } as unknown as D1Database;
  await droewgoem.prepare?.(state, actor("a", true), { type: "start" }, { DB: db } as Env);
  assert.deepEqual(state.pool, [{ category: "animals", word: "Blue Whale", preSentence: "next to a", current: false }]);
  assert.ok(state.fallback.every(word => word.category === "animals" && word.word.toLowerCase() !== "red fox"));
});

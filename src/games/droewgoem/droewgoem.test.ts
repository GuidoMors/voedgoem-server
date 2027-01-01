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

function game(mode: "rounds" | "telephone", ids = ["a", "b", "c"], blindMode = false, telephoneWords = 2) {
  const state = droewgoem.create();
  for (const id of ids) assert.equal(handle(state, id, { type: "seat" }), "save");
  state.mode = mode;
  state.telephoneWords = telephoneWords;
  if (blindMode) assert.equal(handle(state, "a", { type: "settings", blindMode: true }, true), "save");
  state.pool = ["apple", "banana", "cat", "dog", "elephant", "frog", "giraffe", "horse", "iguana"].map((word, index) =>
    ({ category: `category-${index % 3}`, preSentence: "with", word, current: false }));
  assert.equal(handle(state, "a", { type: "start" }, true), "save");
  return state;
}

/** Ends the moment in which everyone sees the answer. */
function passAnswer(state: DroewgoemState) {
  assert.equal(state.step, "answer");
  state.deadline = 1;
  assert.equal(droewgoem.tick!(state), "save");
}

function selectAll(state: DroewgoemState, ids: string[]) {
  for (const id of ids) {
    while (state.selections[id].choices.length) assert.equal(handle(state, id, { type: "choose", index: 0 }), "save");
  }
}

test("Telephone reveal identifies the original prompt author and advances one entry at a time", () => {
  const state = game("telephone", ["a", "b"]);
  const connectedIds = new Set(connected.keys());
  selectAll(state, ["a", "b"]);
  for (let stage = 0; stage < 2; stage++) {
    for (const id of ["a", "b"]) assert.equal(handle(state, id, { type: "finished", done: true }), "save");
  }
  const initial = droewgoem.snapshot(state, "b", connectedIds).reveal;
  assert.equal(initial?.ownerId, "a");
  assert.equal(initial?.entries.length, 0);
  assert.equal(handle(state, "b", { type: "reveal_next" }), "ignore");
  assert.equal(handle(state, "a", { type: "reveal_next" }, true), "save");
  const first = droewgoem.snapshot(state, "b", connectedIds).reveal;
  assert.equal(first?.ownerId, "a");
  assert.deepEqual(first?.entries.map(entry => entry.playerId), ["a"]);
  assert.equal(handle(state, "a", { type: "reveal_next" }, true), "save");
  const second = droewgoem.snapshot(state, "b", connectedIds).reveal;
  assert.deepEqual(second?.entries.map(entry => entry.playerId), ["a", "b"]);
  assert.equal(handle(state, "a", { type: "reveal_next" }, true), "save");
  assert.equal(droewgoem.snapshot(state, "b", connectedIds).reveal?.ownerId, "b");
});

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
    state.drawBaseSeconds = 270;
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
    assert.equal(state.reactions.length, 2);
  } finally {
    Date.now = originalNow;
  }
});

test("Reactions overlap for four seconds, retain their age and expire in snapshots", () => {
  const originalNow = Date.now;
  let now = 100_000;
  Date.now = () => now;
  try {
    const state = game("rounds", ["a", "b"]);
    selectAll(state, ["a"]);
    assert.equal(handle(state, "b", { type: "reaction", emoji: "👍" }), "save");
    now += 1_999;
    assert.deepEqual(handle(state, "b", { type: "reaction", emoji: "👏" }),
      { error: "Please wait before sending another reaction." });
    now++;
    assert.equal(handle(state, "b", { type: "reaction", emoji: "👏" }), "save");
    let reactions = droewgoem.snapshot(state, "a", new Set(connected.keys())).reactions;
    assert.deepEqual(reactions.map(item => item.at), [100_000, 102_000]);
    now += 2_000;
    reactions = droewgoem.snapshot(state, "a", new Set(connected.keys())).reactions;
    assert.deepEqual(reactions.map(item => item.emoji), ["👏"]);
    now += 2_000;
    assert.deepEqual(droewgoem.snapshot(state, "a", new Set(connected.keys())).reactions, []);
  } finally { Date.now = originalNow; }
});

test("A busy lobby keeps all unexpired reactions and drops legacy undated ones", () => {
  const state = game("rounds", ["a", "b"]);
  selectAll(state, ["a"]);
  state.reactions.push({ id: -1, username: "Old", emoji: "👍" });
  const people = new Map(Array.from({ length: 15 }, (_, i) => [`spectator-${i}`, `Spectator ${i}`]));
  for (const id of people.keys()) {
    assert.equal(droewgoem.handle(state, actor(id), { type: "reaction", emoji: "👍" }, { connected: people }), "save");
  }
  const reactions = droewgoem.snapshot(state, "a", new Set(people.keys())).reactions;
  assert.equal(reactions.length, 15);
  assert.ok(reactions.every(reaction => reaction.at !== undefined));
});

test("Lobby settings support validated individual updates without overwriting other settings", () => {
  const state = droewgoem.create();
  const original = {
    mode: state.mode, rounds: state.rounds, drawBaseSeconds: state.drawBaseSeconds,
    drawWordSeconds: state.drawWordSeconds, telephoneGuessSeconds: state.telephoneGuessSeconds
  };
  assert.equal(handle(state, "b", { type: "settings", rounds: 5 }), "ignore");
  assert.equal(handle(state, "a", { type: "settings", rounds: 5 }, true), "save");
  assert.equal(handle(state, "a", { type: "settings", drawBaseSeconds: 90 }, true), "save");
  assert.equal(state.rounds, 5);
  assert.equal(state.drawBaseSeconds, 90);
  assert.equal(state.mode, original.mode);
  assert.equal(state.drawWordSeconds, original.drawWordSeconds);
  assert.deepEqual(handle(state, "a", { type: "settings", mode: "telephone", rounds: 0 }, true),
    { error: "Choose 1–10 rounds and timers between 15 and 300 seconds." });
  assert.equal(state.mode, original.mode);
  assert.equal(state.rounds, 5);
  assert.deepEqual(handle(state, "a", { type: "settings" }, true), { error: "Choose a setting to update." });
  assert.equal(handle(state, "a", { type: "settings", ...original }, true), "save");
  assert.equal(state.rounds, original.rounds);
  assert.equal(state.drawBaseSeconds, original.drawBaseSeconds);
});

test("The host may change the drawing time but no other setting", () => {
  const state = droewgoem.create();
  const asHost = (message: Record<string, unknown>) =>
    droewgoem.handle(state, { userId: "a", username: "A", isHost: true, isAdmin: false }, { type: "settings", ...message }, context);
  assert.equal(asHost({ drawBaseSeconds: 45 }), "save");
  assert.equal(asHost({ drawWordSeconds: 0 }), "save");
  assert.deepEqual([state.drawBaseSeconds, state.drawWordSeconds], [45, 0]);
  assert.equal(asHost({ rounds: 5 }), "ignore");
  assert.equal(asHost({ drawBaseSeconds: 60, blindMode: true }), "ignore");
  assert.equal(state.drawBaseSeconds, 45);
  assert.equal(handle(state, "b", { type: "settings", drawBaseSeconds: 60 }), "ignore");
  for (const drawWordSeconds of [-1, 121, 1.5, "30"]) {
    assert.deepEqual(asHost({ drawWordSeconds }), { error: "Choose 0–120 extra seconds per word." });
  }
  assert.ok("error" in (asHost({ drawBaseSeconds: 14 }) as object));
});

test("Telephone word count is an admin-only setting from 1 to 4, defaulting to 2", () => {
  const state = droewgoem.create();
  const connectedIds = new Set(connected.keys());
  assert.equal(droewgoem.snapshot(state, "a", connectedIds).telephoneWords, 2);
  assert.equal(handle(state, "b", { type: "settings", telephoneWords: 4 }), "ignore");
  for (const invalid of [0, 5, 1.5, "3", null]) {
    assert.deepEqual(handle(state, "a", { type: "settings", mode: "telephone", telephoneWords: invalid }, true),
      { error: "Choose 1–4 words for Telephone." });
    assert.equal(state.mode, "rounds");
    assert.equal(state.telephoneWords, 2);
  }
  for (const count of [1, 2, 3, 4]) {
    assert.equal(handle(state, "a", { type: "settings", telephoneWords: count }, true), "save");
    assert.equal(droewgoem.snapshot(state, "a", connectedIds).telephoneWords, count);
  }
});

test("Telephone creates and completes a prompt with the configured number of answers", () => {
  for (const count of [1, 2, 3, 4]) {
    const state = droewgoem.create();
    for (const id of ["a", "b"]) handle(state, id, { type: "seat" });
    assert.equal(handle(state, "a", { type: "settings", mode: "telephone", telephoneWords: count }, true), "save");
    state.pool = Array.from({ length: 4 }, (_, category) => Array.from({ length: 3 }, (_, word) =>
      ({ category: `category-${category}`, preSentence: "with", word: `word-${category}-${word}`, current: false }))).flat();
    assert.equal(handle(state, "a", { type: "start" }, true), "save");
    for (const id of ["a", "b"]) {
      const view = droewgoem.snapshot(state, id, new Set(connected.keys())).selection;
      assert.equal(view?.total, count);
      assert.equal(view?.groups?.length ?? 1, count);
    }
    selectAll(state, ["a", "b"]);
    assert.equal(state.step, "draw");
    for (const selection of Object.values(state.selections)) {
      assert.equal(selection.selected.length, count);
      assert.equal(new Set(selection.selected.map(item => item.category)).size, count);
    }
    assert.equal(state.chains[0].prompt, state.selections.a.selected.map((item, index) =>
      index ? `${item.preSentence} ${item.word}` : item.word).join(" "));
    assert.equal(handle(state, "a", { type: "settings", telephoneWords: 1 }, true), "ignore");
  }
});

test("Older Telephone selections retain three words while older lobbies default to two", () => {
  const lobby = droewgoem.create();
  Reflect.deleteProperty(lobby, "telephoneWords");
  droewgoem.migrate?.(lobby);
  assert.equal(lobby.telephoneWords, 2);
  const playing = game("telephone", ["a", "b"], false, 3);
  Reflect.deleteProperty(playing, "telephoneWords");
  droewgoem.migrate?.(playing);
  assert.equal(playing.telephoneWords, 3);
  selectAll(playing, ["a", "b"]);
  assert.equal(playing.step, "draw");
  assert.equal(playing.selections.a.selected.length, 3);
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

test("Droewgoem retains active players and spectators when returning to the lobby", () => {
  for (const mode of ["rounds", "telephone"] as const) {
    for (const [phase, action] of [["results", "exit"], ["playing", "abort"]] as const) {
      const state = game(mode, ["a", "b", "c"]);
      state.players[0].score = 7;
      state.players[0].correct = 3;
      assert.equal(droewgoem.kick!(state, "b"), true);
      state.phase = phase;
      const questions = structuredClone(state.questions);
      const connectedIds = new Set(["a", "b", "d"]);
      assert.equal(handle(state, "a", { type: action }, true), "save");
      assert.equal(state.phase, "lobby");
      assert.deepEqual(state.players, [
        { id: "a", username: "A", active: true, score: 0, correct: 0 },
        { id: "c", username: "C", active: true, score: 0, correct: 0 }
      ]);
      assert.deepEqual(state.questions, questions);
      assert.deepEqual(state.answers, {});
      assert.deepEqual(state.selections, {});
      const players = droewgoem.participants(state);
      assert.deepEqual([...players], ["a", "c"]);
      assert.deepEqual([...connectedIds].filter(id => !players.has(id)), ["b", "d"]);
      const snapshot = droewgoem.snapshot(state, "a", connectedIds);
      assert.equal((snapshot.players as { id: string; connected: boolean }[]).find(player => player.id === "c")?.connected, false);
      state.pool = ["apple", "banana", "cat"].map(word =>
        ({ category: "animals", preSentence: "with", word, current: false }));
      assert.equal(handle(state, "a", { type: "start" }, true), "save");
      assert.equal(state.phase, "playing");
    }
  }
});

test("Drawing takes 30 seconds plus 30 per word by default", () => {
  const drawTime = (state: DroewgoemState, ids: string[]) => {
    selectAll(state, ids);
    assert.equal(state.step, "draw");
    const seconds = (state.deadline - state.startedAt) / 1000;
    assert.equal(droewgoem.snapshot(state, "b", new Set(connected.keys())).drawSeconds, seconds);
    return seconds;
  };
  const rounds = game("rounds", ["a", "b"]);
  rounds.rounds = 4;
  const times: number[] = [];
  for (let turn = 0; turn < 8; turn++) {
    times.push(drawTime(rounds, [turn % 2 ? "b" : "a"]));
    rounds.deadline = 1;
    droewgoem.tick!(rounds);
    passAnswer(rounds);
  }
  assert.deepEqual(times, [60, 60, 90, 90, 120, 120, 120, 120]);
  assert.equal(drawTime(game("telephone", ["a", "b"], false, 1), ["a", "b"]), 60);
  assert.equal(drawTime(game("telephone", ["a", "b"]), ["a", "b"]), 90);
});

test("A lobby from before the time per word gets the default times", () => {
  const state = droewgoem.create() as Partial<DroewgoemState>;
  delete state.drawBaseSeconds;
  delete state.drawWordSeconds;
  droewgoem.migrate!(state as DroewgoemState);
  assert.deepEqual([state.drawBaseSeconds, state.drawWordSeconds], [30, 30]);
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

test("One-letter-off guesses produce a private hint only for unguessed answers", () => {
  const state = game("rounds");
  selectAll(state, ["a"]);
  state.selections.a.selected = ["apple", "banana", "red fox"].map(word =>
    ({ category: "test", preSentence: "with", word, current: false }));
  const messages = (id: string, current = state) =>
    droewgoem.snapshot(current, id, new Set(connected.keys())).messages;
  const hints = (id: string, current = state) => messages(id, current).filter(message => message.channel === "hint");

  for (const guess of [" APPLeS ", "appl", "applf", "bAnanAq", "red fo"]) {
    const before = hints("b").length;
    assert.equal(handle(state, "b", { type: "guess", text: guess }), "save");
    assert.equal(hints("b").length, before + 1);
    assert.equal(hints("b").at(-1)?.text, "You are one letter off!");
  }
  assert.equal(hints("a").length, 0);
  assert.equal(hints("c").length, 0);
  assert.equal(hints("d").length, 0);
  assert.equal(hints("b", structuredClone(state)).length, 5);
  assert.ok(messages("c").some(message => message.text === "appl"));
  assert.ok(messages("c").every(message => !("hintRecipientId" in message) && !("hintId" in message)));

  for (const guess of ["ap", "applesauce", "red-fox"]) {
    assert.equal(handle(state, "b", { type: "guess", text: guess }), "save");
    assert.equal(hints("b").length, 5);
  }
  assert.equal(handle(state, "b", { type: "guess", text: "apple" }), "save");
  assert.equal(handle(state, "b", { type: "guess", text: "appl" }), "save");
  assert.equal(hints("b").length, 5);
  assert.equal(handle(state, "c", { type: "guess", text: "appl" }), "save");
  assert.equal(hints("b").length, 5);
  assert.equal(hints("c").length, 1);
  assert.equal(handle(state, "a", { type: "guess", text: "banan" }), "save");
  assert.equal(hints("a").length, 0);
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
  passAnswer(state);
  assert.equal(state.victoryMessages.length, 0);
  assert.equal(view("b").victoryChat, false);
  assert.ok(!view("b").messages.some(message => message.channel === "victory"));
  assert.ok(view("b").messages.some(message => message.text === "correctly guessed the sentence!"));
});

test("Guesses carry their sender, time and turn, and stay for the whole game", () => {
  const state = game("rounds", ["a", "b", "c"]);
  const view = (id: string) => droewgoem.snapshot(state, id, new Set(connected.keys())) as {
    turn: number; turnStartedAt: number; messages: { text: string; userId?: string; at?: number; turn?: number }[];
  };
  selectAll(state, ["a"]);
  assert.equal(view("b").turn, 1);
  assert.equal(handle(state, "b", { type: "guess", text: "first turn guess" }), "save");
  assert.equal(droewgoem.kick?.(state, "a"), true);
  assert.equal(view("b").turn, 1);
  passAnswer(state);
  assert.equal(view("b").turn, 2);
  selectAll(state, ["b"]);
  assert.equal(handle(state, "c", { type: "guess", text: "second turn guess" }), "save");
  const messages = view("b").messages;
  assert.deepEqual(messages.map(({ text, userId, turn }) => ({ text, userId, turn })), [
    { text: "first turn guess", userId: "b", turn: 1 },
    { text: "second turn guess", userId: "c", turn: 2 }
  ]);
  assert.ok(messages.every(message => typeof message.at === "number"));
  assert.ok(view("b").turnStartedAt > 0);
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
  assert.deepEqual(handle(state, "a", { type: "stroke", stroke: { ...stroke, width: 81 } }), { error: "Invalid drawing stroke." });
  assert.deepEqual(handle(state, "a", { type: "stroke", stroke: { ...stroke, points: [[2001, 0]] } }), { error: "Invalid drawing stroke." });
  assert.equal(handle(state, "a", { type: "stroke", stroke: { ...stroke, id: "edge", width: 80, points: [[2000, 2000]] } }), "volatile");
  assert.equal(handle(state, "a", { type: "undo" }), "save");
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

test("Telephone Finished is irreversible but drawings remain editable until the stage advances", () => {
  const state = game("telephone", ["a", "b"]);
  selectAll(state, ["a", "b"]);
  const stroke = { id: "one", color: "#ffffff", width: 5, points: [[10, 10]] };
  assert.equal(handle(state, "a", { type: "finished", done: true }), "save");
  assert.equal(handle(state, "a", { type: "finished", done: false }), "ignore");
  assert.equal(handle(state, "a", { type: "finished", done: true }), "ignore");
  assert.equal(state.drafts.a.done, true);
  assert.equal(handle(state, "a", { type: "stroke", stroke }), "volatile");
  assert.equal(handle(state, "a", { type: "undo" }), "save");
  assert.equal(handle(state, "a", { type: "stroke", stroke: { ...stroke, id: "two" } }), "volatile");
  assert.equal(handle(state, "a", { type: "clear" }), "save");
  const finalStroke = { ...stroke, id: "final" };
  assert.equal(handle(state, "a", { type: "stroke", stroke: finalStroke }), "volatile");
  assert.equal(handle(state, "b", { type: "finished", done: true }), "save");
  assert.equal(state.step, "guess");
  const next = droewgoem.snapshot(state, "b", new Set(connected.keys()));
  assert.deepEqual((next.telephone as { source: { strokes: unknown[] } }).source.strokes, [finalStroke]);
  assert.equal(handle(state, "a", { type: "telephone_text", text: "guess" }), "volatile");
  assert.equal(handle(state, "a", { type: "finished", done: true }), "save");
  assert.equal(handle(state, "a", { type: "finished", done: false }), "ignore");
  assert.equal(handle(state, "a", { type: "telephone_text", text: "changed" }), "ignore");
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
    state.drawBaseSeconds = 15;
    state.drawWordSeconds = 0;
    selectAll(state, ["a"]);
    now += 1_000;
    assert.equal(droewgoem.tick?.(state), "ignore");
    now += 14_000;
    assert.equal(droewgoem.tick?.(state), "save");
    assert.equal(state.step, "answer");
    assert.equal(state.deadline - now, 5_000);
    now += 5_000;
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
  state.recommendations.push({ id: "b", username: "B", category: "other", question: "Other?", word: "RED FOX" });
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
  const other = (snapshot.recommendations as { voteCount: number; approved: boolean; hasVoted: boolean }[])[1];
  assert.deepEqual(other, { ...state.recommendations[1], voteCount: 0, approved: true, hasVoted: false });
  await droewgoem.prepare?.(state, actor("bot-1"), action, env);
  assert.equal(voters.size, 3);
});

test("Choice sets favor new answers without repeating a selected word", () => {
  const state = droewgoem.create();
  for (const id of ["a", "b"]) handle(state, id, { type: "seat" });
  state.pool = ["personal", "apple", "banana", "cat", "dog"].map((word, index) =>
    ({ category: index === 0 ? "animals" : "other", preSentence: "with", word, current: index === 0 }));
  handle(state, "a", { type: "start" }, true);
  state.round = 2;
  const choiceIndex = state.selections.a.choices.findIndex(choice => choice.word === "personal");
  assert.notEqual(choiceIndex, -1);
  handle(state, "a", { type: "choose", index: choiceIndex });
  assert.equal(state.selections.a.choices.length, 3);
  assert.ok(state.selections.a.choices.every(choice => choice.word !== "personal"));
  assert.equal(droewgoem.snapshot(state, "b", new Set(connected.keys())).selection, null);
});

test("Rounds and Telephone exclude selected categories from favored and fallback choices", () => {
  for (const mode of ["rounds", "telephone"] as const) {
    const state = droewgoem.create();
    for (const id of ["a", "b"]) handle(state, id, { type: "seat" });
    state.mode = mode;
    state.telephoneWords = 3;
    state.pool = [
      { category: "animals", word: "cat", preSentence: "with", current: true },
      { category: "animals", word: "dog", preSentence: "with", current: true },
      { category: "places", word: "castle", preSentence: "at", current: false }
    ];
    state.fallback = [
      ["animals", "fox"], ["places", "tower"], ["places", "bridge"], ["places", "cat"],
      ["colors", "blue"], ["colors", "red"], ["colors", "green"]
    ].map(([category, word]) => ({ category, word, preSentence: "with", current: false }));
    assert.equal(handle(state, "a", { type: "start" }, true), "save");
    if (mode === "rounds") state.round = 3;
    const first = state.selections.a.choices.findIndex(choice => choice.category === "animals");
    assert.notEqual(first, -1);
    assert.equal(handle(state, "a", { type: "choose", index: first }), "save");
    assert.equal(state.selections.a.choices.length, 3);
    assert.ok(state.selections.a.choices.every(choice => choice.category !== "animals"));
    if (mode === "rounds") assert.ok(state.selections.a.choices.every(choice => choice.word !== state.selections.a.selected[0].word));
    const secondCategory = state.selections.a.choices[0].category;
    const second = state.selections.a.choices.findIndex(choice => choice.word !== state.selections.a.selected[0].word);
    assert.notEqual(second, -1);
    assert.equal(handle(state, "a", { type: "choose", index: second }), "save");
    assert.equal(state.selections.a.choices.length, 3);
    assert.ok(state.selections.a.choices.every(choice => choice.category !== "animals" && choice.category !== secondCategory));
    const third = state.selections.a.choices.findIndex(choice =>
      state.selections.a.selected.every(selected => selected.word !== choice.word));
    assert.notEqual(third, -1);
    assert.equal(handle(state, "a", { type: "choose", index: third }), "save");
    assert.equal(new Set(state.selections.a.selected.map(choice => choice.category)).size, 3);
  }
});

test("A category shortage reports an error instead of repeating a category", () => {
  const state = droewgoem.create();
  for (const id of ["a", "b"]) handle(state, id, { type: "seat" });
  state.mode = "telephone";
  state.pool = ["cat", "dog", "fox", "bird"].map(word =>
    ({ category: "animals", word, preSentence: "with", current: false }));
  assert.equal(handle(state, "a", { type: "start" }, true), "save");
  assert.equal(state.step, "error");
  assert.match(state.error ?? "", /distinct words or categories/);
});

test("Stale same-category choices are rejected and do not trap the selection timer", () => {
  const state = game("rounds", ["a", "b"]);
  state.round = 2;
  assert.equal(handle(state, "a", { type: "choose", index: 0 }), "save");
  const selection = state.selections.a;
  selection.choices = [selection.selected[0]];
  assert.deepEqual(handle(state, "a", { type: "choose", index: 0 }), { error: "Choose one of the available words." });
  assert.equal(selection.selected.length, 1);
  const originalNow = Date.now;
  Date.now = () => state.deadline;
  try {
    assert.equal(droewgoem.tick?.(state), "save");
    assert.equal(state.step, "error");
  } finally { Date.now = originalNow; }
});

test("Simultaneous choices preserve row order, allow changes and complete automatically", () => {
  const state = game("telephone", ["a", "b"], false, 3);
  const selection = state.selections.a;
  assert.ok(selection.groups);
  assert.equal(selection.groups.length, 3);
  assert.equal(new Set(selection.groups.map(group => group[0].category)).size, 3);
  for (const group of selection.groups) {
    assert.equal(group.length, 3);
    assert.ok(group.every(choice => choice.category === group[0].category));
  }
  const connectedIds = new Set(connected.keys());
  const initial = droewgoem.snapshot(state, "a", connectedIds).selection;
  assert.equal(initial?.groups?.length, 3);
  assert.equal(initial?.groups?.[1].prefix, selection.groups[1][0].preSentence);
  assert.equal(droewgoem.snapshot(state, "d", connectedIds).selection, null);
  assert.deepEqual(handle(state, "a", { type: "choose", group: 4, index: 0 }),
    { error: "Choose one of the available words." });
  assert.equal(handle(state, "a", { type: "choose", group: 2, index: 0 }), "save");
  assert.equal(handle(state, "a", { type: "choose", group: 2, index: 1 }), "save");
  assert.equal(handle(state, "a", { type: "choose", group: 0, index: 0 }), "save");
  assert.equal(state.step, "select");
  assert.equal(handle(state, "a", { type: "choose", group: 1, index: 0 }), "save");
  assert.deepEqual(selection.selected, [selection.groups[0][0], selection.groups[1][0], selection.groups[2][1]]);
  assert.deepEqual(handle(state, "a", { type: "choose", group: 2, index: 2 }),
    { error: "Choose one of the available words." });
  selectAll(state, ["b"]);
  assert.equal(state.step, "draw");
  assert.equal(state.chains[0].prompt,
    `${selection.groups[0][0].word} ${selection.groups[1][0].preSentence} ${selection.groups[1][0].word} ${selection.groups[2][1].preSentence} ${selection.groups[2][1].word}`);
});

test("Rounds presents both word rows together from round two", () => {
  const originalNow = Date.now;
  let now = 100_000;
  Date.now = () => now;
  try {
    const state = game("rounds", ["a", "b"]);
    for (const id of ["a", "b"]) {
      selectAll(state, [id]);
      now = state.deadline;
      assert.equal(droewgoem.tick?.(state), "save");
      now = state.deadline;
      assert.equal(droewgoem.tick?.(state), "save");
    }
    assert.equal(state.round, 2);
    assert.equal(state.selections.a.groups?.length, 2);
    assert.equal(handle(state, "a", { type: "choose", group: 1, index: 0 }), "save");
    assert.equal(handle(state, "a", { type: "choose", group: 0, index: 1 }), "save");
    assert.equal(state.step, "draw");
    assert.equal(droewgoem.snapshot(state, "a", new Set(connected.keys())).prompt,
      `${state.selections.a.groups?.[0][1].word} ${state.selections.a.groups?.[1][0].preSentence} ${state.selections.a.groups?.[1][0].word}`);
  } finally { Date.now = originalNow; }
});

test("Simultaneous rows prevent selecting the same normalized word twice", () => {
  const state = game("telephone", ["a", "b"], false, 3);
  const selection = state.selections.a;
  assert.ok(selection.groups);
  selection.groups[0][0].word = " Shared Word ";
  selection.groups[1][0].word = "shared   word";
  assert.equal(handle(state, "a", { type: "choose", group: 0, index: 0 }), "save");
  const view = droewgoem.snapshot(state, "a", new Set(connected.keys())).selection;
  assert.equal(view?.groups?.[1].choices[0].disabled, true);
  assert.deepEqual(handle(state, "a", { type: "choose", group: 1, index: 0 }),
    { error: "Choose one of the available words." });
  assert.equal(handle(state, "a", { type: "choose", group: 1, index: 1 }), "save");
  assert.equal(handle(state, "a", { type: "choose", group: 0, index: 1 }), "save");
  assert.equal(droewgoem.snapshot(state, "a", new Set(connected.keys())).selection?.groups?.[1].choices[0].disabled, false);
});

test("Automatic Telephone selections use a different category for each answer", () => {
  let state = game("telephone", ["a", "b"], false, 3);
  for (const group of state.selections.a.groups ?? []) {
    group.forEach((choice, index) => { choice.word = `shared-${index}`; });
  }
  assert.equal(handle(state, "a", { type: "choose", group: 2, index: 1 }), "save");
  const chosen = state.selections.a.groups?.[2][1].word;
  state = structuredClone(state);
  const originalNow = Date.now;
  Date.now = () => state.deadline;
  try {
    assert.equal(droewgoem.tick?.(state), "save");
    assert.equal(state.step, "draw");
    assert.equal(state.selections.a.selected[2].word, chosen);
    for (const selection of Object.values(state.selections)) {
      assert.equal(new Set(selection.selected.map(choice => choice.category)).size, 3);
      assert.equal(new Set(selection.selected.map(choice => choice.word)).size, 3);
    }
  } finally { Date.now = originalNow; }
});

test("Game preparation includes fresh banned answers but excludes banned stored words", async () => {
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
  assert.deepEqual(state.pool, [
    { category: "animals", word: "Red Fox", preSentence: "next to a", current: true, by: "a" },
    { category: "animals", word: "Blue Whale", preSentence: "next to a", current: false }
  ]);
  assert.ok(state.fallback.every(word => word.category === "animals" && word.word.toLowerCase() !== "red fox"));
  assert.ok(state.bannedWordKeys?.includes(JSON.stringify(["animals", "red fox"])));
  assert.equal(handle(state, "a", { type: "start" }, true), "save");
  assert.ok(state.selections.a.choices.some(item => item.word === "Red Fox" && item.current));
});

test("Fresh answers are offered across successive Rounds turns before stored words", () => {
  const state = droewgoem.create();
  for (const id of ["a", "b"]) handle(state, id, { type: "seat" });
  state.pool = [
    ...Array.from({ length: 6 }, (_, index) => ({ category: "animals", word: `fresh-${index}`, preSentence: "with", current: true })),
    { category: "animals", word: "saved", preSentence: "with", current: false }
  ];
  assert.equal(handle(state, "a", { type: "start" }, true), "save");
  assert.deepEqual(new Set(state.selections.a.choices.map(choice => choice.word)), new Set(["fresh-0", "fresh-1", "fresh-2"]));
  selectAll(state, ["a"]);
  state.deadline = Date.now() - 1;
  droewgoem.tick!(state);
  passAnswer(state);
  assert.deepEqual(new Set(state.selections.b.choices.map(choice => choice.word)), new Set(["fresh-3", "fresh-4", "fresh-5"]));
  assert.equal(state.offeredFresh.length, 6);
});

test("Telephone distributes fresh answers across players before random categories", () => {
  const state = droewgoem.create();
  for (const id of ["a", "b"]) handle(state, id, { type: "seat" });
  state.mode = "telephone";
  state.pool = [
    ...Array.from({ length: 5 }, (_, index) => ({ category: "animals", word: `fresh-${index}`, preSentence: "with", current: true })),
    ...["places", "colors", "food"].flatMap(category => [1, 2, 3].map(index =>
      ({ category, word: `${category}-${index}`, preSentence: "with", current: false })))
  ];
  assert.equal(handle(state, "a", { type: "start" }, true), "save");
  const a = state.selections.a.groups!;
  const b = state.selections.b.groups!;
  assert.deepEqual(new Set(a[0].map(choice => choice.word)), new Set(["fresh-0", "fresh-1", "fresh-2"]));
  assert.equal(b[0][0].category, "animals");
  assert.ok(b[0].some(choice => choice.word === "fresh-3"));
  assert.ok(b[0].some(choice => choice.word === "fresh-4"));
  assert.equal(state.offeredFresh.length, 5);
  assert.equal(new Set(b.map(group => group[0].category)).size, 2);
});

test("Telephone selects remaining fresh categories before random categories", () => {
  const state = droewgoem.create();
  for (const id of ["a", "b"]) handle(state, id, { type: "seat" });
  state.mode = "telephone";
  state.telephoneWords = 3;
  state.pool = ["one", "two", "three", "four"].flatMap(category => [
    { category, word: `fresh-${category}`, preSentence: "with", current: true },
    ...[1, 2].map(index => ({ category, word: `${category}-${index}`, preSentence: "with", current: false }))
  ]);
  assert.equal(handle(state, "a", { type: "start" }, true), "save");
  const first = state.selections.a.groups!.map(group => group[0].category);
  assert.equal(new Set(first).size, 3);
  assert.ok(state.selections.a.groups!.every(group => group.some(choice => choice.current)));
  const left = ["one", "two", "three", "four"].find(category => !first.includes(category));
  assert.equal(state.selections.b.groups![0][0].category, left);
  assert.ok(state.selections.b.groups![0].some(choice => choice.word === `fresh-${left}`));
});

test("Fresh choices fill from saved words, then ALL words, then other game words in the same category", () => {
  const choice = (word: string, current = false) => ({ category: "animals", word, preSentence: "with", current });
  const state = droewgoem.create();
  for (const id of ["a", "b"]) handle(state, id, { type: "seat" });
  state.pool = [choice("fresh", true), choice("saved")];
  state.fallback = [choice("all")];
  state.bannedWordKeys = [];
  assert.equal(handle(state, "a", { type: "start" }, true), "save");
  assert.deepEqual(new Set(state.selections.a.choices.map(item => item.word)), new Set(["fresh", "saved", "all"]));

  const other = droewgoem.create();
  for (const id of ["a", "b"]) handle(other, id, { type: "seat" });
  other.catalog = [{ category: "age_of_empires", question: "Question?", preSentence: "with" }];
  other.pool = [{ category: "age_of_empires", word: "fresh", preSentence: "with", current: true }];
  other.bannedWordKeys = [];
  assert.equal(handle(other, "a", { type: "start" }, true), "save");
  assert.equal(other.selections.a.choices.length, 3);
  assert.ok(other.selections.a.choices.every(item => item.category === "age_of_empires"));
  assert.ok(other.selections.a.choices.some(item => item.word === "fresh"));

  const savedFirst = droewgoem.create();
  for (const id of ["a", "b"]) handle(savedFirst, id, { type: "seat" });
  savedFirst.pool = [choice("fresh", true), choice("saved-1"), choice("saved-2")];
  savedFirst.fallback = [choice("all")];
  savedFirst.bannedWordKeys = [];
  assert.equal(handle(savedFirst, "a", { type: "start" }, true), "save");
  assert.deepEqual(new Set(savedFirst.selections.a.choices.map(item => item.word)), new Set(["fresh", "saved-1", "saved-2"]));
});

test("Fresh-answer tracking migrates existing games and resets for the next game", () => {
  const state = game("rounds", ["a", "b"]);
  Reflect.deleteProperty(state, "offeredFresh");
  Reflect.deleteProperty(state, "bannedWordKeys");
  droewgoem.migrate!(state);
  assert.deepEqual(state.offeredFresh, []);
  assert.equal(state.bannedWordKeys, null);
  state.offeredFresh.push("previous");
  assert.equal(handle(state, "a", { type: "abort" }, true), "save");
  assert.deepEqual(state.offeredFresh, []);
});

const snap = (state: DroewgoemState, id: string) =>
  droewgoem.snapshot(state, id, new Set(connected.keys())) as Record<string, any>;

test("After a turn everyone sees the answer, and then the others until the next drawing starts", () => {
  const state = game("rounds");
  assert.equal(snap(state, "b").answer, null);
  selectAll(state, ["a"]);
  const word = state.selections.a.selected[0].word;
  assert.equal(snap(state, "b").answer, null);
  for (const id of ["b", "c"]) handle(state, id, { type: "guess", text: word });
  assert.equal(state.step, "answer");
  const expected = { drawerId: "a", words: [{ prefix: "", text: word }] };
  for (const id of ["a", "b", "c", "d"]) assert.deepEqual(snap(state, id).answer, expected);
  assert.equal(handle(state, "a", { type: "stroke", stroke: { id: "x", color: "#ffffff", width: 5, points: [[1, 1]] } }), "ignore");
  passAnswer(state);
  assert.equal(state.step, "select");
  assert.equal(snap(state, "b").answer, null, "the next drawer is choosing");
  assert.deepEqual(snap(state, "a").answer, expected);
  assert.equal(snap(state, "a").selection, null);
  selectAll(state, ["b"]);
  assert.equal(snap(state, "a").answer, null);
});

test("The answer is also shown before the podium", () => {
  const state = game("rounds", ["a", "b"]);
  state.rounds = 1;
  state.drawerIndex = 1;
  state.step = "draw";
  state.selections = { b: { choices: [], selected: [state.pool[0]] } };
  state.deadline = 1;
  droewgoem.tick!(state);
  passAnswer(state);
  assert.equal(state.phase, "results");
  assert.equal(snap(state, "a").answer, null);
});

test("A kick moves the game on when everyone left is done, a disconnect does not", () => {
  const state = game("rounds");
  selectAll(state, ["a"]);
  handle(state, "b", { type: "guess", text: state.selections.a.selected[0].word });
  assert.equal(droewgoem.disconnect(state, "c"), false);
  assert.equal(state.step, "draw");
  droewgoem.kick!(state, "c");
  assert.equal(state.step, "answer");

  const telephone = game("telephone");
  selectAll(telephone, ["a", "b"]);
  assert.equal(telephone.step, "select");
  droewgoem.kick!(telephone, "c");
  assert.equal(telephone.step, "draw");
  assert.ok(telephone.chains.every(chain => chain.prompt));
});

test("Rounds ends with results when one player is left, and kicked players can return with their score", () => {
  const state = game("rounds");
  selectAll(state, ["a"]);
  handle(state, "b", { type: "guess", text: state.selections.a.selected[0].word });
  const score = state.players[1].score;
  droewgoem.kick!(state, "b");
  assert.equal(state.phase, "playing");
  assert.equal(handle(state, "a", { type: "add_player", userId: "b" }, true), "save");
  assert.deepEqual(state.players.map(player => [player.id, player.active]), [["a", true], ["b", true], ["c", true]]);
  assert.equal(state.players[1].score, score);
  assert.deepEqual(handle(state, "a", { type: "add_player", userId: "b" }, true), { error: "That spectator is not available." });
  droewgoem.kick!(state, "b");
  droewgoem.kick!(state, "c");
  assert.equal(state.phase, "results");
});

test("Without points nobody wins or reaches the podium in the statistics", () => {
  const state = game("rounds");
  state.phase = "results";
  assert.ok(droewgoem.takeResult!(state)!.players.every(player => !player.won && !player.flag));
  state.recorded = false;
  state.players[1].score = 10;
  assert.deepEqual(droewgoem.takeResult!(state)!.players.map(player => [player.won, player.flag]), [[false, false], [true, true], [false, false]]);
});

test("The lobby keeps its settings after a game", () => {
  const state = droewgoem.create();
  for (const id of ["a", "b"]) handle(state, id, { type: "seat" });
  const settings = { mode: "telephone", blindMode: true, rounds: 7, drawBaseSeconds: 45, drawWordSeconds: 20, telephoneWords: 1, telephoneGuessSeconds: 20 };
  assert.equal(handle(state, "a", { type: "settings", ...settings }, true), "save");
  state.phase = "playing";
  state.nextMessage = 12;
  assert.equal(handle(state, "a", { type: "abort" }, true), "save");
  for (const [key, value] of Object.entries(settings)) assert.equal(snap(state, "a")[key], value);
  assert.equal(state.nextMessage, 12, "message ids are never reused");
});

test("Players get their own word only when no other submitted word is left", () => {
  for (let run = 0; run < 30; run++) {
    const state = droewgoem.create();
    for (const id of ["a", "b", "c"]) handle(state, id, { type: "seat" });
    state.pool = ["a", "b", "c"].flatMap(id => [
      { category: id, word: `from-${id}`, preSentence: "with", current: true, by: id },
      ...[1, 2, 3].map(index => ({ category: id, word: `${id}${index}`, preSentence: "with", current: false }))
    ]);
    handle(state, "a", { type: "start" }, true);
    for (const id of ["a", "b"]) {
      const words = state.selections[id].choices.map(choice => choice.word);
      assert.ok(!words.includes(`from-${id}`));
      assert.ok(words.some(word => word.startsWith("from-")));
      handle(state, "a", { type: "skip_turn" }, true);
    }
  }
});

test("The host or an admin can skip a turn", () => {
  const state = game("rounds");
  assert.equal(handle(state, "b", { type: "skip_turn" }), "ignore");
  assert.equal(handle(state, "a", { type: "skip_turn", turn: 9 }, true), "ignore");
  assert.equal(handle(state, "a", { type: "skip_turn", turn: 1 }, true), "save");
  assert.equal(state.drawerIndex, 1);
  assert.ok(state.players[0].active);
  selectAll(state, ["b"]);
  assert.equal(handle(state, "a", { type: "skip_turn", turn: 2 }, true), "save");
  assert.equal(state.step, "answer");
  assert.equal(handle(state, "a", { type: "skip_turn", turn: 2 }, true), "ignore");
});

test("Guesses ignore accents, spaces and punctuation, and typed text is never marked as correct", () => {
  const state = game("rounds");
  selectAll(state, ["a"]);
  state.selections.a.selected = ["T-shirt", "Beyoncé", "t shirt"].map(word =>
    ({ category: "test", preSentence: "with", word, current: false }));
  handle(state, "b", { type: "guess", text: "correctly guessed the sentence!" });
  assert.equal(state.messages.at(-1)?.correct, undefined);
  handle(state, "b", { type: "guess", text: "tshirts" });
  assert.equal(state.messages.at(-1)?.hintRecipientId, "b");
  for (const text of ["tshirt", "beyonce"]) {
    handle(state, "b", { type: "guess", text });
    assert.equal(state.messages.at(-1)?.correct, "word");
  }
  handle(state, "b", { type: "guess", text: "T'Shirt" });
  assert.equal(state.messages.at(-1)?.correct, "sentence", "two answers that match the same guess can both be guessed");
});

test("Telephone ignores text for an earlier step, and the reveal goes one step per click and back", () => {
  const state = game("telephone", ["a", "b"]);
  selectAll(state, ["a", "b"]);
  for (const id of ["a", "b"]) handle(state, id, { type: "finished", done: true, stage: 0 });
  assert.equal(handle(state, "a", { type: "telephone_text", text: "late", stage: 0 }), "ignore");
  assert.equal(handle(state, "a", { type: "telephone_text", text: "now", stage: 1 }), "volatile");
  for (const id of ["a", "b"]) handle(state, id, { type: "finished", done: true, stage: 1 });
  const step = (type: string, chain: number, entry: number) => handle(state, "a", { type, chain, entry }, true);
  assert.equal(step("reveal_back", 0, 0), "ignore");
  assert.equal(step("reveal_next", 0, 0), "save");
  assert.equal(step("reveal_next", 0, 0), "ignore");
  assert.equal(step("reveal_next", 0, 1), "save");
  assert.equal(step("reveal_next", 0, 2), "save");
  assert.deepEqual([state.revealChain, state.revealEntry], [1, 0]);
  assert.equal(step("reveal_back", 1, 0), "save");
  assert.deepEqual([state.revealChain, state.revealEntry], [0, 2]);
  assert.equal(handle(state, "b", { type: "reveal_back" }), "ignore");
  state.revealChain = 2;
  state.revealEntry = 0;
  assert.equal(step("reveal_back", 2, 0), "save");
  assert.deepEqual([state.revealChain, state.revealEntry], [1, 2]);
});

test("a player can ask for a new question any number of times until answering", () => {
  const state = droewgoem.create();
  const context = { connected: new Map([["p", "P"]]) };
  const player = { userId: "p", username: "P", isHost: false, isAdmin: false };
  assert.equal(droewgoem.handle(state, player, { type: "question_new" }, context), "ignore", "there is no question yet");
  state.questions.p = { category: "animals", preSentence: "", question: "Name one" };
  for (let press = 0; press < 20; press++) {
    const before = state.questions.p.category;
    assert.equal(droewgoem.handle(state, player, { type: "question_new" }, context), "save");
    assert.notEqual(state.questions.p.category, before);
  }
  assert.equal(droewgoem.handle(state, player, { type: "question_answer", word: "word" }, context), "save");
  const answered = state.questions.p;
  assert.equal(droewgoem.handle(state, player, { type: "question_new" }, context), "ignore");
  assert.deepEqual(state.questions.p, answered);
  delete state.answers.p;
  state.phase = "playing";
  assert.equal(droewgoem.handle(state, player, { type: "question_new" }, context), "ignore");
  assert.deepEqual(state.questions.p, answered);
});

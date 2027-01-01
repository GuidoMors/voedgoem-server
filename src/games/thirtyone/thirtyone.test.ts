import assert from "node:assert/strict";
import test from "node:test";
import type { Env } from "../../env";
import { favoredWordKey } from "../../favored-word-votes";
import { FAVORED_QUESTION_CATEGORIES } from "../favored-questions.generated";
import { thirtyone } from "./index";
import { HARD_WORDS } from "./words.generated";

const actor = (userId: string, isHost = false) => ({ userId, username: userId, isHost, isAdmin: false });
const connected = new Map(["a", "b", "c", "d"].map(id => [id, id]));
const context = { connected };
const viewers = new Set(connected.keys());

function database() {
  const votes = new Map<string, Set<string>>();
  const words = new Map<string, { category: string; word: string }>();
  const edits: { category: string; question: string; preSentence: string }[] = [];
  const key = (category: string, wordKey: string) => JSON.stringify([category, wordKey]);
  type Statement = { sql: string; values: unknown[] };
  const db = {
    prepare(sql: string) {
      const statement = (values: unknown[]) => ({
        sql, values,
        bind: (...bound: unknown[]) => statement(bound),
        all: async () => ({ results: sql.includes('"favoredQuestionEdits"') ? edits : [...words.values()] }),
        first: async () => {
          const [category, wordKey, userId] = values as string[];
          const group = votes.get(key(category, wordKey)) ?? new Set<string>();
          return sql.includes("COUNT(*)") ? { voteCount: group.size, approved: words.has(key(category, wordKey)) ? 1 : 0 } : group.has(userId) ? { userId } : null;
        }
      });
      return statement([]);
    },
    batch: async (statements: Statement[]) => statements.map(({ sql, values }) => {
      if (sql.includes('INSERT OR IGNORE INTO "favoredWordVotes"')) {
        const [category, wordKey, userId] = values as string[];
        const groupKey = key(category, wordKey);
        const group = votes.get(groupKey) ?? new Set<string>();
        group.add(userId);
        votes.set(groupKey, group);
        return { results: [] };
      }
      if (sql.includes('INSERT OR IGNORE INTO "favoredWords"')) {
        const [category, wordKey, savedCategory, word] = values as string[];
        const groupKey = key(category, wordKey);
        if ((votes.get(groupKey)?.size ?? 0) >= 3 && !words.has(groupKey)) words.set(key(savedCategory, wordKey), { category: savedCategory, word });
        return { results: [] };
      }
      if (sql.includes('FROM "favoredWords"')) {
        const wanted = new Set(values.filter((_, index) => index % 2 === 1));
        return { results: [...words.entries()].flatMap(([itemKey]) => {
          const wordKey = (JSON.parse(itemKey) as string[])[1];
          return wanted.has(wordKey) ? [{ wordKey }] : [];
        }) };
      }
      const count = (sql.match(/\("category" = \?\d+ AND "wordKey" = \?\d+\)/g) ?? []).length;
      const ids = new Set(values.slice(count * 2));
      const results: object[] = [];
      for (let i = 0; i < count * 2; i += 2) {
        const category = values[i] as string;
        const wordKey = values[i + 1] as string;
        const group = votes.get(key(category, wordKey)) ?? new Set<string>();
        if (sql.includes("COUNT(*)")) {
          if (group.size) results.push({ category, wordKey, voteCount: group.size });
        } else {
          for (const userId of group) if (ids.has(userId)) results.push({ category, wordKey, userId });
        }
      }
      return { results };
    })
  } as unknown as D1Database;
  return { env: { DB: db } as Env, votes, words, edits };
}

function draft() {
  const state = thirtyone.create();
  for (const [id, team, role] of [
    ["a", "red", "captain"], ["b", "red", "player"], ["c", "blue", "captain"], ["d", "blue", "player"]
  ]) {
    assert.equal(thirtyone.handle(state, actor(id), { type: "seat", team, role }, context), "save");
  }
  assert.equal(thirtyone.handle(state, actor("a", true), { type: "start" }, context), "save");
  return state;
}

test("questions are private and retained while answers are cleared on reset", () => {
  const state = draft();
  const question = thirtyone.snapshot(state, "a", viewers).myQuestion as { category: string; answered: boolean };
  assert.ok(question.category);
  assert.equal(question.answered, false);
  assert.equal(thirtyone.snapshot(state, "spectator", viewers).myQuestion, null);
  assert.equal(thirtyone.handle(state, actor("a"), { type: "question_answer", word: "  Blue   Moon " }, context), "save");
  assert.equal(state.answers.a, "Blue Moon");
  assert.equal(thirtyone.handle(state, actor("b"), { type: "question_answer", word: null }, context), "save");
  assert.equal(state.answers.b, null);
  assert.equal(thirtyone.handle(state, actor("spectator"), { type: "question_answer", word: "intrusion" }, context), "ignore");
  const questions = { ...state.questions };
  assert.equal(thirtyone.handle(state, actor("a", true), { type: "abort" }, context), "save");
  assert.deepEqual(state.questions, questions);
  assert.deepEqual(state.answers, {});
});

test("spectators keep their question across seating and contribute answers", async () => {
  const { env } = database();
  const state = draft();
  assert.equal(await thirtyone.prepareConnection!(state, "spectator", env), true);
  const question = state.questions.spectator;
  assert.ok(thirtyone.snapshot(state, "spectator", viewers).myQuestion);
  assert.equal(thirtyone.handle(state, actor("spectator"), { type: "question_answer", word: "spectator word" }, context), "save");
  assert.equal(thirtyone.handle(state, actor("a", true), { type: "abort" }, context), "save");
  assert.deepEqual(state.questions.spectator, question);
  assert.equal(await thirtyone.prepareConnection!(state, "spectator", env), false);
  const restored = JSON.parse(JSON.stringify(state)) as typeof state;
  thirtyone.migrate!(restored);
  assert.equal(await thirtyone.prepareConnection!(restored, "spectator", env), false);
  assert.deepEqual(restored.questions.spectator, question);
  assert.equal(thirtyone.handle(state, actor("spectator"), { type: "seat", team: "red", role: "player" }, context), "save");
  assert.equal(thirtyone.handle(state, actor("spectator"), { type: "question_answer", word: "spectator word" }, context), "save");
  assert.equal(thirtyone.kick!(state, "spectator"), true);
  assert.deepEqual(state.questions.spectator, question);
  assert.equal((thirtyone.snapshot(state, "spectator", viewers).myQuestion as { answer: string }).answer, "spectator word");
  for (const [id, team, role] of [
    ["a", "red", "captain"], ["b", "red", "player"], ["c", "blue", "captain"], ["d", "blue", "player"]
  ]) thirtyone.handle(state, actor(id), { type: "seat", team, role }, context);
  thirtyone.handle(state, actor("a", true), { type: "start" }, context);
  await thirtyone.prepare!(state, actor("a", true), { type: "begin" }, env);
  assert.equal(thirtyone.handle(state, actor("a", true), { type: "begin" }, context), "save");
  assert.ok(state.easyWords.includes("spectator word"));
  assert.ok(state.recommendations.some(item => item.id === "spectator" && item.username === "spectator"));
  assert.equal(thirtyone.snapshot(state, "spectator", viewers).myQuestion, null);
});

test("seating and drafting load edited questions and assign one to each player", async () => {
  const { env, edits } = database();
  const category = FAVORED_QUESTION_CATEGORIES[0].category;
  edits.push({ category, preSentence: "Edited introduction", question: "Edited question?" });
  const state = thirtyone.create();
  const seat = { type: "seat", team: "red", role: "captain" };
  await thirtyone.prepare!(state, actor("a"), seat, env);
  assert.equal(state.questionCatalog.find(item => item.category === category)?.question, "Edited question?");
  assert.equal(thirtyone.handle(state, actor("a"), seat, context), "save");
  assert.equal(thirtyone.handle(state, actor("c"), { type: "seat", team: "blue", role: "captain" }, context), "save");
  assert.equal(thirtyone.handle(state, actor("a", true), { type: "start" }, context), "save");
  const captain = state.draftTurn === "red" ? "a" : "c";
  assert.equal(thirtyone.handle(state, actor(captain), { type: "draft", userId: "b" }, context), "save");
  assert.ok(thirtyone.snapshot(state, "b", viewers).myQuestion);
  assert.equal(thirtyone.snapshot(state, "d", viewers).myQuestion, null);
});

test("only current answers receive ten easy-deck tickets, with no duplicates per card", () => {
  const state = draft();
  state.easyWords = ["session", "approved", "ordinary1", "ordinary2", "ordinary3", "ordinary4"];
  state.answers.a = "session";
  const original = Object.getOwnPropertyDescriptor(crypto, "getRandomValues");
  Object.defineProperty(crypto, "getRandomValues", { configurable: true, value: (values: Uint32Array) => { values[0] = 0; return values; } });
  try {
    assert.equal(thirtyone.handle(state, actor("a", true), { type: "begin" }, context), "save");
    const tickets = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 2, 3, 4, 5];
    for (let i = tickets.length - 1; i > 0; i--) [tickets[i], tickets[0]] = [tickets[0], tickets[i]];
    const selected = new Set<number>();
    while (selected.size < 4) selected.add(tickets.pop()!);
    assert.deepEqual(state.easyDeck, tickets);
    assert.equal(new Set(state.card.map(word => word.toLowerCase())).size, 6);
    assert.ok(state.card.slice(0, 4).every(word => state.easyWords.includes(word)));
    assert.ok(state.card.slice(4).every(word => HARD_WORDS.includes(word)));
  } finally {
    if (original) Object.defineProperty(crypto, "getRandomValues", original);
    else Reflect.deleteProperty(crypto, "getRandomValues");
  }
});

test("scoring reveals cards and allows unique player votes that persist and carry over", async () => {
  const { env, votes, words } = database();
  const state = draft();
  state.answers.a = "Blue Moon";
  state.questions.a = { category: "animals", preSentence: "", question: "Name one" };
  state.answers.b = "blue   moon";
  state.questions.b = { ...state.questions.a, category: "other" };
  assert.equal(thirtyone.handle(state, actor("a", true), { type: "begin" }, context), "save");
  state.card = ["Blue Moon", "second", "third", "fourth", "fifth", "sixth"];
  assert.equal(thirtyone.handle(state, actor("a"), { type: "open" }, context), "save");
  const action = { type: "recommendation_vote", recommendationId: "a" };
  await thirtyone.prepare!(state, actor("b"), action, env);
  assert.equal(votes.size, 0);
  assert.equal(thirtyone.snapshot(state, "b", viewers).card, null);
  assert.ok(thirtyone.snapshot(state, "a", viewers).card);
  assert.deepEqual(thirtyone.snapshot(state, "a", viewers).recommendations, []);
  state.endsAt = Date.now() - 1000;
  state.judgeAt = Date.now() - 1;
  for (const id of ["a", "b", "c", "spectator", "__display__"]) {
    const snapshot = thirtyone.snapshot(state, id, viewers);
    assert.deepEqual(snapshot.card, state.card);
    assert.equal((snapshot.recommendations as unknown[]).length, 2);
  }
  await thirtyone.prepare!(state, actor("spectator"), action, env);
  assert.equal(votes.size, 0);
  await thirtyone.prepare!(state, actor("a"), { ...action, recommendationId: "missing" }, env);
  assert.equal(votes.size, 0);
  const onCard = state.card;
  state.card = ["different", "second", "third", "fourth", "fifth", "sixth"];
  await thirtyone.prepare!(state, actor("a"), action, env);
  assert.equal(votes.size, 0);
  state.card = onCard;
  for (const id of ["a", "b", "c", "c"]) {
    await thirtyone.prepare!(state, actor(id), action, env);
    thirtyone.handle(state, actor(id), action, context);
  }
  assert.equal(votes.get(favoredWordKey("animals", "blue moon"))?.size, 3);
  assert.deepEqual([...words.values()], [{ category: "animals", word: "Blue Moon" }]);
  const recommendations = thirtyone.snapshot(state, "c", viewers).recommendations as { voteCount: number; hasVoted: boolean; approved: boolean }[];
  assert.deepEqual(recommendations.map(({ voteCount, hasVoted, approved }) => ({ voteCount, hasVoted, approved })), [
    { voteCount: 3, hasVoted: true, approved: true },
    { voteCount: 0, hasVoted: false, approved: true }
  ]);

  const next = draft();
  next.answers.a = "BLUE MOON";
  next.questions.a = state.questions.a;
  await thirtyone.prepare!(next, actor("a", true), { type: "begin" }, env);
  assert.ok(next.easyWords.includes("Blue Moon"));
  assert.equal(next.voteStatuses[favoredWordKey("animals", "blue moon")].voteCount, 3);
  assert.ok(next.voteStatuses[favoredWordKey("animals", "blue moon")].votedBy.includes("c"));
  next.answers.a = null;
  assert.equal(thirtyone.handle(next, actor("a", true), { type: "begin" }, context), "save");
  assert.ok(next.easyWords.includes("Blue Moon"));
  assert.equal(next.recommendations.length, 0);
});

test("old games migrate without exposing cards or retaining stale recommendation data", () => {
  const state = draft();
  state.phase = "playing";
  state.card = [];
  delete (state as Partial<typeof state>).easyWords;
  delete (state as Partial<typeof state>).recommendations;
  delete (state as Partial<typeof state>).pendingVotes;
  thirtyone.migrate!(state);
  assert.equal(state.card.length, 6);
  assert.deepEqual(state.recommendations, []);
  assert.equal(thirtyone.snapshot(state, "b", viewers).card, null);
});

test("scoring reports actual Favored Word status rather than assuming it from vote count", () => {
  const state = draft();
  state.questions.a = { category: "animals", preSentence: "", question: "Name one" };
  state.answers.a = "Blue Moon";
  state.voteStatuses[favoredWordKey("animals", "Blue Moon")] = { voteCount: 4, votedBy: [], approved: false };
  assert.equal(thirtyone.handle(state, actor("a", true), { type: "begin" }, context), "save");
  state.card = ["Blue Moon", "second", "third", "fourth", "fifth", "sixth"];
  state.turnPhase = "running";
  state.judgeAt = Date.now() - 1;
  assert.equal((thirtyone.snapshot(state, "a", viewers).recommendations as { approved: boolean }[])[0].approved, false);

  const manuallyAdded = draft();
  manuallyAdded.questions.a = state.questions.a;
  manuallyAdded.answers.a = "Blue Moon";
  manuallyAdded.voteStatuses[favoredWordKey("animals", "Blue Moon")] = { voteCount: 0, votedBy: [], approved: true };
  thirtyone.handle(manuallyAdded, actor("a", true), { type: "begin" }, context);
  manuallyAdded.card = state.card;
  manuallyAdded.turnPhase = "running";
  manuallyAdded.judgeAt = Date.now() - 1;
  assert.equal((thirtyone.snapshot(manuallyAdded, "a", viewers).recommendations as { approved: boolean }[])[0].approved, true);
});

test("the grace period is a fixed three seconds that the host cannot change", () => {
  const state = draft();
  assert.equal(thirtyone.handle(state, actor("a", true), { type: "begin" }, context), "save");
  assert.equal(thirtyone.handle(state, actor("a"), { type: "open" }, context), "save");
  assert.equal(state.judgeAt! - state.endsAt!, 3000);
  assert.equal("graceSeconds" in thirtyone.snapshot(state, "a", viewers), false);
});

test("a game is always played to 31 points", () => {
  const state = thirtyone.create();
  const context = { connected: new Map([["a", "a"], ["b", "b"]]) } as any;
  const actor = (userId: string) => ({ userId, username: userId, isHost: userId === "a", isAdmin: false }) as any;
  thirtyone.handle(state, actor("a"), { type: "seat", team: "red", role: "captain" }, context);
  thirtyone.handle(state, actor("b"), { type: "seat", team: "blue", role: "captain" }, context);
  state.pointsToWin = 50;
  thirtyone.migrate!(state);
  assert.equal(state.pointsToWin, 31, "a lobby saved with another target goes back to 31");
  assert.equal(thirtyone.handle(state, actor("a"), { type: "start", pointsToWin: 5 }, context), "save");
  assert.equal(state.pointsToWin, 31, "the host cannot choose the target");
});

test("a player can ask for a new question any number of times until answering", () => {
  const state = thirtyone.create();
  const context = { connected: new Map([["p", "P"]]) };
  const player = { userId: "p", username: "P", isHost: false, isAdmin: false };
  assert.equal(thirtyone.handle(state, player, { type: "question_new" }, context), "ignore", "there is no question yet");
  state.questions.p = { category: "animals", preSentence: "", question: "Name one" };
  for (let press = 0; press < 20; press++) {
    const before = state.questions.p.category;
    assert.equal(thirtyone.handle(state, player, { type: "question_new" }, context), "save");
    assert.notEqual(state.questions.p.category, before);
  }
  assert.equal(thirtyone.handle(state, player, { type: "question_answer", word: "word" }, context), "save");
  const answered = state.questions.p;
  assert.equal(thirtyone.handle(state, player, { type: "question_new" }, context), "ignore");
  assert.deepEqual(state.questions.p, answered);
  delete state.answers.p;
  state.phase = "playing";
  assert.equal(thirtyone.handle(state, player, { type: "question_new" }, context), "ignore");
  assert.deepEqual(state.questions.p, answered);
});

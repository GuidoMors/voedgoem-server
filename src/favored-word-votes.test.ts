import assert from "node:assert/strict";
import { test } from "node:test";
import {
  addFavoredWordVote,
  addManagedFavoredWord,
  favoredWordKey,
  listFavoredWords,
  listManagedFavoredWords,
  loadFavoredWordVoteStatuses,
  normalizeFavoredWord,
  setFavoredWordBanned,
  validateFavoredWord
} from "./favored-word-votes";
import { FAVORED_QUESTION_CATEGORIES } from "./games/favored-questions.generated";
import { BUILTIN_WORDS } from "./games/word-catalog.generated";

interface Statement {
  sql: string;
  values: unknown[];
}

function mockDb() {
  const votes = new Map<string, Set<string>>();
  const words = new Map<string, { category: string; word: string; tag: string; banned: number }>();
  const key = (category: string, wordKey: string) => JSON.stringify([category, wordKey]);
  const db = {
    prepare: (sql: string) => {
      const createStatement = (values: unknown[]) => ({
        sql,
        values,
        bind: (...boundValues: unknown[]) => createStatement(boundValues),
        all: async () => ({ results: [...words.values()].filter(item => !sql.includes('"banned" = 0') || !item.banned) }),
        run: async () => {
          if (sql.includes("INSERT OR IGNORE")) {
            const [category, wordKey, word] = values as string[];
            const groupKey = key(category, wordKey);
            if (words.has(groupKey)) return { meta: { changes: 0 } };
            words.set(groupKey, { category, word, tag: "Favored Word", banned: 0 });
            return { meta: { changes: 1 } };
          }
          const [banned, category, wordKey, previous] = values as [number, string, string, number];
          const item = words.get(key(category, wordKey));
          if (!item || item.banned !== previous) return { meta: { changes: 0 } };
          item.banned = banned;
          return { meta: { changes: 1 } };
        },
        first: async () => {
          const [category, wordKey, userId] = values as string[];
          const group = votes.get(key(category, wordKey)) ?? new Set<string>();
          if (sql.includes("COUNT(*)")) return {
            voteCount: group.size,
            approved: [...words.entries()].some(([itemKey, item]) => JSON.parse(itemKey)[1] === wordKey && item.banned === 0) ? 1 : 0
          };
          return group.has(userId) ? { userId } : null;
        }
      });
      return createStatement([]);
    },
    batch: async (statements: Statement[]) => statements.map(statement => {
      const { sql, values } = statement;
      assert.ok(values.length <= 100, "D1 statements must stay within the bound parameter limit");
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
        const group = votes.get(key(category, wordKey)) ?? new Set<string>();
        if (group.size >= 3 && ![...words.keys()].some(itemKey => JSON.parse(itemKey)[1] === wordKey)) {
          words.set(key(savedCategory, wordKey), { category: savedCategory, word, tag: "Favored Word", banned: 0 });
        }
        return { results: [] };
      }
      if (sql.includes('COUNT(*) AS "voteCount"')) {
        const result: { category: string; wordKey: string; voteCount: number }[] = [];
        for (let index = 0; index < values.length; index += 2) {
          const category = values[index] as string;
          const wordKey = values[index + 1] as string;
          const voteCount = votes.get(key(category, wordKey))?.size ?? 0;
          if (voteCount) result.push({ category, wordKey, voteCount });
        }
        return { results: result };
      }
      if (sql.includes('FROM "favoredWords"')) {
        const targetKeys = new Set(values.filter((_, index) => index % 2 === 1));
        const results = [...words.entries()].flatMap(([itemKey, item]) => {
          const wordKey = JSON.parse(itemKey)[1] as string;
          return targetKeys.has(wordKey) && !item.banned ? [{ wordKey }] : [];
        });
        return { results };
      }
      const predicateCount = (sql.match(/\("category" = \?\d+ AND "wordKey" = \?\d+\)/g) ?? []).length;
      const targetValues = values.slice(0, predicateCount * 2);
      const participantIds = new Set(values.slice(targetValues.length) as string[]);
      const result: { category: string; wordKey: string; userId: string }[] = [];
      for (let index = 0; index < targetValues.length; index += 2) {
        const category = targetValues[index] as string;
        const wordKey = targetValues[index + 1] as string;
        for (const userId of votes.get(key(category, wordKey)) ?? []) {
          if (participantIds.has(userId)) result.push({ category, wordKey, userId });
        }
      }
      return { results: result };
    })
  } as unknown as D1Database;
  return db;
}

test("favored word votes are unique per user and approve the word at three", async () => {
  const db = mockDb();
  const target = { category: "animals", word: "  Red   Fox " };
  assert.equal(normalizeFavoredWord(target.word), "red fox");

  assert.equal((await addFavoredWordVote(db, target, "player-1")).voteCount, 1);
  assert.equal((await addFavoredWordVote(db, target, "player-2")).voteCount, 2);
  assert.equal((await addFavoredWordVote(db, target, "player-3")).voteCount, 3);
  assert.equal((await addFavoredWordVote(db, { ...target, word: "RED FOX" }, "player-3")).voteCount, 3);
  assert.deepEqual((await listFavoredWords(db)).map(({ category, word }) => ({ category, word })), [{ category: "animals", word: "Red Fox" }]);

  const statuses = await loadFavoredWordVoteStatuses(db, [{
    category: target.category,
    word: target.word,
    wordKey: normalizeFavoredWord(target.word)
  }], ["player-1", "player-4"]);
  assert.deepEqual(statuses.get(favoredWordKey(target.category, target.word)), {
    voteCount: 3,
    votedBy: ["player-1"],
    approved: true
  });
});

test("approval favors an existing built-in word in its original category", async () => {
  const db = mockDb();
  const original = BUILTIN_WORDS[0];
  const existingCategories = new Set(BUILTIN_WORDS.filter(item =>
    normalizeFavoredWord(item.word) === normalizeFavoredWord(original.word)
  ).map(item => item.category));
  const otherCategory = FAVORED_QUESTION_CATEGORIES.find(item => !existingCategories.has(item.category))!.category;
  const target = { category: otherCategory, word: `  ${original.word.toLocaleUpperCase("en-US")}  ` };
  for (const id of ["p1", "p2", "p3"]) await addFavoredWordVote(db, target, id);
  assert.deepEqual((await listFavoredWords(db)).map(({ category, word }) => ({ category, word })), [original]);

  const status = await loadFavoredWordVoteStatuses(db, [{
    ...target, wordKey: normalizeFavoredWord(target.word)
  }], []);
  assert.equal(status.get(favoredWordKey(target.category, target.word))?.approved, true);
});

test("approval reuses an existing favored word across categories and respects bans", async () => {
  const db = mockDb();
  const original = { category: "animals", word: "Blue Moon" };
  const target = { category: "other", word: "  BLUE  MOON " };
  assert.equal(await addManagedFavoredWord(db, original), true);
  for (const id of ["p1", "p2", "p3"]) {
    assert.equal((await addFavoredWordVote(db, target, id)).approved, true);
  }
  assert.deepEqual((await listFavoredWords(db)).map(({ category, word }) => ({ category, word })), [original]);
  assert.equal(await setFavoredWordBanned(db, original, true), true);
  assert.equal((await addFavoredWordVote(db, target, "p4")).approved, false);
  assert.deepEqual(await listFavoredWords(db), []);
  assert.equal((await listManagedFavoredWords(db)).length, 1);
});

test("vote status loading supports many spectator answers without exceeding D1 parameter limits", async () => {
  const db = mockDb();
  const targets = Array.from({ length: 85 }, (_, index) => ({
    category: "animals", word: `word${index}`, wordKey: `word${index}`
  }));
  await addFavoredWordVote(db, targets[0], "p0");
  await addFavoredWordVote(db, targets[84], "p24");
  const statuses = await loadFavoredWordVoteStatuses(db, targets, Array.from({ length: 25 }, (_, index) => `p${index}`));
  assert.equal(statuses.size, 85);
  assert.deepEqual(statuses.get(favoredWordKey("animals", "word0"))?.votedBy, ["p0"]);
  assert.deepEqual(statuses.get(favoredWordKey("animals", "word84"))?.votedBy, ["p24"]);
});

test("admins add, ban and restore category words without losing votes or letting votes undo a ban", async () => {
  const db = mockDb();
  const category = FAVORED_QUESTION_CATEGORIES[0].category;
  const valid = validateFavoredWord({ category, word: "  Blue   Moon " });
  assert.deepEqual(valid, { value: { category, word: "Blue Moon" } });
  assert.ok("error" in validateFavoredWord({ category: "unknown", word: "word" }));
  assert.ok("error" in validateFavoredWord({ category, word: " " }));
  assert.ok("error" in validateFavoredWord({ category, word: "a".repeat(61) }));
  if ("error" in valid) throw new Error(valid.error);
  const target = valid.value;
  assert.equal(await addManagedFavoredWord(db, target), true);
  assert.equal(await addManagedFavoredWord(db, { ...target, word: "blue moon" }), false);
  assert.equal((await addFavoredWordVote(db, target, "p1")).approved, true);
  assert.equal(await setFavoredWordBanned(db, target, true), true);
  assert.deepEqual(await listFavoredWords(db), []);
  assert.equal((await listManagedFavoredWords(db))[0].banned, true);
  for (const id of ["p2", "p3", "p4"]) assert.equal((await addFavoredWordVote(db, target, id)).approved, false);
  assert.deepEqual(await listFavoredWords(db), []);
  const statuses = await loadFavoredWordVoteStatuses(db, [{ ...target, wordKey: "blue moon" }], ["p1"]);
  assert.deepEqual(statuses.get(favoredWordKey(category, target.word)), { voteCount: 4, votedBy: ["p1"], approved: false });
  assert.equal(await addManagedFavoredWord(db, target), false);
  assert.equal(await setFavoredWordBanned(db, target, false), true);
  assert.equal(await setFavoredWordBanned(db, target, false), false);
  assert.equal((await listFavoredWords(db)).length, 1);
  const restored = await loadFavoredWordVoteStatuses(db, [{ ...target, wordKey: "blue moon" }], ["p1"]);
  assert.deepEqual(restored.get(favoredWordKey(category, target.word)), { voteCount: 4, votedBy: ["p1"], approved: true });
});

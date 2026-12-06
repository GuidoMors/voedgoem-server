import assert from "node:assert/strict";
import { test } from "node:test";
import { flushPendingGameResults, nextGameResultAttemptAt, type PendingGameResult } from "./game-results";

const pendingResult = (overrides: Partial<PendingGameResult> = {}): PendingGameResult => ({
  resultId: "tetris:test-lobby:1",
  game: "tetris",
  players: [
    { userId: "user-1", role: "player", won: true, score: 100 },
    { userId: "bot-1", role: "player", won: false, score: 0 }
  ],
  attempts: 0,
  nextAttemptAt: 0,
  ...overrides
});

function mockDb(batch: (statements: unknown[]) => Promise<unknown>) {
  return {
    prepare: () => ({
      bind: (...values: unknown[]) => ({ values })
    }),
    batch
  } as unknown as D1Database;
}

test("successful result flush removes completed human results", async () => {
  let statementCount = 0;
  const db = mockDb(async statements => {
    statementCount = statements.length;
    return [];
  });
  const result = await flushPendingGameResults(db, [pendingResult()]);
  assert.deepEqual(result.pending, []);
  assert.equal(statementCount, 1);
});

test("failed result flush remains pending with exponential retry scheduling", async () => {
  const db = mockDb(async () => {
    throw new Error("temporary D1 failure");
  });
  const now = 1_000;
  const result = await flushPendingGameResults(db, [pendingResult()], now);
  assert.equal(result.pending.length, 1);
  assert.equal(result.pending[0].attempts, 1);
  assert.equal(result.pending[0].nextAttemptAt, nextGameResultAttemptAt(1, now));
});

test("future retries are not sent early", async () => {
  let batches = 0;
  const db = mockDb(async () => {
    batches++;
    return [];
  });
  const result = await flushPendingGameResults(db, [pendingResult({ nextAttemptAt: 2_000 })], 1_000);
  assert.equal(batches, 0);
  assert.equal(result.pending.length, 1);
});

test("duplicate result delivery is protected by resultId and userId", async () => {
  assert.equal(pendingResult().resultId, "tetris:test-lobby:1");
  let boundValues: unknown[] = [];
  const db = {
    prepare: (sql: string) => {
      assert.match(sql, /INSERT OR IGNORE/);
      assert.match(sql, /"resultId"/);
      assert.match(sql, /UNIQUE INDEX|UNIQUE|"/);
      return {
        bind: (...values: unknown[]) => {
          boundValues = values;
          return { values };
        }
      };
    },
    batch: async () => []
  } as unknown as D1Database;
  await flushPendingGameResults(db, [pendingResult()]);
  assert.equal(boundValues[0], "tetris:test-lobby:1");
  assert.equal(boundValues[2], "user-1");
});

test("cooperative records are persisted with results and retried even when no players remain", async () => {
  const record = { kitchenId: "map-1", score: 100, players: [{ id: "user-1", username: "Ada" }] };
  const pending = pendingResult({ game: "cookaloor", players: [], cookaloorHighScore: record });
  let statements: { sql: string; values: unknown[] }[] = [];
  let fail = true;
  const db = {
    prepare: (sql: string) => ({ bind: (...values: unknown[]) => ({ sql, values }) }),
    batch: async (batch: typeof statements) => {
      statements = batch;
      if (fail) throw new Error("temporary D1 failure");
      return [];
    }
  } as unknown as D1Database;
  const first = await flushPendingGameResults(db, [pending], 1_000);
  assert.equal(first.pending.length, 1);
  assert.deepEqual(first.pending[0].cookaloorHighScore, record);
  assert.equal(statements.length, 1);
  assert.match(statements[0].sql, /excluded\."score" > "cookaloorHighScores"\."score"/);
  assert.deepEqual(statements[0].values, ["map-1", 100, JSON.stringify(record.players)]);
  fail = false;
  const retry = await flushPendingGameResults(db, first.pending, first.pending[0].nextAttemptAt);
  assert.deepEqual(retry.pending, []);
});

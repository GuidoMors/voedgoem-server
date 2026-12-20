import assert from "node:assert/strict";
import { test } from "node:test";
import { DatabaseSync } from "node:sqlite";
import { GAME_STATS } from "./stats";

test("Blokus statistics do not expose fewest unplaced squares", () => {
  const labels = GAME_STATS.blokus.map(stat => stat.label);

  assert.doesNotMatch(labels.join("\n"), /Fewest unplaced squares/i);
});

test("Cookaloor win rate skips co-op rounds and scores only use co-op rounds", () => {
  const db = new DatabaseSync(":memory:");
  db.exec(`CREATE TABLE r ("role" TEXT, "won" INTEGER, "score" INTEGER, "extra" INTEGER)`);
  const values = () => Object.fromEntries(GAME_STATS.cookaloor.map(stat =>
    [stat.key, (db.prepare(`SELECT ${stat.sql} AS value FROM r`).get() as { value: number | null }).value]));
  db.exec(`INSERT INTO r VALUES ('red', 1, 0, 3), ('blue', 0, 0, 2)`);
  assert.deepEqual(values(), { games: 2, winRate: 50, bestScore: null, completedRecipes: 5, avgScore: null });
  db.exec(`INSERT INTO r VALUES ('cook', 0, 400, 4), ('cook', 0, 200, 2), ('chef', 1, 0, 0)`);
  assert.deepEqual(values(), { games: 5, winRate: 67, bestScore: 400, completedRecipes: 11, avgScore: 300 });
});

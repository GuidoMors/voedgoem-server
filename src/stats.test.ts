import assert from "node:assert/strict";
import { test } from "node:test";
import { GAME_STATS } from "./stats";

test("Blokus statistics do not expose fewest unplaced squares", () => {
  const labels = GAME_STATS.blokus.map(stat => stat.label);

  assert.doesNotMatch(labels.join("\n"), /Fewest unplaced squares/i);
});

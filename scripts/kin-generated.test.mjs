import assert from "node:assert/strict";
import { test } from "node:test";
import { differingFiles, sharedFiles } from "./verify-kin-generated.mjs";

test("the generated Kin data is the same in the server and the frontend", () => {
  assert.deepEqual(sharedFiles().sort(), ["buildings.data.ts", "cards.data.ts", "characters.data.ts"]);
  assert.deepEqual(differingFiles(), [], "run the Kin generator again, so that it writes both repositories");
});

import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const server = join(here, "..", "src", "games", "kin");
const frontend = join(here, "..", "..", "voedgoem", "src", "games", "kin");
const files = ["cards.data.ts", "characters.data.ts"];

for (const file of files) {
  const serverText = readFileSync(join(server, file), "utf8");
  const frontendText = readFileSync(join(frontend, file), "utf8");
  if (serverText !== frontendText) throw new Error(`Generated Kin parity failed: ${file}`);
}
console.log("Kin generated server/frontend data is identical.");

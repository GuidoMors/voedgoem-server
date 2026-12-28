import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const server = join(here, "..", "src", "games", "kin");
const frontend = join(here, "..", "..", "voedgoem", "src", "games", "kin");

// The generated files that both repositories have; the server also has data that the browser does not need.
export const sharedFiles = () => readdirSync(frontend).filter(file => file.endsWith(".data.ts"));

export const differingFiles = () => sharedFiles().filter(file =>
  !existsSync(join(server, file)) || readFileSync(join(server, file), "utf8") !== readFileSync(join(frontend, file), "utf8"));

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const differing = differingFiles();
  if (differing.length > 0) throw new Error(`Generated Kin parity failed: ${differing.join(", ")}`);
  console.log("Kin generated server/frontend data is identical.");
}

// A/B test of the speed of Kin: plays the same random games on the version of a git ref (A) and on the files as they are now (B).
//
//   npm run kin:speed                 compare with main
//   npm run kin:speed -- <git ref>    compare with something else
//
// It measures one message of a player: the action itself, and working out and writing the update for every player. The versions take
// turns in processes of their own, so that a busy moment of the computer hits both. It also checks that both versions play exactly the
// same game and that every player sees the same, except for what B leaves out on purpose (see `expected`).
import { execFileSync, spawn } from "node:child_process";
import { createInterface } from "node:readline";
import { cpSync, mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { isDeepStrictEqual } from "node:util";

const root = fileURLToPath(new URL("../", import.meta.url));
const ref = process.argv[2] ?? "main";
const ROUNDS = 3;
const GAMES = [{ players: 3, actions: 240 }, { players: 6, actions: 240 }, { players: 10, actions: 240 }];

const work = mkdtempSync(join(tmpdir(), "kin-speed-"));
const script = name => join(root, "scripts", "kin-speed", `${name}.ts`);
const run = args => spawn(process.execPath, ["--import", "tsx", ...args], { cwd: root, stdio: ["ignore", "pipe", "inherit"] });
const lines = async function* (args) {
  const child = run(args);
  const closed = new Promise(resolve => child.on("close", resolve));
  yield* createInterface({ input: child.stdout });
  if (await closed !== 0) throw new Error(`${args.join(" ")} failed.`);
};
const last = async args => { let result = ""; for await (const line of lines(args)) result = line; return JSON.parse(result); };

const at = (values, part) => [...values].sort((a, b) => a - b)[Math.min(values.length - 1, Math.floor(values.length * part))];
const mean = values => values.reduce((sum, value) => sum + value, 0) / values.length;
// Per update the median of the rounds, so that a single hiccup does not count.
const steady = runs => runs[0].map((_, index) => at(runs.map(run => run[index]), 0.5));

// What a player no longer receives: the save data, and the choices of the player on turn.
const TURN_ONLY = { options: null, abilities: [], tacticOptions: [], events: [], thrallTargets: [], whisper: null, calculators: null, massHarvest: null };
function expected(view) {
  const { save: _save, ...rest } = view;
  const play = rest.world?.play;
  if (play && rest.you?.id !== play.turn) Object.assign(play, structuredClone(TURN_ONLY));
  return rest;
}

try {
  const old = join(work, "a");
  const archive = execFileSync("git", ["-C", root, "archive", ref, "src"], { maxBuffer: 1 << 30 });
  mkdirSync(old);
  execFileSync("tar", ["-xf", "-"], { cwd: old, input: archive });
  // The word lists and the registry are generated, so git does not have them.
  cpSync(join(root, "src"), join(old, "src"), { recursive: true, force: false });
  const versions = { A: join(old, "src"), B: join(root, "src") };

  const games = await Promise.all(GAMES.map(async (game, index) => {
    const file = join(work, `game-${index}.json`);
    return { file, ...await last([script("record"), versions.B, file, String(game.players), String(game.actions), String(index + 1)]) };
  }));

  // The same game and the same views?
  await Promise.all(games.map(async ({ file, players }) => {
    const [a, b] = [versions.A, versions.B].map(version => lines([script("replay"), version, file, "views"]));
    let count = 0;
    for (;;) {
      const [left, right] = await Promise.all([a.next(), b.next()]);
      if (left.done !== right.done) throw new Error("The versions do not send the same number of updates.");
      if (left.done) break;
      const wanted = expected(JSON.parse(left.value));
      const got = expected(JSON.parse(right.value));
      if (!isDeepStrictEqual(wanted, got)) {
        const world = Object.keys(wanted.world ?? {}).filter(key => !isDeepStrictEqual(wanted.world[key], got.world?.[key]));
        const top = Object.keys(wanted).filter(key => key !== "world" && !isDeepStrictEqual(wanted[key], got[key]));
        throw new Error(`Update ${Math.floor(count / players) + 1} of the game with ${players} players differs in: ${[...top, ...world.map(key => `world.${key}`)].join(", ") || "the end of the game"}.`);
      }
      count++;
    }
    console.log(`Same game, same views: ${count - 1} snapshots with ${players} players.`);
  }));

  const table = [];
  for (const { file, players, buildings, round } of games) {
    const runs = { A: [], B: [] };
    for (let index = 0; index < ROUNDS; index++) for (const version of index % 2 ? ["B", "A"] : ["A", "B"]) runs[version].push(await last([script("replay"), versions[version], file]));
    const row = version => {
      const action = steady(runs[version].map(run => run.actionTimes));
      const send = steady(runs[version].map(run => run.sendTimes));
      const total = action.map((time, index) => time + send[index]);
      return { typical: at(total, 0.5), average: mean(total), slow: at(total, 0.95), kilobytes: runs[version][0].bytes / total.length / players / 1024 };
    };
    const [a, b] = [row("A"), row("B")];
    for (const [name, key, unit] of [["typical update", "typical", "ms"], ["average update", "average", "ms"], ["slow update (1 in 20)", "slow", "ms"], ["size per player", "kilobytes", "KB"]]) {
      table.push({ game: `${players} players, ${buildings} buildings, round ${round}`, measure: name, A: `${a[key].toFixed(2)} ${unit}`, B: `${b[key].toFixed(2)} ${unit}`, faster: `${(a[key] / b[key]).toFixed(1)}x` });
    }
  }
  console.log(`\nA = ${ref}, B = the files as they are now`);
  console.table(table);
} finally {
  rmSync(work, { recursive: true, force: true });
}

// Replays recorded Kin games on one version of the server and measures every update: the action itself, and making the message for
// every player, exactly like Lobby.broadcast() does. Prints one line of JSON.
// It measures one update in every SAMPLE; for the others only the player on turn gets a snapshot, as in the recording.
// Usage: replay.ts <src folder> <recording> [views]   With "views" it prints what every player receives instead, to compare versions.
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { pathToFileURL } from "node:url";

const [source, recording, mode] = process.argv.slice(2);
const load = (file: string) => import(pathToFileURL(`${source}/${file}.ts`).href);
const { kin } = await load("games/kin/index");
const { omitSentLogEntries } = await load("lobby-helpers");
const { players, start, actions } = JSON.parse(readFileSync(recording, "utf8"));
const people = new Set<string>(players);
const shared = { type: "snapshot", game: "kin", name: "Speed test", host: { id: players[0], name: players[0] }, maxPlayers: 10, spectators: [], bots: [], autoBots: false };

const SAMPLE = 4, WARM_UP = 60;

function play(measure: boolean, count = actions.length) {
  const state = JSON.parse(start);
  kin.migrate(state);
  const logs = new Map(players.map((id: string) => [id, new Map()]));
  const actionTimes: number[] = [], sendTimes: number[] = [];
  let bytes = 0;
  const views: unknown[] = [];
  const hash = createHash("sha256");
  for (const [index, { id, move }] of actions.slice(0, count).entries()) {
    const before = performance.now();
    const outcome = kin.handle(state, { userId: id, username: id, isHost: id === players[0], isAdmin: false }, move, { connected: people });
    if (outcome !== "save") throw new Error(`${move.type}: ${JSON.stringify(outcome)}`);
    const handled = performance.now();
    if (measure && index % SAMPLE) {
      kin.snapshot(state, state.play?.turn ?? players[0], people);
      continue;
    }
    const view = kin.views?.(state, people) ?? ((viewer: string) => kin.snapshot(state, viewer, people));
    for (const viewer of players) {
      const snapshot = view(viewer);
      if (!measure) { views.push(JSON.parse(JSON.stringify(snapshot))); continue; }
      bytes += JSON.stringify(omitSentLogEntries({ ...shared, ...snapshot }, kin.logFields, logs.get(viewer))).length;
    }
    actionTimes.push(handled - before);
    sendTimes.push(performance.now() - handled);
  }
  // The random numbers and every rule must give the same game in both versions.
  const { gameId: _id, ...end } = state;
  hash.update(JSON.stringify(end));
  return { actionTimes, sendTimes, bytes, views, end: hash.digest("hex") };
}

if (mode === "views") {
  const { views, end } = play(false);
  for (const view of views) process.stdout.write(`${JSON.stringify(view)}\n`);
  process.stdout.write(`${JSON.stringify({ end })}\n`);
} else {
  // The start of the game to warm up, then the real measurement.
  play(true, WARM_UP);
  const { actionTimes, sendTimes, bytes, end } = play(true);
  console.log(JSON.stringify({ actionTimes, sendTimes, bytes, end }));
}

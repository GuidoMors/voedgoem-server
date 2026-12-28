import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import { kinBotMove } from "./bots";
import { createState, dispatch } from "./engine";
import { MAX_HISTORY } from "./history";
import { kin } from "./index";
import { saveRest } from "./saves";
import type { KinState } from "./types";

// The checks on an uploaded save. How the browser writes and reads the file is tested in saveFile.test.ts in the frontend.

const people = new Map([["p1", "Anna"], ["p2", "Bob"]]);
const host = { userId: "p1", username: "Anna" };

function playing(): KinState {
  const state = createState(9);
  for (const [id, username] of people) assert.equal(dispatch(state, { type: "join", actor: { id, username, isHost: id === "p1" } }), null);
  assert.equal(dispatch(state, { type: "start", actor: { id: "p1", username: "Anna", isHost: true } }), null);
  for (let guard = 0; !state.play && guard < 2000; guard++) {
    for (const id of state.order) {
      const move = kinBotMove(state, id);
      if (move) assert.equal(dispatch(state, { ...move, type: String(move.type), actor: { id, username: people.get(id)!, isHost: false } }), null);
    }
  }
  assert.ok(state.play);
  return state;
}

const original = playing();
// What the browser sends: the state with the terrain and the tapped tiles in place of the tiles.
const upload = (state = original): any => JSON.parse(JSON.stringify({
  ...saveRest(state), terrain: state.tiles.map(tile => tile.terrain), buildings: state.buildings, armies: state.armies, items: state.items, history: state.history
}));
const load = (data: unknown, users = people) => kin.load!(data, users, host);
const errorOf = (change: (save: any) => void) => {
  const save = upload();
  change(save);
  const result = load(save);
  return "error" in result ? result.error : "loaded";
};

test("a save loads as the same game, with a line in the history", () => {
  original.tiles[3].tapped = true;
  const result = load(upload());
  original.tiles[3].tapped = false;
  assert.ok("state" in result, "error" in result ? result.error : "");
  const state = result.state as KinState;
  assert.equal(state.tiles[3].tapped, true);
  for (const key of ["phase", "round", "order", "rng", "cards", "buildings", "armies", "items", "world", "play"] as const)
    assert.deepEqual(JSON.parse(JSON.stringify(state[key])), JSON.parse(JSON.stringify(original[key])), key);
  assert.equal(state.history.length, original.history.length + 1);
  assert.equal(state.history.at(-1)!.text, "Anna loaded this game from a save file.");
  assert.equal(dispatch(state, { type: "pass", actor: { id: state.play!.turn, username: "x", isHost: false } }), null);
});

test("names come from the lobby, and unknown fields do not get into the game", () => {
  const save = upload();
  save.players.p2.username = "Mallory";
  save.players.p2.isAdmin = true;
  save.surprise = { a: 1 };
  const result = load(save);
  assert.ok("state" in result);
  const state = result.state as KinState;
  assert.equal(state.players.p2.username, "Bob");
  assert.ok(!("isAdmin" in state.players.p2));
  assert.ok(!("surprise" in state));
});

test("a broken save is refused with the reason", () => {
  const cases: [string, (save: any) => void, RegExp][] = [
    ["version", save => { save.version = -1; }, /another version/],
    ["phase", save => { save.phase = "lobby"; }, /not "lobby"/],
    ["mode", save => { save.options.mode = "endless"; }, /game mode/],
    ["chapter", save => { save.options.chapter = "machine-age"; }, /no chapter "machine-age"/],
    ["round", save => { save.round = 1.5; }, /round must be/],
    ["random numbers", save => { save.rng.seed = -1; }, /seed and a state/],
    ["no players", save => { save.order = []; }, /1 to 10 players/],
    ["same player twice", save => { save.order = ["p1", "p1"]; }, /different player/],
    ["order without a player", save => { delete save.players.p2; }, /do not match/],
    ["resources", save => { delete save.players.p1.resources; }, /Anna has no resources/],
    ["resource amount", save => { save.players.p1.resources.gold = "7"; }, /whole number of gold/],
    ["tapped relics", save => { save.players.p1.relicsTapped = -1; }, /tapped relics/],
    ["terrain", save => { save.terrain[0] = "lava"; }, /known terrain/],
    ["missing tile", save => { save.terrain.pop(); }, /280 tiles/],
    ["tapped tile", save => { save.tappedTiles = [-1]; }, /tapped tile/],
    ["building id", save => { save.buildings.push({ ...save.buildings[0] }); }, /have the id/],
    ["building without id", save => { delete save.buildings[0].id; }, /has no id/],
    ["building kind", save => { save.buildings[0].kind = "nothing"; }, /must have the kind/],
    ["building owner", save => { save.buildings[0].owner = "p3"; }, /belongs to an unknown player/],
    ["building tile", save => { save.buildings[0].tile = 280; }, /does not exist/],
    ["building side", save => { save.buildings[0].side = 6; }, /unknown side/],
    ["army owner", save => { save.armies[0].owner = "p3"; }, /unknown player/],
    ["army tile", save => { save.armies[0].tile = -2; }, /does not exist/],
    ["army strength", save => { save.armies[0].strength = 0; }, /at least 1/],
    ["army status", save => { save.armies[0].status = "asleep"; }, /unknown status/],
    ["block", save => { save.blocks = [{ tile: 1, kind: "gold" }]; }, /blocks/],
    ["card", save => { save.items[0].def = "ace"; }, /unknown card: "ace"/],
    ["card zone", save => { save.items[0].zone = 4; }, /has no zone/],
    ["card in an unknown court", save => { save.items[0].zone = "court:p3"; }, /court of an unknown player/],
    ["character", save => { save.cards.nobody = { id: "nobody", def: "nobody", zone: "deck:character" }; }, /no character "nobody"/],
    ["hostage", save => { (Object.values(save.cards)[0] as any).hostageOf = "p3"; }, /hostage of an unknown player/],
    ["law deck", save => { save.laws = { deck: ["anarchy"], discard: [] }; }, /"anarchy" for the law deck/],
    ["tactics hand", save => { save.tactics = { deck: [], discard: [], hands: { p3: [] }, archeologists: [] }; }, /belong to an unknown player/],
    ["tactics card", save => { save.tactics = { deck: [], discard: [], hands: { p1: ["ace"] }, archeologists: [] }; }, /tactics cards of Anna/],
    ["setup step", save => { save.world.step = "lunch"; }, /unknown step/],
    ["same Kin twice", save => { save.world.kinPicks.p2 = save.world.kinPicks.p1; }, /same Kin/],
    ["river", save => { save.world.rivers = { "1,1": 0 }; }, /rivers/],
    ["phase of the turn", save => { save.play.phase = "nap"; }, /not "nap"/],
    ["turn", save => { save.play.turn = "p3"; }, /unknown player/],
    ["passes", save => { save.play.passes = -1; }, /passes/],
    ["Move in progress", save => { save.play.move = { player: "p1", army: "gone" }; }, /army of the Move/],
    ["battle in progress", save => { save.play.battle = { attacker: "p1", army: "gone", tile: 1 }; }, /battle in progress/],
    ["nobody has the turn", save => { save.play = null; }, /nobody has the turn/],
    ["finished without result", save => { save.phase = "results"; }, /needs a result/],
    ["history", save => { save.history = [{ text: "hi" }]; }, /Line 1 of the history/],
    ["long history", save => { save.history = Array(MAX_HISTORY + 1).fill({ text: "", round: 1, phase: "event" }); }, /at most/]
  ];
  assert.equal(errorOf(() => undefined), "loaded");
  for (const [name, change, expected] of cases) assert.match(errorOf(change), expected, name);
});

test("something that is no save at all is refused", () => {
  for (const data of [null, undefined, 4, "save", [], [upload()]]) assert.match((load(data) as { error: string }).error, /not a Kin save file/);
});

test("everybody with a seat has to be in the lobby", () => {
  assert.match((load(upload(), new Map([["p1", "Anna"]])) as { error: string }).error, /in the lobby/);
});

test("a save that passes the checks but cannot be played is refused", (context: TestContext) => {
  const log = context.mock.method(console, "error", () => undefined);
  assert.match(errorOf(save => { delete save.play.verdicts; }), /cannot go on from it/);
  assert.equal(log.mock.callCount(), 1);
});

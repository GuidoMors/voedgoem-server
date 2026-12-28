import assert from "node:assert/strict";
import { test } from "node:test";
import { createState, dispatch, deserialize, serialize } from "./engine";
import { kin } from "./index";
import { createRng, nextInt, rollDie, shuffle } from "./rng";
import { relicTapError, tappedRelics, untappedRelics } from "./relics";
import type { Action, KinState } from "./types";

const actor = (id: string, isHost = false) => ({ id, username: id, isHost, isAdmin: false });
const act = (type: string, id: string, isHost = false, extra: Record<string, unknown> = {}): Action =>
  ({ type, actor: actor(id, isHost), ...extra });

function lobby(count = 2): KinState {
  const state = createState(123);
  for (let index = 1; index <= count; index++) {
    assert.equal(dispatch(state, act("join", `p${index}`, index === 1)), null);
  }
  return state;
}

test("Kin module lifecycle: open spots, kick, connect and participants", () => {
  const state = lobby(10);
  assert.equal(kin.openSpots!(state, "p11").length, 0);
  assert.deepEqual(new Set(kin.participants(state)), new Set(["p1", "p2", "p3", "p4", "p5", "p6", "p7", "p8", "p9", "p10"]));

  assert.equal(kin.kick!(state, "missing"), false);
  assert.equal(kin.kick!(state, "p10"), true);
  assert.equal(state.players.p10, undefined);
  assert.equal(state.seats.includes("p10"), false);

  state.players.p1.connected = false;
  assert.equal(kin.connect!(state, "p1"), true);
  assert.equal(state.players.p1.connected, true);
  assert.equal(kin.connect!(state, "p1"), false);
  assert.equal(kin.disconnect(state, "p1"), false);
  assert.equal(state.players.p1.connected, true);
});

test("bot open spots only seat bots in the lobby and return to max capacity", () => {
  const state = lobby(2);
  assert.deepEqual(kin.openSpots!(state, "bot-1"), [{ type: "join" }]);
  assert.equal(dispatch(state, act("join", "bot-1")), null);
  assert.equal(state.seats.includes("bot-1"), true);
  assert.equal(state.players["bot-1"].connected, true);
  assert.equal(kin.openSpots!(state, "bot-1").length, 0);

  while (state.seats.length < 10) {
    const id = `bot-${state.seats.length + 1}`;
    assert.equal(dispatch(state, act("join", id)), null);
  }
  assert.equal(kin.openSpots!(state, "bot-new").length, 0);
  assert.equal(kin.openSpots!(createState(), "bot-1").length, 1);
});

test("Kin result persistence records real seated players once and excludes bots", () => {
  const state = lobby(2);
  dispatch(state, act("join", "bot-1"));
  dispatch(state, act("start", "p1", true));
  state.world!.kinPicks = { p1: "hammers", p2: "lumon", "bot-1": "ethereal" };
  state.round = 4;
  state.result = {
    winner: "p2",
    reason: "test",
    mode: "short",
    chapter: "new-dawn",
    round: 4,
    areas: { population: "p1", strength: "p2", treaties: null, mana: "p2", technologies: "p1", relics: null },
    points: { p1: 0, p2: 1, "bot-1": 1 }
  };
  state.phase = "results";

  const result = kin.takeResult!(state);
  assert.ok(result);
  assert.deepEqual(result.players.map(player => player.userId), ["p1", "p2"]);
  assert.equal(result.players.find(player => player.userId === "p1")?.role, "hammers");
  assert.equal(result.players.find(player => player.userId === "p2")?.won, true);
  assert.equal(result.players.find(player => player.userId === "p2")?.score, 1);
  assert.equal(result.players.find(player => player.userId === "p1")?.extra, 4);
  assert.equal(kin.takeResult!(state), null);
});

test("abort and unfinished games never produce results", () => {
  const state = lobby(2);
  assert.equal(kin.takeResult!(state), null);
  dispatch(state, act("start", "p1", true));
  assert.equal(kin.takeResult!(state), null);
  dispatch(state, act("abort", "p1", true));
  assert.equal(kin.takeResult!(state), null);
});

test("migration fills missing modern state fields safely", () => {
  const state = createState(17) as unknown as Record<string, unknown>;
  delete state.cards;
  delete state.buildings;
  delete state.armies;
  delete state.items;
  delete state.tiles;
  delete state.world;
  delete state.play;
  state.options = undefined;
  state.eventCount = undefined;
  state.log = [{ seq: 1, action: {} }, { seq: 2, action: {} }];
  kin.migrate!(state as never);
  const migrated = state as unknown as KinState;
  assert.deepEqual(migrated.cards, {});
  assert.deepEqual(migrated.buildings, []);
  assert.deepEqual(migrated.armies, []);
  assert.deepEqual(migrated.items, []);
  assert.deepEqual(migrated.tiles, []);
  assert.equal(migrated.world, null);
  assert.equal(migrated.play, null);
  assert.deepEqual(migrated.options, { mode: "short", chapter: "new-dawn", leader: null, testing: false });
  // Older games kept every action; now only their number is left.
  assert.equal(migrated.eventCount, 2);
  assert.equal("log" in migrated, false);
});

test("viewer snapshots keep private subterfuge, predictions and quantum choices hidden", () => {
  const state = lobby(2);
  dispatch(state, act("start", "p1", true));
  state.world!.step = "done";
  state.play = { phase: "discovery", turn: "p1", passes: 0, move: null, barter: null, verdicts: [] };
  state.subterfuge = { deck: [], discard: [], hands: { p1: ["retaliation"], p2: ["counterattack"] } };
  state.predictions = [{ player: "p1", target: "p2", action: "battle", character: "liangzhuge", round: 1 }];
  state.play.quantum = { player: "p1", kind: "subterfuge", options: ["reconnaissance", "bank-heist"], pick: 1, activator: "p1" };

  const p1 = kin.snapshot(state, "p1", new Set(["p1", "p2"])) as any;
  const p2 = kin.snapshot(state, "p2", new Set(["p1", "p2"])) as any;
  const spectator = kin.snapshot(state, "spectator", new Set(["p1", "p2"])) as any;

  assert.deepEqual(p1.world.subterfuge.mine, ["retaliation"]);
  assert.deepEqual(p1.world.play.predictions, [{ player: "p1", target: "p2", action: "battle", character: "liangzhuge", round: 1 }]);
  assert.deepEqual(p1.world.play.quantum.options, ["reconnaissance", "bank-heist"]);
  assert.deepEqual(p2.world.subterfuge.mine, ["counterattack"]);
  assert.equal(p2.world.play.predictions.length, 0);
  assert.equal(p2.world.play.quantum.player, "p1");
  assert.deepEqual(p2.world.play.quantum.options, []);
  assert.deepEqual(spectator.world.subterfuge.mine, []);
});

test("relic helpers clamp inconsistent tapped counts and report turn/blocking errors", () => {
  const state = lobby(1);
  dispatch(state, act("start", "p1", true));
  state.world!.step = "done";
  state.play = { phase: "control", turn: "p1", passes: 0, move: null, barter: null, verdicts: [] };
  state.players.p1.resources.relic = 2;
  state.players.p1.relicsTapped = 7;
  assert.equal(tappedRelics(state.players.p1), 2);
  assert.equal(untappedRelics(state.players.p1), 0);
  assert.equal(relicTapError(state, "p1"), "You have no untapped relics.");

  state.players.p1.relicsTapped = -3;
  assert.equal(tappedRelics(state.players.p1), 0);
  assert.equal(untappedRelics(state.players.p1), 2);
  assert.equal(relicTapError(state, "p1"), null);
});

test("RNG is stable after serialization and rejects zero/negative integer ranges consistently", () => {
  const original = createRng(123);
  const copy = JSON.parse(JSON.stringify(original));
  assert.deepEqual(shuffle(original, [1, 2, 3, 4]), shuffle(copy, [1, 2, 3, 4]));
  assert.equal(nextInt(createRng(1), 1), 0);
  assert.equal(rollDie(createRng(1), 6) >= 1, true);
  assert.equal(rollDie(createRng(1), 6) <= 6, true);
  assert.equal(nextInt(createRng(1), 0), 0);
  const negative = nextInt(createRng(1), -1);
  assert.equal(negative >= -1 && negative <= 0, true);
});

test("Kin serialization round trips complete hidden and chapter state", () => {
  const state = lobby(2);
  dispatch(state, act("start", "p1", true));
  state.world!.step = "done";
  state.play = { phase: "control", turn: "p2", passes: 0, move: null, barter: null, verdicts: [] };
  state.subterfuge = { deck: [], discard: [], hands: { p1: ["retaliation"] } };
  state.thralls = { p1: "ethereal" };
  state.predictions = [{ player: "p2", target: "p1", action: "battle", character: "liangzhuge", round: 2 }];
  const rebuilt = deserialize(serialize(state));
  assert.deepEqual(rebuilt, state);
  assert.deepEqual([...kin.participants(rebuilt)].sort(), ["p1", "p2"]);
});

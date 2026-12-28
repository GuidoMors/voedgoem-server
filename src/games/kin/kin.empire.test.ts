import assert from "node:assert/strict";
import { test } from "node:test";
import { kinBotMove } from "./bots";
import { population, production } from "./buildings";
import { addItem, dealBoardCards } from "./cards";
import { CITY_STATES, cleanupEmpire, empirePlacement, neutralSpots, surpressOptions, unifyOptions } from "./empire";
import { createState, deserialize, dispatch, serialize } from "./engine";
import { buildOptions } from "./expansion";
import { kin } from "./index";
import { researchTargets } from "./ark";
import { hasActionCard } from "./play";
import { relicTapError } from "./relics";
import { empireWinner } from "./victory";
import { createWorld, neighbors, TILE_COUNT, tileDistance } from "./world";
import type { Action, KinState } from "./types";

const act = (type: string, player = "p1", extra: Record<string, unknown> = {}): Action =>
  ({ type, actor: { id: player, username: player, isHost: player === "p1" }, ...extra });
const send = (state: KinState, type: string, player = "p1", extra: Record<string, unknown> = {}) =>
  assert.equal(dispatch(state, act(type, player, extra)), null);

// p2 won the last chapter and picks Empire. The natural order is p1, p2, p3.
function beforeEmpire(): KinState {
  const state = createState(42);
  state.phase = "playing";
  state.options.mode = "long";
  state.order = ["p3", "p1", "p2"];
  state.seats = [...state.order];
  for (const id of state.order) state.players[id] = { id, username: id, connected: true, resources: { gold: 10, stone: 10 } };
  state.world = createWorld();
  state.world.step = "done";
  state.world.kinPicks = { p1: "ethereal", p2: "hanshu", p3: "wanderers" };
  state.tiles = Array.from({ length: TILE_COUNT }, () => ({ col: 0, row: 0, terrain: "plains", tapped: false }));
  state.round = 2;
  state.play = { phase: "control", turn: "p1", passes: 0, move: null, barter: null, verdicts: [] };
  state.chapter = { current: "new-dawn", leader: null, history: [{ chapter: "new-dawn", winner: "p2", round: 2 }], points: { p2: 1 },
    pending: { player: "p2", choices: ["commonwealth", "kingdom", "empire", "exploration"] } };
  dealBoardCards(state);
  return state;
}

const begin = (state = beforeEmpire()) => {
  send(state, "chooseChapter", "p2", { chapter: "empire" });
  return state;
};

function finishPlacement(state: KinState) {
  for (let guard = 0; state.empire!.placing && guard < 20; guard++) {
    const placement = empirePlacement(state)!;
    send(state, "placeNeutralVillage", placement.player, { tile: placement.tiles[0] });
  }
  assert.equal(state.empire!.placing, false);
}

// A game in Control with one neutral village of the City States on tile 105, and no other pieces.
function game(owner = CITY_STATES): KinState {
  const state = begin();
  finishPlacement(state);
  state.buildings = [{ id: "b1", def: "neutral-village", kind: "tile", owner, tile: 105 }];
  state.armies = [{ id: "a1", owner, tile: 105, strength: 4 }];
  for (const player of Object.values(state.players)) player.resources.authority = 0;
  state.play!.phase = "control";
  state.play!.turn = "p1";
  state.play!.passes = 0;
  return state;
}
const control = (state: KinState, player = "p1") => ({ kind: "item", card: addItem(state, "activation-control", `court:${player}`, player).id });
// A Battle needs a character: Velzero, a general of power 1 without an effect on battles.
const general = (state: KinState) => {
  state.cards.velzero = { id: "velzero", def: "velzero", owner: "p1", zone: "court:p1", tapped: false };
  return { kind: "character", card: "velzero" };
};
const near = neighbors(105);

function endControl(state: KinState) {
  state.play!.phase = "control";
  state.play!.turn = "p1";
  state.play!.passes = 0;
  for (const id of ["p1", "p2", "p3"]) send(state, "pass", id);
}

test("every player places one neutral village in natural order and the Emperor places three", () => {
  const state = begin();
  assert.equal(state.empire!.emperor, "p2");
  const placers: string[] = [];
  while (state.empire!.placing) {
    const { player, tiles } = empirePlacement(state)!;
    assert.equal(state.play!.turn, player);
    placers.push(player);
    send(state, "placeNeutralVillage", player, { tile: tiles[0] });
  }
  assert.deepEqual(placers, ["p1", "p2", "p2", "p2", "p3"]);
  assert.equal(state.buildings.length, 5);
  for (const village of state.buildings) {
    assert.equal(village.def, "neutral-village");
    assert.equal(village.owner, CITY_STATES);
    assert.deepEqual(state.armies.filter(army => army.tile === village.tile).map(army => [army.owner, army.strength]), [[CITY_STATES, 4]]);
    for (const other of state.buildings) if (other !== village) assert.ok(tileDistance(other.tile, village.tile) >= 3);
  }
  assert.equal(state.round, 3);
  assert.deepEqual(Object.values(state.players).map(player => player.resources.authority), [0, 0, 0]);
  for (const player of state.order) for (const def of ["unify", "surpress"]) assert.ok(hasActionCard(state, player, def));
});

test("neutral villages need plains or snow, 3 tiles from tile buildings, without an army or ruins", () => {
  const state = beforeEmpire();
  state.tiles[0].terrain = "forest";
  state.tiles[1].terrain = "snow";
  state.blocks = [{ tile: 2, kind: "ruins" }];
  state.armies = [{ id: "a1", owner: "p1", tile: 3, strength: 1 }];
  state.buildings = [{ id: "b1", def: "village", kind: "tile", owner: "p1", tile: 105 }];
  begin(state);
  const before = serialize(state);
  for (const tile of [0, 2, 3, 105, near[0], -1, TILE_COUNT, "1", null]) {
    assert.match(dispatch(state, act("placeNeutralVillage", "p1", { tile })) ?? "", /Choose/);
  }
  assert.match(dispatch(state, act("placeNeutralVillage", "p2", { tile: 1 })) ?? "", /turn/);
  assert.equal(serialize(state), before);
  send(state, "placeNeutralVillage", "p1", { tile: 1 });
});

test("ordinary actions wait for the placement, and bots complete it", () => {
  const state = begin();
  for (const type of ["pass", "forcePass", "activateEvent", "tapRelics", "research"]) assert.match(dispatch(state, act(type)) ?? "", /placing/);
  assert.match(relicTapError(state, "p1") ?? "", /chapter decision/);
  assert.equal(empireWinner(state), null);
  const restored = deserialize(serialize(state));
  while (restored.empire!.placing) {
    const player = empirePlacement(restored)!.player;
    const move = kinBotMove(restored, player, { forcePass: false })!;
    send(restored, String(move.type), player, move);
  }
  assert.equal(restored.empire!.placed, 5);
});

test("without a free tile the Emperor turns a village or city of another player into a clean neutral village", () => {
  const state = beforeEmpire();
  for (const tile of state.tiles) tile.terrain = "forest";
  state.buildings = [
    { id: "b1", def: "city", kind: "tile", owner: "p1", tile: 105 },
    { id: "b2", def: "barracks", kind: "slice", owner: "p1", tile: 105, side: 0 },
    { id: "b3", def: "village", kind: "tile", owner: "p2", tile: 20 }
  ];
  state.armies = [{ id: "a1", owner: "p1", tile: 105, strength: 3 }, { id: "a2", owner: "p1", tile: 30, strength: 2 }];
  begin(state);
  assert.deepEqual(empirePlacement(state), { player: "p2", takeover: true, tiles: [105] });
  assert.equal(state.play!.turn, "p2");
  assert.match(dispatch(state, act("placeNeutralVillage", "p2", { tile: 20 })) ?? "", /another player/);
  send(state, "placeNeutralVillage", "p2", { tile: 105 });
  assert.deepEqual(state.buildings.map(building => [building.def, building.owner]), [["village", "p2"], ["neutral-village", CITY_STATES]]);
  assert.deepEqual(state.armies.map(army => [army.owner, army.tile, army.strength]), [["p1", 30, 2], [CITY_STATES, 105, 4]]);
  // Nothing is left to take over, so the chapter goes on with one neutral village.
  assert.equal(state.empire!.placing, false);
  assert.equal(state.empire!.placed, 1);
});

test("placement stops at once when there is nowhere to go", () => {
  const state = beforeEmpire();
  for (const tile of state.tiles) tile.terrain = "forest";
  begin(state);
  assert.equal(state.empire!.placing, false);
  assert.equal(neutralSpots(state).length, 0);
  assert.notEqual(state.play!.phase, "control");
});

test("neutral villages and cities give population and authority to the player who owns them", () => {
  const state = game("p1");
  assert.equal(population(state, "p1"), 1);
  assert.deepEqual(production(state, "p1"), { authority: 1 });
  state.buildings[0].def = "neutral-city";
  assert.equal(population(state, "p1"), 2);
  assert.deepEqual(production(state, "p1"), { authority: 2 });
});

test("Unify needs more than double the strength next to it, and takes the building and its army", () => {
  const state = game();
  state.armies.push({ id: "a2", owner: "p1", tile: near[0], strength: 5 }, { id: "a3", owner: "p1", tile: near[1], strength: 3 }, { id: "a4", owner: "p2", tile: near[2], strength: 8 });
  assert.deepEqual(unifyOptions(state, "p1"), []);
  const source = control(state);
  assert.match(dispatch(state, act("unify", "p1", { ...source, building: "b1" })) ?? "", /more than double/);
  state.armies[1].strength = 6;
  assert.deepEqual(unifyOptions(state, "p1"), ["b1"]);
  send(state, "unify", "p1", { ...source, building: "b1" });
  assert.equal(state.buildings[0].owner, "p1");
  assert.equal(state.armies[0].owner, "p1");
  assert.equal(state.armies[0].strength, 4);
  assert.ok(state.items.find(item => item.id === source.card)!.tapped);
  assert.equal(state.play!.turn, "p2");
});

test("Unify also takes a neutral village from another player, and needs an army when nobody defends it", () => {
  const state = game("p2");
  state.armies = [];
  assert.deepEqual(unifyOptions(state, "p1"), []);
  state.armies = [{ id: "a1", owner: "p2", tile: 105, strength: 1 }, { id: "a2", owner: "p1", tile: near[0], strength: 3 }];
  send(state, "unify", "p1", { ...control(state), building: "b1" });
  assert.deepEqual([state.buildings[0].owner, state.armies[0].owner], ["p1", "p1"]);
  assert.deepEqual(unifyOptions(state, "p1"), []);
});

test("Surpress costs 1 authority, any archetype pays, and the normal maximum strength holds", () => {
  const state = game();
  state.buildings.push({ id: "b2", def: "village", kind: "tile", owner: "p1", tile: 20 }, { id: "b3", def: "barracks", kind: "slice", owner: "p1", tile: 20, side: 0 });
  state.armies.push({ id: "a2", owner: "p1", tile: 20, strength: 2 });
  const card = addItem(state, "activation-discovery", "court:p1", "p1").id;
  assert.deepEqual(surpressOptions(state, "p1"), []);
  assert.match(dispatch(state, act("surpress", "p1", { kind: "item", card, army: "a2" })) ?? "", /1 authority/);
  state.players.p1.resources.authority = 2;
  assert.deepEqual(surpressOptions(state, "p1"), ["a2"]);
  send(state, "surpress", "p1", { kind: "item", card, army: "a2" });
  assert.equal(state.armies[1].strength, 3);
  assert.equal(state.players.p1.resources.authority, 1);
  assert.ok(state.items.find(item => item.id === card)!.tapped);
  assert.deepEqual(surpressOptions(state, "p1"), []);
});

test("a neutral city is built by anybody on a neutral village they own, and nothing fits inside", () => {
  const state = game("p1");
  state.play!.phase = "expansion";
  const cards = Array.from({ length: 4 }, () => addItem(state, "activation-expansion", "court:p1", "p1").id);
  state.buildings.push({ id: "b2", def: "village", kind: "tile", owner: "p1", tile: 20 });
  const options = buildOptions(state, "p1");
  assert.deepEqual(options.find(option => option.def === "neutral-city")!.places, [{ tile: 105, power: 4 }]);
  assert.deepEqual(options.find(option => option.def === "city")!.places.map(place => place.tile), [20]);
  assert.ok(options.filter(option => option.def !== "road" && option.def !== "city" && option.def !== "neutral-city").every(option => option.places.every(place => place.side === undefined || place.tile !== 105)));
  assert.equal(buildOptions(state, "p2").some(option => option.def === "neutral-city"), false);
  send(state, "build", "p1", { kind: "item", card: cards[0], extra: cards.slice(1).map(id => ({ kind: "item", id })), def: "neutral-city", place: { tile: 105 } });
  assert.equal(state.buildings[0].def, "neutral-city");
  assert.deepEqual([state.players.p1.resources.gold, state.players.p1.resources.stone], [8, 8]);
});

test("the City States defend by themselves with a strategic die for each strength, and take no hostages", () => {
  const state = game();
  state.armies.push({ id: "a2", owner: "p1", tile: near[0], strength: 3 });
  send(state, "battle", "p1", { ...general(state), army: "a2", tile: 105, dice: { strategic: 4 } });
  assert.equal(state.play!.battle, null);
  const report = state.play!.report!;
  assert.equal(report.defender.player, CITY_STATES);
  assert.equal(report.defender.dice.length, 6);
  assert.ok(report.defender.dice.every(die => die.kind === "strategic"));
  assert.deepEqual(report.hostages, []);
  assert.equal(state.play!.turn, "p2");
});

test("destroying a neutral village in a Battle gives 3 authority, whoever owns it; other buildings give none", () => {
  for (const [owner, def, gained] of [[CITY_STATES, "neutral-village", 3], ["p2", "neutral-city", 3], ["p2", "village", 0]] as const) {
    const state = game(owner);
    state.buildings[0].def = def;
    state.armies = [{ id: "a2", owner: "p1", tile: near[0], strength: 3 }];
    // Without a garrison and an army the building falls at once.
    state.sabotaged = ["b1"];
    send(state, "battle", "p1", { ...general(state), army: "a2", tile: 105, dice: { strategic: 4 } });
    assert.equal(state.play!.report!.destroyed, def);
    assert.equal(state.players.p1.resources.authority, gained);
  }
});

test("a rolled Battle that destroys a neutral village gives the authority once", () => {
  for (let seed = 1; seed < 400; seed++) {
    const state = game();
    state.rng = createState(seed).rng;
    state.armies = [{ id: "a2", owner: "p1", tile: near[0], strength: 8 }];
    send(state, "battle", "p1", { ...general(state), army: "a2", tile: 105, dice: { strategic: 9 } });
    const destroyed = state.play!.report!.destroyed !== null;
    assert.equal(state.players.p1.resources.authority, destroyed ? 3 : 0);
    if (destroyed) return;
  }
  assert.fail("No seed destroyed the village.");
});

test("tactics and abilities name the City States, and they are never asked for permission", () => {
  const state = game();
  state.tactics = { deck: [], discard: [], hands: { p1: ["blackmail"] }, shuffled: { tactics: true, secret: true }, archeologists: [] };
  state.armies[0].strength = 1;
  const snapshot = kin.snapshot(state, "p1", new Set(state.order)) as { world: { play: { tacticOptions: { targets: { label: string }[] }[] } } };
  assert.match(snapshot.world.play.tacticOptions[0].targets[0].label, /City States/);
  send(state, "playTactic", "p1", { card: "blackmail", target: "a1" });
  assert.equal(state.armies.length, 0);
  state.buildings.push({ id: "b2", def: "the-ark", kind: "center", owner: "p1", tile: near[0] });
  assert.deepEqual(researchTargets(state, "p1"), []);
});

test("authority cannot be bartered", () => {
  const state = game();
  state.play!.phase = "discovery";
  state.players.p1.resources.authority = 5;
  const card = addItem(state, "activation-discovery", "court:p1", "p1").id;
  assert.notEqual(dispatch(state, act("barter", "p1", { kind: "item", card, to: "p2", give: { resources: { authority: 1 } }, take: {}, mint: [] })), null);
});

test("the most authority wins at the end of Control once the City States own nothing", () => {
  const state = game();
  state.players.p1.resources.authority = 4;
  state.players.p3.resources.authority = 3;
  endControl(state);
  assert.equal(state.chapter!.pending, null);
  state.buildings[0].owner = "p3";
  state.players.p1.resources.authority = 9;
  endControl(state);
  assert.equal(state.chapter!.pending!.player, "p1");
  assert.equal(state.chapter!.collapse, "p2");
});

test("ties go to the Emperor or their ultimate lord, and authority of vassals counts for their lord", () => {
  const state = game("p1");
  state.players.p1.resources.authority = 4;
  state.players.p3.resources.authority = 4;
  assert.equal(empireWinner(state), "p2");
  const vassal = addItem(state, "vassal-treaty", "court:p3", "p3", "p2");
  assert.equal(empireWinner(state), "p3");
  vassal.giver = "p1";
  assert.equal(empireWinner(state), "p3");
  vassal.owner = "p1";
  vassal.zone = "court:p1";
  vassal.giver = "p3";
  assert.equal(empireWinner(state), "p1");
});

test("cleanup removes the neutral buildings, the City States, authority and cards, but not armies that were taken over", () => {
  const state = game("p1");
  state.buildings.push({ id: "b2", def: "neutral-city", kind: "tile", owner: CITY_STATES, tile: 20 }, { id: "b3", def: "village", kind: "tile", owner: "p1", tile: 30 });
  state.armies.push({ id: "a2", owner: CITY_STATES, tile: 20, strength: 4 });
  cleanupEmpire(state);
  assert.deepEqual(state.buildings.map(building => building.id), ["b3"]);
  assert.deepEqual(state.armies, [{ id: "a1", owner: "p1", tile: 105, strength: 4 }]);
  assert.equal(state.blocks?.length ?? 0, 0);
  assert.equal(state.empire, undefined);
  for (const player of Object.values(state.players)) assert.equal("authority" in player.resources, false);
  for (const def of ["unify", "surpress", "demagogue", "neutral-city"]) assert.equal(state.items.some(item => item.def === def), false);
});

test("snapshots show the placement, the options and the authority with vassals", () => {
  type Snapshot = { world: { empire: Record<string, unknown>; play: { options: Record<string, unknown> | null } } };
  const state = begin();
  const placing = kin.snapshot(state, "p3", new Set(state.order)) as Snapshot;
  assert.equal(placing.world.empire.player, "p1");
  assert.equal(placing.world.empire.target, 5);
  assert.equal(placing.world.empire.takeover, false);
  assert.equal(placing.world.play.options, null);
  const play = game();
  play.players.p1.resources.authority = 2;
  addItem(play, "activation-discovery", "court:p1", "p1");
  const snapshot = kin.snapshot(play, "p1", new Set(play.order)) as Snapshot;
  assert.deepEqual(snapshot.world.empire.authority, { p1: 2, p2: 0, p3: 0 });
  assert.deepEqual(snapshot.world.empire.cityStates, { id: CITY_STATES, name: "the City States", buildings: 1 });
  assert.deepEqual(snapshot.world.play.options!.unify, []);
  assert.equal((snapshot.world.play.options!.surpressSources as unknown[]).length, 1);
});

test("aborting during the placement removes the chapter", () => {
  const state = begin();
  send(state, "abort");
  assert.equal(state.empire, undefined);
  assert.equal(state.phase, "lobby");
});

test("choosing the next chapter clears Empire away", () => {
  const state = game();
  state.options.mode = "long";
  state.buildings.push({ id: "b2", def: "village", kind: "tile", owner: "p1", tile: 30 });
  state.armies.push({ id: "a2", owner: "p1", tile: 30, strength: 1 });
  state.buildings[0].owner = "p3";
  state.players.p1.resources.authority = 9;
  endControl(state);
  const pending = state.chapter!.pending!;
  send(state, "chooseChapter", pending.player, { chapter: "exploration" });
  assert.equal(state.empire, undefined);
  assert.equal(state.buildings.some(building => building.def.startsWith("neutral-")), false);
  assert.equal(state.armies.some(army => army.owner === CITY_STATES), false);
  assert.ok(state.buildings.some(building => building.id === "b2"));
  for (const player of Object.values(state.players)) assert.equal("authority" in player.resources, false);
  for (const def of ["unify", "surpress", "demagogue", "neutral-city"]) assert.equal(state.items.some(item => item.def === def), false);
});

test("Surpress ends the turn", () => {
  const state = game();
  state.buildings.push({ id: "b2", def: "village", kind: "tile", owner: "p1", tile: 20 }, { id: "b3", def: "barracks", kind: "slice", owner: "p1", tile: 20, side: 0 });
  state.armies.push({ id: "a2", owner: "p1", tile: 20, strength: 1 });
  state.players.p1.resources.authority = 1;
  send(state, "surpress", "p1", { ...control(state), army: "a2" });
  assert.equal(state.play!.turn, "p2");
});

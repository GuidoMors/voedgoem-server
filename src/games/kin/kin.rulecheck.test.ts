import assert from "node:assert/strict";
import { test } from "node:test";
import { battleTargets } from "./battle";
import { grogOptions, trampleTargets } from "./beastmen";
import { addItem, dealBoardCards } from "./cards";
import { eventOptions } from "./events";
import { createState, dispatch } from "./engine";
import { hammersSeasons } from "./hammers";
import { kin } from "./index";
import { huntTiles } from "./lumon";
import { characterPower } from "./neutrals";
import { beginChapterPlay, legalSteps, movableArmies, stepCost } from "./play";
import { addArmy, addBuilding } from "./setup";
import { continueBarterPlays, subterfugeBoard } from "./tactics";
import { makePublic } from "./tech";
import { holdsTreaty } from "./treaties";
import type { Action, KinState } from "./types";
import { ROWS, TILE_COUNT, createWorld, neighbors, sideNeighbor, tileCol, tileIndex, tileRow } from "./world";

// Abilities and faction effects that meet each other, the browser, or a rule of another page of the rulebook.

const act = (type: string, id: string, extra: Record<string, unknown> = {}): Action => ({ type, actor: { id, username: id, isHost: id === "p1" }, ...extra });
const HOME = tileIndex(6, 10);
const NEXT = sideNeighbor(HOME, 0)!;
const BEYOND = sideNeighbor(NEXT, 0)!;

// A game in play on an empty world of one terrain, with nothing in the courts. p1 is to move.
function blank(terrain = "plains", phase = "discovery"): KinState {
  const state = createState(1);
  for (const id of ["p1", "p2"]) {
    state.players[id] = { id, username: id, connected: true, resources: {} };
    state.seats.push(id);
    state.order.push(id);
  }
  state.world = createWorld();
  state.world.step = "done";
  state.world.kinPicks = { p1: "hanshu", p2: "deepones" };
  state.phase = "playing";
  state.round = 1;
  state.tiles = Array.from({ length: TILE_COUNT }, (_, index) => ({ col: tileCol(index), row: tileRow(index), terrain: terrain as never, tapped: false }));
  state.play = { phase: phase as never, turn: "p1", passes: 0, move: null, barter: null, verdicts: [] };
  return state;
}
const own = (state: KinState, id: string, player = "p1") => { state.cards[id] = { id, def: id, owner: player, zone: `court:${player}`, tapped: false }; };
const card = (state: KinState, def: string, player = "p1", giver?: string) => addItem(state, def, `court:${player}`, player, giver);
const view = (state: KinState, id: string) => kin.snapshot(state, id, new Set(["p1", "p2"])) as any;

function field(attacker: string, defender?: string): KinState {
  const state = blank("plains", "control");
  addItem(state, "battle", "board:phase");
  addArmy(state, "p1", HOME, 3);
  addArmy(state, "p2", NEXT, 3);
  own(state, attacker);
  if (defender) own(state, defender, "p2");
  return state;
}

test("Horus: the browser gets the power of his gold for an attack, and that number of dice is accepted", () => {
  const state = field("horus");
  state.players.p1.resources.gold = 3;
  const options = view(state, "p1").world.play.options;
  const horus = options.battleSources.find((source: { id: string }) => source.id === "horus");
  assert.equal(horus.power, 3);
  assert.equal(options.sources.find((source: { id: string }) => source.id === "horus").power, 0, "his gold only counts for an attack");
  assert.equal(dispatch(state, act("battle", "p1", { kind: "character", card: "horus", army: state.armies[0].id, tile: NEXT, dice: { strategic: horus.power + 3 } })), null);
});

test("Raheskah attacks: the browser shows the defending generals with power 0, and those dice are accepted", () => {
  const state = field("raheskah", "hazir");
  assert.equal(dispatch(state, act("battle", "p1", { kind: "character", card: "raheskah", army: state.armies[0].id, tile: NEXT, dice: { strategic: 4 } })), null);
  const battle = view(state, "p2").world.play.battle;
  const hazir = battle.generals.find((source: { id: string }) => source.id === "hazir");
  assert.equal(hazir.power, 0);
  assert.equal(dispatch(state, act("battleRespond", "p2", { general: "hazir", dice: { strategic: hazir.power + battle.base.army + battle.base.garrison } })), null);
});

test("Grog does not march an army onto a building of another player", () => {
  const state = blank("desert", "expansion");
  addArmy(state, "p1", HOME, 1);
  addBuilding(state, { def: "fort", owner: "p2", kind: "center", tile: NEXT });
  const tiles = grogOptions(state, "p1").march[0].tiles;
  assert.ok(!tiles.includes(NEXT));
  assert.equal(tiles.length, 5);
});

test("a power that Birchawe borrowed does not change the power of its owner in the next round", () => {
  const state = blank("plains", "control");
  own(state, "ostraria");
  own(state, "birchawe", "p2");
  card(state, "access-treaty", "p1", "p2");
  hammersSeasons(state);
  assert.equal(characterPower(state, "p1", "ostraria", 0), 1);
  state.borrowed = { birchawe: "ostraria" };
  beginChapterPlay(state);
  assert.equal(characterPower(state, "p1", "ostraria", 0), 1);
});

test("Birchawe counts what his own player has at the moment of borrowing", () => {
  const borrow = (ability: string, mine: number, theirs: number) => {
    const state = blank("plains", "expansion");
    own(state, "birchawe");
    own(state, ability, "p2");
    state.players.p1.resources.mana = 2;
    for (const [player, count, tile] of [["p1", mine, HOME], ["p2", theirs, BEYOND]] as const) for (let side = 0; side < count; side++) addBuilding(state, { def: "brewery", owner: player, kind: "slice", tile, side });
    hammersSeasons(state);
    assert.equal(dispatch(state, act("ability", "p1", { character: "birchawe", target: ability })), null);
    const power = characterPower(state, "p1", "birchawe", 3);
    state.buildings = [];
    assert.equal(characterPower(state, "p1", "birchawe", 3), power, "what changes later does not count");
    beginChapterPlay(state);
    assert.equal(characterPower(state, "p1", "birchawe", 3), 3, "his own power is back in the next round");
    return power;
  };
  assert.equal(borrow("gottrek", 0, 5), 0);
  assert.equal(borrow("gottrek", 5, 0), 5);
  assert.equal(borrow("khaz", 3, 0), 4);
  assert.equal(borrow("khaz", 0, 3), 3);
});

test("Bulu stays when only a building was hit, and is Disloyal when an army was", () => {
  const left = { army: 0, building: 0 };
  for (const target of ["army", "building"] as const) for (let seed = 1; seed <= 60; seed++) {
    const state = blank("plains", "control");
    state.rng = createState(seed).rng;
    addItem(state, "battle", "board:phase");
    addArmy(state, "p1", HOME, 3);
    if (target === "army") addArmy(state, "p2", NEXT, 3);
    else addBuilding(state, { def: "village", owner: "p2", kind: "tile", tile: NEXT });
    own(state, "thorngast");
    own(state, "bulu", "p2");
    const power = view(state, "p1").world.play.options.battleSources[0].power;
    assert.equal(dispatch(state, act("battle", "p1", { kind: "character", card: "thorngast", army: state.armies[0].id, tile: NEXT, dice: { strategic: power + 3 } })), null);
    const { generals, base } = view(state, "p2").world.play.battle;
    assert.equal(dispatch(state, act("battleRespond", "p2", { general: "bulu", dice: { strategic: generals[0].power + base.army + base.garrison } })), null);
    if (state.cards.bulu.owner === "p1") left[target]++;
  }
  assert.ok(left.army > 0);
  assert.equal(left.building, 0);
});

test("Snow Strider only connects the top and bottom of the board for a Move, not for a Battle or an ability", () => {
  const state = blank("snow", "control");
  card(state, "snow-strider");
  const top = addArmy(state, "p1", tileIndex(0, 5), 3);
  addArmy(state, "p2", tileIndex(ROWS - 1, 5), 1);
  assert.deepEqual(battleTargets(state, top), []);
  assert.deepEqual(trampleTargets(state, "p1"), []);
});

test("Harbor Construction unlocks Embark, and Lapsed Treaties is there from the start", () => {
  const state = blank();
  dealBoardCards(state);
  assert.ok(state.items.some(item => item.def === "lapsed-treaties" && item.zone === "board:phase"));
  state.play!.phase = "event";
  assert.ok(!eventOptions(state, "p1").includes("lapsed-treaties"), "nothing can lapse yet");
  card(state, "trade-treaty", "p1", "p2");
  assert.ok(eventOptions(state, "p1").includes("lapsed-treaties"));
  state.play!.phase = "discovery";
  own(state, "saga");
  state.players.p1.resources.gear = 2;
  const tech = state.items.find(item => item.def === "harbor-construction")!;
  const embark = () => state.items.filter(item => item.def === "embark").map(item => item.zone);
  assert.deepEqual(embark(), []);
  assert.equal(dispatch(state, act("research", "p1", { kind: "character", card: "saga", tech: tech.id })), null);
  assert.deepEqual(embark(), ["court:p1"]);
  makePublic(state, tech);
  assert.deepEqual(embark(), ["board:phase"]);
});

test("a game from before those cards gets them once", () => {
  const cards = (state: KinState) => state.items.filter(item => ["embark", "lapsed-treaties"].includes(item.def)).map(item => [item.def, item.zone, item.owner]);
  for (const zone of ["board:research", "court:p1", "board:public"]) {
    const state = blank();
    addItem(state, "seasons-change", "board:phase");
    addItem(state, "harbor-construction", zone, zone === "court:p1" ? "p1" : null);
    kin.migrate!(state);
    kin.migrate!(state);
    assert.deepEqual(cards(state), [["lapsed-treaties", "board:phase", null], ...(zone === "court:p1" ? [["embark", "court:p1", "p1"]] : zone === "board:public" ? [["embark", "board:phase", null]] : [])]);
  }
  const lobby = createState(1);
  kin.migrate!(lobby);
  assert.deepEqual(lobby.items, []);
});

test("an embarked army passes another embarked army of its player", () => {
  const state = blank("ocean");
  const army = addArmy(state, "p1", HOME, 1);
  const other = addArmy(state, "p1", NEXT, 1);
  army.embarked = other.embarked = true;
  assert.ok(legalSteps(state, army, 2).some(step => step.tile === NEXT));
  assert.ok(!legalSteps(state, army, 1).some(step => step.tile === NEXT), "not when it would have to stop there");
});

test("a center building of yours, and a building you have access to, cost 1 speed on any land", () => {
  const state = blank("mountain");
  assert.equal(stepCost(state, "p1", HOME, NEXT), 6);
  const castle = addBuilding(state, { def: "daimyo-castle", owner: "p1", kind: "center", tile: NEXT });
  assert.equal(stepCost(state, "p1", HOME, NEXT), 2);
  castle.owner = "p2";
  assert.equal(stepCost(state, "p1", HOME, NEXT), null);
  card(state, "access-treaty", "p1", "p2");
  assert.equal(stepCost(state, "p1", HOME, NEXT), 2);
});

test("an ability that puts an embarked army on land ends its embarked status", () => {
  const state = blank("plains", "control");
  state.tiles[HOME].terrain = "ocean";
  const army = addArmy(state, "p1", HOME, 1);
  army.embarked = true;
  addBuilding(state, { def: "village", owner: "p2", kind: "tile", tile: NEXT });
  own(state, "sneachy");
  assert.equal(dispatch(state, act("ability", "p1", { character: "sneachy", army: army.id, over: NEXT, tile: BEYOND })), null);
  assert.equal(army.tile, BEYOND);
  assert.ok(!army.embarked);
});

test("Feigned Allegiance never gives a second Faction Treaty of the same player", () => {
  const state = blank();
  card(state, "faction-treaty", "p2", "p1");
  subterfugeBoard(state).hands = { p1: ["feigned-allegiance"], p2: ["retaliation"] };
  state.play!.barterPlays = [{ by: "p1", other: "p2", card: "feigned-allegiance" }];
  continueBarterPlays(state);
  assert.equal(dispatch(state, act("reactionRespond", "p2", { choices: ["play"] })), null);
  assert.equal(state.items.filter(item => item.def === "faction-treaty" && item.owner === "p2" && item.giver === "p1").length, 1);
  assert.ok(!holdsTreaty(state, "p1", "p2", "faction"));
});

test("Chosen Thrall can be used again when the chosen character is no longer with another player", () => {
  const state = blank("plains", "event");
  state.play!.turn = "p2";
  addItem(state, "chosen-thrall", "board:phase");
  own(state, "hazir");
  own(state, "goros");
  state.thralls = { p2: "hazir" };
  assert.ok(!eventOptions(state, "p2").includes("chosen-thrall"));
  own(state, "hazir", "p2");
  assert.ok(eventOptions(state, "p2").includes("chosen-thrall"));
  Object.assign(state.cards.hazir, { owner: null, zone: "deck:character" });
  assert.ok(eventOptions(state, "p2").includes("chosen-thrall"));
});

test("Taahira does not hunt onto a building where a Move could not end either", () => {
  const state = blank("plains", "control");
  const army = addArmy(state, "p1", HOME, 1);
  addBuilding(state, { def: "village", owner: "p2", kind: "tile", tile: NEXT });
  card(state, "access-treaty", "p1", "p2");
  assert.ok(!huntTiles(state, "p1", army).includes(NEXT));
});

test("Tradespeople gain 1 gold for a Trade Treaty that Lumon forces on them", () => {
  const state = blank();
  own(state, "lumon");
  for (const def of ["virtue", "trade-diplomacy"]) card(state, def);
  card(state, "tradespeople", "p2");
  for (const type of ["access", "peace", "faction", "vassal"]) card(state, `${type}-treaty`, "p2", "p1");
  addBuilding(state, { def: "village", owner: "p1", kind: "tile", tile: HOME });
  addBuilding(state, { def: "village", owner: "p2", kind: "tile", tile: NEXT });
  state.players.p1.resources.mana = 4;
  assert.equal(dispatch(state, act("ability", "p1", { character: "lumon", player: "p2", treaty: "trade" })), null);
  assert.equal(state.players.p2.resources.gold, 1);
});

test("Bull of Akantash also gains strength when the attacked building falls without dice", () => {
  const state = blank("plains", "control");
  addItem(state, "battle", "board:phase");
  own(state, "bull-of-akantash");
  const army = addArmy(state, "p1", HOME, 1);
  const village = addBuilding(state, { def: "village", owner: "p2", kind: "tile", tile: NEXT });
  state.sabotaged = [village.id];
  assert.equal(dispatch(state, act("battle", "p1", { kind: "character", card: "bull-of-akantash", army: army.id, tile: NEXT, dice: { strategic: 4 } })), null);
  assert.ok(!state.buildings.includes(village));
  assert.equal(army.strength, 2);
});

test("Loong's Long Reach counts when the armies that can move are listed", () => {
  const state = blank("mountain");
  own(state, "loong");
  addArmy(state, "p1", HOME, 1);
  assert.equal(movableArmies(state, "p1").length, 0);
  state.players.p1.resources.influence = 1;
  assert.equal(movableArmies(state, "p1").length, 1);
  assert.equal(neighbors(HOME).length, 6);
});

test("An Access Treaty lets you pass a Fort and a Wall with a road, but not stop on the Fort", () => {
  const state = blank();
  addBuilding(state, { def: "fort", owner: "p2", kind: "center", tile: NEXT });
  addBuilding(state, { def: "wall", owner: "p2", kind: "edge", tile: HOME, side: 0 });
  const army = addArmy(state, "p1", HOME);
  addBuilding(state, { def: "road", owner: null, kind: "cross", tile: HOME, to: NEXT });
  assert.equal(stepCost(state, "p1", HOME, NEXT), null);
  card(state, "access-treaty", "p1", "p2");
  assert.equal(stepCost(state, "p1", HOME, NEXT), 1);
  assert.ok(legalSteps(state, army, 3).some(step => step.tile === NEXT));
  assert.equal(legalSteps(state, army, 1).some(step => step.tile === NEXT), false, "the Move cannot end there");
  state.buildings = state.buildings.filter(building => building.def !== "road");
  assert.equal(stepCost(state, "p1", HOME, NEXT), null, "a Wall without a road stops everybody");
});

test("A tile building is not the terrain below it: no plains to plains, but a road still halves the cost", () => {
  for (const [terrain, effect] of [["plains", "plaintsriders"], ["forest", "rootwalkers"], ["snow", "snow-strider"]]) {
    const state = blank(terrain);
    card(state, effect);
    assert.equal(stepCost(state, "p1", HOME, NEXT), 1);
    addBuilding(state, { def: "village", owner: "p1", kind: "tile", tile: NEXT });
    assert.equal(stepCost(state, "p1", HOME, NEXT), 2, `${terrain} into the village`);
    assert.equal(stepCost(state, "p1", NEXT, BEYOND), 2, `${terrain} out of the village`);
    addBuilding(state, { def: "road", owner: null, kind: "cross", tile: HOME, to: NEXT });
    assert.equal(stepCost(state, "p1", HOME, NEXT), 1);
  }
  const fort = blank();
  card(fort, "plaintsriders");
  addBuilding(fort, { def: "fort", owner: "p1", kind: "center", tile: NEXT });
  assert.equal(stepCost(fort, "p1", HOME, NEXT), 1, "a center building leaves the tile plains");
});

test("Sneachy leaps with an exhausted army, which cannot Move", () => {
  const state = blank("plains", "control");
  own(state, "sneachy");
  addBuilding(state, { def: "village", owner: "p2", kind: "tile", tile: NEXT });
  const army = addArmy(state, "p1", HOME);
  army.status = "exhausted";
  assert.deepEqual(legalSteps(state, army, 9), []);
  assert.equal(dispatch(state, act("ability", "p1", { character: "sneachy", army: army.id, over: NEXT, tile: BEYOND })), null);
  assert.equal(army.tile, BEYOND);
  assert.equal(army.status, "exhausted");
});

test("The browser gets the current power of every claimed character", () => {
  const state = blank();
  for (const id of ["ostraria", "horus", "steen"]) own(state, id);
  state.charPower = { ostraria: 4 };
  state.players.p1.resources.gold = 5;
  const powers = view(state, "p2").world.charPowers;
  assert.equal(powers.ostraria, 4);
  assert.equal(powers.horus, 0, "his gold only counts for an attack");
  assert.equal(typeof powers.steen, "number");
});

test("Influential: the browser is told that 1 influence can replace the 5 power of Revoke", () => {
  const state = blank("plains", "expansion");
  assert.equal(view(state, "p1").world.play.options.revokeInfluence, false);
  card(state, "influential");
  assert.equal(view(state, "p1").world.play.options.revokeInfluence, false);
  state.players.p1.resources.influence = 1;
  assert.equal(view(state, "p1").world.play.options.revokeInfluence, true);
});

test("the armies that can move are listed for each power, so a weak card does not offer an army it cannot move", () => {
  const state = blank("mountain");
  own(state, "loong");
  own(state, "bull-of-akantash");
  state.players.p1.resources.influence = 1;
  const army = addArmy(state, "p1", HOME, 1);
  const { sources, armiesByPower } = view(state, "p1").world.play.options;
  assert.ok(sources.some((source: { power: number }) => source.power < 3));
  for (const { power } of sources) assert.deepEqual(armiesByPower[power], power < 3 ? [] : [army.id]);
  assert.deepEqual(armiesByPower[6], [army.id]);
});

import assert from "node:assert/strict";
import { test } from "node:test";
import { createState, dispatch, tilePlacer } from "./engine";
import { characterById, eligibleCharacters, characterPicker, characterRound } from "./draft";
import { kin } from "./index";
import { addItem } from "./cards";
import { abilityOptions, characterAbilityHolder, characterPower, hasChar, onTradeGiven, inReinforceReach } from "./neutrals";
import { harvestOptions, recruitPayment, reinforceOptions } from "./control";
import { battleSources, canSmite, defenderGenerals } from "./battle";
import { lapsedTrades } from "./treaties";
import { hammersSeasons } from "./hammers";
import { createRng, nextInt } from "./rng";
import { setupChoices } from "./setup";
import { neighbors, tileIndex } from "./world";
import { moveTargets } from "./play";
import type { Action, KinState } from "./types";

const act = (type: string, id: string, extra: Record<string, unknown> = {}): Action => ({ type, actor: { id, username: id, isHost: id === "p1" }, ...extra });

function playing(): KinState {
  const state = createState(1);
  dispatch(state, act("join", "p1"));
  dispatch(state, act("start", "p1"));
  const rng = createRng(1);
  const types = ["mountain", "forest", "farmland"] as const;
  while (state.world!.step === "tiles") {
    const free = state.tiles.flatMap((tile, index) => tile.terrain === "ocean" ? [index] : []);
    let terrain: string = types[nextInt(rng, 3)];
    while (state.world!.pile[terrain as "mountain"] === 0) terrain = types[nextInt(rng, 3)];
    dispatch(state, act("placeTile", tilePlacer(state, state.world!), { tile: free[nextInt(rng, free.length)], terrain }));
  }
  state.world!.step = "kin";
  dispatch(state, act("pickKin", "p1", { kin: "hammers" }));
  for (let guard = 0; state.world!.step === "setup" && guard < 50; guard++) {
    const choices = setupChoices(state)!;
    dispatch(state, act("setupPlace", "p1", choices.tile !== null ? { side: choices.sides[0] } : { tile: choices.tiles[choices.tiles.length - 1] }));
  }
  while (state.world!.step === "characters") {
    const pick = eligibleCharacters(state, characterPicker(state)!, characterRound(state))[0];
    dispatch(state, act("pickCharacter", "p1", { character: pick.id }));
  }
  state.order.push("p2");
  state.players.p2 = { id: "p2", username: "p2", connected: true, resources: {} };
  for (const card of Object.values(state.cards)) { card.owner = undefined; card.tapped = false; }
  state.play!.turn = "p1";
  state.play!.passes = 0;
  return state;
}

const give = (state: KinState, id: string, player = "p1") => { state.cards[id].owner = player; };

test("Torke needs four technologies and gives a gear", () => {
  const state = playing();
  give(state, "torke");
  state.play!.phase = "discovery";
  assert.match(abilityOptions(state, "p1")[0].reason!, /4 technologies/);
  for (const def of ["market-construction", "harbor-construction", "wall-construction", "fort-construction"]) addItem(state, def, "court:p1");
  const before = state.players.p1.resources.gear ?? 0;
  assert.equal(abilityOptions(state, "p1")[0].reason, null);
  assert.equal(dispatch(state, act("ability", "p1", { character: "torke" })), null);
  assert.equal(state.players.p1.resources.gear, before + 1);
  assert.equal(state.cards.torke.tapped, true);
  assert.equal(state.play!.turn, "p2");
});

test("Wimblewhisker pays mana for a basic resource", () => {
  const state = playing();
  give(state, "wimblewhisker");
  state.play!.phase = "discovery";
  state.players.p1.resources.mana = 1;
  state.players.p1.resources.stone = 0;
  assert.notEqual(dispatch(state, act("ability", "p1", { character: "wimblewhisker", resource: "mana" })), null);
  assert.equal(dispatch(state, act("ability", "p1", { character: "wimblewhisker", resource: "stone" })), null);
  assert.equal(state.players.p1.resources.stone, 1);
  assert.equal(state.players.p1.resources.mana, 0);
});

test("Steen gives stone in the expansion phase only", () => {
  const state = playing();
  give(state, "steen");
  state.play!.phase = "discovery";
  assert.notEqual(dispatch(state, act("ability", "p1", { character: "steen" })), null);
  state.play!.phase = "expansion";
  const before = state.players.p1.resources.stone ?? 0;
  assert.equal(dispatch(state, act("ability", "p1", { character: "steen" })), null);
  assert.equal(state.players.p1.resources.stone, before + 1);
});

test("a hostage cannot use its ability", () => {
  const state = playing();
  give(state, "steen");
  state.cards.steen.hostageOf = "p2";
  state.play!.phase = "expansion";
  assert.notEqual(dispatch(state, act("ability", "p1", { character: "steen" })), null);
});

test("Birchawe borrows Fjarjarl's Seafarer, which its original owner keeps", () => {
  const state = playing();
  const army = state.armies.find(candidate => candidate.owner === "p1" && candidate.tile >= 0)!;
  const from = army.tile;
  const to = neighbors(from)[0];
  state.tiles[from].terrain = "ocean";
  state.tiles[to].terrain = "ocean";
  state.world!.rivers = {};
  state.buildings = [];
  army.embarked = true;
  state.cards.birchawe ??= { id: "birchawe", def: "birchawe", owner: "p1", zone: "court:p1", tapped: false } as never;
  state.cards.fjarjarl ??= { id: "fjarjarl", def: "fjarjarl", owner: "p2", zone: "court:p2", tapped: false } as never;
  state.cards.birchawe.owner = "p1";
  state.cards.fjarjarl.owner = "p2";
  state.borrowed = { birchawe: "fjarjarl" };
  state.play!.move = { player: "p1", army: army.id, source: { kind: "character", id: "birchawe" }, speed: 1, moved: false };

  assert.equal(hasChar(state, "p1", "fjarjarl"), true);
  assert.equal(hasChar(state, "p2", "fjarjarl"), true);
  assert.equal(characterAbilityHolder(state, "p2", "fjarjarl"), "fjarjarl");
  assert.equal(characterAbilityHolder(state, "p1", "fjarjarl"), "birchawe");
  assert.equal(moveTargets(state, state.play!.move!).find(step => step.tile === to)?.cost, 2 / 3);
});

test("Ostraria's power follows the Access Treaties in the court", () => {
  const state = playing();
  give(state, "ostraria");
  assert.equal(characterPower(state, "p1", "ostraria", 0), 0);
  addItem(state, "access-treaty", "court:p1");
  addItem(state, "access-treaty", "court:p1");
  hammersSeasons(state);
  assert.equal(characterPower(state, "p1", "ostraria", 0), 2);
});

test("Horus has gold power as attacker, none as defender", () => {
  const state = playing();
  give(state, "horus");
  state.players.p1.resources.gold = 7;
  assert.equal(characterPower(state, "p1", "horus", 0), 5);
  assert.equal(defenderGenerals(state, "p1").find(source => source.id === "horus")?.power, 0);
});

test("Doropolopolos gives a gear for the first trade to each receiver", () => {
  const state = playing();
  const before = state.players.p1.resources.gear ?? 0;
  give(state, "doropolopolos");
  onTradeGiven(state, "p1", "p2");
  onTradeGiven(state, "p1", "p2");
  assert.equal(state.players.p1.resources.gear, before + 1);
});

test("Forrow lets you harvest plains", () => {
  const state = playing();
  const army = state.armies.find(candidate => candidate.owner === "p1" && candidate.tile >= 0)!;
  const terrain = state.tiles[army.tile].terrain;
  state.tiles[army.tile].terrain = "plains";
  army.status = undefined;
  // Nobody can Harvest on a tile building.
  state.buildings = state.buildings.filter(building => building.tile !== army.tile);
  assert.ok(!harvestOptions(state, "p1").includes(army.id));
  give(state, "forrow");
  assert.ok(harvestOptions(state, "p1").includes(army.id));
  state.tiles[army.tile].terrain = terrain;
});

test("Goros lets you recruit with gold", () => {
  const state = playing();
  state.players.p1.resources.food = 0;
  state.players.p1.resources.gold = 2;
  assert.equal(recruitPayment(state, "p1"), null);
  give(state, "goros");
  assert.equal(recruitPayment(state, "p1"), "gold");
  state.players.p1.resources.food = 2;
  assert.equal(recruitPayment(state, "p1"), "food");
  assert.equal(recruitPayment(state, "p1", true), "gold");
});

test("Bucephalus reinforces from two tiles away", () => {
  const state = playing();
  const from = 0;
  const near = neighbors(from)[0];
  const far = neighbors(near).find(tile => tile !== from && !neighbors(from).includes(tile))!;
  assert.equal(inReinforceReach(state, "p1", from, far, neighbors), false);
  give(state, "bucephalus");
  assert.equal(inReinforceReach(state, "p1", from, far, neighbors), true);
  assert.ok(Array.isArray(reinforceOptions(state, "p1")));
});

test("Barendam can smite with 2 mana", () => {
  const state = playing();
  give(state, "barendam");
  state.players.p1.resources.mana = 1;
  assert.equal(canSmite(state, "p1", "barendam"), false);
  state.players.p1.resources.mana = 2;
  assert.equal(canSmite(state, "p1", "barendam"), true);
  assert.equal(canSmite(state, "p1", "torke"), false);
});

test("Znort has no flee outside a battle", () => {
  const state = playing();
  give(state, "znort");
  assert.notEqual(dispatch(state, act("flee", "p1", { tile: 0 })), null);
});

// An empty stretch of plains with only the given armies: [id, owner, tile, strength].
const HOME = tileIndex(6, 8);
const [NEXT, SIDE] = neighbors(HOME);
const FAR = neighbors(NEXT).find(tile => tile !== HOME && !neighbors(HOME).includes(tile))!;
function field(phase: "discovery" | "expansion" | "control", armies: [string, string, number, number][]): KinState {
  const state = playing();
  state.play!.phase = phase;
  state.buildings = [];
  state.world!.rivers = {};
  for (const tile of state.tiles) tile.terrain = "plains";
  state.armies = armies.map(([id, owner, tile, strength]) => ({ id, owner, tile, strength }));
  return state;
}
// Also for characters that are not in the game of `playing`.
const claim = (state: KinState, id: string) => { state.cards[id] = { id, def: id, owner: "p1", zone: "court:p1", tapped: false } as never; };
const armyOf = (state: KinState, id: string) => state.armies.find(army => army.id === id);
const use = (state: KinState, character: string, extra: Record<string, unknown> = {}) => dispatch(state, act("ability", "p1", { character, ...extra }));

test("Arachonos exhausts an army of another player next to yours for 3 mana", () => {
  const state = field("expansion", [["mine", "p1", HOME, 1], ["near", "p2", NEXT, 4], ["far", "p2", FAR, 4]]);
  give(state, "arachonos");
  state.players.p1.resources.mana = 2;
  assert.match(use(state, "arachonos", { army: "near" }) ?? "", /3 mana/);
  state.players.p1.resources.mana = 3;
  assert.deepEqual(abilityOptions(state, "p1")[0].targets, ["near"]);
  for (const army of ["far", "mine", undefined]) assert.match(use(state, "arachonos", { army }) ?? "", /next to one of your armies/);
  assert.equal(use(state, "arachonos", { army: "near" }), null);
  assert.equal(armyOf(state, "near")!.status, "exhausted");
  assert.equal(armyOf(state, "far")!.status, undefined);
  assert.equal(state.players.p1.resources.mana, 0);
  assert.equal(state.cards.arachonos.tapped, true);
});

test("Arachonos has no target when the armies next to yours are exhausted already", () => {
  const state = field("expansion", [["mine", "p1", HOME, 1], ["near", "p2", NEXT, 4]]);
  give(state, "arachonos");
  state.players.p1.resources.mana = 3;
  armyOf(state, "near")!.status = "exhausted";
  assert.match(use(state, "arachonos", { army: "near" }) ?? "", /None of your armies/);
  assert.equal(state.players.p1.resources.mana, 3);
});

test("Eyir causes Attrition for 4 mana, also for your own armies", () => {
  const state = field("expansion", [["mine", "p1", HOME, 3], ["weak", "p2", NEXT, 1], ["dry", "p2", FAR, 2]]);
  claim(state, "eyir");
  state.players.p1.resources.mana = 4;
  assert.match(use(state, "eyir") ?? "", /unbuilt snow/);
  state.tiles[HOME].terrain = "snow";
  state.tiles[NEXT].terrain = "snow";
  state.players.p1.resources.mana = 3;
  assert.match(use(state, "eyir") ?? "", /4 mana/);
  state.players.p1.resources.mana = 4;
  assert.equal(use(state, "eyir"), null);
  assert.equal(armyOf(state, "mine")!.strength, 2);
  assert.equal(armyOf(state, "weak"), undefined);
  assert.equal(armyOf(state, "dry")!.strength, 2);
  assert.equal(state.players.p1.resources.mana, 0);
  assert.equal(state.cards.eyir.tapped, true);
});

test("Sneachy leaps an army over a building of another player onto an empty tile behind it", () => {
  const state = field("control", [["mine", "p1", HOME, 2]]);
  give(state, "sneachy");
  const leap = (tile: number, over = NEXT) => use(state, "sneachy", { army: "mine", over, tile });
  assert.match(leap(FAR) ?? "", /could leap over/);
  state.buildings = [{ id: "own", def: "village", kind: "tile", owner: "p1", tile: NEXT }];
  assert.match(leap(FAR) ?? "", /could leap over/, "not over your own building");
  state.buildings[0].owner = "p2";

  state.tiles[FAR].terrain = "ocean";
  assert.match(leap(FAR) ?? "", /empty tile next to that building/, "not onto an ocean");
  state.tiles[FAR].terrain = "plains";
  state.armies.push({ id: "other", owner: "p2", tile: FAR, strength: 1 });
  assert.match(leap(FAR) ?? "", /empty tile next to that building/, "not onto another army");
  state.armies.pop();
  assert.match(leap(HOME) ?? "", /empty tile next to that building/, "not back to its own tile");
  assert.match(leap(FAR, SIDE) ?? "", /empty tile next to that building/, "not over a tile without a building");
  assert.equal(leap(FAR), null);
  assert.equal(armyOf(state, "mine")!.tile, FAR);
  assert.equal(state.cards.sneachy.tapped, true);
});

test("an exhausted army can leap with Sneachy", () => {
  const state = field("control", [["mine", "p1", HOME, 2]]);
  give(state, "sneachy");
  state.buildings = [{ id: "b", def: "village", kind: "tile", owner: "p2", tile: NEXT }];
  assert.ok(abilityOptions(state, "p1")[0].leaps?.length);
  armyOf(state, "mine")!.status = "exhausted";
  assert.equal(use(state, "sneachy", { army: "mine", over: NEXT, tile: FAR }), null);
  assert.equal(armyOf(state, "mine")!.tile, FAR);
});

test("Wololay takes over a weaker army of a player who holds 3 of your treaties", () => {
  const state = field("discovery", [["mine", "p1", HOME, 3], ["weak", "p2", NEXT, 2], ["equal", "p2", SIDE, 3], ["far", "p2", FAR, 1]]);
  claim(state, "wololay");
  addItem(state, "virtue", "court:p1", "p1");
  const treaty = (giver: string, owner: string) => addItem(state, "access-treaty", `court:${owner}`, owner, giver);
  const convert = (army: string) => use(state, "wololay", { army });
  state.players.p1.resources.mana = 2;
  assert.match(convert("weak") ?? "", /6 virtue/);
  // Six treaties give enough virtue, but p2 holds only two of them.
  state.order.push("p3");
  state.players.p3 = { id: "p3", username: "p3", connected: true, resources: {} };
  for (const owner of ["p2", "p2", "p3", "p3", "p3", "p3"]) treaty("p1", owner);
  assert.match(convert("weak") ?? "", /holding 3 of your treaties/);
  treaty("p1", "p2");
  for (const army of ["equal", "far", "mine"]) assert.match(convert(army) ?? "", /weaker than one of yours/);
  state.players.p1.resources.mana = 1;
  assert.match(convert("weak") ?? "", /2 mana/);
  state.players.p1.resources.mana = 2;
  assert.equal(convert("weak"), null);
  assert.equal(armyOf(state, "weak")!.owner, "p1");
  assert.equal(armyOf(state, "weak")!.strength, 2);
  assert.equal(armyOf(state, "equal")!.owner, "p2");
  assert.equal(state.players.p1.resources.mana, 0);
});

// p2 attacks the army of p1 on HOME, where p1 has Znort.
function attacked(): KinState {
  const state = field("control", [["mine", "p1", HOME, 2], ["enemy", "p2", NEXT, 2]]);
  give(state, "znort");
  give(state, "horus", "p2");
  state.play!.turn = "p2";
  const general = battleSources(state, "p2").find(source => source.id === "horus")!;
  assert.equal(dispatch(state, act("battle", "p2", { kind: "character", card: "horus", army: "enemy", tile: HOME, dice: { strategic: general.power + 2 } })), null);
  assert.ok(state.play!.battle);
  return state;
}

test("Znort flees from a battle to an unbuilt plains next to the army, and the battle is cancelled", () => {
  const state = attacked();
  state.tiles[SIDE].terrain = "forest";
  const flee = (id: string, tile: number) => dispatch(state, act("flee", id, { tile }));
  const free = neighbors(HOME).find(tile => tile !== NEXT && tile !== SIDE)!;
  assert.match(flee("p2", free) ?? "", /not against you/);
  for (const tile of [SIDE, NEXT, FAR]) assert.match(flee("p1", tile) ?? "", /unbuilt plains/);
  assert.equal(flee("p1", free), null);
  assert.equal(state.play!.battle, null);
  assert.equal(armyOf(state, "mine")!.tile, free);
  assert.equal(armyOf(state, "mine")!.strength, 2);
  assert.equal(armyOf(state, "enemy")!.strength, 2);
  assert.equal(state.cards.znort.tapped, true);
  assert.equal(state.cards.horus.tapped, true);
  assert.equal(state.play!.turn, "p1");
});

test("a tapped Znort cannot flee", () => {
  const state = attacked();
  state.cards.znort.tapped = true;
  for (const tile of neighbors(HOME)) assert.match(dispatch(state, act("flee", "p1", { tile })) ?? "", /untapped/);
  assert.ok(state.play!.battle);
});

test("after Qumono's Merciful Plea it is too late for Znort to flee", () => {
  const state = attacked();
  claim(state, "qumono");
  state.players.p1.resources.mana = 2;
  state.players.p2.resources.gold = 2;
  const power = characterById("qumono")!.power;
  assert.equal(dispatch(state, act("battleRespond", "p1", { general: "qumono", dice: { strategic: power + 2 }, plea: true })), null);
  assert.ok(state.play!.consent);
  const shown = kin.snapshot(state, "p1", new Set(state.order)) as { world: { play: { battle: { flee: { tiles: number[] } } } } };
  assert.deepEqual(shown.world.play.battle.flee.tiles, []);
  assert.match(dispatch(state, act("flee", "p1", { tile: neighbors(HOME).find(tile => tile !== NEXT)! })) ?? "", /too late to flee/);
  assert.equal(dispatch(state, act("consentRespond", "p2", { accept: true })), null);
  assert.equal(state.players.p1.resources.gold, 2);
});

test("a player cannot be removed during a game, and the host can always abort", () => {
  const state = attacked();
  assert.equal(kin.kick!(state, "p2"), false);
  assert.ok(state.players.p2);
  state.play!.reactions = [{ kind: "steal", owner: "p2", title: "", text: "", options: [], min: 0, max: 1 }];
  assert.match(dispatch(state, act("pass", "p2")) ?? "", /reaction/);
  assert.equal(dispatch(state, act("abort", "p1")), null);
  assert.equal(state.phase, "lobby");
  assert.equal(dispatch(state, act("constructor", "p1")), "Unknown action.");
});

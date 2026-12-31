import assert from "node:assert/strict";
import { test } from "node:test";
import { createState, dispatch, tilePlacer } from "./engine";
import { eligibleCharacters, characterPicker, characterRound } from "./draft";
import { addItem } from "./cards";
import { CARDS } from "./cards.data";
import { characterPower } from "./neutrals";
import { battleSources, defenderGenerals } from "./battle";
import { blueprintInfo, placementError, production, sideBetween } from "./buildings";
import { applyAttrition } from "./events";
import { canExpand, demolishOptions } from "./expansion";
import { hammersSeasons } from "./hammers";
import { adjacent, beginChapterPlay, embarkTiles, legalSteps, sourcesFor, stepCost } from "./play";
import { createRng, nextInt } from "./rng";
import { addArmy, addBuilding, isUnbuilt, setupChoices } from "./setup";
import { ruinsSpots } from "./archeology";
import { kinBotMove } from "./bots";
import { announce } from "./tactics";
import { neighbors, ROWS, sideEdge, tileDistance, tileIndex } from "./world";
import type { Action, KinState } from "./types";

// Character abilities and faction effects as a player meets them: through the actions of the game, with every condition of the rule.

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

const HOME = tileIndex(6, 10);
const NEXT = neighbors(HOME)[0];
const FAR = tileIndex(2, 2);

// An empty world of one terrain, without characters, court cards or resources. p1 is to move.
function blank(terrain = "plains", phase = "discovery"): KinState {
  const state = playing();
  state.buildings = [];
  state.armies = [];
  state.blocks = [];
  state.world!.rivers = {};
  state.items = state.items.filter(item => !item.zone.startsWith("court:"));
  for (const tile of state.tiles) tile.terrain = terrain as never;
  for (const player of state.order) state.players[player].resources = {};
  state.play!.phase = phase as never;
  return state;
}
const own = (state: KinState, id: string, player = "p1") => {
  state.cards[id] = { id, def: id, owner: player, zone: `court:${player}`, tapped: false } as never;
};
const card = (state: KinState, def: string, player = "p1") => addItem(state, def, `court:${player}`, player);
const village = (state: KinState, player: string, tile: number, def = "village") => addBuilding(state, { def, owner: player, kind: "tile", tile } as never);
const again = (state: KinState, player = "p1") => { state.play!.turn = player; for (const entry of Object.values(state.cards)) entry.tapped = false; };
const ability = (state: KinState, character: string, extra: Record<string, unknown> = {}) => dispatch(state, act("ability", "p1", { character, ...extra }));
const ok = (error: string | null) => assert.equal(error, null);
const holds = (state: KinState, def: string, holder: string) => state.items.filter(item => item.def === def && item.zone === `court:${holder}`).length;
// Virtue: treaties of the player in the court of somebody outside these fights.
const withVirtue = (state: KinState, player: string, count: number) => {
  card(state, "virtue", player);
  for (let index = 0; index < count; index++) addItem(state, "access-treaty", "court:p3", "p3", player);
};

interface Fight { attacker?: string; defender?: string; strength?: [number, number]; seed?: number; attack?: Record<string, unknown>; respond?: Record<string, unknown>; pools?: [number, number]; before?: (state: KinState) => void }

function field(fight: Fight): KinState {
  const state = blank("plains", "control");
  const [mine, theirs] = fight.strength ?? [3, 3];
  addArmy(state, "p1", HOME, mine);
  addArmy(state, "p2", NEXT, theirs);
  addItem(state, "battle", "board:phase");
  own(state, fight.attacker ?? "hazir");
  if (fight.defender) own(state, fight.defender, "p2");
  fight.before?.(state);
  state.rng = createRng(fight.seed ?? 1);
  return state;
}
const declare = (state: KinState, fight: Fight) => {
  const source = sourcesFor(state, "p1", "control").find(entry => entry.id === (fight.attacker ?? "hazir"))!;
  const strategic = fight.pools?.[0] ?? source.power + state.armies[0].strength;
  return dispatch(state, act("battle", "p1", { kind: "character", card: source.id, army: state.armies[0].id, tile: NEXT, dice: { strategic }, ...fight.attack }));
};
const answer = (state: KinState, fight: Fight) => {
  const general = fight.defender ? defenderGenerals(state, "p2").find(entry => entry.id === fight.defender) : undefined;
  const strategic = fight.pools?.[1] ?? (general?.power ?? 0) + state.armies.find(army => army.tile === NEXT)!.strength;
  return dispatch(state, act("battleRespond", "p2", { ...(fight.defender ? { general: fight.defender } : {}), dice: { strategic }, ...fight.respond }));
};
function fightOut(fight: Fight): KinState {
  const state = field(fight);
  ok(declare(state, fight));
  ok(answer(state, fight));
  return state;
}
// The report also exists while a reaction is waiting for an answer.
const reportOf = (state: KinState) => state.play!.battle?.round?.report ?? state.play!.report!;
const SEEDS = Array.from({ length: 40 }, (_, index) => index + 1);

// --- Generals and hostages ---

test("the Ethereal and Lumon are never a general, attacking or defending, whoever has them", () => {
  for (const [id, effect] of [["ethereal", "otherworldly-presence"], ["lumon", "the-white-prophet"]]) {
    for (const withCard of [true, false]) {
      const state = field({ defender: "torke" });
      own(state, id);
      if (withCard) card(state, effect);
      assert.ok(sourcesFor(state, "p1", "control").some(source => source.id === id), "still taps for other Control actions");
      assert.equal(battleSources(state, "p1").some(source => source.id === id), false);
      assert.match(dispatch(state, act("battle", "p1", { kind: "character", card: id, army: state.armies[0].id, tile: NEXT, dice: { strategic: 7 } })) ?? "", /cannot be used as a general/);

      const defended = field({});
      own(defended, id, "p2");
      if (withCard) card(defended, effect, "p2");
      assert.equal(defenderGenerals(defended, "p2").some(source => source.id === id), false);
      ok(declare(defended, {}));
      assert.match(answer(defended, { defender: id, pools: [0, 7] }) ?? "", /general/);
    }
  }
});

// p1 is the vassal of p2 and attacks their army.
function rebellion(characters: string[], virtue = 0): KinState {
  const state = field({ strength: [3, 3], before: world => {
    for (const id of characters) own(world, id);
    if (virtue) withVirtue(world, "p1", virtue);
    addItem(world, "vassal-treaty", "court:p2", "p2", "p1");
    world.players.p1.resources.gold = 4;
  } });

  ok(declare(state, {}));
  // During the battle the treaty still holds.
  assert.equal(holds(state, "vassal-treaty", "p2"), 1);
  ok(answer(state, {}));
  assert.equal(holds(state, "vassal-treaty", "p2"), 0);
  assert.equal(holds(state, "vassal-ban", "p1"), 1);
  assert.equal(state.players.p2.resources.gold, 4);
  return state;
}

test("a broken Vassal Treaty never takes the Ethereal or Lumon hostage", () => {
  for (const id of ["ethereal", "lumon"]) {
    const state = field({ before: world => {
      delete world.cards.hazir;
      own(world, id);
      own(world, "hazir");
      addItem(world, "vassal-treaty", "court:p2", "p2", "p1");
    } });
    // The prophet comes first in the court, but the other character is taken.
    assert.ok(Object.keys(state.cards).indexOf(id) < Object.keys(state.cards).indexOf("hazir"));
    ok(declare(state, {}));
    ok(answer(state, {}));
    assert.equal(state.cards[id].owner, "p1");
    assert.equal(state.cards[id].hostageOf, undefined);
    assert.equal(state.cards.hazir.hostageOf, "p1");
    assert.equal(state.cards.hazir.owner, "p2");
  }
});

test("Anant with 7 virtue protects from the hostage of a broken Vassal Treaty, with 6 he does not", () => {
  const safe = rebellion(["anant", "torke"], 7);
  assert.equal(Object.values(safe.cards).some(entry => entry.hostageOf), false);
  assert.equal(safe.cards.anant.owner, "p1");
  const open = rebellion(["anant", "torke"], 6);
  assert.deepEqual(open.play!.reactions!.map(reaction => reaction.kind), ["vassal-hostage"]);
  ok(dispatch(open, act("reactionRespond", "p2", { choices: ["torke"] })));
  assert.equal(Object.values(open.cards).filter(entry => entry.hostageOf === "p1" && entry.owner === "p2").length, 1);
});

test("Anant with 7 virtue protects both generals from being taken hostage in a Battle", () => {
  const taken = (protect: string | null) => SEEDS.map(seed => reportOf(fightOut({
    attacker: "jaggengrog", defender: "thorngast", strength: [3, 3], seed,
    attack: { dice: { ambush: 3 } }, respond: { dice: { ambush: 3 } },
    before: state => { for (const player of ["p1", "p2"]) card(state, "ambush-combat", player); if (protect) { own(state, "anant", protect); withVirtue(state, protect, 7); } }
  })).hostages);
  const open = taken(null).flat();
  assert.ok(open.includes("jaggengrog") && open.includes("thorngast"), "without Anant both are taken in some battles");
  assert.equal(taken("p1").flat().includes("jaggengrog"), false);
  assert.equal(taken("p2").flat().includes("thorngast"), false);
});

test("Chosen Thrall: a general used against the Deep Ones joins them, and the Battle is cancelled", () => {
  const state = field({});
  state.thralls = { p2: "hazir" };
  addItem(state, "chosen-thrall", "board:phase");
  addItem(state, "access-treaty", "court:p2", "p2", "p1");
  ok(declare(state, {}));
  assert.equal(state.cards.hazir.owner, "p2");
  assert.equal(state.cards.hazir.hostageOf, undefined);
  assert.equal(state.cards.hazir.tapped, true);
  assert.equal(state.play!.battle ?? null, null);
  assert.equal(state.play!.turn, "p2");
  assert.equal(holds(state, "access-treaty", "p2"), 1);
  assert.equal(state.items.some(item => item.def === "chosen-thrall"), false);
  assert.equal(state.thralls!.p2, undefined);

  // The defending general, when the Deep Ones attack.
  const defended = field({ defender: "daxgrim" });
  defended.thralls = { p1: "daxgrim" };
  ok(declare(defended, {}));
  ok(answer(defended, { defender: "daxgrim" }));
  assert.equal(defended.cards.daxgrim.owner, "p1");
  assert.equal(defended.play!.battle ?? null, null);
  assert.equal(defended.play!.report ?? null, null);
});

// p1 moves with Saga towards an army of the Deep Ones (p2).
function approach(): { state: KinState; army: KinState["armies"][number]; step: number } {
  const state = blank();
  addItem(state, "move", "board:phase");
  own(state, "saga");
  const step = NEXT;
  const target = neighbors(step).find(tile => tile !== HOME && !neighbors(HOME).includes(tile))!;
  const army = addArmy(state, "p1", HOME, 2);
  addArmy(state, "p2", target, 1);
  state.thralls = { p2: "saga" };
  ok(dispatch(state, act("activateMove", "p1", { kind: "character", card: "saga", army: army.id })));
  return { state, army, step };
}

test("Chosen Thrall: a character used to Move next to an army of the Deep Ones joins them when the Move ends there", () => {
  const { state, army, step } = approach();
  ok(dispatch(state, act("moveStep", "p1", { tile: step })));
  if (state.play!.move) ok(dispatch(state, act("moveStop", "p1")));
  assert.equal(state.cards.saga.owner, "p2");
  assert.equal(army.tile, step);
  assert.equal(state.play!.move, null);
  assert.equal(state.play!.turn, "p2");
});

test("Chosen Thrall: passing by an army of the Deep Ones is not enough, the Move has to end next to it", () => {
  const { state, army, step } = approach();
  // An Access Treaty lets the army leave the tile next to theirs.
  addItem(state, "access-treaty", "court:p1", "p1", "p2");
  ok(dispatch(state, act("moveStep", "p1", { tile: step })));
  assert.equal(state.cards.saga.owner, "p1");
  assert.ok(state.play!.move);
  ok(dispatch(state, act("moveStep", "p1", { tile: HOME })));
  if (state.play!.move) ok(dispatch(state, act("moveStop", "p1")));
  assert.equal(army.tile, HOME);
  assert.equal(state.cards.saga.owner, "p1");
  assert.equal(state.thralls!.p2, "saga");
});

test("a vassal keeps the general of the attack until the battle is over; then the Lord chooses the hostage and the turn ends", () => {
  const vassal = (world: KinState) => { own(world, "torke"); addItem(world, "vassal-treaty", "court:p2", "p2", "p1"); };
  const state = field({ attacker: "thorngast", before: vassal });
  ok(declare(state, { attacker: "thorngast" }));
  ok(answer(state, {}));
  const plain = fightOut({ attacker: "thorngast" });
  assert.equal(reportOf(state).attacker.hits, reportOf(plain).attacker.hits);
  assert.equal(state.cards.thorngast.owner, "p1");
  assert.equal(state.play!.turn, "p1");
  assert.match(dispatch(state, act("pass", "p1")) ?? "", /waiting for an answer/);
  assert.deepEqual(kinBotMove(state, "p2")?.type, "reactionRespond");
  ok(dispatch(state, act("reactionRespond", "p2", { choices: ["torke"] })));
  assert.equal(state.cards.torke.hostageOf, "p1");
  assert.equal(state.cards.thorngast.owner, "p1");
  assert.equal(state.play!.turn, "p2");
  assert.equal(state.play!.endsTurn, undefined);
});

test("Bull of Akantash never weakens an army that is already above the maximum strength", () => {
  for (const [strength, after] of [[2, 3], [3, 3], [4, 4]]) {
    const state = field({ attacker: "bull-of-akantash", strength: [strength, 1] });
    state.armies = state.armies.filter(army => army.owner === "p1");
    addBuilding(state, { def: "fort", owner: "p2", kind: "center", tile: NEXT } as never);
    state.sabotaged = [state.buildings[0].id];
    ok(declare(state, { attacker: "bull-of-akantash" }));
    assert.equal(state.armies[0].strength, after);
  }
});

test("a tile or center building makes a tile built, walls and roads do not", () => {
  const state = blank();
  const side = 0;
  const other = neighbors(HOME).find(tile => sideBetween(HOME, tile) === side)!;
  addBuilding(state, { def: "wall", owner: "p1", kind: "edge", tile: HOME, side } as never);
  addBuilding(state, { def: "road", owner: null, kind: "cross", tile: HOME, to: other } as never);
  addBuilding(state, { def: "fort", owner: "p1", kind: "center", tile: FAR } as never);
  assert.deepEqual([HOME, other, FAR].map(tile => isUnbuilt(state, tile)), [true, true, false]);
  assert.deepEqual([HOME, other, FAR].map(tile => ruinsSpots(state).includes(tile)), [true, true, false]);
  village(state, "p1", HOME);
  assert.equal(isUnbuilt(state, HOME), false);
});

test("Maprassil: a village on a forest is no forest, the Great Tree is", () => {
  for (const [def, terrain, works] of [["village", "forest", false], ["the-great-tree", "plains", true], [null, "forest", true], [null, "plains", false]] as const) {
    const state = blank(terrain);
    own(state, "maprassil");
    if (def) village(state, "p1", HOME, def);
    const army = addArmy(state, "p1", HOME, 1);
    state.players.p1.resources.mana = 2;
    assert.equal(ability(state, "maprassil", { army: army.id }) === null, works, `${def} on ${terrain}`);
  }
});

test("a replacement Kin never starts on an army, ruins or a Fort", () => {
  const state = blank("mountain");
  state.world!.step = "setup";
  state.world!.kinPicks = { p2: "hammers" };
  state.world!.setup = {};
  state.world!.setupBuildings = {};
  state.world!.claimed = [];
  state.order = ["p2"];
  const free = setupChoices(state)!.tiles;
  const [a, b, c] = free;
  addArmy(state, "p1", a, 3);
  state.blocks = [{ tile: b, kind: "ruins" }];
  addBuilding(state, { def: "fort", owner: "p1", kind: "center", tile: c } as never);
  assert.deepEqual(setupChoices(state)!.tiles, free.slice(3));
});

test("messages stay until they are pushed out, and their numbers go on in the next chapter", () => {
  const state = field({ });
  announce(state, "First.");
  announce(state, "Second.");
  ok(declare(state, {}));
  ok(answer(state, { }));
  state.play!.notice = null;
  state.play!.report = null;
  announce(state, "Third.");
  const messages = state.resultMessages!;
  assert.deepEqual(messages.filter(entry => entry.kind === "notice").map(entry => entry.kind === "notice" && entry.text), ["First.", "Second.", "Third."]);
  assert.equal(messages.filter(entry => entry.kind === "report").length, 1);
  assert.equal(new Set(messages.map(entry => entry.id)).size, messages.length);
  for (let index = 0; index < 50; index++) announce(state, "More.");
  assert.equal(state.resultMessages!.length, 30);
});

test("Anant with 7 virtue blocks Chosen Thrall: the Battle or Move goes on and the choice stays in play", () => {
  const battle = field({ before: state => { own(state, "anant"); withVirtue(state, "p1", 7); } });
  battle.thralls = { p2: "hazir" };
  ok(declare(battle, {}));
  assert.equal(battle.cards.hazir.owner, "p1");
  assert.equal(battle.thralls!.p2, "hazir");
  assert.ok(battle.play!.battle);

  const { state, army, step } = approach();
  own(state, "anant");
  withVirtue(state, "p1", 7);
  ok(dispatch(state, act("moveStep", "p1", { tile: step })));
  assert.equal(state.cards.saga.owner, "p1");
  assert.equal(army.tile, step);

  // One virtue less, and the thrall is claimed after all.
  const weak = field({ before: world => { own(world, "anant"); withVirtue(world, "p1", 6); } });
  weak.thralls = { p2: "hazir" };
  ok(declare(weak, {}));
  assert.equal(weak.cards.hazir.owner, "p2");
});

// --- Generals in battle ---

test("Goldenmane with 5 virtue stops armies below 3 strength from attacking his player", () => {
  const attempt = (strength: number, virtue: number, hostage = false) => {
    const state = field({ strength: [strength, 3], before: world => { own(world, "goldenmane", "p2"); if (hostage) world.cards.goldenmane.hostageOf = "p1"; withVirtue(world, "p2", virtue); } });
    return declare(state, {});
  };
  assert.notEqual(attempt(2, 5), null);
  ok(attempt(3, 5));
  ok(attempt(2, 4));
  ok(attempt(2, 5, true));
});

test("Raheskah sets the power of the opposing general to 0, attacking and defending", () => {
  const attacking = field({ attacker: "raheskah", defender: "hazir" });
  ok(declare(attacking, { attacker: "raheskah" }));
  assert.match(answer(attacking, { defender: "hazir", pools: [0, 7] }) ?? "", /strength pool is 3/);
  // The power the defender is shown is 0 already, so the dice of that pool are accepted.
  ok(answer(attacking, { defender: "hazir" }));
  assert.equal(reportOf(attacking).defender.pool.general, 0);

  const defending = fightOut({ attacker: "hazir", defender: "raheskah" });
  assert.equal(reportOf(defending).attacker.pool.general, 0);
  assert.equal(reportOf(defending).attacker.dice.length, 3);
  assert.equal(reportOf(fightOut({ attacker: "hazir", defender: "daxgrim" })).attacker.pool.general, 4);
});

test("Gorengar adds exactly 2 blocks, attacking and defending", () => {
  // Goros has the same power and nothing that changes a battle, so the same seed rolls the same dice.
  for (const seed of SEEDS.slice(0, 10)) {
    const blocks = (fight: Fight, side: "attacker" | "defender") => reportOf(fightOut({ ...fight, seed }))[side].blocks;
    assert.equal(blocks({ attacker: "gorengar-the-black" }, "attacker"), blocks({ attacker: "goros" }, "attacker") + 2);
    assert.equal(blocks({ defender: "gorengar-the-black" }, "defender"), blocks({ defender: "goros" }, "defender") + 2);
  }
});

test("Thorngast adds exactly 3 hits when attacking, and none when defending", () => {
  for (const seed of SEEDS.slice(0, 10)) {
    const hits = (fight: Fight, side: "attacker" | "defender") => reportOf(fightOut({ ...fight, seed }))[side].hits;
    assert.equal(hits({ attacker: "thorngast" }, "attacker"), hits({ attacker: "jaggengrog" }, "attacker") + 3);
    assert.equal(hits({ defender: "thorngast" }, "defender"), hits({ defender: "jaggengrog" }, "defender"));
  }
});

test("Bull of Akantash gives a surviving attacking army 1 strength", () => {
  let survived = 0;
  let lost = 0;
  for (const seed of SEEDS) {
    const strengthAfter = (attacker: string) => fightOut({ attacker, defender: "hazir", strength: [2, 3], seed }).armies.find(army => army.owner === "p1")?.strength;
    const plain = strengthAfter("yuguan");
    const bull = strengthAfter("bull-of-akantash");
    if (plain === undefined) { lost++; assert.equal(bull, undefined); }
    else { survived++; assert.equal(bull, plain + 1); }
  }
  assert.ok(survived > 0 && lost > 0, `${survived} survived, ${lost} lost`);
});

test("Barendam's Smite costs 2 mana, attacking and defending, and only when it is used", () => {
  const attack = field({ attacker: "barendam" });
  attack.players.p1.resources.mana = 1;
  assert.match(declare(attack, { attacker: "barendam", pools: [8, 0], attack: { smite: true } }) ?? "", /2 mana/);
  attack.players.p1.resources.mana = 3;
  ok(declare(attack, { attacker: "barendam", pools: [8, 0], attack: { smite: true } }));
  assert.equal(attack.players.p1.resources.mana, 1);
  ok(answer(attack, { attacker: "barendam" }));
  assert.deepEqual(reportOf(attack).smite, ["p1"]);

  const defend = field({ defender: "barendam" });
  defend.players.p2.resources.mana = 2;
  ok(declare(defend, {}));
  ok(answer(defend, { defender: "barendam", pools: [0, 8], respond: { smite: true } }));
  assert.equal(defend.players.p2.resources.mana, 0);
  assert.equal(reportOf(defend).defender.pool.general, 5);
  assert.deepEqual(reportOf(defend).smite, ["p2"]);

  const unused = field({ attacker: "barendam" });
  unused.players.p1.resources.mana = 2;
  ok(declare(unused, { attacker: "barendam" }));
  assert.equal(unused.players.p1.resources.mana, 2);
});

test("Liangzhuge as the defending general pays 1 influence, and a right prediction blocks the hits of the attacker", () => {
  let blocked = 0;
  for (const seed of SEEDS.slice(0, 15)) {
    const fight: Fight = { defender: "liangzhuge", seed, before: state => { state.players.p2.resources.influence = 1; } };
    const plain = fightOut(fight);
    assert.equal(plain.players.p2.resources.influence, 1);
    const { attacker, defender } = reportOf(plain);
    const right = fightOut({ ...fight, respond: { predict: attacker.hits } });
    assert.equal(right.players.p2.resources.influence, 0);
    assert.equal(reportOf(right).defender.unblocked, Math.max(0, defender.selfHits - defender.blocks));
    if (reportOf(right).defender.unblocked < defender.unblocked) blocked++;
    const wrong = fightOut({ ...fight, respond: { predict: attacker.hits + 1 } });
    assert.equal(wrong.players.p2.resources.influence, 0);
    assert.equal(reportOf(wrong).defender.unblocked, defender.unblocked);
  }
  assert.ok(blocked > 0);
  const poor = field({ defender: "liangzhuge" });
  ok(declare(poor, {}));
  assert.match(answer(poor, { defender: "liangzhuge", respond: { predict: 1 } }) ?? "", /influence/);
});

test("Taahira hunts on only with 2 virtue", () => {
  const hunts = (virtue: number) => SEEDS.filter(seed => fightOut({ attacker: "taahira", strength: [5, 1], seed, before: state => withVirtue(state, "p1", virtue) })
    .play!.reactions?.some(reaction => reaction.kind === "taahira")).length;
  assert.equal(hunts(1), 0);
  assert.ok(hunts(2) > 0);
});

test("Great Feasts: 1 food for each army disbanded in a Battle, for either side, and nothing without the card", () => {
  let fed = 0;
  for (const seed of SEEDS) for (const holder of ["p1", "p2"]) {
    const state = fightOut({ strength: [3, 1], seed, before: world => { card(world, "great-feasts", holder); } });
    const disbanded = reportOf(state).disbanded.length;
    assert.equal(state.players[holder].resources.food ?? 0, disbanded);
    assert.equal(state.players[holder === "p1" ? "p2" : "p1"].resources.food ?? 0, 0);
    fed += disbanded;
  }
  assert.ok(fed > 0);
});

test("Counterattack costs the attacker 3 strength, feeds Great Feasts, and does nothing against the Veil of the Deep", () => {
  const attack = (veil: boolean) => {
    const state = field({ strength: [3, 3], before: world => { card(world, "great-feasts"); if (veil) card(world, "veil-of-the-deep"); } });
    state.subterfuge = { deck: [], discard: [], hands: { p2: ["counterattack"] } } as never;
    ok(declare(state, {}));
    if (veil) {
      assert.match(answer(state, { respond: { counterattack: true } }) ?? "", /cannot play Counterattack/);
      ok(answer(state, {}));
    } else ok(answer(state, { respond: { counterattack: true } }));
    return state;
  };
  const hit = attack(false);
  assert.equal(hit.armies.some(army => army.owner === "p1"), false);
  assert.equal(hit.players.p1.resources.food, 1);
  assert.deepEqual(hit.subterfuge!.hands.p2, []);
  const veiled = attack(true);
  assert.deepEqual(veiled.subterfuge!.hands.p2, ["counterattack"]);
  assert.ok(reportOf(veiled).attacker.dice.length > 0);
});

// --- Other characters ---

test("Izz'Ether keeps the Trade Treaties of his player through Lapsed Treaties, held and given, connected or not", () => {
  for (const izz of [null, "p1", "hostage"]) {
    const state = blank("plains", "event");
    state.players.p3 = { id: "p3", username: "p3", connected: true, resources: {} };
    state.order.push("p3");
    village(state, "p1", HOME);
    village(state, "p2", FAR);
    if (izz) own(state, "izz-ether");
    if (izz === "hostage") state.cards["izz-ether"].hostageOf = "p3";
    const event = state.items.find(item => item.def === "lapsed-treaties")!;
    const held = addItem(state, "trade-treaty", "court:p1", "p1", "p2");
    const given = addItem(state, "trade-treaty", "court:p2", "p2", "p1");
    const others = addItem(state, "trade-treaty", "court:p3", "p3", "p2");
    ok(dispatch(state, act("activateEvent", "p1", { def: "lapsed-treaties" })));
    assert.equal(state.items.includes(held), izz === "p1");
    assert.equal(state.items.includes(given), izz === "p1");
    assert.equal(state.items.includes(others), false);
    assert.equal(event.tapped, true);
  }
});

test("Lapsed Treaties cannot be activated when only treaties kept by Izz'Ether are unconnected", () => {
  const state = blank("plains", "event");
  own(state, "izz-ether");
  addItem(state, "trade-treaty", "court:p2", "p2", "p1");
  assert.notEqual(dispatch(state, act("activateEvent", "p1", { def: "lapsed-treaties" })), null);
});

test("Herne harvests 2 food on a forest with 3 relics", () => {
  const harvest = (relic: number, terrain: string, character: string) => {
    const state = blank(terrain, "control");
    addItem(state, "harvest", "board:phase");
    own(state, "herne");
    own(state, "hazir");
    state.players.p1.resources = { relic };
    ok(dispatch(state, act("harvest", "p1", { kind: "character", card: character, army: addArmy(state, "p1", HOME).id })));
    const { lumber = 0, food = 0 } = state.players.p1.resources;
    return { lumber, food };
  };
  assert.deepEqual(harvest(3, "forest", "herne"), { lumber: 0, food: 2 });
  assert.deepEqual(harvest(2, "forest", "herne"), { lumber: 1, food: 0 });
  assert.deepEqual(harvest(3, "farmland", "herne"), { lumber: 0, food: 1 });
  assert.deepEqual(harvest(3, "forest", "hazir"), { lumber: 1, food: 0 });
});

test("Njarny gains 1 mana when he is the one who Reclaims", () => {
  for (const [character, mana] of [["njarny", 1], ["hans", 0]] as const) {
    const state = blank("plains", "expansion");
    addItem(state, "reclaim", "board:phase");
    own(state, "njarny");
    own(state, "hans");
    const building = village(state, "p1", HOME);
    addArmy(state, "p1", HOME);
    state.blocks = [{ tile: HOME, kind: "relic" }];
    ok(dispatch(state, act("reclaim", "p1", { kind: "character", card: character, building: building.id })));
    assert.equal(state.players.p1.resources.mana ?? 0, mana);
    assert.equal(state.players.p1.resources.relic, 1);
    assert.equal(state.play!.turn, "p2");
  }
});

test("Loong's Long Reach makes his power 6 for 1 influence, only when he makes the Move", () => {
  const state = blank();
  addItem(state, "move", "board:phase");
  own(state, "loong");
  own(state, "saga");
  const army = addArmy(state, "p1", HOME).id;
  const go = (id: string, longReach?: boolean) => dispatch(state, act("activateMove", "p1", { kind: "character", card: id, army, ...(longReach ? { longReach } : {}) }));
  assert.match(go("loong", true) ?? "", /influence/);
  state.players.p1.resources.influence = 2;
  assert.match(go("saga", true) ?? "", /Loong/);
  ok(go("loong", true));
  assert.equal(state.play!.move!.speed, 12);
  assert.equal(state.players.p1.resources.influence, 1);
  state.play!.move = null;
  again(state);
  ok(go("loong"));
  assert.equal(state.play!.move!.speed, 4);
  assert.equal(state.players.p1.resources.influence, 1);
});

test("Trotskyr's power is the number of his player's Forts at Seasons Change, up to 5", () => {
  const state = blank();
  own(state, "trotskyr");
  addBuilding(state, { def: "fort", owner: "p2", kind: "center", tile: FAR } as never);
  const powers = [];
  for (let forts = 0; forts <= 6; forts++) {
    if (forts) addBuilding(state, { def: "fort", owner: "p1", kind: "center", tile: tileIndex(6, forts * 2) } as never);
    hammersSeasons(state);
    powers.push(characterPower(state, "p1", "trotskyr", 0));
  }
  assert.deepEqual(powers, [0, 1, 2, 3, 4, 5, 5]);
});

test("Grog: the d3 decides between growing an army, marching one to a desert and untapping a character", () => {
  const seen = new Set<string>();
  for (const seed of SEEDS) {
    const state = blank("plains", "expansion");
    state.tiles[NEXT].terrain = "desert";
    own(state, "grog-og-n-zog");
    own(state, "steen");
    state.cards.steen.tapped = true;
    const army = addArmy(state, "p1", HOME, 1);
    state.rng = createRng(seed);
    ok(ability(state, "grog-og-n-zog", { grow: army.id, marchArmy: army.id, marchTile: NEXT, untap: "steen" }));
    const result = [army.strength === 2 ? "grow" : "", army.tile === NEXT ? "march" : "", state.cards.steen.tapped ? "" : "untap"].filter(Boolean);
    assert.equal(result.length, 1);
    seen.add(result[0]);
    assert.equal(state.cards["grog-og-n-zog"].tapped, true);
  }
  assert.deepEqual([...seen].sort(), ["grow", "march", "untap"]);
});

test("Horned Hoof tramples an adjacent army of strength 1 for 1 mana and breaks treaties", () => {
  const state = blank();
  own(state, "horned-hoof");
  addArmy(state, "p1", HOME, 1);
  const enemy = addArmy(state, "p2", NEXT, 1);
  const strong = addArmy(state, "p2", neighbors(HOME)[1], 2);
  const far = addArmy(state, "p2", FAR, 1);
  addItem(state, "access-treaty", "court:p2", "p2", "p1");
  assert.match(ability(state, "horned-hoof", { army: enemy.id }) ?? "", /mana/);
  state.players.p1.resources.mana = 1;
  for (const wrong of [strong, far, state.armies[0]]) assert.notEqual(ability(state, "horned-hoof", { army: wrong.id }), null);
  ok(ability(state, "horned-hoof", { army: enemy.id }));
  assert.deepEqual(state.armies.map(army => army.id), [state.armies[0].id, strong.id, far.id]);
  assert.equal(state.players.p1.resources.mana, 0);
  assert.equal(holds(state, "access-treaty", "p2"), 0);
  assert.equal(state.play!.turn, "p2");
});

test("Dinker makes each of his three trades", () => {
  for (const [pay, gain] of [["food", "stone"], ["stone", "gold"], ["gold", "food"]]) {
    const state = blank();
    own(state, "dinker");
    assert.notEqual(ability(state, "dinker", { pay }), null);
    state.players.p1.resources = { [pay]: 1 };
    ok(ability(state, "dinker", { pay }));
    assert.deepEqual(state.players.p1.resources, { [pay]: 0, [gain]: 1 });
  }
});

test("Torke needs exactly 4 technologies", () => {
  const state = blank();
  own(state, "torke");
  for (const def of ["market-construction", "wall-construction", "smith-construction"]) card(state, def);
  assert.match(ability(state, "torke") ?? "", /4 technologies/);
  card(state, "mountain-movement");
  ok(ability(state, "torke"));
  assert.equal(state.players.p1.resources.gear, 1);
});

test("Prishna needs 3 virtue", () => {
  for (const virtue of [2, 3]) {
    const state = blank("plains", "expansion");
    own(state, "prishna");
    withVirtue(state, "p1", virtue);
    state.players.p1.resources = { gold: 1, lumber: 1, stone: 1, food: 1 };
    const error = ability(state, "prishna");
    if (virtue < 3) assert.match(error ?? "", /3 virtue/);
    else { ok(error); assert.deepEqual(state.players.p1.resources, { gold: 0, lumber: 0, stone: 0, food: 0, mana: 2 }); }
  }
});

test("Grand Works needs Yamanano and 1 influence", () => {
  const state = blank("plains", "event");
  state.play!.council = { activator: "p1", laws: ["a", "b", "c"], voters: ["p1", "p2"], votes: {} } as never;
  const vote = () => dispatch(state, act("vote", "p1", { law: "a", grand: true }));
  state.players.p1.resources.influence = 1;
  assert.match(vote() ?? "", /Yamanano/);
  own(state, "yamanano");
  state.players.p1.resources.influence = 0;
  assert.match(vote() ?? "", /influence/);
  state.players.p1.resources.influence = 1;
  ok(vote());
  assert.equal(state.players.p1.resources.influence, 0);
});

test("Lumon forces Access, Trade and Peace Treaties, and Diplomats gives mana, gold and a gear for them", () => {
  for (const [treaty, gift] of [["access", "mana"], ["trade", "gold"], ["peace", "gear"], ["vassal", null]] as const) {
    const state = blank();
    village(state, "p1", HOME);
    village(state, "p2", NEXT);
    own(state, "lumon");
    own(state, "doropolopolos");
    card(state, "diplomats");
    card(state, `${treaty}-diplomacy`);
    withVirtue(state, "p1", 4);
    const force = (extra: Record<string, unknown> = {}) => ability(state, "lumon", { player: "p2", treaty, ...(treaty === "peace" ? { duration: 10 } : {}), ...extra });
    state.players.p1.resources.mana = 3;
    assert.match(force() ?? "", /4 mana/);
    state.players.p1.resources.mana = 4;
    if (treaty === "peace") for (const duration of [0, 11, 1.5]) assert.match(force({ duration }) ?? "", /1 to 10/);
    ok(force());
    const item = state.items.find(entry => entry.def === `${treaty}-treaty` && entry.zone === "court:p2")!;
    assert.equal(item.giver, "p1");
    assert.equal(item.duration, treaty === "peace" ? 10 : undefined);
    assert.equal(state.players.p1.resources.mana, 0);
    assert.deepEqual(state.players.p2.resources, gift ? { [gift]: 1 } : {});
    // Doropolopolos also learns from a Trade Treaty that was forced.
    assert.equal(state.players.p1.resources.gear ?? 0, treaty === "trade" ? 1 : 0);
  }
});

test("Lumon needs 4 virtue", () => {
  const state = blank();
  own(state, "lumon");
  card(state, "access-diplomacy");
  withVirtue(state, "p1", 3);
  state.players.p1.resources.mana = 4;
  assert.match(ability(state, "lumon", { player: "p2", treaty: "access" }) ?? "", /4 virtue/);
});

test("Doropolopolos gains 1 gear when a Barter gives his Trade Treaty to someone for the first time", () => {
  const state = blank();
  village(state, "p1", HOME);
  village(state, "p2", NEXT);
  own(state, "doropolopolos");
  own(state, "saga");
  addItem(state, "barter", "board:phase");
  card(state, "trade-diplomacy");
  const barter = () => {
    ok(dispatch(state, act("barter", "p1", { kind: "character", card: "saga", to: "p2", mint: [{ def: "trade-treaty", giver: "from" }] })));
    ok(dispatch(state, act("barterRespond", "p2", { accept: true })));
  };
  barter();
  assert.equal(state.players.p1.resources.gear, 1);
  state.items = state.items.filter(item => item.def !== "trade-treaty");
  again(state);
  barter();
  assert.equal(state.players.p1.resources.gear, 1);
});

test("Aurosphoros and Daxgrim break treaties, and armies without strength left are removed", () => {
  const ark = blank("plains", "control");
  own(ark, "aurosphoros");
  addBuilding(ark, { def: "the-ark", owner: "p1", kind: "center", tile: HOME } as never);
  const target = addArmy(ark, "p2", NEXT, 3);
  addItem(ark, "peace-treaty", "court:p2", "p2", "p1");
  ark.players.p1.resources.mana = 2;
  ok(ability(ark, "aurosphoros", { army: target.id }));
  assert.equal(ark.armies.length, 0);
  assert.equal(holds(ark, "peace-treaty", "p2"), 0);
  assert.equal(holds(ark, "peace-ban", "p1"), 1);

  const hammers = blank("plains", "control");
  own(hammers, "daxgrim");
  village(hammers, "p1", HOME);
  for (const side of [0, 1]) addBuilding(hammers, { def: "brewery", owner: "p1", kind: "slice", tile: HOME, side } as never);
  const mine = addArmy(hammers, "p1", HOME, 1);
  const theirs = addArmy(hammers, "p2", NEXT, 1);
  addItem(hammers, "peace-treaty", "court:p2", "p2", "p1");
  hammers.players.p1.resources.gold = 2;
  ok(ability(hammers, "daxgrim", { from: theirs.id, to: mine.id }));
  assert.deepEqual(hammers.armies.map(army => [army.owner, army.strength]), [["p1", 2]]);
  assert.equal(holds(hammers, "peace-treaty", "p2"), 0);
});

test("Nitrosium's Sabotage and the ability borrowed by Birchawe end with the round", () => {
  const state = blank();
  own(state, "nitrosium");
  own(state, "birchawe");
  own(state, "daegobark", "p2");
  addArmy(state, "p1", HOME);
  const target = village(state, "p2", NEXT);
  state.players.p1.resources.mana = 3;
  ok(ability(state, "nitrosium", { building: target.id }));
  state.play!.turn = "p1";
  state.play!.phase = "expansion";
  ok(ability(state, "birchawe", { target: "daegobark" }));
  assert.deepEqual(state.sabotaged, [target.id]);
  assert.deepEqual(state.borrowed, { birchawe: "daegobark" });
  beginChapterPlay(state);
  assert.equal(state.sabotaged, undefined);
  assert.equal(state.borrowed, undefined);
});

test("Sunumo reaches buildings within 3 tiles of an army, not 4", () => {
  for (const distance of [3, 4]) {
    const state = blank();
    own(state, "sunumo");
    state.players.p1.resources.mana = 3;
    const target = state.tiles.findIndex((_, tile) => tileDistance(HOME, tile) === distance);
    state.tiles[neighbors(target).find(tile => tileDistance(HOME, tile) === distance + 1)!].terrain = "ocean";
    const building = village(state, "p2", target);
    addArmy(state, "p1", HOME);
    const error = ability(state, "sunumo", { building: building.id });
    assert.equal(error === null, distance === 3);
    assert.equal(state.buildings.length, distance === 3 ? 0 : 1);
  }
});

// --- Faction effects ---

test("Expansionists: a village on farmland, which produces 1 food there", () => {
  const state = blank("farmland");
  card(state, "village");
  addArmy(state, "p1", HOME);
  assert.match(placementError(state, "p1", "village", { tile: HOME }) ?? "", /plains or snow/);
  const built = village(state, "p1", HOME);
  assert.equal(production(state, "p1").food ?? 0, 0);
  card(state, "expansionists");
  for (const def of ["village", "city"]) { built.def = def; assert.equal(production(state, "p1").food, 1); }
  state.tiles[HOME].terrain = "plains";
  assert.equal(production(state, "p1").food ?? 0, 0);
  state.tiles[HOME].terrain = "farmland";
  state.buildings = [];
  ok(placementError(state, "p1", "village", { tile: HOME }));
  state.tiles[HOME].terrain = "desert";
  assert.notEqual(placementError(state, "p1", "village", { tile: HOME }), null);
});

test("Rice Fields: a worksite next to plains, which produces 1 food", () => {
  const state = blank();
  card(state, "worksite");
  village(state, "p1", HOME);
  assert.match(placementError(state, "p1", "worksite", { tile: HOME, side: 0 }) ?? "", /Worksite/);
  addBuilding(state, { def: "worksite", owner: "p1", kind: "slice", tile: HOME, side: 1 } as never);
  assert.equal(production(state, "p1").food ?? 0, 0);
  card(state, "rice-fields");
  ok(placementError(state, "p1", "worksite", { tile: HOME, side: 0 }));
  assert.deepEqual(production(state, "p1"), { food: 1 });
  for (const tile of neighbors(HOME)) state.tiles[tile].terrain = "mountain";
  assert.deepEqual(production(state, "p1"), { stone: 1 });
});

test("Arctic: Attrition spares the armies of its holder", () => {
  const state = blank("snow");
  card(state, "arctic");
  addArmy(state, "p1", HOME, 2);
  addArmy(state, "p2", FAR, 2);
  applyAttrition(state);
  assert.deepEqual(state.armies.map(army => army.strength), [2, 1]);
});

test("Snow Strider: snow to snow costs a half, and the ends of a column are adjacent", () => {
  const state = blank("snow");
  const top = tileIndex(0, 5);
  const bottom = tileIndex(ROWS - 1, 5);
  assert.equal(stepCost(state, "p1", HOME, NEXT), 2);
  assert.equal(adjacent(state, "p1", top).includes(bottom), false);
  card(state, "snow-strider");
  assert.equal(stepCost(state, "p1", HOME, NEXT), 1);
  assert.equal(stepCost(state, "p2", HOME, NEXT), 2);
  assert.ok(adjacent(state, "p1", top).includes(bottom) && adjacent(state, "p1", bottom).includes(top));
  assert.equal(adjacent(state, "p2", top).includes(bottom), false);
  assert.ok(legalSteps(state, addArmy(state, "p1", top), 2).some(step => step.tile === bottom));
  state.tiles[NEXT].terrain = "plains";
  assert.equal(stepCost(state, "p1", HOME, NEXT), 2);
  assert.equal(stepCost(state, "p1", NEXT, HOME), 2);
});

test("Plaintsriders: plains to plains costs a half, for its holder only", () => {
  const state = blank();
  card(state, "plaintsriders");
  assert.equal(stepCost(state, "p1", HOME, NEXT), 1);
  assert.equal(stepCost(state, "p2", HOME, NEXT), 2);
  state.tiles[HOME].terrain = "forest";
  assert.equal(stepCost(state, "p1", HOME, NEXT), 2);
  assert.equal(stepCost(state, "p1", NEXT, HOME), 2);
});

test("Benthic Walkers walk over oceans for a half, and cannot Embark", () => {
  const state = blank();
  state.tiles[NEXT].terrain = "ocean";
  village(state, "p1", HOME);
  addBuilding(state, { def: "harbor", owner: "p1", kind: "slice", tile: HOME, side: 0 } as never);
  const army = addArmy(state, "p1", HOME);
  assert.equal(stepCost(state, "p1", HOME, NEXT), null);
  assert.deepEqual(embarkTiles(state, army), [NEXT]);
  card(state, "benthic-walkers");
  assert.equal(stepCost(state, "p1", HOME, NEXT), 1);
  assert.deepEqual(embarkTiles(state, army), []);
  assert.ok(legalSteps(state, army, 1).some(step => step.tile === NEXT));
});

test("Influential: revoke a law for 1 influence with one card, and gain 1 when somebody else revokes", () => {
  const state = blank("plains", "expansion");
  addItem(state, "revoke", "board:phase");
  own(state, "beiliu");
  const revoke = (extra: Record<string, unknown> = {}) => dispatch(state, act("revoke", "p1", { kind: "character", card: "beiliu", ...extra }));
  state.laws = { deck: [], discard: [], enacted: "stockpiles" };
  state.players.p1.resources.influence = 1;
  assert.match(revoke({ influence: true }) ?? "", /Influential/);
  card(state, "influential");
  assert.match(revoke() ?? "", /power/);
  state.players.p1.resources.influence = 0;
  assert.notEqual(revoke({ influence: true }), null);
  state.players.p1.resources.influence = 1;
  ok(revoke({ influence: true }));
  assert.equal(state.players.p1.resources.influence, 0);
  assert.equal(state.laws.enacted, null);
  assert.deepEqual(state.laws.discard, ["stockpiles"]);
  assert.equal(state.cards.beiliu.tapped, true);

  // Revoked by p1: only the other holders gain influence.
  again(state);
  state.play!.phase = "expansion";
  state.laws.enacted = "stockpiles";
  state.players.p1.resources.influence = 1;
  card(state, "influential", "p2");
  ok(revoke({ influence: true }));
  assert.equal(state.players.p2.resources.influence, 1);
  assert.equal(state.players.p1.resources.influence, 0);
});

test("Relic Seekers always find a relic when they Explore ruins", () => {
  const found = (seekers: boolean) => new Set(SEEDS.map(seed => {
    const state = blank("plains", "control");
    addItem(state, "explore", "board:phase");
    own(state, "hazir");
    if (seekers) card(state, "relic-seekers");
    state.blocks = [{ tile: HOME, kind: "ruins" }];
    const army = addArmy(state, "p1", HOME);
    state.rng = createRng(seed);
    ok(dispatch(state, act("explore", "p1", { kind: "character", card: "hazir", army: army.id })));
    return state.blocks![0]?.kind ?? "warp";
  }));
  assert.deepEqual([...found(true)], ["relic"]);
  assert.deepEqual([...found(false)].sort(), ["relic", "treasure", "warp"]);
});

test("Underwater Cult: Build asks for a dedication and the village keeps it", () => {
  const state = blank("ocean", "expansion");
  for (const def of ["underwater-cult", "benthic-walkers", "village"]) card(state, def);
  addItem(state, "build", "board:phase");
  own(state, "hans");
  addArmy(state, "p1", HOME);
  state.players.p1.resources = { gold: 9, lumber: 9, stone: 9, food: 9 };
  const build = (dedication?: string) => dispatch(state, act("build", "p1", { kind: "character", card: "hans", def: "village", place: { tile: HOME }, extra: [], basic: {}, ...(dedication ? { dedication } : {}) }));
  assert.match(build() ?? "", /Dedicate/);
  assert.match(build("mana") ?? "", /Dedicate/);
  ok(build("stone"));
  assert.equal(state.buildings[0].dedication, "stone");
  addBuilding(state, { def: "worksite", owner: "p1", kind: "slice", tile: HOME, side: 0 } as never);
  assert.equal(production(state, "p1").stone, 1);
});

test("Nomads moves the village with everything inside it, keeps 3 tiles distance, taps the card and ends the turn", () => {
  const state = blank("snow");
  card(state, "nomads");
  own(state, "saga");
  const home = village(state, "p1", HOME);
  addBuilding(state, { def: "market", owner: "p1", kind: "slice", tile: HOME, side: 0 } as never);
  const close = neighbors(HOME).map(tile => state.tiles.findIndex((_, other) => tileDistance(tile, other) === 2 && tileDistance(HOME, other) === 3))[0];
  village(state, "p2", close);
  const go = (tile: number) => dispatch(state, act("nomads", "p1", { kind: "character", card: "saga", village: home.id, tile }));
  const blocked = neighbors(HOME).filter(tile => tileDistance(tile, close) < 3);
  const free = neighbors(HOME).filter(tile => tileDistance(tile, close) >= 3);
  assert.ok(blocked.length > 0 && free.length > 0);
  for (const tile of blocked) assert.notEqual(go(tile), null);
  state.tiles[free[0]].terrain = "plains";
  assert.notEqual(go(free[0]), null);
  state.tiles[free[0]].terrain = "snow";
  ok(go(free[0]));
  assert.deepEqual(state.buildings.filter(building => building.owner === "p1").map(building => building.tile), [free[0], free[0]]);
  assert.equal(state.cards.saga.tapped, true);
  assert.equal(state.play!.turn, "p2");
});

test("Drifting Citadel taps the card and ends the turn", () => {
  const state = blank();
  card(state, "drifting-citadel");
  own(state, "saga");
  const ark = addBuilding(state, { def: "the-ark", owner: "p1", kind: "center", tile: HOME } as never);
  ok(dispatch(state, act("driftingCitadel", "p1", { kind: "character", card: "saga", tile: NEXT })));
  assert.equal(ark.tile, NEXT);
  assert.equal(state.cards.saga.tapped, true);
  assert.equal(state.play!.turn, "p2");
});

test("Whispered Gifts takes the card out of the subterfuge deck", () => {
  const state = blank("plains", "event");
  state.world!.kinPicks.p1 = "deepones";
  addItem(state, "whispered-gifts", "board:phase", "p1");
  state.subterfuge = { deck: ["bank-heist", "retaliation"], discard: [], hands: {} } as never;
  ok(dispatch(state, act("activateEvent", "p1", { def: "whispered-gifts", to: "p2", card: "bank-heist" })));
  assert.deepEqual(state.subterfuge!.deck, ["retaliation"]);
  assert.deepEqual(state.subterfuge!.hands.p2, ["bank-heist"]);
});

test("Ruthless Capitalists: both Trade Treaties count for Doropolopolos, and the turn ends", () => {
  for (const holder of ["p1", "p2"]) {
    const state = blank();
    village(state, "p1", HOME);
    village(state, "p2", NEXT);
    card(state, "ruthless-capitalists");
    own(state, "saga");
    own(state, "doropolopolos", holder);
    state.players.p1.resources.tradegood = 3;
    ok(dispatch(state, act("ruthless", "p1", { kind: "character", card: "saga", target: "p2" })));
    assert.equal(state.players[holder].resources.gear, 1);
    assert.equal(state.play!.turn, "p2");
  }
});

test("Ruthless Capitalists: the Trade Treaty you receive counts for Tradespeople", () => {
  for (const holder of ["p1", "p2"]) {
    const state = blank();
    village(state, "p1", HOME);
    village(state, "p2", NEXT);
    card(state, "ruthless-capitalists");
    card(state, "tradespeople", holder);
    own(state, "saga");
    state.players.p1.resources.tradegood = 3;
    ok(dispatch(state, act("ruthless", "p1", { kind: "character", card: "saga", target: "p2" })));
    assert.equal(state.players[holder].resources.gold, 1);
  }
});

test("Salvage gives back 2 basic resources of your choice for a worksite", () => {
  for (const salvage of [true, false]) {
    const state = blank("plains", "expansion");
    addItem(state, "demolish", "board:phase");
    own(state, "hans");
    if (salvage) card(state, "salvage");
    village(state, "p1", HOME);
    addArmy(state, "p1", HOME);
    const worksite = addBuilding(state, { def: "worksite", owner: "p1", kind: "slice", tile: HOME, side: 0 } as never);
    const demolish = (basic?: unknown) => dispatch(state, act("demolish", "p1", { kind: "character", card: "hans", building: worksite.id, extra: [], ...(basic ? { basic } : {}) }));
    const options = demolishOptions(state, "p1");
    assert.equal(options.find(option => option.building === worksite.id)!.salvage, salvage ? 2 : undefined);
    assert.equal(options.find(option => option.building !== worksite.id)!.salvage, undefined);
    if (salvage) {
      for (const wrong of [undefined, { stone: 1 }, { stone: 3 }]) assert.match(demolish(wrong) ?? "", /choose 2/);
      for (const wrong of [{ mana: 2 }, { stone: 3, food: -1 }, { stone: 0.5, food: 1.5 }]) assert.match(demolish(wrong) ?? "", /gold, lumber, stone and food/);
      assert.ok(state.buildings.includes(worksite));
    }
    ok(demolish(salvage ? { stone: 1, food: 1 } : undefined));
    assert.equal(state.buildings.includes(worksite), false);
    assert.deepEqual(state.players.p1.resources, salvage ? { stone: 1, food: 1 } : {});
  }
});

test("resources that are named with a Demolish give nothing extra when the cost was fixed, or without Salvage", () => {
  for (const salvage of [true, false]) {
    const state = blank("plains", "expansion");
    addItem(state, "demolish", "board:phase");
    own(state, "hans");
    if (salvage) card(state, "salvage");
    const built = village(state, "p1", HOME);
    addArmy(state, "p1", HOME);
    ok(dispatch(state, act("demolish", "p1", { kind: "character", card: "hans", building: built.id, extra: [], basic: { gold: 9 } })));
    assert.deepEqual(state.players.p1.resources, salvage ? { lumber: 2, food: 2 } : {});
  }
});

test("Anant with 7 virtue keeps Bulu, without a choice and without paying influence", () => {
  const outcomes = (virtue: number, influence: number, side: "attacker" | "defender") => SEEDS.map(seed => {
    const owner = side === "attacker" ? "p1" : "p2";
    const state = fightOut({ [side]: "bulu", seed, before: world => {
      own(world, "anant", owner);
      withVirtue(world, owner, virtue);
      world.players[owner].resources.influence = influence;
    } });
    return { hit: reportOf(state)[side].unblocked > 0, asked: state.play!.reactions?.some(reaction => reaction.kind === "bulu") ?? false, owner: state.cards.bulu.owner === owner, influence: state.players[owner].resources.influence };
  }).filter(outcome => outcome.hit);
  for (const side of ["attacker", "defender"] as const) {
    for (const influence of [0, 1]) {
      const kept = outcomes(7, influence, side);
      assert.ok(kept.length > 0);
      for (const outcome of kept) assert.deepEqual(outcome, { hit: true, asked: false, owner: true, influence });
    }
    assert.ok(outcomes(6, 1, side).every(outcome => outcome.asked));
    assert.ok(outcomes(6, 0, side).every(outcome => !outcome.owner));
  }
});

// --- Only for those who have the card, and the last steps of longer effects ---

test("Grand Works adds exactly 3 votes to the law", () => {
  for (const grand of [false, true]) {
    const state = blank("plains", "event");
    village(state, "p1", HOME);
    for (const tile of [FAR, tileIndex(2, 8), tileIndex(2, 14)]) village(state, "p2", tile);
    own(state, "yamanano");
    state.players.p1.resources.influence = 1;
    state.play!.council = { activator: "p1", laws: ["stockpiles", "block-inquiry", "general-blockade"], voters: ["p1", "p2"], votes: {} } as never;
    ok(dispatch(state, act("vote", "p1", { law: "stockpiles", ...(grand ? { grand } : {}) })));
    ok(dispatch(state, act("vote", "p2", { law: "block-inquiry" })));
    assert.deepEqual(state.play!.councilResult!.tally, { stockpiles: grand ? 4 : 1, "block-inquiry": 3, "general-blockade": 0 });
    assert.equal(state.laws!.enacted, grand ? "stockpiles" : "block-inquiry");
    // Without Influential nobody gains influence for their vote.
    assert.equal(state.players.p2.resources.influence ?? 0, 0);
  }
});

test("Dolomor Darkeye turns a won Battle's Counterattack on the army his player picks", () => {
  let struck = 0;
  for (const seed of SEEDS) {
    // The Veil of the Deep keeps the Counterattack from being played against the attacker, so it is still in the hand after the battle.
    const state = fightOut({ attacker: "dolomor-darkeye", strength: [3, 2], seed, before: world => {
      card(world, "veil-of-the-deep");
      addArmy(world, "p2", FAR, 3);
      world.subterfuge = { deck: [], discard: [], hands: { p2: ["counterattack"] } } as never;
    } });
    if (state.play!.reactions?.[0]?.kind !== "dolomor") continue;
    struck++;
    const far = state.armies.find(army => army.tile === FAR)!;
    const others = state.armies.filter(army => army !== far).map(army => [army.id, army.strength]);
    ok(dispatch(state, act("reactionRespond", "p1", { choices: ["0"] })));
    assert.equal(state.play!.reactions![0].kind, "dolomor-army");
    assert.equal(state.play!.reactions![0].owner, "p1");
    ok(dispatch(state, act("reactionRespond", "p1", { choices: [far.id] })));
    assert.deepEqual(state.armies.map(army => [army.id, army.strength]), others);
    assert.deepEqual(state.subterfuge!.hands.p2, []);
    assert.equal(state.play!.battle, null);
  }
  assert.ok(struck > 0);
});

test("passive faction effects do nothing for players without the card", () => {
  // Salvage.
  const demolish = blank("plains", "expansion");
  addItem(demolish, "demolish", "board:phase");
  own(demolish, "hans");
  const built = village(demolish, "p1", HOME);
  addArmy(demolish, "p1", HOME);
  ok(dispatch(demolish, act("demolish", "p1", { kind: "character", card: "hans", building: built.id, extra: [] })));
  assert.deepEqual(demolish.players.p1.resources, {});

  // Tradespeople and Doropolopolos.
  const barter = blank();
  village(barter, "p1", HOME);
  village(barter, "p2", NEXT);
  own(barter, "saga");
  addItem(barter, "barter", "board:phase");
  card(barter, "trade-diplomacy");
  ok(dispatch(barter, act("barter", "p1", { kind: "character", card: "saga", to: "p2", mint: [{ def: "trade-treaty", giver: "from" }] })));
  ok(dispatch(barter, act("barterRespond", "p2", { accept: true })));
  assert.deepEqual([barter.players.p1.resources, barter.players.p2.resources], [{}, {}]);

  // Technomancers.
  const tech = blank();
  addItem(tech, "publicize", "board:phase");
  own(tech, "saga");
  const known = card(tech, "market-construction", "p2");
  tech.players.p1.resources.gear = 9;
  ok(dispatch(tech, act("publicize", "p1", { kind: "character", card: "saga", tech: known.id })));
  assert.equal(tech.players.p2.resources.gear ?? 0, 0);
  assert.equal(tech.play!.turn, "p2");
});

test("Student of the Ways protects Faction Treaties only, and only for its holder", () => {
  for (const holder of [null, "p1", "p2"]) {
    const state = field({ before: world => {
      if (holder) card(world, "student-of-the-ways", holder);
      for (const def of ["faction-treaty", "access-treaty"]) addItem(world, def, "court:p2", "p2", "p1");
    } });
    ok(declare(state, {}));
    ok(answer(state, {}));
    assert.equal(holds(state, "access-treaty", "p2"), 0);
    assert.equal(holds(state, "faction-treaty", "p2"), holder === "p1" ? 1 : 0);
  }
});

test("Influential keeps the Expansion phase open when a law can only be revoked with influence", () => {
  for (const influence of [0, 1]) {
    const state = blank("plains", "expansion");
    addItem(state, "revoke", "board:phase");
    own(state, "beiliu");
    card(state, "influential");
    state.laws = { deck: [], discard: [], enacted: "stockpiles" };
    state.players.p1.resources.influence = influence;
    assert.equal(canExpand(state, "p1"), influence === 1);
  }
});

test("mountains, deserts and rivers cost more to cross without the movement technology", () => {
  const cost = (terrain: string, tech: string | null, river = false) => {
    const state = blank();
    state.tiles[NEXT].terrain = terrain as never;
    if (river) state.world!.rivers = { [sideEdge(HOME, sideBetween(HOME, NEXT)!)]: 1 };
    if (tech) card(state, tech);
    return stepCost(state, "p1", HOME, NEXT);
  };
  assert.deepEqual([cost("mountain", null), cost("mountain", "mountain-movement")], [6, 2]);
  assert.deepEqual([cost("desert", null), cost("desert", "desert-movement")], [4, 2]);
  assert.deepEqual([cost("plains", null, true), cost("plains", "river-movement", true)], [4, 2]);
});

test("the Grand Observatory costs 3 of every basic resource and grants the chosen Faction Treaties", () => {
  const state = blank("plains", "expansion");
  addItem(state, "build", "board:phase");
  card(state, "grand-observatory");
  own(state, "hans");
  village(state, "p1", HOME, "city");
  const build = () => dispatch(state, act("build", "p1", { kind: "character", card: "hans", def: "grand-observatory", place: { tile: HOME, side: 0 }, extra: [], basic: {}, kins: ["ark"] }));
  for (const short of ["gold", "lumber", "stone", "food"]) {
    state.players.p1.resources = { gold: 4, lumber: 4, stone: 4, food: 4, [short]: 2 };
    assert.match(build() ?? "", new RegExp(`3 ${short}`));
  }
  state.players.p1.resources = { gold: 4, lumber: 4, stone: 4, food: 4 };
  ok(build());
  assert.deepEqual(state.players.p1.resources, { gold: 1, lumber: 1, stone: 1, food: 1 });
  assert.ok(state.buildings.some(building => building.def === "grand-observatory"));
  assert.deepEqual(state.items.filter(item => item.def === "faction-treaty").map(item => item.giver), ["kin:ark"]);
});

test("every blueprint costs resources that exist", () => {
  const known = ["gold", "lumber", "stone", "food", "gear", "mana", "relic"];
  for (const blueprint of CARDS.filter(entry => entry.kind === "blueprint")) {
    for (const resource of Object.keys(blueprintInfo(blueprint.id)?.cost.resources ?? {})) assert.ok(known.includes(resource), `${blueprint.id}: ${resource}`);
  }
});

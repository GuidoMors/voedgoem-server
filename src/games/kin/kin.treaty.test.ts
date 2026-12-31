import assert from "node:assert/strict";
import { test } from "node:test";
import { createState, dispatch, tilePlacer } from "./engine";
import { kin } from "./index";
import { eligibleCharacters, characterPicker, characterRound } from "./draft";
import { addItem, hasCard } from "./cards";
import { legalSteps, sourcesFor } from "./play";
import { createRng, nextInt } from "./rng";
import { setupChoices } from "./setup";
import { barterInfo, breakOnAttack, connected, lapsedTreaties, seasonsChangeTreaties } from "./treaties";
import { answerRiverToll } from "./streams";
import { edgeId, neighbors, sideCorners, sideEdge, tileIndex, vertexNeighbors } from "./world";
import { promisesBrokenBy } from "./promises";
import type { Action, Item, KinState } from "./types";

const act = (type: string, id: string, extra: Record<string, unknown> = {}): Action => ({ type, actor: { id, username: id, isHost: id === "p1" }, ...extra });

function waterRouteState() {
  const state = createState(1);
  for (const id of ["p1", "p2"]) dispatch(state, act("join", id));
  dispatch(state, act("start", "p1"));
  for (const tile of state.tiles) tile.terrain = "plains";
  const home = tileIndex(6, 1), target = tileIndex(6, 9);
  state.buildings = [
    { id: "home", def: "village", kind: "tile", owner: "p1", tile: home },
    { id: "harbor", def: "harbor", kind: "slice", owner: "p1", tile: home, side: 1 },
    { id: "target", def: "village", kind: "tile", owner: "p2", tile: target }
  ];
  return { state, home, target };
}

function riverRoute(state: KinState, from: string, to: string) {
  const queue = [from], previous = new Map<string, string | null>([[from, null]]);
  for (let index = 0; index < queue.length && !previous.has(to); index++) {
    for (const next of vertexNeighbors(queue[index])) if (!previous.has(next)) {
      previous.set(next, queue[index]);
      queue.push(next);
    }
  }
  assert.ok(previous.has(to));
  for (let node = to; previous.get(node) !== null;) {
    const parent = previous.get(node)!;
    state.world!.rivers[edgeId(node, parent)] = true;
    node = parent;
  }
}

test("one Harbor connects through oceans to another player's tile building without a destination Harbor", () => {
  const { state } = waterRouteState();
  for (let col = 2; col <= 8; col++) state.tiles[tileIndex(6, col)].terrain = "ocean";
  assert.equal(connected(state, "p1", "p2"), true);
  assert.equal(connected(state, "p2", "p1"), true);
  addItem(state, "trade-diplomacy", "court:p1", "p1");
  assert.ok(barterInfo(state, "p1").targets[0].giveMintable.includes("trade"));
  state.tiles[tileIndex(6, 5)].terrain = "plains";
  assert.equal(connected(state, "p1", "p2"), false);
  state.tiles[tileIndex(6, 5)].terrain = "ocean";
  state.buildings[2].kind = "center";
  assert.equal(connected(state, "p1", "p2"), false, "water destinations must be tile buildings");
  state.buildings[2].kind = "tile";
  state.buildings = state.buildings.filter(building => building.def !== "harbor");
  assert.equal(connected(state, "p1", "p2"), false, "a water route needs a Harbor at one end");
});

test("one Harbor connects through a river, including a river on an adjacent edge", () => {
  const { state, home, target } = waterRouteState();
  riverRoute(state, sideCorners(home, 1)[0], sideCorners(target, 4)[0]);
  assert.equal(connected(state, "p1", "p2"), true);
  assert.equal(connected(state, "p2", "p1"), true);
  state.world!.rivers = {};
  assert.equal(connected(state, "p1", "p2"), false);
});

test("Harbor routes can travel from river to ocean and back into another river", () => {
  const { state, home, target } = waterRouteState();
  const water = tileIndex(6, 5);
  state.tiles[water].terrain = "ocean";
  riverRoute(state, sideCorners(home, 1)[0], sideCorners(water, 4)[0]);
  riverRoute(state, sideCorners(water, 1)[0], sideCorners(target, 4)[0]);
  assert.equal(connected(state, "p1", "p2"), true);
  state.tiles[water].terrain = "plains";
  assert.equal(connected(state, "p1", "p2"), false, "land cannot bridge separate rivers");
});

test("barter lists eligible treaties separately for each giver", () => {
  const state = createState(1);
  for (const id of ["p1", "p2"]) assert.equal(dispatch(state, act("join", id)), null);
  state.order = ["p1", "p2"];
  addItem(state, "peace-diplomacy", "court:p1", "p1");
  addItem(state, "access-diplomacy", "court:p2", "p2");
  let target = barterInfo(state, "p1").targets[0];
  assert.deepEqual(target.giveMintable, ["peace"]);
  assert.deepEqual(target.mintable, ["access"]);
  addItem(state, "access-ban", "court:p1", "p1");
  addItem(state, "peace-treaty", "court:p2", "p2", "p1");
  target = barterInfo(state, "p1").targets[0];
  assert.deepEqual(target.giveMintable, []);
  assert.deepEqual(target.mintable, []);
});

function playing(kinId: string): KinState {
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
  dispatch(state, act("pickKin", "p1", { kin: kinId }));
  for (let guard = 0; state.world!.step === "setup" && guard < 50; guard++) {
    const choices = setupChoices(state)!;
    dispatch(state, act("setupPlace", "p1", choices.tile !== null ? { side: choices.sides[0] } : { tile: choices.tiles[choices.tiles.length - 1] }));
  }
  while (state.world!.step === "characters") {
    const pick = eligibleCharacters(state, characterPicker(state)!, characterRound(state))[0];
    dispatch(state, act("pickCharacter", "p1", { character: pick.id }));
  }
  if (state.play!.phase === "event") dispatch(state, act("pass", "p1"));
  // A second player, who has no setup of their own: enough to barter with.
  state.order.push("p2");
  state.players.p2 = { id: "p2", username: "p2", connected: true, resources: {} };
  state.players.p1.resources.gold = 10;
  state.play!.turn = "p1";
  return state;
}

const tap = (state: KinState) => { for (const card of Object.values(state.cards)) card.tapped = false; for (const item of state.items) item.tapped = false; const source = sourcesFor(state, "p1", "discovery")[0]; return { kind: source.kind, card: source.id }; };
const give = (state: KinState, player: string, def: string, giver?: string) => addItem(state, def, `court:${player}`, player, giver);
const courtOf = (state: KinState, player: string, def: string) => state.items.filter(item => item.def === def && item.zone === `court:${player}`);

test("Kin sends each viewer their own identity and a pending barter offer to its recipient", () => {
  const state = playing("hammers");
  state.seats.push("p2");
  assert.equal(kin.perViewer, true);
  assert.equal(dispatch(state, act("barter", "p1", {
    ...tap(state), to: "p2", give: { resources: { gold: 4 } }, take: {}
  })), null);
  for (const id of ["p1", "p2"]) {
    const snapshot = kin.snapshot(state, id, new Set(["p1", "p2"]));
    assert.equal((snapshot.you as { id: string }).id, id);
    const world = snapshot.world as { play: { barter: { from: string; to: string } } };
    assert.equal(world.play.barter.from, "p1");
    assert.equal(world.play.barter.to, "p2");
  }
  assert.equal(kin.snapshot(state, "spectator", new Set()).you, null);
  assert.match(dispatch(state, act("pass", "p1")) ?? "", /answer/);
});

test("an accepted Barter moves resources, and a declined one only taps the card", () => {
  const state = playing("hammers");
  const source = tap(state);
  assert.equal(dispatch(state, act("barter", "p1", { ...source, to: "p2", give: { resources: { gold: 4 } }, take: {} })), null);
  assert.match(dispatch(state, act("pass", "p1")) ?? "", /answer/);
  assert.match(dispatch(state, act("barterRespond", "p1", { accept: true })) ?? "", /not for you/);
  assert.equal(dispatch(state, act("barterRespond", "p2", { accept: true })), null);
  assert.equal(state.players.p1.resources.gold, 6);
  assert.equal(state.players.p2.resources.gold, 4);

  state.play!.turn = "p1";
  assert.equal(dispatch(state, act("barter", "p1", { ...tap(state), to: "p2", give: { resources: { gold: 1 } }, take: {} })), null);
  assert.equal(dispatch(state, act("barterRespond", "p2", { accept: false })), null);
  assert.equal(state.players.p1.resources.gold, 6);
});

test("declining Barter transfers nothing, keeps its source tapped and ends the offering player's turn", () => {
  for (const kind of ["character", "item"] as const) {
    const state = playing("hammers");
    const character = sourcesFor(state, "p1", "discovery").find(source => source.kind === "character")!;
    const activation = give(state, "p1", "activation-discovery");
    const source = kind === "character" ? { kind, card: character.id } : { kind, card: activation.id };
    give(state, "p2", "activation-discovery");
    give(state, "p2", "trade-treaty", "p1");
    state.players.p2.resources.gold = 2;
    const before = structuredClone({ p1: state.players.p1.resources, p2: state.players.p2.resources });
    assert.equal(dispatch(state, act("barter", "p1", { ...source, to: "p2", give: { resources: { gold: 3 } }, take: { resources: { gold: 1 } } })), null);
    assert.equal(dispatch(state, act("barterRespond", "p2", { accept: false })), null);
    assert.equal(state.play!.barter, null);
    assert.equal(state.play!.turn, "p2");
    assert.equal(state.play!.phase, "discovery");
    assert.deepEqual(state.players.p1.resources, before.p1);
    assert.deepEqual(state.players.p2.resources, before.p2);
    assert.equal(kind === "character" ? state.cards[source.card].tapped : activation.tapped, true);
  }
});

test("a Barter checks what each side really has", () => {
  const state = playing("hammers");
  const base = { ...tap(state), to: "p2" };
  assert.match(dispatch(state, act("barter", "p1", { ...base, give: { resources: { gold: 99 } } })) ?? "", /does not have/);
  assert.match(dispatch(state, act("barter", "p1", { ...base, take: { resources: { gold: 1 } } })) ?? "", /does not have/);
  assert.match(dispatch(state, act("barter", "p1", { ...base })) ?? "", /Offer something/);
  assert.match(dispatch(state, act("barter", "p1", { ...base, give: { characters: ["nobody"] } })) ?? "", /not in that court/);
});

test("only untapped relics can be bartered in either direction", () => {
  for (const side of ["give", "take"]) {
    const state = playing("hammers");
    const owner = side === "give" ? "p1" : "p2";
    const receiver = side === "give" ? "p2" : "p1";
    state.players[owner].resources.relic = 5;
    state.players[owner].relicsTapped = 3;
    const base = { ...tap(state), to: "p2" };
    assert.match(dispatch(state, act("barter", "p1", { ...base, [side]: { resources: { relic: 3 } } })) ?? "", /untapped relics/);
    assert.equal(dispatch(state, act("barter", "p1", { ...base, [side]: { resources: { relic: 2 } } })), null);
    assert.match(dispatch(state, act("tapRelics", "p1", { amount: 1, resource: "gold" })) ?? "", /current action/);
    assert.equal(dispatch(state, act("barterRespond", "p2", { accept: true })), null);
    assert.equal(state.players[owner].resources.relic, 3);
    assert.equal(state.players[owner].relicsTapped, 3);
    assert.equal(state.players[receiver].resources.relic, 2);
    assert.equal(state.players[receiver].relicsTapped ?? 0, 0);
  }
});

test("characters change courts in a Barter", () => {
  const state = playing("hammers");
  const source = sourcesFor(state, "p1", "discovery")[0];
  const other = Object.values(state.cards).find(card => card.owner === "p1" && card.id !== source.id)!;
  assert.equal(dispatch(state, act("barter", "p1", { kind: source.kind, card: source.id, to: "p2", give: { characters: [source.id] } })) ?? "", "The character that is tapped for the Barter cannot be offered.");
  assert.equal(dispatch(state, act("barter", "p1", { kind: source.kind, card: source.id, to: "p2", give: { characters: [other.id] } })), null);
  dispatch(state, act("barterRespond", "p2", { accept: true }));
  assert.equal(other.owner, "p2");
  assert.equal(other.zone, "court:p2");
});

test("Lumon and the Ethereal cannot be offered or requested in a Barter", () => {
  for (const id of ["lumon", "ethereal"]) {
    for (const owner of ["p1", "p2"]) {
      const state = playing("hammers");
      state.cards[id] = { ...Object.values(state.cards)[0], id, owner, zone: `court:${owner}` };
      const source = tap(state);
      if (source.card === id) {
        const other = sourcesFor(state, "p1", "discovery").find(entry => entry.id !== id)!;
        source.kind = other.kind;
        source.card = other.id;
      }
      const side = owner === "p1" ? "give" : "take";
      assert.match(dispatch(state, act("barter", "p1", { ...source, to: "p2", [side]: { characters: [id] } })) ?? "", /cannot be bartered away/);
      assert.equal(state.cards[id].owner, owner);
      assert.ok(!state.play!.barter);
    }
  }
});

test("held treaties cannot be offered or requested in a Barter", () => {
  const state = playing("hammers");
  for (const def of ["trade-treaty", "access-treaty", "peace-treaty", "promise-treaty", "vassal-treaty", "faction-treaty"]) {
    for (const owner of ["p1", "p2"]) {
      const item = give(state, owner, def, owner === "p1" ? "p2" : "p1");
      const side = owner === "p1" ? "give" : "take";
      assert.match(dispatch(state, act("barter", "p1", { ...tap(state), to: "p2", [side]: { treaties: [item.id] } })) ?? "", /Held treaties cannot be traded/);
      assert.equal(item.owner, owner);
      assert.ok(!state.play!.barter);
    }
  }
});

test("Tradegoods belong to the Syndicate and convert in either direction of a Barter", () => {
  for (const owner of ["p1", "p2"]) {
    const state = playing("hammers");
    state.players[owner].resources.tradegood = 3;
    const goods = { resources: { tradegood: 2 }, tradegoodAs: "food" };
    const offer = { to: "p2", ...(owner === "p1" ? { give: goods } : { take: goods }) };
    assert.match(dispatch(state, act("barter", "p1", { ...tap(state), ...offer })) ?? "", /Only the Seven Streams Syndicate/);
    give(state, owner, "tradegoods");
    assert.equal(dispatch(state, act("barter", "p1", { ...tap(state), ...offer })), null);
    const receiver = owner === "p1" ? "p2" : "p1";
    const food = state.players[receiver].resources.food ?? 0;
    assert.equal(dispatch(state, act("barterRespond", "p2", { accept: true })), null);
    assert.equal(state.players[owner].resources.tradegood, 1);
    assert.equal(state.players[receiver].resources.food, food + 2);
    assert.equal(state.players[receiver].resources.tradegood ?? 0, 0);
  }
});

test("another Kin can request Syndicate tradegoods and choose each basic resource", () => {
  for (const resource of ["gold", "lumber", "stone", "food"]) {
    const state = playing("hammers");
    give(state, "p2", "tradegoods");
    state.players.p2.resources.tradegood = 3;
    const source = tap(state);
    const take = { resources: { tradegood: 2 } };
    assert.match(dispatch(state, act("barter", "p1", { ...source, to: "p2", take })) ?? "", /Choose which basic resource/);
    assert.equal(state.play!.barter, null);
    assert.equal(dispatch(state, act("barter", "p1", {
      ...source, to: "p2", take: { ...take, tradegoodAs: resource }
    })), null);
    assert.equal(state.play!.barter!.take.tradegoodAs, resource);
    const before = state.players.p1.resources[resource] ?? 0;
    assert.equal(dispatch(state, act("barterRespond", "p2", { accept: true })), null);
    assert.equal(state.players.p1.resources[resource], before + 2);
    assert.equal(state.players.p1.resources.tradegood ?? 0, 0);
    assert.equal(state.players.p2.resources.tradegood, 1);
  }
});

test("Harbor Treaty connections follow the Harbor edge through a connected river", () => {
  const state = playing("hammers");
  const first = tileIndex(2, 2);
  const second = tileIndex(8, 10);
  for (const tile of state.tiles) tile.terrain = "plains";
  state.buildings = [
    { id: "v1", def: "village", owner: "p1", kind: "tile", tile: first },
    { id: "v2", def: "village", owner: "p2", kind: "tile", tile: second },
    { id: "h1", def: "harbor", owner: "p1", kind: "slice", tile: first, side: 0 },
    { id: "h2", def: "harbor", owner: "p2", kind: "slice", tile: second, side: 0 }
  ];
  const edgeA = sideEdge(first, 0);
  const edgeB = sideEdge(second, 0);
  const [a] = edgeA.split("|");
  const [b] = edgeB.split("|");
  const bridge = "harbor-river-bridge";
  const path = [edgeA, [a, bridge].sort().join("|"), [bridge, b].sort().join("|"), edgeB];
  state.world!.rivers = Object.fromEntries(path.map(edge => [edge, 1]));
  assert.equal(connected(state, "p1", "p2"), true);

  const wrongA = sideEdge(first, 3);
  const wrongB = sideEdge(second, 3);
  const [wrongStart] = wrongA.split("|");
  const [wrongEnd] = wrongB.split("|");
  state.world!.rivers = Object.fromEntries([wrongA, [wrongStart, bridge].sort().join("|"), [bridge, wrongEnd].sort().join("|"), wrongB].map(edge => [edge, 1]));
  assert.equal(connected(state, "p1", "p2"), false);
});

test("new treaties need their diplomacy technology and follow their own conditions", () => {
  const state = playing("hammers");
  const mint = (extra: Record<string, unknown>) => dispatch(state, act("barter", "p1", { ...tap(state), to: "p2", mint: [{ giver: "from", ...extra }] }));
  assert.match(mint({ def: "peace-treaty", duration: 3 }) ?? "", /lacks Peace Diplomacy/);
  give(state, "p1", "peace-diplomacy");
  assert.match(mint({ def: "peace-treaty", duration: 11 }) ?? "", /1 to 10/);
  give(state, "p1", "promise-diplomacy");
  assert.match(mint({ def: "promise-treaty", promise: "I will not attack.", arbiter: "p2" }) ?? "", /1 to 10/);
  for (const arbiter of [undefined, "p1", "spectator", "kin:lumon", "kin:city-states"])
    assert.match(mint({ def: "promise-treaty", duration: 2, promise: "I will not attack.", ...(arbiter ? { arbiter } : {}) }) ?? "", /arbiter/);
  give(state, "p1", "trade-diplomacy");
  assert.match(mint({ def: "trade-treaty" }) ?? "", /connected/);

  assert.equal(mint({ def: "peace-treaty", duration: 3 }), null);
  dispatch(state, act("barterRespond", "p2", { accept: true }));
  const [treaty] = courtOf(state, "p2", "peace-treaty");
  assert.equal(treaty.giver, "p1");
  assert.equal(treaty.duration, 3);

  state.play!.turn = "p1";
  assert.match(mint({ def: "peace-treaty", duration: 3 }) ?? "", /only hold one/);
  seasonsChangeTreaties(state);
  assert.equal(treaty.duration, 2);
  seasonsChangeTreaties(state);
  seasonsChangeTreaties(state);
  assert.equal(courtOf(state, "p2", "peace-treaty").length, 0);
});

test("a Trade Treaty needs a connection, untaps the card, and cannot be passed on", () => {
  const state = playing("hammers");
  give(state, "p1", "trade-diplomacy");
  const mine = state.buildings.find(building => building.owner === "p1" && building.tile >= 0)!;
  state.buildings.push({ id: "bx", def: "village", owner: "p2", kind: "tile", tile: neighbors(mine.tile)[0] });
  const source = tap(state);
  assert.equal(dispatch(state, act("barter", "p1", { ...source, to: "p2", mint: [{ def: "trade-treaty", giver: "from" }] })), null);
  dispatch(state, act("barterRespond", "p2", { accept: true }));
  const tapped = source.kind === "character" ? state.cards[source.card].tapped : state.items.find(item => item.id === source.card)!.tapped;
  assert.equal(tapped, false);

  state.play!.turn = "p2";
  const treaty = courtOf(state, "p2", "trade-treaty")[0];
  state.cards[Object.keys(state.cards).find(id => state.cards[id].owner === null)!].owner = "p2";
  const p2Source = Object.values(state.cards).find(card => card.owner === "p2")!;
  assert.match(dispatch(state, act("barter", "p2", { kind: "character", card: p2Source.id, to: "p1", give: { treaties: [treaty.id] } })) ?? "", /Discovery|untapped|Held treaties/);
});

test("Lapsed Treaties dissolves unconnected Trade Treaties and asks arbiters for a verdict", () => {
  const state = playing("hammers");
  if (state.cards["izz-ether"]) state.cards["izz-ether"].owner = undefined;
  give(state, "p2", "trade-treaty", "p1");
  const promise = give(state, "p2", "promise-treaty", "p1");
  promise.promise = "Do not attack.";
  promise.arbiter = "p2";
  lapsedTreaties(state);
  assert.equal(courtOf(state, "p2", "trade-treaty").length, 0);
  assert.equal(state.play!.verdicts.length, 1);
  assert.equal(state.items.find(item => item.def === "lapsed-treaties")!.tapped, true);

  assert.match(dispatch(state, act("verdict", "p1", { treaty: promise.id, broken: true })) ?? "", /not the arbiter/);
  assert.equal(dispatch(state, act("verdict", "p2", { treaty: promise.id, broken: true })), null);
  assert.equal(state.play!.verdicts.length, 0);
  assert.equal(courtOf(state, "p2", "promise-treaty").length, 0);
  assert.deepEqual(courtOf(state, "p1", "promise-ban").map(item => item.reason), [{ kind: "promise", player: "p2", promise: "Do not attack." }]);
});

test("a kept promise stays, and a Peace Treaty that is broken dissolves them all and gives a Peace Ban", () => {
  const state = playing("hammers");
  const promise = give(state, "p2", "promise-treaty", "p1");
  promise.promise = "Be kind.";
  promise.arbiter = "p2";
  lapsedTreaties(state);
  dispatch(state, act("verdict", "p2", { treaty: promise.id, broken: false }));
  assert.equal(courtOf(state, "p2", "promise-treaty").length, 1);

  give(state, "p2", "peace-treaty", "p1");
  give(state, "p1", "peace-treaty", "p2");
  breakOnAttack(state, "p1", "p2");
  assert.equal(courtOf(state, "p1", "peace-treaty").length + courtOf(state, "p2", "peace-treaty").length, 0);
  assert.deepEqual(courtOf(state, "p1", "peace-ban").map(item => item.reason), [{ kind: "attack", player: "p2" }]);
  assert.match(dispatch(state, act("barter", "p1", { ...tap(state), to: "p2", mint: [{ def: "peace-treaty", giver: "from", duration: 2 }] })) ?? "", /lacks|Ban/);
});

test("breaking a Vassal Treaty costs the vassal a hostage and its gold", () => {
  const state = playing("hammers");
  give(state, "p2", "vassal-treaty", "p1");
  breakOnAttack(state, "p1", "p2");
  assert.equal(state.players.p1.resources.gold, 0);
  assert.equal(state.players.p2.resources.gold, 10);
  // The Lord chooses which character.
  const reaction = state.play!.reactions![0];
  assert.equal(reaction.owner, "p2");
  assert.ok(reaction.options.length > 1);
  const chosen = reaction.options[reaction.options.length - 1].id;
  assert.match(dispatch(state, act("reactionRespond", "p1", { choices: [chosen] })) ?? "", /not yours/);
  assert.equal(dispatch(state, act("reactionRespond", "p2", { choices: [chosen] })), null);
  assert.equal(state.cards[chosen].hostageOf, "p1");
  const hostage = Object.values(state.cards).find(card => card.hostageOf === "p1")!;
  assert.equal(hostage.owner, "p2");
  assert.equal(courtOf(state, "p1", "vassal-ban").length, 1);
  assert.equal(sourcesFor(state, "p2", "discovery").some(source => source.id === hostage.id), false);
});

test("Dissolve returns a treaty without breaking it", () => {
  const state = playing("hammers");
  state.play!.turn = "p1";
  const treaty = give(state, "p1", "access-treaty", "p2");
  assert.equal(dispatch(state, act("dissolve", "p1", { ...tap(state), treaty: treaty.id })), null);
  assert.equal(state.items.includes(treaty), false);
  assert.equal(courtOf(state, "p1", "access-ban").length, 0);
});

test("an Access Treaty is permission to leave a tile next to the giver's army, and the Faction Treaty gives a core effect", () => {
  const state = playing("hammers");
  const mine = state.armies.find(army => army.owner === "p1" && army.tile >= 0)!;
  const spot = neighbors(mine.tile).find(tile => state.tiles[tile].terrain !== "ocean" && !state.armies.some(army => army.tile === tile))!;
  state.armies.push({ id: "ax", owner: "p2", tile: spot, strength: 1 });
  assert.equal(legalSteps(state, mine, 6).length, 0);
  give(state, "p1", "access-treaty", "p2");
  assert.ok(legalSteps(state, mine, 6).length > 0);

  state.world!.kinPicks.p2 = "hanshu";
  assert.equal(hasCard(state, "p1", "imperial-roads"), false);
  give(state, "p1", "faction-treaty", "p2");
  assert.equal(hasCard(state, "p1", "imperial-roads"), true);
});

test("refusing a River Toll is the reason on the ban it costs, and keeps the Access Treaty", () => {
  const state = playing("hammers");
  give(state, "p2", "access-treaty", "p1");
  give(state, "p2", "peace-treaty", "p1");
  const gold = state.players.p1.resources.gold;
  answerRiverToll(state, { kind: "river-toll-pay", owner: "p1", title: "", text: "", options: [], min: 1, max: 1, data: { mover: "p1", demander: "p2" } }, ["decline"]);
  assert.deepEqual(courtOf(state, "p1", "peace-ban").map(item => item.reason), [{ kind: "toll", player: "p2" }]);
  assert.equal(courtOf(state, "p2", "access-treaty").length, 1);
  assert.equal(courtOf(state, "p1", "access-ban").length, 0);
  assert.equal(state.players.p1.resources.gold, gold - 1);
});

test("a promise not to use an action has a duration and breaks by itself when the giver uses that action", () => {
  const state = playing("hammers");
  give(state, "p1", "promise-diplomacy");
  const mint = (avoid: Record<string, unknown>, extra: Record<string, unknown> = {}) => dispatch(state, act("barter", "p1", { ...tap(state), to: "p2", mint: [{ giver: "from", def: "promise-treaty", duration: 2, avoid, ...extra }] }));
  assert.match(mint({ action: "nothing" }) ?? "", /Choose the action/);
  assert.match(mint({ action: "battle", includes: "player:p1" }) ?? "", /can include/);
  assert.match(mint({ action: "battle", includes: "player:spectator" }) ?? "", /can include/);
  assert.match(mint({ action: "battle", includes: "player" }) ?? "", /can include/);
  assert.match(mint({ action: "move", includes: "resource:gold" }) ?? "", /can include/);
  assert.match(mint({ action: "research" }, { duration: undefined }) ?? "", /1 to 10/);
  assert.equal(mint({ action: "research" }, { arbiter: "p2", promise: "Something else" }), null);
  dispatch(state, act("barterRespond", "p2", { accept: true }));
  const [promise] = courtOf(state, "p2", "promise-treaty");
  assert.equal(promise.promise, "I will not use Research.");
  assert.equal(promise.arbiter, undefined);
  assert.equal(promise.duration, 2);

  // Another player using the action, or the giver using another one, changes nothing.
  assert.deepEqual(promisesBrokenBy(state, act("research", "p2")), []);
  assert.deepEqual(promisesBrokenBy(state, act("publicize", "p1")), []);
  state.play!.turn = "p1";
  state.players.p1.resources.gear = 20;
  const tech = state.items.find(item => item.zone === "board:research" && item.def !== "steampower")!;
  assert.notEqual(dispatch(state, act("research", "p1", { ...tap(state), tech: "nope" })), null);
  assert.equal(courtOf(state, "p2", "promise-treaty").length, 1);
  assert.equal(dispatch(state, act("research", "p1", { ...tap(state), tech: tech.id })), null);
  assert.equal(tech.zone, "court:p1");
  assert.equal(courtOf(state, "p2", "promise-treaty").length, 0);
  assert.deepEqual(courtOf(state, "p1", "promise-ban").map(item => item.reason), [{ kind: "promise", player: "p2", promise: "I will not use Research." }]);
  assert.match(state.play!.notice!.text, /p1 used Research and broke their promise to p2/);
});

test("a promise about an action can be limited to what the action includes", () => {
  const state = playing("hammers");
  const broken = (avoid: { action: string; includes?: string }, action: Action) => {
    const item = give(state, "p2", "promise-treaty", "p1");
    item.avoid = avoid;
    const result = promisesBrokenBy(state, action).includes(item);
    state.items.splice(state.items.indexOf(item), 1);
    return result;
  };
  const tile = tileIndex(6, 10);
  state.armies = [{ id: "a1", owner: "p1", tile, strength: 1 }, { id: "a2", owner: "p2", tile: neighbors(tile)[0], strength: 1 }];
  state.tiles[tile].terrain = "forest";
  const attack = act("battle", "p1", { army: "a1", tile: neighbors(tile)[0] });
  assert.equal(broken({ action: "battle", includes: "player:p2" }, attack), true);
  assert.equal(broken({ action: "battle", includes: "player:p3" }, attack), false);
  const offer = act("barter", "p1", { to: "p2", give: { resources: { gold: 1, food: 0 } }, take: { resources: { mana: 2 } }, mint: [{ def: "peace-treaty", giver: "to" }] });
  for (const [includes, expected] of [["player:p2", true], ["resource:gold", true], ["resource:mana", true], ["resource:food", false], ["card:peace-treaty", true], ["card:trade-treaty", false]] as const)
    assert.equal(broken({ action: "barter", includes }, offer), expected, includes);
  const build = act("build", "p1", { def: "barracks" });
  assert.equal(broken({ action: "build", includes: "card:barracks" }, build), true);
  assert.equal(broken({ action: "build", includes: "card:smith" }, build), false);
  assert.equal(broken({ action: "harvest", includes: "resource:lumber" }, act("harvest", "p1", { army: "a1" })), true);
  assert.equal(broken({ action: "harvest", includes: "resource:food" }, act("harvest", "p1", { army: "a1" })), false);
  assert.equal(broken({ action: "move" }, act("activateMove", "p1", { army: "a1" })), true);
  const tech = give(state, "p2", "peace-diplomacy");
  assert.equal(broken({ action: "publicize", includes: "player:p2" }, act("publicize", "p1", { tech: tech.id })), true);
  assert.equal(broken({ action: "publicize", includes: "card:peace-diplomacy" }, act("publicize", "p1", { tech: tech.id })), true);
  assert.equal(broken({ action: "publicize", includes: "card:trade-diplomacy" }, act("publicize", "p1", { tech: tech.id })), false);
});

test("a Barter that breaks a promise cannot create a new Promise Treaty", () => {
  const state = playing("hammers");
  give(state, "p1", "promise-diplomacy");
  const promise = give(state, "p2", "promise-treaty", "p1");
  Object.assign(promise, { avoid: { action: "barter" }, promise: "I will not use Barter.", duration: 3 });
  const offer = { ...tap(state), to: "p2", mint: [{ giver: "from", def: "promise-treaty", duration: 2, avoid: { action: "battle" } }] };
  assert.match(dispatch(state, act("barter", "p1", offer)) ?? "", /breaks a promise/);
  assert.equal(courtOf(state, "p1", "promise-ban").length, 0);
  state.players.p1.resources.gold = 3;
  assert.equal(dispatch(state, act("barter", "p1", { ...tap(state), to: "p2", give: { resources: { gold: 1 } } })), null);
  assert.equal(courtOf(state, "p1", "promise-ban").length, 1);
});

test("Promise Treaties run out; with an arbiter there is a last verdict first", () => {
  const state = playing("hammers");
  const promise = (extra: Partial<Item>) => Object.assign(give(state, "p2", "promise-treaty", "p1"), { promise: "Be kind.", ...extra });
  const own = promise({ avoid: { action: "battle" }, duration: 1 });
  const old = promise({ arbiter: "p2" });
  const kept = promise({ arbiter: "p2", duration: 1 });
  const silent = promise({ arbiter: "p2", duration: 1 });
  const longer = promise({ arbiter: "p2", duration: 3 });
  seasonsChangeTreaties(state);
  assert.equal(state.items.includes(own), false);
  assert.deepEqual([old.duration, kept.duration, longer.duration], [undefined, 0, 2]);
  assert.deepEqual(state.play!.verdicts.map(entry => entry.treaty), [kept.id, silent.id]);
  assert.equal(dispatch(state, act("verdict", "p2", { treaty: kept.id, broken: false })), null);
  assert.equal(state.items.includes(kept), false);
  seasonsChangeTreaties(state);
  assert.equal(state.items.includes(silent), false);
  assert.equal(state.play!.verdicts.length, 0);
  assert.equal(state.items.includes(old) && state.items.includes(longer), true);
  seasonsChangeTreaties(state);
  assert.equal(dispatch(state, act("verdict", "p2", { treaty: longer.id, broken: true })), null);
  assert.equal(courtOf(state, "p1", "promise-ban").length, 1);
});

test("a Promise Ban that comes while a Barter is open takes the Promise Treaty out of the offer", () => {
  const state = playing("hammers");
  const promise = Object.assign(give(state, "p2", "promise-treaty", "p1"), { promise: "Be kind.", arbiter: "p2" });
  lapsedTreaties(state);
  state.players.p1.resources.gold = 1;
  state.players.p2.resources.gold = 0;
  state.play!.barter = {
    from: "p1", to: "p2", source: { kind: "item", id: "none" },
    give: { resources: { gold: 1 }, characters: [], treaties: [] }, take: { resources: {}, characters: [], treaties: [] },
    mint: [{ def: "promise-treaty", giver: "to", duration: 2, promise: "x", arbiter: "p1" }, { def: "access-treaty", giver: "from" }]
  };
  assert.equal(dispatch(state, act("verdict", "p2", { treaty: promise.id, broken: true })), null);
  assert.deepEqual(state.play!.barter!.mint.map(entry => entry.def), ["access-treaty"]);
  assert.equal(dispatch(state, act("barterRespond", "p2", { accept: true })), null);
  assert.equal(state.items.some(item => item.def === "promise-treaty"), false);
  assert.equal(courtOf(state, "p2", "access-treaty").length, 1);
  assert.equal(state.players.p2.resources.gold, 1);
});

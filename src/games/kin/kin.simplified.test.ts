import assert from "node:assert/strict";
import { test } from "node:test";
import { battleSources, defenderGenerals } from "./battle";
import { kinBotMove } from "./bots";
import { addItem } from "./cards";
import { cardById } from "./cards.data";
import { createState, deserialize, dispatch, serialize } from "./engine";
import { kin } from "./index";
import { createRng } from "./rng";
import { tacticTargets } from "./tactics";
import { checkVictory } from "./victory";
import { tileIndex } from "./world";
import type { Action, KinState } from "./types";

const act = (type: string, id = "p1", extra: Record<string, unknown> = {}): Action =>
  ({ type, actor: { id, username: id, isHost: id === "p1" }, ...extra });
const send = (state: KinState, type: string, id = "p1", extra: Record<string, unknown> = {}) =>
  assert.equal(dispatch(state, act(type, id, extra)), null);

// Plays the whole setup with random legal moves; `kins` are picked first.
function game(mode = "simplified", kins = ["ark", "deepones", "hanshu"]): KinState {
  const state = createState(7);
  for (const id of ["p1", "p2", "p3"]) send(state, "join", id);
  send(state, "setOptions", "p1", { mode });
  send(state, "start");
  for (let guard = 0; guard < 2000 && !state.play; guard++) {
    const id = state.order.find(player => kinBotMove(state, player))!;
    const move = kinBotMove(state, id)!;
    if (move.type === "pickKin") move.kin = kins[state.order.indexOf(id)];
    send(state, String(move.type), id, move);
  }
  return state;
}

const court = (state: KinState, player: string) => state.items.filter(item => item.zone === `court:${player}`);
const activations = (state: KinState, player: string) => court(state, player).filter(item => cardById(item.def)?.kind === "activation");

const HOME = tileIndex(6, 10);
const NEXT = tileIndex(6, 11);
function war(state: KinState): KinState {
  state.buildings = [];
  state.items = state.items.filter(item => !item.zone.startsWith("court:") || cardById(item.def)?.kind === "activation");
  state.armies = [{ id: "a1", owner: "p1", tile: HOME, strength: 3 }, { id: "a2", owner: "p2", tile: NEXT, strength: 2 }];
  for (const tile of state.tiles) tile.terrain = "plains";
  state.world!.rivers = {};
  Object.assign(state.play!, { phase: "control", turn: "p1", passes: 0 });
  return state;
}

test("a simplified game has no characters: everybody starts with four activation cards of power 3", () => {
  const state = game();
  assert.equal(state.world!.step, "done");
  assert.equal(state.phase, "playing");
  assert.equal(state.round, 1);
  assert.deepEqual(state.cards, {});
  for (const player of state.order) {
    // A starting technology can give a card of power 1 on top of these.
    const cards = activations(state, player).map(item => cardById(item.def)!).filter(card => card.power === 3);
    assert.deepEqual(cards.map(card => card.archetype).sort(), ["control", "discovery", "expansion", "universal"]);
  }
  assert.ok(kin.snapshot(state, "p1", new Set(state.order)));
  assert.equal(serialize(deserialize(serialize(state))), serialize(state));
});

test("cards that are only about characters stay out of a simplified game, and only of that one", () => {
  const all = (state: KinState) => state.items.map(item => item.def);
  const simplified = [...all(game()), ...all(game("simplified", ["ethereal", "lumon", "ark"]))];
  for (const def of ["calculators", "chosen-thrall", "otherworldly-presence", "the-white-prophet"]) assert.ok(!simplified.includes(def), def);
  assert.ok(simplified.includes("whispered-gifts") && simplified.includes("mass-harvest"));
  const short = game("short");
  assert.ok(all(short).includes("calculators") && all(short).includes("chosen-thrall"));
  assert.ok(Object.values(short.cards).some(card => card.owner === "p1"));
  assert.equal(activations(short, "p1").some(item => cardById(item.def)!.power === 3), false);
});

test("in a simplified game activation cards attack and defend, and are never taken hostage", () => {
  const base = war(game());
  const [attacker] = battleSources(base, "p1");
  assert.equal(attacker.power, 3);
  assert.deepEqual(defenderGenerals(base, "p2").map(source => source.power).filter(power => power === 3), [3, 3]);
  let ambushed = 0;
  for (let seed = 1; seed <= 60; seed++) {
    const state = deserialize(serialize(base));
    state.rng = createRng(seed);
    addItem(state, "ambush-combat", "court:p1", "p1");
    const general = defenderGenerals(state, "p2")[0];
    send(state, "battle", "p1", { kind: attacker.kind, card: attacker.id, army: "a1", tile: NEXT, dice: { strategic: 2, ambush: 4 } });
    send(state, "battleRespond", "p2", { general: general.id, dice: { strategic: general.power + 2 } });
    const report = state.play!.report!;
    assert.equal(report.attacker.pool.general, 3);
    assert.equal(report.defender.pool.general, 3);
    if (report.attacker.ambush > 3 || report.defender.unblocked > 0) ambushed++;
    assert.deepEqual(report.hostages, []);
    assert.equal(state.items.find(item => item.id === general.id)!.tapped, true);
    assert.equal(state.items.find(item => item.id === attacker.id)!.tapped, true);
    assert.equal(activations(state, "p1").length + activations(state, "p2").length, activations(base, "p1").length + activations(base, "p2").length);
  }
  assert.ok(ambushed > 0);
});

test("the Graphiscope can defend in a simplified game and leaves its holder's hand", () => {
  const state = war(game());
  state.tactics = { deck: [], discard: [], hands: { p1: ["blackmail"], p2: ["graphiscope"] }, shuffled: { tactics: true, secret: false }, archeologists: [] };
  const [attacker] = battleSources(state, "p1");
  send(state, "battle", "p1", { kind: attacker.kind, card: attacker.id, army: "a1", tile: NEXT, dice: { strategic: 6 } });
  send(state, "battleRespond", "p2", { general: "graphiscope", dice: { strategic: 4 } });
  assert.deepEqual(state.tactics.hands, { p1: ["blackmail"], p2: [] });
  assert.deepEqual(state.tactics.discard, ["graphiscope"]);
});

test("in the other games only a character can lead a Battle, attacking or defending", () => {
  const state = war(game("short"));
  for (const card of Object.values(state.cards)) card.tapped = true;
  const mine = addItem(state, "activation-universal", "court:p1", "p1");
  addItem(state, "activation-control", "court:p2", "p2");
  assert.deepEqual(battleSources(state, "p1"), []);
  assert.deepEqual(defenderGenerals(state, "p2"), []);
  const attack = (source: Record<string, unknown>, power: number) => dispatch(state, act("battle", "p1", { ...source, army: "a1", tile: NEXT, dice: { strategic: power + 3 } }));
  assert.match(attack({ kind: "item", card: mine.id }, 3) ?? "", /needs a Control character/);
  assert.equal(mine.tapped, false);
  state.cards.velzero = { id: "velzero", def: "velzero", owner: "p1", zone: "court:p1", tapped: false };
  assert.equal(attack({ kind: "character", card: "velzero" }, 1), null);
});

test("Relic Seekers can still steal a relic in a simplified game", () => {
  let stolen = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const state = war(game("simplified", ["wanderers", "deepones", "hanshu"]));
    state.rng = createRng(seed);
    addItem(state, "relic-seekers", "court:p1", "p1");
    addItem(state, "ambush-combat", "court:p1", "p1");
    state.players.p2.resources.relic = 1;
    state.players.p1.resources.relic = 0;
    const [attacker] = battleSources(state, "p1");
    send(state, "battle", "p1", { kind: attacker.kind, card: attacker.id, army: "a1", tile: NEXT, dice: { ambush: 6 } });
    send(state, "battleRespond", "p2", { dice: { strategic: 2 } });
    const reaction = state.play!.reactions?.[0];
    if (!reaction) continue;
    assert.equal(reaction.text, "Steal 1 relic from p2?");
    send(state, "reactionRespond", "p1", { choices: ["steal"] });
    assert.equal(state.players.p1.resources.relic, 1);
    if (++stolen === 3) break;
  }
  assert.ok(stolen > 0);
});

test("Imperial Roads untaps the activation card that built a Road", () => {
  for (const imperial of [true, false]) {
    const state = war(game());
    if (imperial) addItem(state, "imperial-roads", "court:p1", "p1");
    if (!state.items.some(item => item.def === "road" && item.zone === "board:building")) addItem(state, "road", "board:building");
    state.play!.phase = "expansion";
    for (const name of ["lumber", "stone", "food", "gold"]) state.players.p1.resources[name] = 20;
    state.buildings = [{ id: "b1", def: "village", kind: "tile", owner: "p1", tile: HOME }];
    const options = kin.snapshot(state, "p1", new Set(state.order)) as { world: { play: { options: { build: { def: string; places: Record<string, unknown>[] }[] } } } };
    const place = options.world.play.options.build.find(option => option.def === "road")!.places[0];
    const card = activations(state, "p1").find(item => cardById(item.def)!.archetype === "expansion")!;
    send(state, "build", "p1", { kind: "item", card: card.id, def: "road", place });
    assert.equal(card.tapped, !imperial);
  }
});

test("winning New Dawn ends a simplified game, whatever chapter was chosen for a short game before", () => {
  const state = createState(7);
  send(state, "join");
  send(state, "setOptions", "p1", { chapter: "empire" });
  assert.match(dispatch(state, act("start")) ?? "", /leader/);
  send(state, "setOptions", "p1", { mode: "simplified" });
  send(state, "start");

  const played = game();
  for (const resource of ["mana", "relic"]) played.players.p1.resources[resource] = 50;
  for (const def of ["tactician-science", "archeology-science", "peace-diplomacy"]) {
    const item = played.items.find(candidate => candidate.def === def)!;
    Object.assign(item, { zone: "court:p1", owner: "p1" });
  }
  played.armies = [{ id: "a1", owner: "p1", tile: HOME, strength: 30 }];
  assert.equal(checkVictory(played), true);
  assert.equal(played.phase, "results");
  assert.equal(played.result!.winner, "p1");
  assert.match(played.result!.reason, /simplified/);
});

test("Alchemical Plague and Trojan Trade tap activation cards in a simplified game", () => {
  const plague = (retaliation: boolean) => {
    const state = war(game());
    state.tactics = { deck: [], discard: [], hands: { p1: ["alchemical-plague"] }, shuffled: { tactics: true, secret: true }, archeologists: [] };
    state.subterfuge = { deck: [], discard: [], hands: { p2: retaliation ? ["retaliation"] : [] } };
    const target = activations(state, "p2")[0];
    assert.ok(tacticTargets(state, "p1", "alchemical-plague")!.some(choice => choice.id === target.id && /Activation Card \(power \d\) in p2's court/.test(choice.label)));
    send(state, "playTactic", "p1", { card: "alchemical-plague", target: target.id });
    // Retaliation: its player chooses which card of the other player is tapped instead.
    if (retaliation) send(state, "reactionRespond", "p2", { choices: ["play"] });
    if (retaliation) send(state, "reactionRespond", "p2", { choices: [state.play!.reactions![0].options[0].id] });
    assert.equal(target.tapped, !retaliation);
    assert.equal(activations(state, "p1").filter(item => item.tapped).length, retaliation ? 1 : 0);
  };
  plague(false);
  plague(true);

  const state = war(game());
  state.play!.phase = "discovery";
  state.subterfuge = { deck: [], discard: [], hands: { p1: ["trojan-trade"] } };
  state.players.p1.resources.gold = 2;
  const card = activations(state, "p1").find(item => cardById(item.def)!.archetype === "discovery")!;
  send(state, "barter", "p1", { kind: "item", card: card.id, to: "p2", give: { resources: { gold: 1 } }, take: {}, subterfuge: "trojan-trade" });
  send(state, "barterRespond", "p2", { accept: true });
  assert.ok(activations(state, "p2").every(item => item.tapped));
  assert.deepEqual(activations(state, "p1").filter(item => item.tapped), [card]);
  assert.ok(activations(state, "p3").every(item => !item.tapped));
});

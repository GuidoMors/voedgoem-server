import assert from "node:assert/strict";
import { test } from "node:test";
import { BASE_LAWS, CARDS, COMMONWEALTH_LAWS, KIN_RULES } from "./cards.data";
import { createState, dispatch, tilePlacer } from "./engine";
import { createRng, nextInt } from "./rng";
import type { Action, KinState } from "./types";

const act = (type: string, id: string, extra: Record<string, unknown> = {}): Action => ({ type, actor: { id, username: id, isHost: id === "p1" }, ...extra });

function started(picks: string[]): KinState {
  const state = createState(1);
  picks.forEach((_, index) => dispatch(state, act("join", `p${index + 1}`)));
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
  picks.forEach((pick, index) => assert.equal(dispatch(state, act("pickKin", `p${index + 1}`, { kin: pick })), null));
  return state;
}

const court = (state: KinState, player: string) => state.items.filter(item => item.zone === `court:${player}`).map(item => item.def);

test("every card def is generated", () => {
  const kinds = new Set(CARDS.map(card => card.kind));
  for (const kind of ["event", "action", "blueprint", "faction", "technology", "activation", "treaty", "ban"]) assert.ok(kinds.has(kind as "ban"), kind);
});

test("shared Markdown compiler parses fields and parameters", async () => {
  const compiler = await import(new URL("../../../scripts/kin-rule-compiler.mjs", import.meta.url).pathname);
  assert.equal(compiler.slug("  Greater Army Strength  "), "greater-army-strength");
  assert.deepEqual(compiler.parameters("strength-gain=2, tap=true"), { "strength-gain": 2, tap: true });
  assert.deepEqual(compiler.fields(["> Phase: Control", "> Cost: 2 food"]), { phase: "Control", cost: "2 food" });
  assert.throws(() => compiler.parameters("broken"), /Invalid Parameter/);
  assert.throws(() => compiler.integer("-1", "Test"), /integer/);
});

test("combat, building and shared rule values come from Markdown", () => {
  assert.equal(CARDS.find(card => card.id === "village")?.stats?.population, 1);
  assert.equal(CARDS.find(card => card.id === "city")?.stats?.population, 2);
  assert.equal(CARDS.find(card => card.id === "barracks")?.stats?.armyLimit, 1);
  assert.equal(KIN_RULES.combat.faces.strategic.length, 6);
  assert.equal(KIN_RULES.combat.faces.aggressive.length, 6);
  assert.equal(KIN_RULES.combat.unlock.defensive, "defensive-combat");
});

test("base action and event numeric parameters come from Markdown", () => {
  assert.equal(CARDS.find(card => card.id === "attrition")?.parameters?.["strength-loss"], 1);
  assert.equal(CARDS.find(card => card.id === "attrition")?.parameters?.["vault-extra-loss"], 1);
  assert.equal(CARDS.find(card => card.id === "council")?.parameters?.["laws-drawn"], 3);
  assert.equal(CARDS.find(card => card.id === "council")?.parameters?.["grand-works-votes"], 3);
  assert.equal(CARDS.find(card => card.id === "recruit")?.parameters?.["resource-cost"], 2);
  assert.equal(CARDS.find(card => card.id === "recruit")?.parameters?.["strength-gain"], 1);
  assert.equal(CARDS.find(card => card.id === "demolish")?.parameters?.["building-power"], 3);
  assert.equal(CARDS.find(card => card.id === "demolish")?.parameters?.["wall-power"], 4);
  assert.equal(CARDS.find(card => card.id === "revoke")?.parameters?.["power"], 5);
  assert.equal(CARDS.find(card => card.id === "reclaim")?.parameters?.["treasure-basic-resources"], 3);
  assert.equal(CARDS.find(card => card.id === "explore")?.parameters?.["dice-faces"], 6);
  assert.equal(CARDS.find(card => card.id === "explore")?.parameters?.["warp-mana"], 2);
});

test("world, victory, treaty and tactics values come from Markdown", () => {
  assert.equal(CARDS.find(card => card.id === "peace-treaty")?.parameters?.["max-duration"], 10);
  assert.equal(KIN_RULES.setup.rows, 14);
  assert.equal(KIN_RULES.setup.columns, 20);
  assert.equal(KIN_RULES.setup.rivers, 6);
  assert.equal(KIN_RULES.newDawn["areas-needed"], 4);
});

test("technology categories and law mappings come from generated Markdown data", () => {
  assert.equal(CARDS.find(card => card.id === "market-construction")?.category, "Construction");
  assert.equal(CARDS.find(card => card.id === "archeology-science")?.category, "Science");
  assert.equal(CARDS.find(card => card.id === "greater-army-strength")?.category, "Combat");
  assert.equal(CARDS.find(card => card.id === "active-discovery")?.category, "Active");
  assert.equal(CARDS.find(card => card.id === "desert-movement")?.category, "Movement");
  assert.equal(CARDS.find(card => card.id === "trade-diplomacy")?.category, "Diplomacy");
  assert.equal(CARDS.find(card => card.id === "steampower")?.category, "Steampower");

  assert.deepEqual(
    BASE_LAWS.find(law => law.id === "disarmements"),
    { id: "disarmements", name: "Disarmements", text: "You may not [[Deploy]] or [[Recruit]].", forbids: ["deploy", "recruit"], technology: null }
  );
  assert.equal(BASE_LAWS.find(law => law.id === "naval-blockade")?.technology, "harbor-construction");
  assert.equal(BASE_LAWS.find(law => law.id === "cargo-enforcement")?.technology, "archeology-science");

  assert.equal(COMMONWEALTH_LAWS.find(law => law.id === "freedom-of-movement")?.rewards[0], "move");
  assert.equal(COMMONWEALTH_LAWS.find(law => law.id === "freedom-of-waters")?.rewards[0], "embark");
});

test("public cards are dealt to the boards", () => {
  const state = started(["hammers"]);
  const zone = (z: string) => state.items.filter(item => item.zone === z).map(item => item.def);
  assert.ok(zone("board:building").includes("village"));
  assert.ok(zone("board:phase").includes("move"));
  assert.ok(zone("board:phase").includes("seasons-change"));
  assert.ok(zone("board:research").includes("steampower"));
  assert.ok(!zone("board:research").includes("tactician-science"));
});

test("starting technologies and the cards they grant are claimed into the court", () => {
  const state = started(["hammers"]);
  const mine = court(state, "p1");
  for (const def of ["tactician-science", "mountain-movement", "smith-construction", "smith"]) assert.ok(mine.includes(def), def);
  assert.equal(state.items.filter(item => item.def === "tactician" && item.zone === "board:phase").length, 1);
  assert.equal(new Set(state.items.map(item => item.id)).size, state.items.length);
});

test("the Ethereal hold a Faction Treaty from every other player", () => {
  const state = started(["ethereal", "hammers"]);
  const treaties = state.items.filter(item => item.def === "faction-treaty" && item.owner === "p1");
  assert.equal(treaties.length, 1);
  assert.equal(treaties[0].giver, "p2");
});

import assert from "node:assert/strict";
import { test } from "node:test";
import { kinBotMove } from "./bots";
import { cardById } from "./cards.data";
import { createState, dispatch } from "./engine";
import { kin } from "./index";
import { sourcesFor } from "./play";
import { saveRest } from "./saves";
import { whisperOptions } from "./deepones";
import { tileIndex } from "./world";
import type { Action, KinState } from "./types";

const act = (type: string, id = "p1", extra: Record<string, unknown> = {}): Action => ({ ...extra, type, actor: { id, username: `Name_${id}`, isHost: id === "p1" } });
const send = (state: KinState, type: string, id = "p1", extra: Record<string, unknown> = {}) => assert.equal(dispatch(state, act(type, id, extra)), null);

function game(mode = "short"): KinState {
  const kins = ["ark", "deepones", "hanshu"];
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
const lines = (state: KinState, from = 0) => state.history.slice(from).map(entry => `${entry.player ? `{${entry.player}} ` : ""}${entry.text}`);

test("the history tells the setup in sentences and is empty again in the lobby", () => {
  const state = game();
  const all = lines(state);
  assert.equal(all[0], "{p1} started the game.");
  assert.ok(all.includes("{p2} chose Deep Ones.") || all.some(line => line.startsWith("{p2} chose ")));
  assert.ok(all.some(line => /^\{p1\} placed an? \w+ tile on row \d+, column \d+\.$/.test(line)));
  assert.ok(all.some(line => /^\{p3\} claimed /.test(line)));
  assert.deepEqual(state.history.map(entry => entry.id), state.history.map((_, index) => index + 1));
  assert.doesNotMatch(all.join("\n"), /undefined|\[object|NaN|Name_p/);
  send(state, "abort");
  assert.deepEqual(state.history, []);
});

test("a battle is told with its outcome, a Move with where it ended, and clicks in between are left out", () => {
  const state = game("simplified");
  state.buildings = [];
  state.items = state.items.filter(item => !item.zone.startsWith("court:") || cardById(item.def)?.kind === "activation");
  state.armies = [{ id: "a1", owner: "p1", tile: tileIndex(6, 10), strength: 3 }, { id: "a2", owner: "p2", tile: tileIndex(6, 13), strength: 2 }];
  for (const tile of state.tiles) tile.terrain = "plains";
  state.world!.rivers = {};
  Object.assign(state.play!, { phase: "discovery", turn: "p1", passes: 0 });
  let from = state.history.length;
  const mover = sourcesFor(state, "p1", "discovery").sort((a, b) => b.power - a.power)[0];
  send(state, "selectionStep", "p1", { round: state.round, phase: "discovery", step: "army" });
  send(state, "activateMove", "p1", { kind: mover.kind, card: mover.id, army: "a1" });
  send(state, "moveStep", "p1", { tile: tileIndex(6, 11) });
  send(state, "moveStep", "p1", { tile: tileIndex(6, 12) });
  if (state.play!.move) send(state, "moveStop", "p1");
  assert.equal(lines(state, from).length, 2);
  assert.match(lines(state, from)[0], /^\{p1\} started a Move with an army of strength 3 on row 7, column 11, using /);
  assert.equal(lines(state, from)[1], "{p1} ended the Move on row 7, column 13.");

  Object.assign(state.play!, { phase: "control", turn: "p1", passes: 0 });
  from = state.history.length;
  const general = sourcesFor(state, "p1", "control")[0];
  send(state, "battle", "p1", { kind: general.kind, card: general.id, army: "a1", tile: tileIndex(6, 13), dice: { strategic: 6 } });
  assert.match(lines(state, from)[0], /^\{p1\} attacked \{p2\} on row 7, column 14 with an army of strength 3 on row 7, column 13, led by /);
  // The dice of the attacker stay secret until the defender has answered.
  assert.doesNotMatch(lines(state, from).join(), /strategic|dice/);
  send(state, "battleRespond", "p2", { general: null, dice: { strategic: 2 } });
  assert.match(lines(state, from).join("\n"), /The battle on row 7, column 14: \{p1\} took \d+ damage and \{p2\} took \d+/);
});

test("secret choices are only in the secret part of the line", () => {
  const state = game();
  state.play!.phase = "event";
  const thrall = Object.values(state.cards).find(card => card.owner === "p1")!.id;
  Object.assign(state.play!, { turn: "p2", passes: 0 });
  let from = state.history.length;
  send(state, "activateEvent", "p2", { def: "chosen-thrall", character: thrall });
  const entry = state.history[from];
  assert.equal(entry.player, "p2");
  assert.equal(entry.text, "activated Chosen Thrall and chose a character in secret.");
  assert.match(entry.secret ?? "", /^The Chosen Thrall is /);

  Object.assign(state.play!, { phase: "event", turn: "p2", passes: 0 });
  from = state.history.length;
  send(state, "activateEvent", "p2", { def: "whispered-gifts", to: "p3", card: whisperOptions(state, "p2").cards[0] });
  assert.equal(lines(state, from)[1], "{p2} gave {p3} a subterfuge card with Whispered Gifts.");
  assert.ok(state.history[from].secret);
});

test("a save has everything the snapshot lacks; screens and bots get none, and a new game gets its own id", () => {
  const state = game();
  const rest = saveRest(state) as Record<string, unknown>;
  const sentElsewhere = ["tiles", "eventCount", "history", "buildings", "armies", "items"];
  for (const key of Object.keys(state)) assert.equal(key in rest, !sentElsewhere.includes(key), key);
  const seen = (viewer: string) => kin.snapshot(state, viewer, new Set(state.order)) as { save?: unknown; history?: unknown };
  assert.ok(seen("p1").save && seen("a-spectator").save);
  assert.equal(seen("__display__").save, null);
  assert.equal("save" in seen("bot-1"), false);

  const fresh = createState(1);
  const host = { userId: "p1", username: "One", isHost: true, isAdmin: false };
  kin.handle(fresh, host, { type: "join" }, { connected: new Map() });
  kin.handle(fresh, host, { type: "start" }, { connected: new Map() });
  assert.match(fresh.gameId ?? "", /^[\w-]{36}$/);
  fresh.phase = "results";
  fresh.result = { winner: "p1", reason: "", mode: "short", chapter: "new-dawn", round: 1, areas: {}, points: {} };
  assert.equal(kin.takeResult!(fresh)!.resultId, `kin:${fresh.gameId}`);
});

import assert from "node:assert/strict";
import test from "node:test";
import type { Actor } from "../types";
import { COLS, dworf, LADDER, MAX_PLAYERS, MIN_PLAYERS, type DworfState } from "./index";

const actor = (id: string): Actor => ({ userId: id, username: id, isHost: id === "p0", isAdmin: false });

function start(count: number) {
  const state = dworf.create();
  const context = { connected: new Map<string, string>() };
  const act = (id: string, message: Record<string, unknown>) => dworf.handle(state, actor(id), message, context);
  for (let i = 0; i < count; i++) {
    context.connected.set(`p${i}`, `p${i}`);
    act(`p${i}`, { type: "seat" });
  }
  assert.equal(act("p0", { type: "start" }), "save");
  return { state, act };
}

// A game where p1 is the only cultist and p0 has the turn.
function arranged(count = 5) {
  const game = start(count);
  game.state.players.forEach((player, index) => { player.role = index === 1 ? "cultist" : "explorer"; });
  game.state.turn = 0;
  return game;
}

const totalCards = (state: DworfState) => ({
  tunnels: state.deck.length + state.players.reduce((sum, player) => sum + player.tunnels.length, 0),
  abilities: state.row.length + state.players.reduce((sum, player) => sum + player.abilities.length, 0)
});

test("every dwarf is dealt an equal hand and refills to the same size", () => {
  for (let count = MIN_PLAYERS; count <= MAX_PLAYERS; count++) {
    const size = count >= 13 ? 2 : 3;
    const { state, act } = start(count);
    assert.ok(state.players.every(player => player.tunnels.length === size), `${count} players`);
    const player = state.players[state.turn];
    act(player.id, { type: "pass", index: 0 });
    assert.equal(player.tunnels.length, size);
  }
});

test("leaving returns the cards and keeps the turn with the right dwarf", () => {
  for (const [leaver, turn, next] of [[4, 4, "p0"], [2, 2, "p3"], [0, 2, "p2"], [4, 2, "p2"]] as const) {
    const { state } = arranged();
    state.turn = turn;
    const before = totalCards(state);
    assert.equal(dworf.kick!(state, `p${leaver}`), true);
    assert.deepEqual(totalCards(state), before);
    assert.equal(state.players.length, 4);
    assert.equal(state.players[state.turn].id, next);
    assert.equal(dworf.participants(state).has(`p${leaver}`), false);
  }
});

test("leaving during a gift does not hand the gift to the next dwarf", () => {
  const { state } = arranged();
  state.turn = 2;
  state.step = "gift";
  dworf.kick!(state, "p2");
  assert.equal(state.step, "turn");
  assert.equal(state.players[state.turn].id, "p3");
});

test("the cultists win when the last explorer leaves", () => {
  const { state } = arranged();
  for (const id of ["p0", "p2", "p3", "p4"]) dworf.kick!(state, id);
  assert.equal(state.phase, "results");
  assert.equal(state.winner, "cultist");
});

// Two equally short routes: the monster sits diagonally from the ladder on a ring of tunnels.
function forkedMonster(before?: (state: DworfState) => void) {
  const game = arranged();
  const { state } = game;
  state.tunnels = { [LADDER + 1]: "SW", [LADDER + COLS]: "NE", [LADDER + COLS + 1]: "NW" };
  state.monsters = [LADDER + COLS + 1];
  state.monsterTypes = ["ogre"];
  before?.(state);
  game.act("p0", { type: "pass", index: 0 });
  assert.equal(state.step, "monster");
  return game;
}

test("the host can force pass a connected dwarf in every step", () => {
  const monster = forkedMonster();
  assert.equal(monster.act("p0", { type: "forcepass" }), "save");
  assert.equal(monster.state.players[monster.state.turn].id, "p1");

  const gift = arranged();
  gift.state.turn = 2;
  gift.state.step = "gift";
  const shop = gift.state.row.length;
  assert.equal(gift.act("p3", { type: "forcepass" }), "ignore");
  assert.equal(gift.act("p0", { type: "forcepass" }), "save");
  assert.equal(gift.state.row.length, shop);
  assert.equal(gift.state.players[gift.state.turn].id, "p3");
});

test("leaving while choosing a monster route lets the monster move on", () => {
  const { state } = forkedMonster();
  dworf.kick!(state, "p0");
  assert.equal(state.step, "turn");
  assert.notEqual(state.monsters[0], LADDER + COLS + 1);
  assert.equal(state.players[state.turn].id, "p1");
});

test("a dwarf devoured in their own turn still chooses the route of the next monster, and then the turn passes on", () => {
  const { state, act } = forkedMonster(game => {
    // This monster moves first, onto p0.
    game.tunnels[LADDER - 1] = "EW";
    game.tunnels[LADDER - 2] = "EW";
    game.monsters.unshift(LADDER - 2);
    game.monsterTypes.unshift("ogre");
    game.players[0].cell = LADDER - 1;
  });
  const [player] = state.players;
  assert.equal(player.dead, true);
  assert.equal(state.step, "monster");
  assert.equal(state.players[state.turn], player);
  const { monsterOptions } = dworf.snapshot(state, "p0", new Set()) as { monsterOptions: number[] };
  assert.equal(monsterOptions.length, 2);
  assert.equal(act("p1", { type: "monster", cell: monsterOptions[0] }), "ignore");
  assert.equal(act("p0", { type: "monster", cell: monsterOptions[0] }), "save");
  assert.equal(state.monsters[1], monsterOptions[0]);
  assert.equal(state.step, "turn");
  assert.equal(state.players[state.turn].id, "p1");
});

test("eliminated dwarves cannot be targeted", () => {
  const { state, act } = arranged();
  Object.assign(state.players[2], { dead: true, tunnels: [], abilities: [], lanternBroken: true });
  for (const card of ["lookDwarf", "destroyPickaxe", "fixLantern"] as const) {
    state.players[0].abilities = [card];
    assert.equal(typeof act("p0", { type: "ability", card, target: "p2" }), "object");
    assert.deepEqual(state.players[0].abilities, [card]);
  }
  state.step = "gift";
  const shop = [...state.row];
  assert.equal(typeof act("p0", { type: "gift", card: shop[0], target: "p2" }), "object");
  assert.deepEqual(state.row, shop);
});

function destroyUnder(tunnels: Record<number, string>, monsters: number[], cell: number) {
  const { state, act } = arranged();
  state.tunnels = tunnels;
  state.monsters = monsters;
  state.monsterTypes = monsters.map(() => "ogre");
  state.players[2].cell = cell;
  state.players[0].abilities = ["destroyTunnel"];
  assert.equal(act("p0", { type: "ability", card: "destroyTunnel", cell }), "save");
  return state.players[2];
}

test("dwarves flee a destroyed tunnel to a tile without a monster", () => {
  const player = destroyUnder({ [LADDER + 1]: "EW", [LADDER + 2]: "EW", [LADDER + 3]: "EW" }, [LADDER + 1], LADDER + 2);
  assert.equal(player.dead, false);
  assert.equal(player.cell, LADDER + 3);
});

test("an explorer with only a monster to flee to is devoured", () => {
  const player = destroyUnder({ [LADDER + 1]: "EW", [LADDER + 2]: "EW" }, [LADDER + 1], LADDER + 2);
  assert.equal(player.dead, true);
});

test("opening a lair is deadly for explorers and safe for cultists", () => {
  for (const [id, dead] of [["p0", true], ["p1", false]] as const) {
    const { state, act } = arranged();
    state.turn = Number(id[1]);
    Object.assign(state.goals[1], { type: "monster", monsterType: "ogre" });
    state.gems = [];
    for (let cell = LADDER + 1; cell < LADDER + 7; cell++) state.tunnels[cell] = "EW";
    const player = state.players[state.turn];
    player.tunnels[0] = "EW";
    assert.equal(act(id, { type: "place", index: 0, rot: 0, cell: LADDER + 7 }), "save");
    assert.equal(player.dead, dead);
  }
});

test("bots finish whole games at every player count, also when dwarves leave", () => {
  for (let count = MIN_PLAYERS; count <= MAX_PLAYERS; count++) {
    for (let game = 0; game < 40; game++) {
      const { state, act } = start(count);
      const leaveAt = game % 2 ? 1 + (game * 7) % (count * 4) : -1;
      const cards = totalCards(state).tunnels;
      for (let step = 0; state.phase === "playing"; step++) {
        assert.ok(step < 1000, "the game never ended");
        if (step === leaveAt) {
          dworf.kick!(state, state.players[(game * 5) % state.players.length].id);
          continue;
        }
        const player = state.players[state.turn];
        // A dwarf who was devoured in their own turn still chooses the routes of the monsters after that one.
        assert.ok(player && (!player.dead || state.step === "monster"), "the turn belongs to a living dwarf");
        const move = dworf.botMove!(state, player.id);
        assert.ok(move);
        assert.equal(act(player.id, move), "save", JSON.stringify(move));
        assert.ok(totalCards(state).tunnels <= cards);
        assert.equal(state.monsters.length, state.monsterTypes.length);
        assert.ok(state.players.every(item => item.tunnels.length <= state.handSize));
      }
      assert.ok(state.winner && state.endReason);
      assert.ok(dworf.takeResult!(state));
      assert.equal(dworf.takeResult!(state), null);
    }
  }
});

// p0 digs into the middle goal.
function openGoal(goal: Partial<DworfState["goals"][number]>) {
  const game = arranged();
  const { state, act } = game;
  Object.assign(state.goals[1], goal);
  state.gems = [];
  for (let cell = LADDER + 1; cell < LADDER + 7; cell++) state.tunnels[cell] = "EW";
  state.players[0].tunnels[0] = "EW";
  assert.equal(act("p0", { type: "place", index: 0, rot: 0, cell: LADDER + 7 }), "save");
  return game;
}

test("events describe a whole turn in order, with the board before each step", () => {
  const { state } = openGoal({ type: "monster", monsterType: "ogre" });
  assert.equal(state.events.length, 2);
  const [goal, move] = state.events;
  assert.ok(goal.type === "goal" && goal.goal === "monster" && goal.monsterType === "ogre");
  assert.ok(goal.before.tunnels.some(tunnel => tunnel.cell === LADDER + 7), "the new tunnel is on the board");
  assert.deepEqual([goal.before.revealed, goal.before.monsters], [[], []]);
  assert.ok(move.type === "move" && move.from === goal.cell && move.to === LADDER + 7 && !move.chosen);
  assert.deepEqual(move.killed, ["p0"]);
  assert.deepEqual([move.before.revealed, move.before.monsters], [[1], [goal.cell]]);
  assert.equal(move.before.players[0].dead, false);
  assert.ok(move.id > goal.id);
});

test("events hold no roles or hidden goals, and their ids keep rising between games", () => {
  const { state, act } = openGoal({ type: "gold", monsterType: null });
  const { events } = dworf.snapshot(state, "p0", new Set()) as { events: object[] };
  assert.equal(events.length, 1);
  assert.doesNotMatch(JSON.stringify(events), /cultist|explorer|"type":"monster"/);
  const last = state.eventSeq;
  act("p0", { type: "exit" });
  act("p0", { type: "start" });
  assert.deepEqual(state.events, []);
  assert.equal(state.eventSeq, last);
});

test("a monster waiting for a choice is marked, and so is the chosen move", () => {
  const { state, act } = forkedMonster();
  const active = () => (dworf.snapshot(state, "p0", new Set()) as { monsterActive: number | null }).monsterActive;
  assert.equal(active(), 0);
  assert.equal(act("p0", { type: "monster", cell: LADDER + 1 }), "save");
  const move = state.events.at(-1);
  assert.ok(move?.type === "move" && move.chosen && move.to === LADDER + 1);
  assert.equal(active(), null);
});

import assert from "node:assert/strict";
import test from "node:test";
import type { Actor } from "../types";
import { STARTER_CLOCKS } from "./clocks";
import { passTime } from "./index";

const context = { connected: new Map<string, string>() };

function actor(id: string, isHost = false): Actor {
  return { userId: id, username: id, isHost, isAdmin: false };
}

function joinSeats(count: number) {
  const state = passTime.create();
  const players = Array.from({ length: count }, (_, index) => {
    const id = `player-${index + 1}`;
    context.connected.set(id, id);
    return actor(id, index === 0);
  });
  players.forEach(player => {
    assert.equal(passTime.handle(state, player, { type: "join" }, context), "save");
  });
  return { state, players };
}

function begin(state: any, clock = STARTER_CLOCKS[0]) {
  const host = actor("player-1", true);
  assert.equal(passTime.handle(state, host, {
    type: "start",
    clock,
    handBoundary: 0
  }, context), "save");
  assert.equal(passTime.handle(state, host, { type: "begin" }, context), "save");
}

test("Pass Time registers and seeds a valid starter clock catalog", () => {
  assert.equal(passTime.info.id, "pass-time");
  assert.equal(passTime.info.maxPlayers, 12);
  assert.equal(passTime.perViewer, true);
  assert.ok(STARTER_CLOCKS.length > 0);
  assert.ok(STARTER_CLOCKS.every(clock => clock.rules.length === 6));
});

test("five-player deals give the first two seats three cards", () => {
  const { state } = joinSeats(5);
  begin(state);

  const seats = Object.values(state.seats).sort((a: any, b: any) => a.order - b.order);
  assert.deepEqual(
    seats.map((seat: any) => state.hands[seat.handOwner].length),
    [3, 3, 2, 2, 2]
  );
  assert.equal(state.dealtIds.length, 12);
  assert.equal(state.undealtIds.length, 12);
});

test("two-player deals keep six cards pending until the first hand is emptied", () => {
  const { state } = joinSeats(2);
  begin(state);

  assert.equal(state.dealStage, 0);
  assert.equal(state.hands["player-1"].length, 3);
  assert.equal(state.hands["player-2"].length, 3);
  assert.equal(state.pendingHands["player-1"].length, 3);
  assert.equal(state.pendingHands["player-2"].length, 3);
  assert.equal(state.dealtIds.length, 12);
});

test("test bots can join lobby seats and removal cleans bot state", () => {
  const { state } = joinSeats(2);
  const bot = actor("bot-1");
  context.connected.set(bot.userId, bot.username);

  assert.deepEqual(passTime.openSpots?.(state, bot.userId), [{ type: "join" }]);
  assert.equal(passTime.handle(state, bot, { type: "join" }, context), "save");
  assert.ok(state.seats[bot.userId]);
  assert.equal(passTime.disconnect(state, bot.userId), true);
  assert.equal(state.seats[bot.userId], undefined);
  assert.deepEqual(passTime.openSpots?.(state, bot.userId), [{ type: "join" }]);
});

test("view leave is separate from hub kick membership removal", () => {
  const { state } = joinSeats(2);

  assert.equal(passTime.handle(state, actor("player-2"), { type: "leave" }, context), "ignore");
  assert.equal(passTime.handle(state, actor("player-2"), { type: "unseat" }, context), "ignore");
  assert.ok(state.seats["player-2"]);

  assert.equal(passTime.kick?.(state, "player-2"), true);
  assert.equal(state.seats["player-2"], undefined);
  assert.deepEqual(passTime.openSpots?.(state, "player-2"), [{ type: "join" }]);
});

test("test bot Autopilot returns only a legal card move or hand-move pass", () => {
  const { state } = joinSeats(2);
  const bot = actor("bot-1");
  context.connected.set(bot.userId, bot.username);
  assert.equal(passTime.handle(state, bot, { type: "join" }, context), "save");

  const host = actor("player-1", true);
  assert.equal(passTime.handle(state, host, {
    type: "start",
    clock: STARTER_CLOCKS[0],
    handBoundary: 0
  }, context), "save");
  assert.equal(passTime.handle(state, host, { type: "begin" }, context), "save");

  assert.equal(state.currentPlayerId, null);
  const move = passTime.botMove?.(state, bot.userId);
  assert.equal(move?.type, "play");
  assert.ok(typeof move?.cardId === "string");
  assert.equal(passTime.handle(state, bot, move!, context), "save");

  state.step = "hand-move";
  state.handMoveEndsAt = Date.now() + 20_000;
  assert.deepEqual(passTime.botMove?.(state, bot.userId), { type: "pass_hand_move" });
  assert.equal(passTime.handle(state, bot, passTime.botMove!(state, bot.userId)!, context), "save");
  assert.ok(state.passedHandMove.includes(bot.userId));
  assert.equal(passTime.botMove?.(state, bot.userId), null);
});

test("seven-to-twelve-player deals form pairs around six shared hands", () => {
  const { state } = joinSeats(7);
  begin(state);

  const owners = [...new Set(Object.values(state.seats).map((seat: any) => seat.handOwner))];
  assert.equal(owners.length, 6);
  assert.ok(owners.every(owner => state.hands[owner].length === 2));

  const seventh = state.seats["player-7"];
  assert.equal(seventh.handOwner, "player-1");
  const snapshot = passTime.snapshot(state, "player-7", new Set(context.connected.keys()));
  assert.equal(snapshot.seats.find((seat: any) => seat.id === "player-7").pairedWith, "player-1");
  assert.equal(snapshot.seats.find((seat: any) => seat.id === "player-7").cardCount, 2);
  assert.equal(snapshot.seats.find((seat: any) => seat.id === "player-1").cardCount, 2);
});

test("kicking a paired player preserves the shared hand", () => {
  const { state } = joinSeats(7);
  begin(state);

  const sharedBefore = [...state.hands["player-1"]];
  assert.equal(sharedBefore.length, 2);

  assert.equal(passTime.kick?.(state, "player-7"), true);
  assert.deepEqual(state.hands["player-1"], sharedBefore);
  assert.equal(state.seats["player-7"], undefined);
  assert.equal(state.seats["player-1"].handOwner, "player-1");
});

test("kicking the pair owner transfers the shared hand to the partner", () => {
  const { state } = joinSeats(7);
  begin(state);

  const sharedBefore = [...state.hands["player-1"]];
  assert.equal(sharedBefore.length, 2);

  assert.equal(passTime.kick?.(state, "player-1"), true);
  assert.equal(state.seats["player-1"], undefined);
  assert.equal(state.seats["player-7"].handOwner, "player-7");
  assert.deepEqual(state.hands["player-7"], sharedBefore);
  assert.equal(state.hands["player-1"], undefined);

  const snapshot = passTime.snapshot(state, "player-7", new Set(context.connected.keys()));
  assert.equal(snapshot.seats.find((seat: any) => seat.id === "player-7").pairedWith, null);
  assert.equal(snapshot.seats.find((seat: any) => seat.id === "player-7").cardCount, 2);
});

test("snapshots hide undealt and unplayed card values", () => {
  const { state } = joinSeats(3);
  begin(state);

  const snapshot = passTime.snapshot(state, "player-1", new Set(context.connected.keys()));
  assert.equal(snapshot.hand.length, 4);
  assert.ok(snapshot.hand.every(card => typeof card.value === "number"));

  const hiddenCardId = state.undealtIds[0];
  assert.equal(
    snapshot.results,
    null
  );
  assert.ok(!snapshot.board.flat().some((card: any) => card.id === hiddenCardId));

  snapshot.hand.forEach(card => {
    assert.equal(typeof card.value, "number");
  });
});

test("snapshots show the card colors in every hand without their values", () => {
  const { state } = joinSeats(8);
  begin(state);

  const seats = passTime.snapshot(state, "player-1", new Set(context.connected.keys())).seats as any[];
  for (const seat of seats) {
    const owner = state.seats[seat.id].handOwner;
    const colors = (state.hands[owner] as string[]).map(id => id.split("-")[0]).sort();
    assert.deepEqual(seat.handColors, colors);
    assert.equal(seat.cardCount, colors.length);
    assert.deepEqual(Object.keys(seat).sort(), ["cardCount", "connected", "handColors", "id", "order", "pairedWith", "username"]);
  }
});

test("a lost game names the segment at fault until the next attempt", () => {
  const { state, players } = joinSeats(2);
  begin(state, { id: "free", name: "Free", level: 0, rules: Array.from({ length: 6 }, () => []), globalRules: [] } as any);
  const view = () => passTime.snapshot(state, "player-1", new Set(context.connected.keys())) as any;
  assert.equal(view().outcomeSegment, null);

  for (let turn = 0; state.phase === "playing" && turn < 12; turn++) {
    const player = state.currentPlayerId ?? "player-1";
    const result = passTime.handle(state, actor(player), { type: "play", cardId: state.hands[player][0], segment: 2 }, context);
    assert.equal(typeof result === "object" && "error" in result, false);
  }
  assert.equal(state.phase, "results");
  assert.equal(view().outcome, "lost");
  assert.equal(view().outcomeSegment, 2);
  assert.equal(view().outcomeReason, "The red segment went over 24.");

  passTime.handle(state, players[0], { type: "retry" }, context);
  assert.equal(state.outcomeSegment, null);
});

test("NO N rejects an invalid placement but permits another segment", () => {
  const { state } = joinSeats(2);
  const noTwoClock = {
    id: "test-no-two",
    name: "Test NO 2",
    level: 1,
    rules: Array.from({ length: 6 }, () => [] as any[]),
    globalRules: []
  };
  noTwoClock.rules[0] = [{ id: "test-no-2", type: "no-number", value: 2 }];
  begin(state, noTwoClock);

  const cardId = "black-2";
  for (const hand of Object.values(state.hands) as string[][]) {
    const index = hand.indexOf(cardId);
    if (index >= 0) hand.splice(index, 1);
  }
  for (const hand of Object.values(state.pendingHands) as string[][]) {
    const index = hand.indexOf(cardId);
    if (index >= 0) hand.splice(index, 1);
  }
  const undealtIndex = state.undealtIds.indexOf(cardId);
  if (undealtIndex >= 0) state.undealtIds.splice(undealtIndex, 1);
  state.dealtIds.push(cardId);
  state.hands["player-1"].push(cardId);
  state.dealtHands["player-1"] ??= [];
  if (!state.dealtHands["player-1"].includes(cardId)) state.dealtHands["player-1"].push(cardId);

  const bad = passTime.handle(state, actor("player-1"), {
    type: "play",
    cardId,
    segment: 0
  }, context);
  assert.deepEqual(bad, { error: "That segment does not take a 2 or the numbers next to it." });
  assert.ok((state.hands["player-1"] as string[]).includes(cardId));
});

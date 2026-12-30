import assert from "node:assert/strict";
import test from "node:test";
import type { Actor } from "../types";
import { STARTER_CLOCKS, clockCatalog } from "./clocks";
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
  assert.deepEqual(view().outcomeSegments, []);

  for (let turn = 0; state.phase === "playing" && turn < 12; turn++) {
    const player = state.currentPlayerId ?? "player-1";
    state.playLockedUntil = null;
    const result = passTime.handle(state, actor(player), { type: "play", cardId: state.hands[player][0], segment: 2 }, context);
    assert.equal(typeof result === "object" && "error" in result, false);
  }
  assert.equal(state.phase, "results");
  assert.equal(view().outcome, "lost");
  assert.deepEqual(view().outcomeSegments, [2]);
  assert.deepEqual(view().outcomeReasons, ["The red segment went over 24."]);

  passTime.handle(state, players[0], { type: "retry" }, context);
  assert.deepEqual(state.outcomeSegments, []);
  assert.deepEqual(state.outcomeReasons, []);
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

// Helpers for games with known cards. A card is written as "b7" (black 7) or "w12" (white 12).
const cardId = (short: string) => `${short[0] === "b" ? "black" : "white"}-${short.slice(1)}`;

function clockWith(rules: Record<number, any[]>, globalTypes: string[] = []): any {
  return {
    id: "test", name: "Test", level: 1,
    rules: Array.from({ length: 6 }, (_, segment) => (rules[segment] ?? []).map((rule, i) => ({ id: `s${segment}-${i}`, ...rule }))),
    globalRules: globalTypes.map(type => ({ id: type, type }))
  };
}

/** Starts a three-player game in which the players hold these twelve cards, in order of play. */
function rigged(clock: any, shorts: string[]) {
  const { state } = joinSeats(3);
  begin(state, clock);
  const ids = shorts.map(cardId);
  assert.equal(new Set(ids).size, 12);
  state.dealtIds = [...ids];
  state.undealtIds = state.cards.map((card: any) => card.id).filter((id: string) => !ids.includes(id));
  state.hands = { "player-1": [], "player-2": [], "player-3": [] };
  ids.forEach((id, i) => state.hands[`player-${i % 3 + 1}`].push(id));
  state.dealtHands = structuredClone(state.hands);
  return state;
}

/** Plays the next card without waiting for the short pause after the previous one. */
function play(state: any, short: string, segment: number) {
  state.playLockedUntil = null;
  return passTime.handle(state, actor(state.currentPlayerId ?? "player-1"), { type: "play", cardId: cardId(short), segment }, context);
}

/** Plays a whole board, given per segment, and passes on the hand move unless the game is already over. */
function finishWith(clock: any, board: string[][]) {
  const state = rigged(clock, board.flat());
  board.forEach((shorts, segment) => shorts.forEach(short => assert.equal(play(state, short, segment), "save")));
  if (state.phase === "playing") {
    assert.equal(state.step, "hand-move");
    for (const id of Object.keys(state.seats)) passTime.handle(state, actor(id), { type: "pass_hand_move" }, context);
  }
  assert.equal(state.phase, "results");
  return { outcome: state.outcome, reasons: state.outcomeReasons, segments: state.outcomeSegments };
}

// Totals 3, 7, 11, 15, 19, 23: keeps the standard rules with the hand at boundary 0.
const RISING = [["b1", "b2"], ["w3", "b4"], ["b5", "w6"], ["w7", "b8"], ["b9", "w10"], ["w11", "b12"]];
const WON = { outcome: "won", reasons: ["Every rule was kept."], segments: [] };
const lostTo = (segment: number, reason: string) => ({ outcome: "lost", reasons: [reason], segments: [segment] });

test("nobody can play a card right after another one", t => {
  t.mock.timers.enable({ apis: ["Date"], now: 1_000_000 });
  const state = rigged(clockWith({}), RISING.flat());
  const send = (id: string, short: string) => passTime.handle(state, actor(id), { type: "play", cardId: cardId(short), segment: 0 }, context);
  const canPlay = () => (passTime.snapshot(state, "player-2", new Set()) as any).options.play;

  assert.equal(send("player-1", "b1"), "save");
  assert.deepEqual(send("player-2", "b2"), { error: "Someone just played a card. Try again in a moment." });
  assert.equal(state.turnNumber, 1);
  assert.equal(canPlay(), false);
  assert.equal(passTime.botMove!(state, "player-2"), null);
  assert.equal(passTime.tickMs!(state), 1000);

  t.mock.timers.setTime(1_000_999);
  assert.equal(passTime.tick!(state), "ignore");
  assert.deepEqual(send("player-2", "b2"), { error: "Someone just played a card. Try again in a moment." });

  t.mock.timers.setTime(1_001_000);
  assert.equal(passTime.tick!(state), "save");
  assert.equal(passTime.tickMs!(state), null);
  assert.equal(canPlay(), true);
  assert.equal(passTime.botMove!(state, "player-2")?.type, "play");
  assert.equal(send("player-2", "b2"), "save");
});

test("a board that keeps every rule wins", () => {
  assert.deepEqual(finishWith(clockWith({}, ["clock-two-cards"]), RISING), WON);
});

test("each final rule is checked", () => {
  const cases: [any, any, number, string][] = [
    [{ type: "sum-near", value: 4 }, { type: "sum-near", value: 5 }, 0, "The red segment totals 3, but needed 4, 5 or 6."],
    [{ type: "sum-near", value: 22 }, { type: "sum-near", value: 21 }, 5, "The red segment totals 23, but needed 20, 21 or 22."],
    [{ type: "composition", black: 1, white: 1 }, { type: "composition", black: 2, white: 0 }, 1, "The red segment needed 2 black and 0 white."],
    [{ type: "card-count", count: 2 }, { type: "card-count", count: 1 }, 2, "The red segment needed exactly 1 card."],
    [{ type: "extreme-card", color: "black", extreme: "highest" }, { type: "extreme-card", color: "white", extreme: "lowest" }, 5, "The lowest white card is not in the red segment."],
    [{ type: "extreme-card", color: "black", extreme: "lowest" }, { type: "extreme-card", color: "white", extreme: "highest" }, 0, "The highest white card is not in the red segment."]
  ];
  for (const [kept, broken, segment, reason] of cases) {
    assert.deepEqual(finishWith(clockWith({ [segment]: [kept] }), RISING), WON, reason);
    assert.deepEqual(finishWith(clockWith({ [segment]: [broken] }), RISING), lostTo(segment, reason));
  }
  assert.deepEqual(finishWith(clockWith({ 3: [{ type: "most" }] }), RISING), lostTo(3, "The red segment does not have more cards than every other segment."));
  // Totals 6, 9, 10, 11, 12, 23, with three cards in the first segment and one in four others.
  const most = [["b1", "b2", "w3"], ["b9"], ["b10"], ["b11"], ["b12"], ["w1", "w2", "b4", "w4", "b6"]];
  assert.deepEqual(finishWith(clockWith({ 5: [{ type: "most" }] }), [...most.slice(0, 5), ["w1", "w2", "b4", "b5", "w6"]]), WON);
});

test("the last possible total in a message is 24", () => {
  assert.deepEqual(finishWith(clockWith({ 0: [{ type: "sum-near", value: 24 }] }), RISING), lostTo(0, "The red segment totals 3, but needed 23 or 24."));
});

test("a loss lists every broken rule and numbers the red segments from the hand", () => {
  const board = [["b1", "b2"], ["b5", "w6"], ["w3", "b4"], ["w7", "b8", "b9"], [], ["w11", "b12", "w1"]];
  const clock = clockWith({ 0: [{ type: "card-count", count: 3 }], 5: [{ type: "sum-near", value: 10 }, { type: "composition", black: 1, white: 1 }] }, ["clock-two-cards"]);
  assert.deepEqual(finishWith(clock, board), {
    outcome: "lost",
    segments: [0, 2, 3, 4, 5],
    reasons: [
      "Red segment 4 is empty.",
      "Red segments 3, 4 and 5 do not have exactly 2 cards.",
      "Red segment 2 totals 7, less than the 11 before it.",
      "Red segment 4 totals 0, less than the 24 before it.",
      "Red segment 1 needed exactly 3 cards.",
      "Red segment 5 totals 24, but needed 9, 10 or 11.",
      "Red segment 5 needed 1 black and 1 white."
    ]
  });
});

test("a game that ends early names only the rule that ended it", () => {
  const clock = clockWith({ 1: [{ type: "card-count", count: 5 }] });
  const state = rigged(clock, ["b12", "w12", "b1", "b2", "w3", "b4", "b5", "w6", "w7", "b8", "b9", "w10"]);
  for (const short of ["b12", "w12", "b1"]) assert.equal(play(state, short, 3), "save");
  assert.equal(state.phase, "results");
  assert.deepEqual(state.outcomeReasons, ["The red segment went over 24."]);
  assert.deepEqual(state.outcomeSegments, [3]);
  assert.deepEqual(state.outcomeBySegment, [null, null, null, ["The red segment went over 24."], null, null]);

  const ended = rigged(clock, RISING.flat());
  play(ended, "b1", 0);
  passTime.handle(ended, actor("player-1", true), { type: "end_game" }, context);
  assert.deepEqual([ended.outcomeReasons, ended.outcomeSegments], [["The host ended the game."], []]);
  assert.deepEqual(ended.outcomeBySegment, Array(6).fill(null));
});

test("the host can return to the lobby from deliberation, but not during play", () => {
  const state = rigged(clockWith({}), RISING.flat());
  const back = (isHost: boolean) => passTime.handle(state, actor("player-1", isHost), { type: "back_to_lobby" }, context);
  assert.equal(back(true), "ignore");
  state.phase = "deliberation";
  assert.equal(back(false), "ignore");
  assert.equal((passTime.snapshot(state, "player-1", new Set()) as any).options.backToLobby, true);
  const seats = Object.keys(state.seats);
  assert.equal(back(true), "save");
  assert.equal(state.phase, "lobby");
  assert.deepEqual(Object.keys(state.seats), seats);
});

test("the results say per segment which rules it broke", () => {
  const verdicts = (board: string[][]) => {
    const state = rigged(clockWith({}), board.flat());
    board.forEach((shorts, segment) => shorts.forEach(short => play(state, short, segment)));
    for (const id of Object.keys(state.seats)) passTime.handle(state, actor(id), { type: "pass_hand_move" }, context);
    return (passTime.snapshot(state, "player-1", new Set()) as any).outcomeBySegment;
  };
  assert.deepEqual(verdicts(RISING), [[], [], [], [], [], []]);
  // Two empty segments share one reason in the full list, and each gets its own here.
  const [first, second, ...rest] = verdicts([[], [], ["b1", "b2", "w3"], ["b4", "b5", "w6"], ["w7", "b8"], ["b9", "w10", "w1", "w2"]]);
  assert.deepEqual([first, second], [["Red segment 1 is empty."], ["Red segment 2 is empty."]]);
  assert.deepEqual(rest, [[], [], [], []]);
});

test("going over 24 with the last card lists every broken rule", () => {
  const board = [["b1", "b2"], ["w3", "b4"], ["b5", "w6"], ["w7", "b8"], ["b9"], ["w11", "b12", "w10"]];
  const result = finishWith(clockWith({ 0: [{ type: "card-count", count: 1 }] }), board);
  assert.deepEqual(result.segments, [0, 4, 5]);
  assert.deepEqual(result.reasons, [
    "Red segment 3 went over 24.",
    "Red segment 2 totals 9, less than the 15 before it.",
    "Red segment 1 needed exactly 1 card."
  ]);
});

test("a hand card lists the segments that take it", () => {
  const open = (clock: any) => {
    const state = rigged(clock, RISING.flat());
    const hand = (passTime.snapshot(state, "player-1", new Set()) as any).hand;
    return hand.find((card: any) => card.id === cardId("b1")).openSegments;
  };
  assert.deepEqual(open(clockWith({})), [0, 1, 2, 3, 4, 5]);
  assert.deepEqual(open(clockWith({ 2: [{ type: "no-number", value: 2 }], 4: [{ type: "no-number", value: 9 }] })), [0, 1, 3, 4, 5]);
  assert.deepEqual(open(clockWith({ 3: [{ type: "turn-number", numbers: [1] }] })), [3]);
  // With a rotation rule NO N only counts at the end, but a closed segment stays closed.
  assert.deepEqual(open(clockWith({ 0: [{ type: "rotate", direction: "clockwise" }], 2: [{ type: "no-number", value: 2 }], 4: [{ type: "nothing" }] })), [0, 1, 2, 3, 5]);
});

test("a card on a turning rule moves every segment rule and leaves the cards", () => {
  for (const [direction, rotateAt, countAt] of [["clockwise", 1, 4], ["counter-clockwise", 5, 2]] as const) {
    const state = rigged(clockWith({ 0: [{ type: "rotate", direction }], 3: [{ type: "card-count", count: 2 }] }), RISING.flat());
    const at = (type: string) => state.clock.rules.findIndex((rules: any[]) => rules.some(rule => rule.type === type));
    assert.equal(play(state, "b1", 2), "save");
    assert.deepEqual([at("rotate"), at("card-count")], [0, 3]);
    assert.equal(play(state, "b2", 0), "save");
    assert.deepEqual([at("rotate"), at("card-count")], [rotateAt, countAt]);
    assert.deepEqual(state.board.map((ids: string[]) => ids.length), [1, 0, 1, 0, 0, 0]);

    // A retry starts from the clock as it was chosen.
    passTime.handle(state, actor("player-1", true), { type: "end_game" }, context);
    passTime.handle(state, actor("player-1", true), { type: "retry" }, context);
    assert.deepEqual([at("rotate"), at("card-count")], [0, 3]);
  }
});

test("a closed segment refuses cards until the rules turn", () => {
  const state = rigged(clockWith({ 0: [{ type: "rotate", direction: "clockwise" }], 3: [{ type: "nothing" }] }), RISING.flat());
  assert.deepEqual(play(state, "b1", 3), { error: "That segment is closed. No card may be placed there." });
  assert.equal(play(state, "b1", 0), "save");
  assert.equal(play(state, "b2", 3), "save");
  assert.deepEqual(play(state, "w3", 4), { error: "That segment is closed. No card may be placed there." });
});

test("random cards land before play, turn the rules and do not count as turns", () => {
  const { state } = joinSeats(3);
  // The card on segment 1 moves the second random card from segment 3 to 4.
  begin(state, clockWith({ 0: [{ type: "draw" }, { type: "rotate", direction: "clockwise" }], 2: [{ type: "draw" }] }));
  assert.deepEqual(state.board.map((ids: string[]) => ids.length), [1, 0, 0, 1, 0, 0]);
  assert.equal(state.undealtIds.length, 10);
  assert.equal(state.turnNumber, 0);
  assert.ok(state.board.flat().every((id: string) => !state.dealtIds.includes(id)));
  assert.ok(state.placements.every((item: any) => item.playerId === null));
  const view = passTime.snapshot(state, "player-1", new Set()) as any;
  assert.ok(view.board.flat().every((card: any) => card.value === null && !card.faceUp));
  assert.equal(view.options.play, true);
});

test("the first player to move the hand ends the game with that position", () => {
  const board = [...RISING.slice(1), RISING[0]];
  const state = rigged(clockWith({}), board.flat());
  board.forEach((shorts, segment) => shorts.forEach(short => play(state, short, segment)));
  assert.equal(state.step, "hand-move");
  const move = (id: string, boundary: number) => passTime.handle(state, actor(id), { type: "hand_move", boundary }, context);
  assert.equal(move("stranger", 5), "ignore");
  assert.equal(move("player-2", 6), "ignore");
  assert.deepEqual(move("player-2", 0), { error: "Choose a different boundary to move the hand, or pass." });
  assert.equal(state.phase, "playing");
  // The lowest total lies in the last segment, so the hand must point just before it.
  assert.equal(move("player-2", 5), "save");
  assert.equal(state.outcome, "won");
  assert.equal(move("player-3", 1), "ignore");
});

test("the hand stays when nobody moves it for 20 seconds", t => {
  t.mock.timers.enable({ apis: ["Date"], now: 1_000_000 });
  const state = rigged(clockWith({}), RISING.flat());
  RISING.forEach((shorts, segment) => shorts.forEach(short => play(state, short, segment)));
  passTime.handle(state, actor("player-1"), { type: "pass_hand_move" }, context);
  assert.equal(passTime.tickMs!(state), 20_000);
  t.mock.timers.setTime(1_019_999);
  assert.equal(passTime.tick!(state), "ignore");
  t.mock.timers.setTime(1_020_000);
  assert.equal(passTime.tick!(state), "save");
  assert.deepEqual([state.phase, state.outcome, state.handBoundary], ["results", "won", 0]);
  assert.equal(passTime.tickMs!(state), null);
});

test("removing the current player gives the turn to someone who has cards", () => {
  const state = rigged(clockWith({}), RISING.flat());
  play(state, "b1", 0);
  assert.equal(state.currentPlayerId, "player-2");
  assert.equal(passTime.kick!(state, "player-2"), true);
  assert.ok(state.seats[state.currentPlayerId]);
  assert.ok(state.hands[state.currentPlayerId].length > 0);
  assert.equal(state.hands["player-2"], undefined);
  assert.equal(play(state, state.currentPlayerId === "player-1" ? "b4" : "w3", 1), "save");
});

test("saved games from before every broken rule was listed keep their reason", () => {
  const { state } = joinSeats(2);
  delete state.outcomeReasons;
  delete state.outcomeSegments;
  Object.assign(state, { phase: "results", outcome: "lost", outcomeReason: "The red segment is empty.", outcomeSegment: 4 });
  passTime.migrate!(state);
  const view = passTime.snapshot(state, "player-1", new Set()) as any;
  assert.deepEqual([view.outcomeReasons, view.outcomeSegments], [["The red segment is empty."], [4]]);
  assert.deepEqual([view.outcomeReason, view.outcomeSegment], ["The red segment is empty.", 4]);
});

test("the catalog takes starter clocks from the code and skips broken custom clocks", t => {
  const log = t.mock.method(console, "error", () => undefined);
  const row = (id: string, clock: unknown) => ({ id, clock: typeof clock === "string" ? clock : JSON.stringify(clock) });
  const catalog = clockCatalog([
    row("starter-0", { ...STARTER_CLOCKS[0], name: "Old copy" }),
    row("custom-no-json", "{"),
    row("custom-null", "null"),
    row("custom-no-rules", { id: "x", name: "No rules", level: 1 }),
    row("custom-good", { ...clockWith({}), name: "Good" })
  ]);
  assert.deepEqual(catalog.slice(0, -1), STARTER_CLOCKS);
  assert.deepEqual([catalog.at(-1)?.id, catalog.at(-1)?.name], ["custom-good", "Good"]);
  assert.deepEqual(log.mock.calls.map(call => call.arguments[0]), ["custom-no-json", "custom-null", "custom-no-rules"].map(id => `Skipped invalid Pass Time clock ${id}.`));
});

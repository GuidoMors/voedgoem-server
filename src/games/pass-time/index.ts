import type { GameModule } from "../types";
import { STARTER_CLOCKS, normalizeClock, validClock, type PassTimeClock, type PassTimeRule } from "./clocks";

type Phase = "lobby" | "deliberation" | "playing" | "results";
type GameStep = "cards" | "hand-move";
type Color = "black" | "white";

interface Card {
  id: string;
  value: number;
  color: Color;
}

interface Seat {
  id: string;
  username: string;
  order: number;
  handOwner: string;
}

interface HuddleMessage {
  id: string;
  userId: string;
  username: string;
  text: string;
  createdAt: number;
}

interface PassTimeState {
  phase: Phase;
  step: GameStep;
  nextOrder: number;
  seats: Record<string, Seat>;
  huddleMessages: Record<string, HuddleMessage[]>;
  clock: PassTimeClock | null;
  lobbyClock: PassTimeClock | null;
  originalClock: PassTimeClock | null;
  handBoundary: number;
  cards: Card[];
  dealtIds: string[];
  dealtHands: Record<string, string[]>;
  undealtIds: string[];
  hands: Record<string, string[]>;
  pendingHands: Record<string, string[]>;
  dealStage: number;
  board: string[][];
  faceUpIds: string[];
  placements: { cardId: string; segment: number; turnNumber: number; playerId: string | null }[];
  currentPlayerId: string | null;
  lastPlayerId: string | null;
  turnNumber: number;
  hintsRemaining: number;
  passedHandMove: string[];
  handMoveEndsAt: number | null;
  outcome: "won" | "lost" | null;
  /** The win text, or one line for every broken rule. */
  outcomeReasons: string[];
  /** The segments that lost the game, clockwise from the hand. */
  outcomeSegments: number[];
  /** Per segment the rules it broke, or null if it was not judged. Missing in games that ended before this was added. */
  outcomeBySegment?: (string[] | null)[];
  /** Nobody may play a card before this time, so two cards never land at once. */
  playLockedUntil: number | null;
  recorded?: boolean;
}

const MAX_PLAYERS = 12;
const HINTS_PER_ATTEMPT = 4;
const HAND_MOVE_MS = 20_000;
/** How long everyone waits after a card before the next one may be played. */
const PLAY_LOCK_MS = 1_000;
const MAX_TOTAL = 24;

interface BrokenRule {
  segments: number[];
  /** The sentence for these segments, given their name and whether that name is plural. */
  reason: (name: string, many: boolean) => string;
}

const lower = (name: string) => name[0].toLowerCase() + name.slice(1);

function randomInt(max: number) {
  const limit = Math.floor(0x100000000 / max) * max;
  const buffer = new Uint32Array(1);
  do crypto.getRandomValues(buffer); while (buffer[0] >= limit);
  return buffer[0] % max;
}

function shuffle<T>(items: T[]) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function getCard(state: PassTimeState, id: string) {
  return state.cards.find(card => card.id === id);
}

function cardTotal(state: PassTimeState, ids: string[]) {
  return ids.reduce((total, id) => total + (getCard(state, id)?.value ?? 0), 0);
}

function allRules(state: PassTimeState) {
  return [...(state.clock?.globalRules ?? []), ...(state.clock?.rules.flat() ?? [])];
}

function hasRotation(state: PassTimeState) {
  return allRules(state).some(rule => rule.type === "rotate");
}

// The dial has no segment numbers, so a reason says "the red segment" and the snapshot tells which ones are red.
function finish(state: PassTimeState, outcome: "won" | "lost", reasons: string[], segments: number[] = [], bySegment: (string[] | null)[] = Array(6).fill(null)) {
  state.phase = "results";
  state.outcome = outcome;
  state.outcomeReasons = reasons;
  state.outcomeSegments = segments;
  state.outcomeBySegment = bySegment;
  state.playLockedUntil = null;
  state.step = "cards";
  state.currentPlayerId = null;
  state.handMoveEndsAt = null;
  state.huddleMessages = {};
  state.recorded = false;
}

function rotateRules(state: PassTimeState, direction: "clockwise" | "counter-clockwise") {
  const rules = state.clock?.rules;
  if (!rules) return;
  const next = Array.from({ length: 6 }, () => [] as PassTimeRule[]);
  for (let index = 0; index < 6; index++) {
    const target = (index + (direction === "clockwise" ? 1 : 5)) % 6;
    next[target] = rules[index];
  }
  state.clock!.rules = next;
}

function allCardsPlayed(state: PassTimeState) {
  return state.dealStage > 0 && Object.values(state.hands).every(hand => hand.length === 0);
}

function resolvePlacement(state: PassTimeState, cardId: string, segment: number, playerId: string | null, turnNumber: number) {
  state.board[segment].push(cardId);
  state.placements.push({ cardId, segment, turnNumber, playerId });
  if (cardTotal(state, state.board[segment]) > MAX_TOTAL) {
    // Cut short, the game was lost to this alone. After the last card, every broken rule counts.
    if (allCardsPlayed(state)) revealAndEvaluate(state);
    else loseTo(state, [{ segments: [segment], reason: name => `${name} went over ${MAX_TOTAL}.` }]);
    return;
  }
  const rotation = state.clock!.rules[segment].find(item => item.type === "rotate");
  if (rotation?.type === "rotate") rotateRules(state, rotation.direction);
}

function resolveDraws(state: PassTimeState) {
  const processed = new Set<string>();
  while (state.phase !== "results") {
    let pending: { id: string; segment: number } | null = null;
    for (let segment = 0; segment < 6 && !pending; segment++) {
      const rule = state.clock!.rules[segment].find(item => item.type === "draw" && !processed.has(item.id));
      if (rule) pending = { id: rule.id, segment };
    }
    if (!pending) break;
    const cardId = state.undealtIds.pop();
    if (!cardId) {
      finish(state, "lost", ["There were not enough undealt cards for all the random cards."]);
      return;
    }
    processed.add(pending.id);
    resolvePlacement(state, cardId, pending.segment, null, 0);
  }
}

function nextPlayer(state: PassTimeState, fromId: string | null) {
  const seats = Object.values(state.seats).sort((a, b) => a.order - b.order);
  if (!seats.length) return null;
  const fromIndex = fromId ? seats.findIndex(seat => seat.id === fromId) : -1;
  for (let offset = 1; offset <= seats.length; offset++) {
    const seat = seats[(fromIndex + offset + seats.length) % seats.length];
    if ((state.hands[seat.handOwner] ?? []).length) return seat.id;
  }
  return null;
}

function startHandMove(state: PassTimeState) {
  state.step = "hand-move";
  state.currentPlayerId = null;
  state.passedHandMove = [];
  state.handMoveEndsAt = Date.now() + HAND_MOVE_MS;
}

/** Every rule the cards on the clock break, with the segments to blame. Reasons name those segments with the text they get. */
function brokenRules(state: PassTimeState): BrokenRule[] {
  const broken: BrokenRule[] = [];
  const add = (segments: number[], reason: BrokenRule["reason"]) => { if (segments.length) broken.push({ segments, reason }); };
  const totals = state.board.map(ids => cardTotal(state, ids));
  const where = (test: (ids: string[], segment: number) => boolean) => [0, 1, 2, 3, 4, 5].filter(segment => test(state.board[segment], segment));

  add(where((_, segment) => totals[segment] > MAX_TOTAL), (name, many) => `${name} went over ${MAX_TOTAL}${many ? " each" : ""}.`);
  add(where(ids => ids.length === 0), (name, many) => `${name} ${many ? "are" : "is"} empty.`);
  if (state.clock?.globalRules?.some(rule => rule.type === "clock-two-cards")) {
    add(where(ids => ids.length !== 2), (name, many) => `${name} ${many ? "do" : "does"} not have exactly 2 cards.`);
  }
  for (let offset = 1; offset < 6; offset++) {
    const previous = (state.handBoundary + offset - 1) % 6;
    const current = (state.handBoundary + offset) % 6;
    if (totals[current] < totals[previous]) {
      add([current], name => `${name} totals ${totals[current]}, less than the ${totals[previous]} before it.`);
    }
  }
  for (let segment = 0; segment < 6; segment++) {
    const ids = state.board[segment];
    const cards = ids.map(id => getCard(state, id)).filter((card): card is Card => !!card);
    const fail = (reason: BrokenRule["reason"]) => add([segment], reason);
    for (const rule of state.clock?.rules[segment] ?? []) {
      switch (rule.type) {
        case "no-number":
          if (cards.some(card => Math.abs(card.value - rule.value) <= 1)) fail(name => `${name} has a card too close to ${rule.value}.`);
          break;
        case "most":
          if (state.board.some((other, index) => index !== segment && other.length >= ids.length)) fail(name => `${name} does not have more cards than every other segment.`);
          break;
        case "sum-near":
          if (Math.abs(totals[segment] - rule.value) > 1) {
            const allowed = [rule.value - 1, rule.value, rule.value + 1].filter(value => value >= 1 && value <= MAX_TOTAL);
            fail(name => `${name} totals ${totals[segment]}, but needed ${allowed.slice(0, -1).join(", ")} or ${allowed.at(-1)}.`);
          }
          break;
        case "composition":
          if (cards.filter(card => card.color === "black").length !== rule.black || cards.filter(card => card.color === "white").length !== rule.white) {
            fail(name => `${name} needed ${rule.black} black and ${rule.white} white.`);
          }
          break;
        case "card-count":
          if (ids.length !== rule.count) fail(name => `${name} needed exactly ${rule.count} ${rule.count === 1 ? "card" : "cards"}.`);
          break;
        case "turn-number":
          for (const number of rule.numbers) {
            if (state.placements.find(item => item.turnNumber === number)?.segment !== segment) fail(name => `Card ${number} was not placed in ${lower(name)}.`);
          }
          break;
        case "extreme-card": {
          const dealt = state.cards.filter(card => state.dealtIds.includes(card.id) && card.color === rule.color).sort((a, b) => a.value - b.value);
          const target = rule.extreme === "highest" ? dealt.at(-1) : dealt[0];
          if (!target) fail(name => `No ${rule.color} card was dealt for ${lower(name)}.`);
          else if (!ids.includes(target.id)) fail(name => `The ${rule.extreme} ${rule.color} card is not in ${lower(name)}.`);
          break;
        }
      }
    }
  }
  return broken;
}

/** Ends the game as a loss. Several red segments are numbered clockwise from the hand, so each reason can say which it means. */
function loseTo(state: PassTimeState, broken: BrokenRule[], allJudged = false) {
  const all = new Set(broken.flatMap(item => item.segments));
  const segments = [0, 1, 2, 3, 4, 5].map(offset => (state.handBoundary + offset) % 6).filter(segment => all.has(segment));
  const reasons = broken.map(({ segments: own, reason }) => {
    if (segments.length === 1) return reason("The red segment", false);
    const numbers = own.map(segment => segments.indexOf(segment) + 1).sort((a, b) => a - b);
    return numbers.length === 1
      ? reason(`Red segment ${numbers[0]}`, false)
      : reason(`Red segments ${numbers.slice(0, -1).join(", ")} and ${numbers.at(-1)}`, true);
  });
  const bySegment = [0, 1, 2, 3, 4, 5].map(segment => {
    const name = segments.length === 1 ? "The red segment" : `Red segment ${segments.indexOf(segment) + 1}`;
    const own = broken.filter(item => item.segments.includes(segment)).map(item => item.reason(name, false));
    return own.length || allJudged ? own : null;
  });
  finish(state, "lost", reasons, segments, bySegment);
}

function revealAndEvaluate(state: PassTimeState) {
  if (!state.clock || state.phase !== "playing") return;
  const broken = brokenRules(state);
  if (broken.length) loseTo(state, broken, true);
  else finish(state, "won", ["Every rule was kept."], [], Array.from({ length: 6 }, () => []));
}

function deal(state: PassTimeState) {
  const cards: Card[] = [];
  for (const color of ["black", "white"] as const) {
    for (let value = 1; value <= 12; value++) cards.push({ id: `${color}-${value}`, color, value });
  }
  state.cards = shuffle(cards);
  const dealt = state.cards.slice(0, 12);
  state.dealtIds = dealt.map(card => card.id);
  state.dealtHands = {};
  state.undealtIds = state.cards.slice(12).map(card => card.id);
  state.hands = {};
  state.pendingHands = {};
  state.dealStage = 1;
  const seats = Object.values(state.seats).sort((a, b) => a.order - b.order);
  if (seats.length > 6) {
    const originals = seats.slice(0, 6);
    seats.forEach((seat, index) => {
      seat.handOwner = index < 6 ? seat.id : originals[(index - 6) % 6].id;
    });
  } else {
    seats.forEach(seat => { seat.handOwner = seat.id; });
  }
  const owners = [...new Set(seats.map(seat => seat.handOwner))];
  for (const owner of owners) {
    state.hands[owner] = [];
    state.dealtHands[owner] = [];
  }
  const assignCard = (owner: string, cardId: string, hand: string[]) => {
    hand.push(cardId);
    state.dealtHands[owner].push(cardId);
  };
  if (seats.length === 2) {
    state.dealStage = 0;
    dealt.forEach((card, index) => {
      const owner = seats[index % 2].handOwner;
      assignCard(owner, card.id, index < 6 ? state.hands[owner] : (state.pendingHands[owner] ??= []));
    });
  } else if (seats.length === 5) {
    dealt.forEach((card, index) => {
      const ownerIndex = index < 3
        ? 0
        : index < 6
          ? 1
          : index < 8
            ? 2
            : index < 10
              ? 3
              : 4;
      const owner = seats[ownerIndex].handOwner;
      assignCard(owner, card.id, state.hands[owner]);
    });
  } else if (seats.length > 6) {
    const originalSeats = seats.slice(0, 6);
    dealt.forEach((card, index) => {
      const owner = originalSeats[index % 6].id;
      assignCard(owner, card.id, state.hands[owner]);
    });
  } else {
    dealt.forEach((card, index) => {
      const owner = seats[index % seats.length].handOwner;
      assignCard(owner, card.id, state.hands[owner]);
    });
  }
  state.board = Array.from({ length: 6 }, () => []);
  state.faceUpIds = [];
  state.placements = [];
  state.turnNumber = 0;
  state.lastPlayerId = null;
  state.hintsRemaining = HINTS_PER_ATTEMPT;
}

function startAttempt(state: PassTimeState, clock: PassTimeClock) {
  state.clock = normalizeClock(clock, clock.id);
  state.phase = "playing";
  state.step = "cards";
  state.outcome = null;
  state.outcomeReasons = [];
  state.outcomeSegments = [];
  state.playLockedUntil = null;
  state.recorded = false;
  deal(state);
  resolveDraws(state);
}

function openHandMoveIfDone(state: PassTimeState) {
  if (Object.values(state.hands).some(hand => hand.length > 0)) return false;
  if (state.dealStage === 0) {
    for (const [owner, cards] of Object.entries(state.pendingHands)) state.hands[owner].push(...cards);
    state.dealStage = 1;
    state.currentPlayerId = nextPlayer(state, state.lastPlayerId);
    return true;
  }
  startHandMove(state);
  return true;
}

const playLocked = (state: PassTimeState) => state.playLockedUntil !== null && Date.now() < state.playLockedUntil;

/** The segments that take this card right now. */
function openSegments(state: PassTimeState, card: Card) {
  const required = requiredTurnSegment(state, state.turnNumber + 1);
  return [0, 1, 2, 3, 4, 5].filter(segment => (required === null || segment === required) && !canPlace(state, card, segment));
}

function canPlace(state: PassTimeState, card: Card, segment: number): string | null {
  const rules = state.clock!.rules[segment];
  if (rules.some(rule => rule.type === "nothing")) return "That segment is closed. No card may be placed there.";
  if (!hasRotation(state)) {
    const rule = rules.find(item => item.type === "no-number");
    if (rule?.type === "no-number" && Math.abs(card.value - rule.value) <= 1) return `That segment does not take a ${rule.value} or the numbers next to it.`;
  }
  return null;
}

function requiredTurnSegment(state: PassTimeState, turnNumber: number) {
  const index = state.clock?.rules.findIndex(rules =>
    rules.some(rule => rule.type === "turn-number" && rule.numbers.includes(turnNumber))
  ) ?? -1;
  return index < 0 ? null : index;
}

function kickSeat(state: PassTimeState, userId: string) {
  const seat = state.seats[userId];
  if (!seat) return false;
  const oldOwner = seat.handOwner;
  delete state.seats[userId];

  const remainingPeers = Object.values(state.seats).filter(item => item.handOwner === oldOwner);
  if (remainingPeers.length > 0) {
    const newOwner = remainingPeers.sort((a, b) => a.order - b.order)[0].id;
    remainingPeers.forEach(item => { item.handOwner = newOwner; });

    if (oldOwner !== newOwner) {
      if (state.hands[oldOwner]) state.hands[newOwner] = state.hands[oldOwner];
      if (state.pendingHands[oldOwner]) state.pendingHands[newOwner] = state.pendingHands[oldOwner];
      if (state.dealtHands[oldOwner]) state.dealtHands[newOwner] = state.dealtHands[oldOwner];
      if (state.huddleMessages[oldOwner]) state.huddleMessages[newOwner] = state.huddleMessages[oldOwner];
      delete state.hands[oldOwner];
      delete state.pendingHands[oldOwner];
      delete state.dealtHands[oldOwner];
      delete state.huddleMessages[oldOwner];
    }
  } else {
    delete state.hands[oldOwner];
    delete state.pendingHands[oldOwner];
    delete state.dealtHands[oldOwner];
    delete state.huddleMessages[oldOwner];
  }

  if (state.currentPlayerId === userId) {
    state.currentPlayerId = nextPlayer(state, userId);
  }
  state.passedHandMove = state.passedHandMove.filter(id => id !== userId);
  return true;
}

export const passTime: GameModule<PassTimeState> = {
  info: {
    id: "pass-time",
    name: "Pass Time",
    description: "A cooperative hidden-card game of clockwork, quiet teamwork, and carefully balanced segments.",
    maxPlayers: MAX_PLAYERS
  },
  perViewer: true,

  create: () => ({
    phase: "lobby", step: "cards", nextOrder: 0, seats: {}, huddleMessages: {}, clock: null, lobbyClock: null, originalClock: null, handBoundary: 0,
    cards: [], dealtIds: [], dealtHands: {}, undealtIds: [], hands: {}, pendingHands: {}, dealStage: 1,
    board: Array.from({ length: 6 }, () => []), faceUpIds: [], placements: [], currentPlayerId: null,
    lastPlayerId: null, turnNumber: 0, hintsRemaining: HINTS_PER_ATTEMPT, passedHandMove: [],
    handMoveEndsAt: null, outcome: null, outcomeReasons: [], outcomeSegments: [], playLockedUntil: null
  }),

  migrate(state) {
    state.step ??= "cards";
    state.lobbyClock ??= null;
    state.nextOrder ??= Object.keys(state.seats ?? {}).length;
    state.huddleMessages ??= {};
    state.pendingHands ??= {};
    state.dealtIds ??= [];
    state.dealStage ??= 1;
    state.faceUpIds ??= [];
    state.placements ??= [];
    state.lastPlayerId ??= null;
    state.hintsRemaining ??= HINTS_PER_ATTEMPT;
    state.passedHandMove ??= [];
    state.handMoveEndsAt ??= null;
    state.playLockedUntil ??= null;
    // Before every broken rule was listed, a game kept only the first reason and its segment.
    const old = state as { outcomeReason?: string | null; outcomeSegment?: number | null };
    state.outcomeReasons ??= old.outcomeReason ? [old.outcomeReason] : [];
    state.outcomeSegments ??= old.outcomeSegment != null ? [old.outcomeSegment] : [];
    delete old.outcomeReason;
    delete old.outcomeSegment;
    if (!state.dealtHands || (Object.keys(state.dealtHands).length === 0 && state.dealtIds.length > 0)) {
      const ownerByCard = new Map<string, string>();
      for (const placement of state.placements) {
        const owner = placement.playerId ? state.seats[placement.playerId]?.handOwner : undefined;
        if (owner && state.dealtIds.includes(placement.cardId)) ownerByCard.set(placement.cardId, owner);
      }
      for (const [owner, ids] of Object.entries(state.hands)) {
        for (const id of ids) ownerByCard.set(id, owner);
      }
      for (const [owner, ids] of Object.entries(state.pendingHands)) {
        for (const id of ids) ownerByCard.set(id, owner);
      }
      state.dealtHands = {};
      for (const id of state.dealtIds) {
        const owner = ownerByCard.get(id);
        if (owner) (state.dealtHands[owner] ??= []).push(id);
      }
    }
  },

  tickMs(state) {
    if (state.phase !== "playing") return null;
    const due = state.step === "hand-move" ? state.handMoveEndsAt : state.playLockedUntil;
    return due ? Math.max(0, due - Date.now()) : null;
  },

  tick(state) {
    // Saving sends everyone the open turn and lets autopiloted bots play on.
    if (state.phase === "playing" && state.step === "cards" && state.playLockedUntil && !playLocked(state)) {
      state.playLockedUntil = null;
      return "save";
    }
    if (state.phase !== "playing" || state.step !== "hand-move" || !state.handMoveEndsAt || Date.now() < state.handMoveEndsAt) return "ignore";
    revealAndEvaluate(state);
    return "save";
  },

  handle(state, actor, message, context) {
    const seat = state.seats[actor.userId];
    switch (message.type) {
      case "join":
        if (state.phase !== "lobby" || seat) return "ignore";
        if (!context.connected.has(actor.userId) && !actor.userId.startsWith("bot-")) return "ignore";
        if (Object.keys(state.seats).length >= MAX_PLAYERS) return { error: "Pass Time supports at most 12 players." };
        state.seats[actor.userId] = { id: actor.userId, username: actor.username, order: state.nextOrder++, handOwner: actor.userId };
        return "save";
      case "leave":
      case "unseat":
            return "ignore";
      case "kick": {
        const target = typeof message.userId === "string" ? state.seats[message.userId] : undefined;
        if ((!actor.isHost && !actor.isAdmin) || state.phase !== "lobby" || !target) return "ignore";
        return kickSeat(state, target.id) ? "save" : "ignore";
      }
      case "huddle_send": {
        if (state.phase !== "playing" || !seat || typeof message.text !== "string") return "ignore";
        const text = message.text.trim();
        const paired = Object.values(state.seats).some(other => other.id !== seat.id && other.handOwner === seat.handOwner);
        if (!paired) return { error: "Huddle is only available to players who share a hand." };
        if (!text || text.length > 300) return { error: "Huddle messages must be 1-300 characters." };
        const messages = (state.huddleMessages[seat.handOwner] ??= []);
        messages.push({ id: crypto.randomUUID(), userId: seat.id, username: seat.username, text, createdAt: Date.now() });
        if (messages.length > 100) messages.splice(0, messages.length - 100);
        return "save";
      }
      case "set_order": {
        if (!actor.isAdmin || state.phase !== "lobby" || !Array.isArray(message.userIds)) return "ignore";
        const ids = Object.keys(state.seats);
        const ordered = message.userIds.map(String);
        if (ordered.length !== ids.length || new Set(ordered).size !== ids.length || ordered.some(id => !ids.includes(id))) return { error: "Provide every player exactly once in seating order." };
        ordered.forEach((id, order) => { state.seats[id].order = order; });
        state.nextOrder = ordered.length;
        return "save";
      }
      case "select_clock": {
        if (!actor.isHost || state.phase !== "lobby" || !validClock(message.clock)) return "ignore";
        if (message.handBoundary !== undefined
          && (!Number.isInteger(message.handBoundary) || Number(message.handBoundary) < 0 || Number(message.handBoundary) > 5)) {
          return { error: "Choose one of the six clock boundaries." };
        }
        state.lobbyClock = normalizeClock(message.clock, message.clock.id);
        if (message.handBoundary !== undefined) state.handBoundary = Number(message.handBoundary);
        return "save";
      }
      case "start": {
        if (!actor.isHost || state.phase !== "lobby") return "ignore";
        if (Object.keys(state.seats).length < 2) return { error: "At least two players must join before starting." };
        if (!validClock(message.clock)) return { error: "Choose a valid clock from the catalog." };
        if (message.handBoundary !== undefined && (!Number.isInteger(message.handBoundary) || Number(message.handBoundary) < 0 || Number(message.handBoundary) > 5)) return { error: "Choose one of the six clock boundaries." };
        state.clock = normalizeClock(message.clock, message.clock.id);
        state.lobbyClock = state.clock;
        state.originalClock = normalizeClock(message.clock, message.clock.id);
        state.handBoundary = Number(message.handBoundary ?? state.handBoundary);
        state.phase = "deliberation";
        return "save";
      }
      case "set_hand":
        if (!actor.isHost || state.phase !== "deliberation" || !Number.isInteger(message.boundary) || Number(message.boundary) < 0 || Number(message.boundary) > 5) return "ignore";
        state.handBoundary = Number(message.boundary);
        return "save";
      case "begin":
        if (!actor.isHost || state.phase !== "deliberation" || !state.clock) return "ignore";
        startAttempt(state, state.clock);
        return "save";
      case "play": {
        const firstCardCanBePlayedByAnyone = state.currentPlayerId === null && state.turnNumber === 0;
        if (state.phase !== "playing" || state.step !== "cards" || !seat
          || (!firstCardCanBePlayedByAnyone && state.currentPlayerId !== actor.userId)) return "ignore";
        if (playLocked(state)) return { error: "Someone just played a card. Try again in a moment." };
        if (!Number.isInteger(message.segment) || Number(message.segment) < 0 || Number(message.segment) > 5 || typeof message.cardId !== "string") return { error: "Choose a card and one of the six clock segments." };
        const owner = seat.handOwner;
        const hand = state.hands[owner] ?? [];
        const cardIndex = hand.indexOf(message.cardId);
        if (cardIndex < 0) return { error: "That card is not in your hand." };
        const card = getCard(state, message.cardId);
        if (!card) return { error: "That card is no longer available." };
        const segment = Number(message.segment);
        const requiredSegment = requiredTurnSegment(state, state.turnNumber + 1);
        if (requiredSegment !== null && segment !== requiredSegment) {
          return { error: `Card ${state.turnNumber + 1} must go in the segment marked #${state.turnNumber + 1}.` };
        }
        const problem = canPlace(state, card, segment);
        if (problem) return { error: problem };
        if (message.hint === true && (state.hintsRemaining <= 0 || state.clock?.globalRules?.some(rule => rule.type === "no-hint"))) return { error: "No hints are available for this clock." };
        hand.splice(cardIndex, 1);
        state.turnNumber++;
        if (message.hint === true) {
          state.hintsRemaining--;
          state.faceUpIds.push(card.id);
        }
        state.lastPlayerId = actor.userId;
        resolvePlacement(state, card.id, segment, actor.userId, state.turnNumber);
        if ((state.phase as Phase) === "results") return "save";
        state.playLockedUntil = Date.now() + PLAY_LOCK_MS;
        if (openHandMoveIfDone(state)) return "save";
        state.currentPlayerId = nextPlayer(state, actor.userId);
        return "save";
      }
      case "hand_move":
        if (state.phase !== "playing" || state.step !== "hand-move" || !seat || !Number.isInteger(message.boundary) || Number(message.boundary) < 0 || Number(message.boundary) > 5) return "ignore";
        if (Number(message.boundary) !== state.handBoundary) {
          state.handBoundary = Number(message.boundary);
          revealAndEvaluate(state);
          return "save";
        }
        return { error: "Choose a different boundary to move the hand, or pass." };
      case "pass_hand_move":
        if (state.phase !== "playing" || state.step !== "hand-move" || !seat || state.passedHandMove.includes(actor.userId)) return "ignore";
        state.passedHandMove.push(actor.userId);
        if (state.passedHandMove.length >= Object.keys(state.seats).length) revealAndEvaluate(state);
        return "save";
      case "end_game":
        if (!actor.isHost || state.phase !== "playing") return "ignore";
        finish(state, "lost", ["The host ended the game."]);
        return "save";
      case "retry":
        if (!actor.isHost || state.phase !== "results" || !state.clock) return "ignore";
        state.phase = "deliberation";
        state.step = "cards";
        state.outcome = null;
        state.outcomeReasons = [];
        state.outcomeSegments = [];
        state.hintsRemaining = HINTS_PER_ATTEMPT;
        state.handMoveEndsAt = null;
        state.passedHandMove = [];
        state.clock = normalizeClock(state.originalClock ?? state.clock, state.clock.id);
        return "save";
      case "back_to_lobby":
        if (!actor.isHost || (state.phase !== "results" && state.phase !== "deliberation")) return "ignore";
        state.phase = "lobby";
        state.clock = null;
        state.originalClock = null;
        state.cards = [];
        state.dealtIds = [];
        state.dealtHands = {};
        state.undealtIds = [];
        state.hands = {};
        state.pendingHands = {};
        state.board = Array.from({ length: 6 }, () => []);
        state.faceUpIds = [];
        state.placements = [];
        state.outcome = null;
        state.outcomeReasons = [];
        state.outcomeSegments = [];
        state.currentPlayerId = null;
        state.huddleMessages = {};
        for (const seat of Object.values(state.seats)) seat.handOwner = seat.id;
        return "save";
      default:
        return "ignore";
    }
  },

  disconnect(state, userId) {
    const seat = state.seats[userId];
    if (!seat) return false;

    const oldOwner = seat.handOwner;
    delete state.seats[userId];

    if (oldOwner === userId) {
      const peers = Object.values(state.seats).filter(item => item.handOwner === oldOwner);
      if (peers.length > 0) {
        const newOwner = peers.sort((a, b) => a.order - b.order)[0].id;
        peers.forEach(item => { item.handOwner = newOwner; });
        if (state.hands[oldOwner] && oldOwner !== newOwner) {
          state.hands[newOwner] = state.hands[oldOwner];
          delete state.hands[oldOwner];
        }
        if (state.pendingHands[oldOwner] && oldOwner !== newOwner) {
          state.pendingHands[newOwner] = state.pendingHands[oldOwner];
          delete state.pendingHands[oldOwner];
        }
        if (state.dealtHands[oldOwner] && oldOwner !== newOwner) {
          state.dealtHands[newOwner] = state.dealtHands[oldOwner];
          delete state.dealtHands[oldOwner];
        }
        if (state.huddleMessages[oldOwner] && oldOwner !== newOwner) {
          state.huddleMessages[newOwner] = state.huddleMessages[oldOwner];
          delete state.huddleMessages[oldOwner];
        }
      } else {
        delete state.hands[oldOwner];
        delete state.pendingHands[oldOwner];
        delete state.dealtHands[oldOwner];
        delete state.huddleMessages[oldOwner];
      }
    } else {
      const remainingPeers = Object.values(state.seats).filter(item => item.handOwner === oldOwner);
      if (remainingPeers.length === 1 && remainingPeers[0].id === oldOwner) {
        delete state.huddleMessages[oldOwner];
      }
    }

    if (state.currentPlayerId === userId) {
      state.currentPlayerId = nextPlayer(state, userId);
    }
    if (state.passedHandMove.includes(userId)) {
      state.passedHandMove = state.passedHandMove.filter(id => id !== userId);
    }
    if (Object.values(state.seats).every(item => item.handOwner !== oldOwner) || state.phase === "lobby") {
      delete state.hands[oldOwner];
      delete state.pendingHands[oldOwner];
      delete state.dealtHands[oldOwner];
      delete state.huddleMessages[oldOwner];
    }
    return true;
  },
  kick(state, userId) {
    return kickSeat(state, userId);
  },
  participants: state => new Set(Object.keys(state.seats)),

  openSpots(state, userId) {
    if (state.phase !== "lobby" || state.seats[userId] || Object.keys(state.seats).length >= MAX_PLAYERS) return [];
    return [{ type: "join" }];
  },

  botMove(state, botId) {
    const seat = state.seats[botId];
    if (!seat || state.phase !== "playing") return null;

    if (state.step === "hand-move") {
      return state.passedHandMove.includes(botId) ? null : { type: "pass_hand_move" };
    }
    if (state.step !== "cards" || playLocked(state)) return null;

    const firstCardCanBePlayedByAnyone = state.currentPlayerId === null && state.turnNumber === 0;
    if (!firstCardCanBePlayedByAnyone && state.currentPlayerId !== botId) return null;

    const hand = state.hands[seat.handOwner] ?? [];
    if (!hand.length) return null;
    for (const cardId of hand) {
      const card = getCard(state, cardId);
      const [segment] = card ? openSegments(state, card) : [];
      if (segment !== undefined) return { type: "play", cardId, segment };
    }
    return null;
  },

  takeResult(state) {
    if (state.phase !== "results" || state.recorded) return null;
    state.recorded = true;
    return { players: Object.values(state.seats).map(seat => ({ userId: seat.id, role: "player", won: state.outcome === "won" })) };
  },

  snapshot(state, viewerId, connected) {
    const seat = state.seats[viewerId];
    const cardById = new Map(state.cards.map(card => [card.id, card]));
    const revealAll = state.phase === "results";
    const visible = new Set([...state.faceUpIds, ...(revealAll ? state.cards.map(card => card.id) : [])]);
    const revealCard = (id: string) => {
      const card = cardById.get(id);
      if (!card) return { id, value: null, color: null, faceUp: false };
      return visible.has(id)
        ? { id, value: card.value, color: card.color, faceUp: true }
        : { id, value: null, color: card.color, faceUp: false };
    };
    const activeHand = seat && state.phase === "playing" && state.step === "cards"
      ? (state.hands[seat.handOwner] ?? []).map(id => cardById.get(id)).filter((card): card is Card => !!card)
      : [];
    // Colors are public, values are not. Sorted, so the order gives nothing away.
    const handColors = (owner: string) => state.phase === "playing"
      ? (state.hands[owner] ?? []).map(id => cardById.get(id)?.color).filter((color): color is Color => !!color).sort()
      : [];
    const resultDealtHands = state.phase === "results"
      ? Object.entries(state.dealtHands).map(([ownerId, ids]) => ({
        ownerId,
        playerIds: Object.values(state.seats).filter(item => item.handOwner === ownerId).map(item => item.id),
        cards: ids.map(revealCard)
      }))
      : null;
    const dealtIdSet = new Set(state.dealtIds);
    return {
      game: "pass-time",
      phase: state.phase === "deliberation" ? "draft" : state.phase,
      gameStep: state.step,
      maxPlayers: MAX_PLAYERS,
      seats: Object.values(state.seats).sort((a, b) => a.order - b.order).map(item => ({
        id: item.id, username: item.username, order: item.order, connected: connected.has(item.id),
        pairedWith: Object.values(state.seats).find(other => other.id !== item.id && other.handOwner === item.handOwner)?.id ?? null,
        cardCount: state.phase === "playing" ? (state.hands[item.handOwner] ?? []).length : 0,
        handColors: handColors(item.handOwner)
      })),
      huddleMessages: seat && Object.values(state.seats).some(other => other.id !== seat.id && other.handOwner === seat.handOwner)
        ? state.huddleMessages[seat.handOwner] ?? []
        : [],
      isPlayer: !!seat,
      currentPlayerId: state.currentPlayerId,
      clock: state.clock,
      lobbyClock: state.lobbyClock,
      starterClocks: STARTER_CLOCKS,
      handBoundary: state.handBoundary,
      hand: activeHand.map(card => ({ id: card.id, value: card.value, color: card.color, openSegments: openSegments(state, card) })),
      board: state.board.map(ids => ids.map(revealCard)),
      totalPlaced: state.placements.length,
      turnNumber: state.turnNumber,
      hintsRemaining: state.hintsRemaining,
      hintAllowed: !!seat && state.phase === "playing" && state.step === "cards" && !state.clock?.globalRules?.some(rule => rule.type === "no-hint") && state.hintsRemaining > 0,
      passedHandMove: state.passedHandMove,
      handMoveEndsAt: state.handMoveEndsAt,
      outcome: state.phase === "results" ? state.outcome : null,
      outcomeReasons: state.phase === "results" ? state.outcomeReasons : [],
      outcomeSegments: state.phase === "results" ? state.outcomeSegments : [],
      outcomeBySegment: state.phase === "results" ? state.outcomeBySegment ?? null : null,
      // For pages opened before every broken rule was listed.
      outcomeReason: state.phase === "results" ? state.outcomeReasons.join(" ") : null,
      outcomeSegment: state.phase === "results" ? state.outcomeSegments[0] ?? null : null,
      results: state.phase === "results" ? {
        dealtHands: resultDealtHands ?? [],
        undealtCards: state.cards.filter(card => !dealtIdSet.has(card.id)).map(card => revealCard(card.id))
      } : null,
      options: {
        join: state.phase === "lobby" && !seat && Object.keys(state.seats).length < MAX_PLAYERS,
        leave: state.phase === "lobby" && !!seat,
        start: state.phase === "lobby" && Object.keys(state.seats).length >= 2,
        begin: state.phase === "deliberation",
        play: state.phase === "playing" && state.step === "cards" && !!seat && !playLocked(state)
          && (state.currentPlayerId === viewerId
            || (state.currentPlayerId === null && state.turnNumber === 0 && (state.hands[seat.handOwner] ?? []).length > 0)),
        handMove: state.phase === "playing" && state.step === "hand-move" && !!seat && !state.passedHandMove.includes(viewerId),
        retry: state.phase === "results",
        backToLobby: state.phase === "results" || state.phase === "deliberation"
      }
    };
  }
};

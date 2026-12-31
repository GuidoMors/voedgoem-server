import { addItem, cardParameter, hasCard } from "./cards";
import { cardById } from "./cards.data";
import { untappedRelics } from "./relics";
import { promiseActions, promiseIncludes, promisedActionError, promisesBrokenBy, promiseText } from "./promises";
import { wallTiles } from "./buildings";
import { activationError, endTurn, setTapped } from "./play";
import { announce, barterCardError, continueBarterPlays } from "./tactics";
import { characterById } from "./draft";
import { characterPower, hasChar, onTradeGiven } from "./neutrals";
import { canBeHostage, diplomatGift } from "./lumon";
import { BASIC, TRADEGOOD, tradespeople } from "./streams";
import type { Action, BarterGoods, BarterOffer, BarterTreaty, BanReason, Building, Item, KinState } from "./types";
import { neighbors, sideCorners, sideNeighbor, vertexTiles } from "./world";

export const TREATY_TYPES = ["trade", "access", "peace", "faction", "promise", "vassal"] as const;
export type TreatyType = typeof TREATY_TYPES[number];

export const treatyDef = (type: TreatyType) => `${type}-treaty`;
export const banDef = (type: TreatyType) => `${type}-ban`;
// The technology that lets you barter a treaty.
export const diplomacyDef = (type: TreatyType) => `${type}-diplomacy`;
export const treatyType = (def: string): TreatyType | null => TREATY_TYPES.find(type => treatyDef(type) === def) ?? null;

const BARTER_RESOURCES = ["gold", "lumber", "stone", "food", "gear", "mana", "relic", "tradegood"];
const court = (player: string) => `court:${player}`;

export const treatiesHeldBy = (state: KinState, player: string) => state.items.filter(item => item.zone === court(player) && treatyType(item.def));

// Does `holder` hold a treaty of this type given by `giver`?
export const holdsTreaty = (state: KinState, holder: string, giver: string, type: TreatyType) =>
  state.items.some(item => item.def === treatyDef(type) && item.zone === court(holder) && item.giver === giver);

export const hasBan = (state: KinState, player: string, type: TreatyType) => state.items.some(item => item.def === banDef(type) && item.zone === court(player));

export const hasTech = (state: KinState, player: string, def: string) => state.items.some(item => item.def === def && (item.zone === court(player) || item.zone === "board:public"));

// The tiles a building is on. A Wall is on none: it lies between tiles and is next to all 4 that it touches.
const footprint = (building: Building) => building.kind === "edge" ? [] : building.tile < 0 ? [] : building.to !== undefined ? [building.tile, building.to] : [building.tile];

// Water routes can start at either player's Harbor and end at the other's tile building.
export function connected(state: KinState, a: string, b: string): boolean {
  const tilesOf = (player: string) => state.buildings.filter(building => building.owner === player).flatMap(footprint);
  const theirs = new Set(tilesOf(b));
  const mine = tilesOf(a);
  for (const tile of mine) if (theirs.has(tile) || neighbors(tile).some(next => theirs.has(next))) return true;
  const besideWalls = (player: string) => state.buildings.filter(building => building.owner === player && building.kind === "edge").flatMap(wallTiles);
  if (besideWalls(a).some(tile => theirs.has(tile)) || besideWalls(b).some(tile => mine.includes(tile))) return true;
  const occupied = new Set(state.buildings.filter(building => building.kind === "tile" && building.tile >= 0).map(building => building.tile));
  const ocean = (tile: number) => state.tiles[tile]?.terrain === "ocean" && !occupied.has(tile);
  const graph = new Map<string, Set<string>>();
  const link = (first: string, second: string) => {
    if (!graph.has(first)) graph.set(first, new Set());
    if (!graph.has(second)) graph.set(second, new Set());
    graph.get(first)!.add(second);
    graph.get(second)!.add(first);
  };
  for (const edge of Object.keys(state.world?.rivers ?? {})) {
    const [first, second] = edge.split("|");
    link(first, second);
  }
  for (const vertex of [...graph.keys()]) for (const tile of vertexTiles(vertex)) if (ocean(tile)) link(vertex, `ocean:${tile}`);
  for (let tile = 0; tile < state.tiles.length; tile++) if (ocean(tile))
    for (const next of neighbors(tile)) if (ocean(next)) link(`ocean:${tile}`, `ocean:${next}`);

  const reaches = (from: string, to: string) => {
    const destinations = state.buildings.filter(building => building.owner === to && building.kind === "tile" && building.tile >= 0);
    const goals = new Set(destinations.flatMap(building => [
      ...neighbors(building.tile).filter(ocean).map(tile => `ocean:${tile}`),
      ...Array.from({ length: 6 }, (_, side) => sideCorners(building.tile, side)).flat()
    ]));
    const queue = state.buildings.filter(building => building.owner === from && building.def === "harbor" && building.tile >= 0 && Number.isInteger(building.side))
      .flatMap(harbor => {
        const adjacent = sideNeighbor(harbor.tile, harbor.side!);
        return [
          ...sideCorners(harbor.tile, harbor.side!).filter(vertex => graph.has(vertex)),
          ...(adjacent !== null && ocean(adjacent) ? [`ocean:${adjacent}`] : [])
        ];
      });
    const seen = new Set<string>();
    while (queue.length > 0) {
      const node = queue.pop()!;
      if (seen.has(node)) continue;
      if (goals.has(node)) return true;
      seen.add(node);
      for (const next of graph.get(node) ?? []) queue.push(next);
    }
    return false;
  };
  return reaches(a, b) || reaches(b, a);
}

// What a player could put in a Barter, for the UI.
export function barterInfo(state: KinState, player: string) {
  const promisers = state.order.filter(giver => hasTech(state, giver, diplomacyDef("promise")) && !hasBan(state, giver, "promise"));
  return {
    // What each player who can give a Promise Treaty can promise not to use, and what those actions can include.
    promises: Object.fromEntries(promisers.map(giver => [giver, promiseActions(state, giver)])),
    promiseIncludes: promisers.length > 0 ? promiseIncludes() : {},
    targets: state.order.filter(other => other !== player).map(other => ({
      player: other, connected: connected(state, player, other),
      giveMintable: TREATY_TYPES.filter(type => hasTech(state, player, diplomacyDef(type)) && !treatyAllowed(state, type, player, other, [])),
      mintable: TREATY_TYPES.filter(type => hasTech(state, other, diplomacyDef(type)) && !treatyAllowed(state, type, other, player, []))
    })),
    mintable: TREATY_TYPES.filter(type => hasTech(state, player, diplomacyDef(type)) && !hasBan(state, player, type))
  };
}

export const dissolvable = (state: KinState, player: string): string[] =>
  treatiesHeldBy(state, player).filter(item => item.giver && item.giver !== player).map(item => item.id);

export function removeItem(state: KinState, item: Item) {
  state.items.splice(state.items.indexOf(item), 1);
  if (state.play) state.play.verdicts = state.play.verdicts.filter(verdict => verdict.treaty !== item.id);
}

function dissolveAll(state: KinState, type: TreatyType, player: string) {
  for (const item of [...state.items]) if (item.def === treatyDef(type) && (item.owner === player || item.giver === player)) removeItem(state, item);
}

// Gaining a ban dissolves every treaty of that type you hold or gave out.
function giveBan(state: KinState, player: string, type: TreatyType, reason: BanReason) {
  dissolveAll(state, type, player);
  if (!hasBan(state, player, type)) addItem(state, banDef(type), court(player), player).reason = reason;
  // An arbiter can judge a promise while a Barter waits for its answer: the ban also stops the treaties in that offer.
  const offer = state.play?.barter;
  if (!offer || (offer.from !== player && offer.to !== player)) return;
  const allowed = offer.mint.filter(entry => treatyType(entry.def) !== type);
  if (allowed.length === offer.mint.length) return;
  offer.mint = allowed;
  announce(state, `The ${cardById(banDef(type))?.name ?? "ban"} of ${state.players[player].username} takes the ${cardById(treatyDef(type))?.name ?? "treaty"} out of the open Barter.`);
}

// A new chapter starts: every treaty and ban leaves the courts. Nothing counts as broken, so there are no penalties.
export function dissolveForChapter(state: KinState) {
  for (const item of [...state.items]) if (["treaty", "ban"].includes(cardById(item.def)?.kind ?? "")) removeItem(state, item);
}

// The Lord takes a character of the vassal hostage, and chooses which one when there is more than one.
function chooseHostage(state: KinState, vassal: string, lord: string) {
  const candidates = Object.values(state.cards).filter(card => card.owner === vassal && canBeHostage(state, card));
  if (candidates.length === 1) takeHostage(state, vassal, lord, candidates[0].id);
  if (candidates.length < 2) return;
  (state.play!.reactions ??= []).push({
    kind: "vassal-hostage", owner: lord, title: "Hostage of your vassal",
    text: `${state.players[vassal].username} broke their Vassal Treaty with you: choose the character you take hostage.`,
    options: candidates.map(card => {
      const def = characterById(card.def);
      return { id: card.id, label: def ? `${def.name} (power ${characterPower(state, vassal, card.id, def.power)})` : card.def };
    }),
    min: 1, max: 1, data: { vassal }
  });
}

export function takeHostage(state: KinState, vassal: string, lord: string, id: string) {
  Object.assign(state.cards[id], { owner: lord, zone: court(lord), hostageOf: vassal });
  announce(state, `${state.players[lord].username} took ${characterById(state.cards[id].def)?.name ?? "a character"} of ${state.players[vassal].username} hostage for the broken Vassal Treaty.`);
}

// A treaty is broken: it ends, and the penalty written on it applies. The Vassal Treaty also costs a vassal a hostage and its gold.
export function breakTreaty(state: KinState, breaker: string, item: Item, reason: BanReason) {
  const type = treatyType(item.def);
  if (!type) return;
  // Student of the Ways: the Ethereal cannot break a Faction Treaty.
  if (type === "faction" && hasCard(state, breaker, "student-of-the-ways")) return;
  const lord = item.owner;
  const giver = item.giver;
  removeItem(state, item);
  if (type === "access" || type === "peace" || type === "promise" || type === "vassal") giveBan(state, breaker, type, reason);
  if (type === "vassal" && breaker === giver && lord) {
    chooseHostage(state, breaker, lord);
    const gold = state.players[breaker].resources.gold ?? 0;
    state.players[breaker].resources.gold = 0;
    state.players[lord].resources.gold = (state.players[lord].resources.gold ?? 0) + gold;
  }
}

// Attacking someone breaks every treaty that is broken by an attack between the two. This happens after the attack has resolved.
export function breakOnAttack(state: KinState, attacker: string, defender: string) {
  const ends = (item: Item) => (item.owner === attacker && item.giver === defender) || (item.owner === defender && item.giver === attacker);
  for (const item of state.items.filter(candidate => treatyType(candidate.def) && treatyType(candidate.def) !== "promise" && ends(candidate))) {
    if (state.items.includes(item)) breakTreaty(state, attacker, item, { kind: "attack", player: defender });
  }
}

// --- Barter ---

const emptyGoods = (): BarterGoods => ({ resources: {}, characters: [], treaties: [] });

function readGoods(value: unknown): BarterGoods | string {
  const raw = (value ?? {}) as Partial<BarterGoods>;
  const goods = emptyGoods();
  for (const [name, amount] of Object.entries(raw.resources ?? {})) {
    if (!BARTER_RESOURCES.includes(name) || !Number.isInteger(amount) || (amount as number) < 0) return "Choose whole amounts of resources.";
    if ((amount as number) > 0) goods.resources[name] = amount as number;
  }
  if (!Array.isArray(raw.characters ?? []) || !Array.isArray(raw.treaties ?? [])) return "The offer is malformed.";
  goods.characters = (raw.characters ?? []).map(String);
  goods.treaties = (raw.treaties ?? []).map(String);
  if (goods.treaties.length > 0) return "Held treaties cannot be traded. Create a new treaty instead.";
  if (goods.resources[TRADEGOOD]) {
    if (!BASIC.includes(String(raw.tradegoodAs))) return "Choose which basic resource the tradegoods turn into.";
    goods.tradegoodAs = String(raw.tradegoodAs);
  }
  return goods;
}

function readMint(value: unknown): BarterTreaty[] | string {
  if (value === undefined) return [];
  if (!Array.isArray(value)) return "The offer is malformed.";
  const result: BarterTreaty[] = [];
  for (const raw of value as Partial<BarterTreaty>[]) {
    if (!raw || (raw.giver !== "from" && raw.giver !== "to") || !treatyType(String(raw.def))) return "Choose a valid treaty.";
    result.push({
      def: String(raw.def),
      giver: raw.giver,
      ...(raw.duration !== undefined ? { duration: Number(raw.duration) } : {}),
      ...(raw.promise !== undefined ? { promise: String(raw.promise).trim() } : {}),
      ...(raw.arbiter !== undefined ? { arbiter: String(raw.arbiter) } : {}),
      ...(raw.avoid ? { avoid: { action: String(raw.avoid.action), ...(raw.avoid.includes ? { includes: String(raw.avoid.includes) } : {}) } } : {})
    });
  }
  return result;
}

// Checks that `receiver` may receive a treaty of this type from `giver`.
export function treatyAllowed(state: KinState, type: TreatyType, giver: string, receiver: string, pending: { type: TreatyType; giver: string; receiver: string }[]): string | null {
  const name = cardById(treatyDef(type))?.name ?? type;
  if (giver === receiver) return `You cannot give a ${name} to its own giver.`;
  if (hasBan(state, giver, type) || hasBan(state, receiver, type)) return `A ${cardById(banDef(type))?.name ?? "ban"} stops this ${name}.`;
  if (type !== "promise") {
    const twice = holdsTreaty(state, receiver, giver, type) || pending.filter(entry => entry.type === type && entry.giver === giver && entry.receiver === receiver).length > 1;
    if (twice) return `${state.players[receiver].username} can only hold one ${name} from ${state.players[giver]?.username ?? "that Kin"}.`;
  }
  if (type === "trade" && !connected(state, giver, receiver)) return "A Trade Treaty can only be bartered with a player you are connected to.";
  if (type === "vassal") {
    const others = state.items.some(item => item.def === treatyDef("vassal") && item.giver === giver && item.owner !== receiver);
    if (others || pending.filter(entry => entry.type === "vassal" && entry.giver === giver && entry.receiver !== receiver).length > 0) return "Another player already holds a Vassal Treaty from that giver.";
  }
  return null;
}

// Validates an offer and returns it, or the reason it cannot be made.
export function readOffer(state: KinState, player: string, action: Record<string, unknown>): { offer: BarterOffer } | string {
  const to = String(action.to);
  if (!state.order.includes(to) || to === player) return "Choose another player to barter with.";
  const give = readGoods(action.give);
  const take = readGoods(action.take);
  const mint = readMint(action.mint);
  if (typeof give === "string") return give;
  if (typeof take === "string") return take;
  if (typeof mint === "string") return mint;
  const source = { kind: String(action.kind) as "character" | "item", id: String(action.card) };

  const sides: [string, BarterGoods][] = [[player, give], [to, take]];
  const pending: { type: TreatyType; giver: string; receiver: string }[] = [];
  for (const [owner, goods] of sides) {
    if (goods.resources[TRADEGOOD] && !hasCard(state, owner, "tradegoods")) return "Only the Seven Streams Syndicate can offer tradegoods.";
    for (const [name, amount] of Object.entries(goods.resources)) {
      if (name === "relic" && amount > untappedRelics(state.players[owner])) return `${state.players[owner].username} does not have ${amount} untapped relics.`;
      if (amount > (state.players[owner].resources[name] ?? 0)) return `${state.players[owner].username} does not have ${amount} ${name}.`;
    }
    for (const id of new Set(goods.characters)) {
      const card = state.cards[id];
      if (!card || card.owner !== owner) return "A chosen character is not in that court.";
      if (id === "lumon" || id === "ethereal") return "Lumon and the Ethereal cannot be bartered away.";
      if (source.kind === "character" && source.id === id) return "The character that is tapped for the Barter cannot be offered.";
    }
    if (new Set(goods.characters).size !== goods.characters.length) return "A character was chosen twice.";
  }
  for (const entry of mint) {
    const type = treatyType(entry.def)!;
    const giver = entry.giver === "from" ? player : to;
    const receiver = entry.giver === "from" ? to : player;
    if (!hasTech(state, giver, diplomacyDef(type))) return `${state.players[giver].username} lacks ${cardById(diplomacyDef(type))?.name}.`;
    pending.push({ type, giver, receiver });
    const error = treatyAllowed(state, type, giver, receiver, pending);
    if (error) return error;
    if (type === "peace" || type === "promise") {
      const longest = cardParameter(treatyDef(type), "max-duration", 10);
      if (!Number.isInteger(entry.duration) || entry.duration! < 1 || entry.duration! > longest) return `A ${cardById(treatyDef(type))?.name} lasts 1 to ${longest} rounds.`;
    }
    if (type === "promise" && entry.avoid) {
      const wrong = promisedActionError(state, giver, entry.avoid);
      if (wrong) return wrong;
      // The game itself sees whether this promise is broken, so its text is fixed and it has no arbiter.
      entry.promise = promiseText(state, entry.avoid);
      delete entry.arbiter;
    } else if (type === "promise") {
      if (!entry.promise || entry.promise.length > 200) return "Write the promise in up to 200 characters.";
      if (!entry.arbiter || !state.order.includes(entry.arbiter) || entry.arbiter === giver) return "Choose another player as the arbiter.";
    }
  }
  const empty = (goods: BarterGoods) => Object.keys(goods.resources).length + goods.characters.length + goods.treaties.length === 0;
  if (empty(give) && empty(take) && mint.length === 0) return "Offer something.";
  return { offer: { from: player, to, source, give, take, mint } };
}

export function validateBarter(state: KinState, player: string, action: Record<string, unknown>): string | null {
  const source = activationError(state, player, action, "barter");
  if (typeof source === "string") return source;
  const read = readOffer(state, player, action);
  if (typeof read === "string") return read;
  const secret = barterCardError(state, read.offer, player, action.subterfuge);
  if (secret) return secret;
  // Breaking a promise gives a Promise Ban right away, so the same Barter cannot create a Promise Treaty.
  const promises = read.offer.mint.some(entry => entry.def === treatyDef("promise"));
  return promises && promisesBrokenBy(state, action as Action).length > 0 ? "This Barter breaks a promise of yours. That gives you a Promise Ban, so it cannot include a new Promise Treaty." : null;
}

// The card is tapped as payment. Now the other player answers.
export function barter(state: KinState, player: string, action: Record<string, unknown>) {
  const { offer } = readOffer(state, player, action) as { offer: BarterOffer };
  setTapped(state, offer.source, true);
  state.play!.passes = 0;
  state.play!.barter = { ...offer, ...(action.subterfuge ? { subterfuge: String(action.subterfuge) } : {}) };
}

export function validateRespond(state: KinState, player: string, action: Record<string, unknown>): string | null {
  const offer = state.play?.barter;
  if (!offer) return "There is no offer to answer.";
  if (offer.to !== player) return "The offer is not for you.";
  return action.accept === true ? barterCardError(state, offer, player, action.subterfuge) : null;
}

function transfer(state: KinState, goods: BarterGoods, from: string, to: string) {
  for (const [name, amount] of Object.entries(goods.resources)) {
    state.players[from].resources[name] = (state.players[from].resources[name] ?? 0) - amount;
    // Tradegoods: the receiver gets the basic resource the sender assigned.
    const received = name === TRADEGOOD ? goods.tradegoodAs! : name;
    state.players[to].resources[received] = (state.players[to].resources[received] ?? 0) + amount;
  }
  for (const id of goods.characters) {
    const card = state.cards[id];
    card.owner = to;
    card.zone = court(to);
    // A hostage that goes back to its owner unlocks.
    if (card.hostageOf === to) delete card.hostageOf;
  }
  for (const id of goods.treaties) {
    const item = state.items.find(candidate => candidate.id === id)!;
    item.owner = to;
    item.zone = court(to);
  }
}

export function respond(state: KinState, accept: boolean, subterfuge?: unknown) {
  const play = state.play!;
  const offer = play.barter!;
  play.barter = null;
  if (accept) {
    // Both players chose their subterfuge card in secret. The cards take effect after the Barter itself.
    play.barterPlays = [
      ...(offer.subterfuge && !barterCardError(state, offer, offer.from, offer.subterfuge) ? [{ by: offer.from, other: offer.to, card: offer.subterfuge }] : []),
      ...(subterfuge ? [{ by: offer.to, other: offer.from, card: String(subterfuge) }] : [])
    ];
    // Diplomats: treaties that change hands in this barter gift their receiver something.
    const received = [
      ...offer.give.treaties.map(id => ({ id, to: offer.to })),
      ...offer.take.treaties.map(id => ({ id, to: offer.from }))
    ].flatMap(({ id, to }) => {
      const item = state.items.find(candidate => candidate.id === id);
      const type = item && treatyType(item.def);
      return type && item!.giver ? [{ type, giver: item!.giver, receiver: to }] : [];
    });
    for (const entry of offer.mint) received.push({ type: treatyType(entry.def)!, giver: entry.giver === "from" ? offer.from : offer.to, receiver: entry.giver === "from" ? offer.to : offer.from });
    transfer(state, offer.give, offer.from, offer.to);
    transfer(state, offer.take, offer.to, offer.from);
    for (const entry of offer.mint) {
      const giver = entry.giver === "from" ? offer.from : offer.to;
      const receiver = entry.giver === "from" ? offer.to : offer.from;
      const item = addItem(state, entry.def, court(receiver), receiver, giver);
      if (entry.duration !== undefined) item.duration = entry.duration;
      if (entry.promise !== undefined) item.promise = entry.promise;
      if (entry.arbiter !== undefined) item.arbiter = entry.arbiter;
      if (entry.avoid !== undefined) item.avoid = entry.avoid;
      if (treatyType(entry.def) === "trade") onTradeGiven(state, giver, receiver);
      if (treatyType(entry.def) === "trade") tradespeople(state, receiver, giver);
    }
    // A Trade Treaty untaps the character its giver used in a successful Barter.
    if (state.items.some(item => item.def === treatyDef("trade") && item.giver === offer.from && item.owner === offer.to)) setTapped(state, offer.source, false);
    for (const entry of received) diplomatGift(state, entry.type, entry.giver, entry.receiver);
  }
  continueBarterPlays(state);
}

// --- Dissolve ---

export function validateDissolve(state: KinState, player: string, action: Record<string, unknown>): string | null {
  const source = activationError(state, player, action, "dissolve");
  if (typeof source === "string") return source;
  return dissolvable(state, player).includes(String(action.treaty)) ? null : "Choose a treaty in your court that another player gave you.";
}

// Dissolving returns the treaty to its giver; it does not count as breaking it.
export function dissolve(state: KinState, player: string, action: Record<string, unknown>) {
  const source = activationError(state, player, action, "dissolve") as Exclude<ReturnType<typeof activationError>, string>;
  setTapped(state, source, true);
  removeItem(state, state.items.find(item => item.id === action.treaty)!);
  state.play!.passes = 0;
  endTurn(state);
}

// --- Seasons Change and the Lapsed Treaties event ---

// Peace and Promise Treaties lose a round and are dissolved at 0. A promise with an arbiter first gets a last verdict about the round
// that just ended; without an answer before the next Seasons Change it counts as kept. Promises from older saves have no duration.
export function seasonsChangeTreaties(state: KinState) {
  for (const item of [...state.items]) {
    if ((item.def !== treatyDef("peace") && item.def !== treatyDef("promise")) || item.duration === undefined) continue;
    const waited = item.duration <= 0;
    item.duration = Math.max(0, item.duration - 1);
    if (item.duration > 0) continue;
    if (item.arbiter && !waited) state.play!.verdicts.push(...(openPromises(state).includes(item) ? [{ treaty: item.id, arbiter: item.arbiter }] : []));
    else removeItem(state, item);
  }
}

// Lapsed Treaties: Trade Treaties between players that are no longer connected are dissolved, and every arbiter has to judge
// the Promise Treaties. The event card then taps. Izz'Ether, Ether Trading: the Trade Treaties of his player stay, held or given.
export const lapsedTrades = (state: KinState) => state.items.filter(item => item.def === treatyDef("trade") && item.giver && item.owner && !connected(state, item.giver, item.owner)
  && !hasChar(state, item.giver, "izz-ether") && !hasChar(state, item.owner, "izz-ether"));
const openPromises = (state: KinState) => state.items.filter(item => item.def === treatyDef("promise") && item.arbiter && !state.play!.verdicts.some(verdict => verdict.treaty === item.id));

export const canLapse = (state: KinState) => lapsedTrades(state).length > 0 || openPromises(state).length > 0;

export function lapsedTreaties(state: KinState) {
  const event = state.items.find(item => item.def === "lapsed-treaties" && item.zone === "board:phase" && !item.tapped);
  if (!event || !canLapse(state)) return;
  for (const item of lapsedTrades(state)) removeItem(state, item);
  for (const item of openPromises(state)) state.play!.verdicts.push({ treaty: item.id, arbiter: item.arbiter! });
  event.tapped = true;
}

export function validateVerdict(state: KinState, player: string, action: Action): string | null {
  const verdict = state.play?.verdicts.find(entry => entry.treaty === action.treaty);
  if (!verdict) return "There is no promise waiting for a verdict.";
  if (verdict.arbiter !== player) return "You are not the arbiter of that promise.";
  return typeof action.broken === "boolean" ? null : "Say whether the promise was broken.";
}

export function verdict(state: KinState, action: Action) {
  const item = state.items.find(candidate => candidate.id === action.treaty);
  state.play!.verdicts = state.play!.verdicts.filter(entry => entry.treaty !== action.treaty);
  if (item && action.broken === true) breakTreaty(state, item.giver!, item, { kind: "promise", player: item.owner!, promise: item.promise });
  else if (item?.duration === 0) removeItem(state, item);
}

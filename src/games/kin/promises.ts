import { CARDS, cardById } from "./cards.data";
import { hasCard } from "./cards";
import { defenderOn } from "./battle";
import { harvestResource } from "./control";
import { announce } from "./tactics";
import { breakTreaty } from "./treaties";
import type { Action, Item, KinState, PromisedAction } from "./types";

// Promise Treaties in which the giver promises not to use an action card, or not to use it in a way that includes something: a player,
// a card (building, technology or treaty) or a resource. The action stays possible, but using it breaks the treaty; no arbiter is needed.

// The action card an action of the engine uses.
const CARD_OF_ACTION: Record<string, string> = { activateMove: "move", driftingCitadel: "drifting-citadel", ironGrip: "iron-grip", ruthless: "ruthless-capitalists" };
export const cardOfAction = (type: string) => CARD_OF_ACTION[type] ?? type;

const PLAYER = "player";
const cardIds = (kind: string, except?: string) => CARDS.filter(card => card.kind === kind && card.id !== except).map(card => `card:${card.id}`);
const resources = (names: string[]) => names.map(name => `resource:${name}`);

// What a promise about an action can include. "player" stands for every player other than the giver ("player:<id>" in a promise).
export function promiseIncludes(): Record<string, string[]> {
  return {
    battle: [PLAYER],
    barter: [PLAYER, ...resources(["gold", "lumber", "stone", "food", "gear", "mana", "relic", "tradegood"]), ...cardIds("treaty")],
    dissolve: [PLAYER, ...cardIds("treaty")],
    research: cardIds("technology"),
    publicize: [PLAYER, ...cardIds("technology", "steampower")],
    build: cardIds("blueprint"),
    demolish: [PLAYER, ...cardIds("blueprint")],
    harvest: resources(["food", "lumber", "stone"])
  };
}

// The action cards a player can promise not to use: every regular one, those of the current chapter, and their own faction's.
export const promiseActions = (state: KinState, giver: string): string[] => CARDS.filter(card =>
  card.kind === "action" ? !card.chapter || state.items.some(item => item.def === card.id)
    : card.kind === "faction" && card.form === "action" && hasCard(state, giver, card.id)).map(card => card.id);

export function promisedActionError(state: KinState, giver: string, { action, includes }: PromisedAction): string | null {
  if (!promiseActions(state, giver).includes(action)) return "Choose the action the promise is about.";
  if (includes === undefined) return null;
  const options = promiseIncludes()[action] ?? [];
  const player = includes.startsWith("player:") ? includes.slice("player:".length) : null;
  const valid = player !== null ? options.includes(PLAYER) && state.order.includes(player) && player !== giver : includes !== PLAYER && options.includes(includes);
  return valid ? null : "Choose something that action can include.";
}

export function promiseText(state: KinState, { action, includes }: PromisedAction): string {
  const name = cardById(action)?.name ?? action;
  if (!includes) return `I will not use ${name}.`;
  const [kind, id] = [includes.slice(0, includes.indexOf(":")), includes.slice(includes.indexOf(":") + 1)];
  const what = kind === "player" ? state.players[id]?.username ?? id : kind === "card" ? cardById(id)?.name ?? id : id;
  return `I will not use ${name} in a way that includes ${what}.`;
}

// Everything the given action includes, in the same notation as the promises.
function included(state: KinState, action: Action): Set<string> {
  const result = new Set<string>();
  const add = (kind: string, id: string | null | undefined) => { if (id) result.add(`${kind}:${id}`); };
  const player = action.actor.id;
  const item = state.items.find(candidate => candidate.id === (action.tech ?? action.treaty));
  switch (cardOfAction(action.type)) {
    case "battle":
      add("player", defenderOn(state, player, action.tile as number));
      break;
    case "barter":
      add("player", String(action.to));
      for (const goods of [action.give, action.take] as { resources?: Record<string, number> }[])
        for (const [name, amount] of Object.entries(goods?.resources ?? {})) if (amount > 0) add("resource", name);
      for (const entry of (action.mint ?? []) as { def: string }[]) add("card", entry.def);
      break;
    case "dissolve":
      add("player", item?.giver);
      add("card", item?.def);
      break;
    case "research":
      add("card", item?.def);
      break;
    case "publicize":
      add("player", item?.zone.startsWith("court:") ? item.zone.slice("court:".length) : null);
      add("card", item?.def);
      break;
    case "build":
      add("card", String(action.def));
      break;
    case "demolish": {
      const building = state.buildings.find(candidate => candidate.id === action.building);
      add("player", building?.owner);
      add("card", building?.def);
      break;
    }
    case "harvest": {
      const army = state.armies.find(candidate => candidate.id === action.army);
      if (army) add("resource", harvestResource(state, player, state.tiles[army.tile]?.terrain));
      break;
    }
  }
  return result;
}

// The promises of the acting player that this (valid) action breaks. Look before the action is applied: it can change what it includes.
export function promisesBrokenBy(state: KinState, action: Action): Item[] {
  const used = cardOfAction(action.type);
  const promises = state.items.filter(item => item.giver === action.actor.id && item.avoid?.action === used);
  if (promises.length === 0) return [];
  const includes = included(state, action);
  return promises.filter(item => !item.avoid!.includes || includes.has(item.avoid!.includes));
}

// The first broken promise gives a Promise Ban, which dissolves the other Promise Treaties.
export function breakPromises(state: KinState, action: Action, promises: Item[]) {
  for (const item of promises) {
    if (!state.items.includes(item)) continue;
    if (state.play) announce(state, `${action.actor.username} used ${cardById(item.avoid!.action)?.name} and broke their promise to ${state.players[item.owner!]?.username ?? "another player"}: “${item.promise}”`);
    breakTreaty(state, item.giver!, item, { kind: "promise", player: item.owner!, promise: item.promise });
  }
}

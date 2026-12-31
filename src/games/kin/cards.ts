import { CARDS, SIMPLIFIED_CARDS, START_SETUPS, START_TECHS, cardById } from "./cards.data";
import type { Item, KinState } from "./types";

export function cardParameter(id: string, key: string, fallback: number): number {
  const value = cardById(id)?.parameters?.[key];
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0 ? value : fallback;
}

export function addItem(state: KinState, def: string, zone: string, owner: string | null = null, giver?: string): Item {
  const next = Math.max(0, ...state.items.map(item => Number(item.id.slice(1)) || 0)) + 1;
  const item: Item = { id: `i${next}`, def, zone, owner, tapped: false, ...(giver ? { giver } : {}) };
  state.items.push(item);
  return item;
}

// A simplified game has no characters; faction cards that are only about characters are not handed out.
export const isSimplified = (state: KinState) => state.options.mode === "simplified";
const ABOUT_CHARACTERS = ["calculators", "chosen-thrall", "otherworldly-presence", "the-white-prophet"];

export function dealActivationCards(state: KinState) {
  for (const player of state.order) for (const def of SIMPLIFIED_CARDS) addItem(state, def, `court:${player}`, player);
}

const hasOnPhaseBoard = (state: KinState, def: string) => state.items.some(item => item.def === def && item.zone === "board:phase");

// A player has a card when it is in their court, or when it is public: public cards are usable by everyone.
export const hasCard = (state: KinState, player: string, def: string) =>
  state.items.some(item => item.def === def && (item.zone === `court:${player}` || item.zone === "board:public")) || knownViaFactionTreaty(state, player, def);

// The Faction Treaty gives its receiver the core faction effect of the Kin of its giver. A giver "kin:<id>" is a Kin that is not in
// the game (the Grand Observatory hands those out).
export const factionKinOf = (state: KinState, giver: string): string | undefined => giver.startsWith("kin:") ? giver.slice(4) : state.world?.kinPicks[giver];

function knownViaFactionTreaty(state: KinState, player: string, def: string): boolean {
  const card = cardById(def);
  if (!card || card.kind !== "faction" || !card.core || !card.kin) return false;
  return state.items.some(item => item.def === "faction-treaty" && item.zone === `court:${player}` && !!item.giver && factionKinOf(state, item.giver) === card.kin);
}

// The maximum strength of an army is 3, or the technology's Markdown parameter with Greater Army Strength.
export const maxArmyStrength = (state: KinState, player: string) => {
  if (!hasCard(state, player, "greater-army-strength")) return 3;
  const value = cardById("greater-army-strength")?.parameters?.["maximum-strength"];
  return typeof value === "number" ? value : 8;
};

// The public cards at the start of the game: the building blueprints anyone can build, the action and event cards that need no
// technology, and every technology on the research track.
export function dealBoardCards(state: KinState) {
  for (const card of CARDS) {
    if (card.kind === "blueprint" && card.start) addItem(state, card.id, "board:building");
    else if ((card.kind === "action" || card.kind === "event") && card.start) addItem(state, card.id, "board:phase");
    else if (card.kind === "technology") addItem(state, card.id, "board:research");
  }
}

// A card that comes with a technology or faction effect. Event cards go straight to the event track of the phase board; the others
// are claimed into the court.
export function claimCard(state: KinState, player: string, def: string) {
  const card = cardById(def);
  if (!card || (isSimplified(state) && ABOUT_CHARACTERS.includes(def))) return;
  if (card.kind === "event" || (card.kind === "faction" && card.form === "event")) {
    if (!hasOnPhaseBoard(state, def)) addItem(state, def, "board:phase");
  } else addItem(state, def, `court:${player}`, player);
}

// Games from before Embark came with Harbor Construction, and before Lapsed Treaties was always on the phase board, get those cards.
export function addForgottenCards(state: KinState) {
  // The cards are dealt after the Kin are picked.
  if (!hasOnPhaseBoard(state, "seasons-change")) return;
  if (!hasOnPhaseBoard(state, "lapsed-treaties")) addItem(state, "lapsed-treaties", "board:phase");
  const harbor = state.items.find(item => item.def === "harbor-construction");
  const zone = harbor?.zone === "board:public" ? "board:phase" : harbor?.zone.startsWith("court:") ? harbor.zone : null;
  if (zone && !state.items.some(item => item.def === "embark" && item.zone === zone)) addItem(state, "embark", zone, zone === "board:phase" ? null : harbor!.owner);
}

// Starting setup of a Kin, the part that claims cards: faction effects, the faction building blueprint and the starting technologies.
export function claimStartingCards(state: KinState, player: string) {
  const kin = state.world!.kinPicks[player];
  for (const card of CARDS) {
    if (card.kind === "faction" && card.kin === kin) claimCard(state, player, card.id);
    else if (card.kind === "blueprint" && card.kin === kin) claimCard(state, player, card.id);
  }
  for (const tech of START_TECHS[kin] ?? []) {
    const onTrack = state.items.find(item => item.def === tech && item.zone === "board:research");
    if (!onTrack) continue;
    onTrack.zone = `court:${player}`;
    onTrack.owner = player;
    for (const grant of cardById(tech)?.grants ?? []) claimCard(state, player, grant);
  }
  if (START_SETUPS[kin].otherFactionTreaties) {
    for (const other of state.order) if (other !== player) addItem(state, "faction-treaty", `court:${player}`, player, other);
  }
}

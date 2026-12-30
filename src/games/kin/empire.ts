import { slotFree } from "./buildings";
import { addItem, cardParameter } from "./cards";
import { KIN_RULES } from "./cards.data";
import { recruitOptions } from "./control";
import { naturalOrder, placesComponents } from "./draft";
import { kinById } from "./kins";
import { activationError, adjacent, beginChapterPlay, endTurn, hasActionCard, setTapped, sourcesFor, type Source } from "./play";
import { addArmy, addBuilding } from "./setup";
import type { Building, KinState } from "./types";
import { TILE_COUNT, tileDistance } from "./world";

// The Empire chapter: neutral villages of the City States, and the authority that they produce for the player who holds them.

// The City States own buildings and armies, but they are not a player: no turns, no court, no resources.
export const CITY_STATES = "city-states";
export const CITY_STATES_NAME = "the City States";
export const isPlayer = (state: KinState, id: string | null | undefined): id is string => !!id && id in state.players;
export const ownerName = (state: KinState, id: string) => id === CITY_STATES ? CITY_STATES_NAME
  // The Grand Observatory hands out treaties of Kin that are not in the game: "kin:<id>".
  : id.startsWith("kin:") ? kinById(id.slice(4))?.name ?? id.slice(4) : state.players[id].username;

const NEUTRAL = ["neutral-village", "neutral-city"];
const CARDS = ["unify", "surpress", "demagogue", "neutral-city"];
export const isNeutralBuilding = (def: string) => NEUTRAL.includes(def);

const RULES = KIN_RULES.empire;
export const authority = (state: KinState, player: string): number => state.players[player]?.resources.authority ?? 0;

// --- Placement ---

// In natural order every player places 1 neutral village; the Emperor places 3 in a row.
export function startEmpire(state: KinState, emperor: string) {
  for (const def of ["unify", "surpress", "demagogue"]) addItem(state, def, "board:phase");
  addItem(state, "neutral-city", "board:building");
  for (const player of state.order) state.players[player].resources.authority = 0;
  const queue = naturalOrder(state).flatMap(player => Array<string>(player === emperor ? RULES["emperor-villages"] : RULES["villages-per-player"]).fill(player));
  state.empire = { emperor, queue, placed: 0, placing: true };
  settlePlacement(state);
}

// Plains or snow, at least 3 tiles from any tile building, and free for the building and its army.
export function neutralSpots(state: KinState): number[] {
  const result: number[] = [];
  for (let tile = 0; tile < TILE_COUNT; tile++) {
    const terrain = state.tiles[tile].terrain;
    if ((terrain !== "plains" && terrain !== "snow") || !slotFree(state, tile) || state.armies.some(army => army.tile === tile)) continue;
    if (state.buildings.some(building => building.kind === "tile" && building.tile >= 0 && tileDistance(building.tile, tile) < 3)) continue;
    result.push(tile);
  }
  return result;
}

// Without a free tile the Emperor turns a village or city of another player into a neutral village.
export const takeoverSpots = (state: KinState): number[] =>
  state.buildings.filter(building => (building.def === "village" || building.def === "city") && building.tile >= 0
    && isPlayer(state, building.owner) && building.owner !== state.empire!.emperor).map(building => building.tile);

export interface EmpirePlacement {
  player: string;
  takeover: boolean;
  tiles: number[];
}

export function empirePlacement(state: KinState): EmpirePlacement | null {
  const empire = state.empire;
  if (!empire?.placing) return null;
  const free = neutralSpots(state);
  return free.length > 0 ? { player: empire.queue[empire.placed], takeover: false, tiles: free }
    : { player: empire.emperor, takeover: true, tiles: takeoverSpots(state) };
}

// Placement ends when every village is placed, or when there is nowhere left to put one.
function settlePlacement(state: KinState) {
  const empire = state.empire!;
  empire.placing = empire.placed < empire.queue.length && (neutralSpots(state).length > 0 || takeoverSpots(state).length > 0);
}

export function validateNeutralVillage(state: KinState, player: string, action: Record<string, unknown>): string | null {
  const placement = placesComponents(state) ? empirePlacement(state) : null;
  if (!placement) return "No neutral villages are waiting to be placed.";
  if (placement.player !== player) return "It is not your turn to place a neutral village.";
  if (placement.tiles.includes(action.tile as number)) return null;
  return placement.takeover ? "Choose a village or city of another player." : "Choose plains or snow without an army, at least 3 tiles from any tile building.";
}

export function placeNeutralVillage(state: KinState, action: Record<string, unknown>) {
  const tile = action.tile as number;
  const taken = state.buildings.find(building => building.kind === "tile" && building.tile === tile);
  if (taken) {
    state.armies = state.armies.filter(army => army.tile !== tile || army.owner !== taken.owner);
    state.buildings = state.buildings.filter(building => building !== taken && !(building.kind === "slice" && building.tile === tile));
  }
  addBuilding(state, { def: "neutral-village", owner: CITY_STATES, kind: "tile", tile });
  addArmy(state, CITY_STATES, tile, RULES["army-strength"]);
  state.empire!.placed += 1;
  settlePlacement(state);
  if (!state.play) return;
  if (state.empire!.placing) state.play.turn = empirePlacement(state)!.player;
  else beginChapterPlay(state);
}

// --- Unify ---

const strengthOn = (state: KinState, tile: number) => state.armies.filter(army => army.tile === tile).reduce((sum, army) => sum + army.strength, 0);

// Neutral villages and cities of others, with more than double their army strength in your armies next to them. The garrison does not count.
export function unifyOptions(state: KinState, player: string): string[] {
  if (!state.empire || !hasActionCard(state, player, "unify")) return [];
  const factor = cardParameter("unify", "strength-factor", 2);
  return state.buildings.filter(building => {
    if (!isNeutralBuilding(building.def) || building.owner === player || building.tile < 0) return false;
    const near = adjacent(state, player, building.tile);
    const mine = state.armies.filter(army => army.owner === player && near.includes(army.tile)).reduce((sum, army) => sum + army.strength, 0);
    return mine > factor * strengthOn(state, building.tile);
  }).map(building => building.id);
}

export function validateUnify(state: KinState, player: string, action: Record<string, unknown>): string | null {
  const source = activationError(state, player, action, "unify", "control");
  if (typeof source === "string") return source;
  return unifyOptions(state, player).includes(String(action.building)) ? null
    : "Choose a neutral village or city of another owner, with more than double its army strength in your armies next to it.";
}

export function unify(state: KinState, player: string, action: Record<string, unknown>) {
  const source = activationError(state, player, action, "unify", "control") as Source;
  const building = state.buildings.find(candidate => candidate.id === action.building)!;
  building.owner = player;
  for (const army of state.armies) if (army.tile === building.tile) army.owner = player;
  setTapped(state, source, true);
  state.play!.passes = 0;
  endTurn(state);
}

// --- Surpress ---

const authorityCost = () => cardParameter("surpress", "authority-cost", 1);

// Any untapped character or activation card pays for Surpress, whatever its archetype.
export function surpressSources(state: KinState, player: string): Source[] {
  const all = (["discovery", "expansion", "control"] as const).flatMap(phase => sourcesFor(state, player, phase));
  return all.filter((source, index) => all.findIndex(other => other.kind === source.kind && other.id === source.id) === index);
}

// The armies that Recruit could strengthen, whatever the player could pay for a Recruit.
export const surpressOptions = (state: KinState, player: string): string[] =>
  !state.empire || !hasActionCard(state, player, "surpress") || authority(state, player) < authorityCost() ? []
    : recruitOptions(state, player, true);

const surpressSource = (state: KinState, player: string, action: Record<string, unknown>) => activationError(state, player, action, "surpress", "control", surpressSources(state, player));

export function validateSurpress(state: KinState, player: string, action: Record<string, unknown>): string | null {
  const source = surpressSource(state, player, action);
  if (typeof source === "string") return source;
  if (authority(state, player) < authorityCost()) return `Suppress costs ${authorityCost()} authority.`;
  return surpressOptions(state, player).includes(String(action.army)) ? null : "Choose one of your armies below maximum strength on a Barracks or other building you can Recruit on.";
}

export function surpress(state: KinState, player: string, action: Record<string, unknown>) {
  const source = surpressSource(state, player, action) as Source;
  state.players[player].resources.authority = authority(state, player) - authorityCost();
  state.armies.find(army => army.id === action.army)!.strength += cardParameter("surpress", "strength-gain", 1);
  setTapped(state, source, true);
  state.play!.passes = 0;
  endTurn(state);
}

export const canEmpireAction = (state: KinState, player: string) =>
  (unifyOptions(state, player).length > 0 && sourcesFor(state, player, "control").length > 0)
  || (surpressOptions(state, player).length > 0 && surpressSources(state, player).length > 0);

// --- Demagogue ---

// Destroying a neutral village or city in a Battle, whoever owns it.
export function demagogue(state: KinState, attacker: string, destroyed: string | null) {
  if (!state.empire || !destroyed || !isNeutralBuilding(destroyed)) return;
  state.players[attacker].resources.authority = authority(state, attacker) + cardParameter("demagogue", "authority-gain", 3);
}

// --- The end of the chapter ---

export const cityStatesBuildings = (state: KinState): Building[] =>
  state.buildings.filter(building => building.owner === CITY_STATES && isNeutralBuilding(building.def));

// The neutral buildings leave no ruins. Players keep the armies they took over.
export function cleanupEmpire(state: KinState) {
  if (!state.empire) return;
  state.items = state.items.filter(item => !CARDS.includes(item.def));
  state.buildings = state.buildings.filter(building => !isNeutralBuilding(building.def));
  state.armies = state.armies.filter(army => army.owner !== CITY_STATES);
  for (const player of Object.values(state.players)) delete player.resources.authority;
  delete state.empire;
}

import { buildingById } from "./buildings.data";
import { addForgottenCards } from "./cards";
import { cardById } from "./cards.data";
import { characterById } from "./draft";
import { CITY_STATES } from "./empire";
import { RESOURCES, createState } from "./engine";
import { MAX_HISTORY } from "./history";
import { kinById } from "./kins";
import { lawById } from "./laws";
import { SUBTERFUGE_CARDS, TACTICS_CARDS } from "./tactics.data";
import { GAME_MODES, MAX_PLAYERS, STATE_VERSION, type HistoryEntry, type KinState } from "./types";
import { AVAILABLE_CHAPTERS } from "./victory";
import { TILE_COUNT, isVertex, tileCol, tileRow, type Terrain } from "./world";

// Save files are made by the browser: it asks for `saveData` when a player saves and writes readable JSON (saveFile.ts in the frontend). To load one, the browser turns it back into a SavedGame, with the ids of the players who take the seats.

type SavedGame = Omit<KinState, "tiles" | "eventCount" | "resultMessages"> & { terrain: Terrain[]; tappedTiles: number[] };

// Everything a save file needs, all of the same moment: the parts that the browser knows from a snapshot, and the rest of the state.
export const saveData = (state: KinState) => ({
  round: state.round,
  seats: state.seats.map(id => ({ id, username: state.players[id].username })),
  world: { board: state.tiles.map(tile => tile.terrain), buildings: state.buildings, armies: state.armies, items: state.items },
  history: state.history,
  save: saveRest(state)
});

export function saveRest(state: KinState) {
  const { tiles, eventCount: _count, history: _history, resultMessages: _messages, buildings: _buildings, armies: _armies, items: _items, ...rest } = state;
  return { ...rest, tappedTiles: tiles.flatMap((tile, index) => tile.tapped ? [index] : []) };
}

const TERRAINS = ["ocean", "mountain", "forest", "farmland", "snow", "desert", "plains"];
const SPECIAL = ["authority", "influence", "tradegood"];
const SETUP_STEPS = ["tiles", "lastTiles", "rivers", "kin", "setup", "characters", "chapter", "done"];
const OPTIONAL = ["blocks", "laws", "tactics", "subterfuge", "tradeGiven", "predictions", "sabotaged", "charPower", "chapterUsed", "borrowed", "thralls",
  "chapter", "commonwealth", "kingdom", "exploration", "empire", "result"] as const;

type Dict = Record<string, unknown>;
const isDict = (value: unknown): value is Dict => typeof value === "object" && value !== null && !Array.isArray(value);
const isCount = (value: unknown): value is number => Number.isInteger(value) && (value as number) >= 0 && (value as number) <= 1_000_000;
const show = (value: unknown) => value === undefined ? "nothing" : JSON.stringify(value)?.slice(0, 60) ?? "nothing";

class SaveError extends Error {}
function check(condition: unknown, message: string): asserts condition {
  if (!condition) throw new SaveError(message);
}

// `trial` runs the game on the new state; it throws when the state is not usable.
export function loadSave(data: unknown, people: Map<string, string>, actor: { userId: string; username: string }, trial: (state: KinState) => void): { state: KinState } | { error: string } {
  try {
    const state = readSave(data, people);
    const last = state.history[state.history.length - 1];
    state.history.push({ id: (last?.id ?? 0) + 1, round: state.round, phase: state.play?.phase ?? "setup", text: `${actor.username} loaded this game from a save file.` });
    try {
      trial(structuredClone(state));
    } catch (error) {
      console.error("A Kin save file could not be played.", error);
      return { error: "Something in this save file is missing or does not fit together, so the game cannot go on from it." };
    }
    return { state };
  } catch (error) {
    if (error instanceof SaveError) return { error: error.message };
    console.error("A Kin save file could not be read.", error);
    return { error: "Something in this save file is missing or has the wrong form." };
  }
}

function readSave(data: unknown, people: Map<string, string>): KinState {
  check(isDict(data), "This is not a Kin save file.");
  const saved = data as unknown as SavedGame;
  check(saved.version === STATE_VERSION, "This save file was made by another version of Kin.");
  check(["draft", "playing", "results"].includes(saved.phase), `The phase of the game must be draft, playing or results, not ${show(saved.phase)}.`);
  check(isDict(saved.options) && GAME_MODES.includes(saved.options.mode), "The game mode must be simplified, short, long or campaign.");
  check(AVAILABLE_CHAPTERS.some(chapter => chapter === saved.options.chapter), `There is no chapter ${show(saved.options.chapter)}.`);
  check(isCount(saved.round), "The round must be a whole number.");
  check(isDict(saved.rng) && isCount32(saved.rng.seed) && isCount32(saved.rng.state), "The random numbers need a seed and a state.");

  // Players
  check(Array.isArray(saved.order) && saved.order.length > 0 && saved.order.length <= MAX_PLAYERS, `A game has 1 to ${MAX_PLAYERS} players.`);
  const order = saved.order;
  check(new Set(order).size === order.length, "Every seat needs a different player.");
  check(isDict(saved.players) && Object.keys(saved.players).length === order.length && order.every(id => typeof id === "string" && Object.hasOwn(saved.players, id)), "The players and the turn order do not match.");
  const players: KinState["players"] = {};
  for (const id of order) {
    const username = people.get(id);
    check(username, "Every seat needs a player who is in the lobby.");
    const { resources, relicsTapped } = saved.players[id];
    check(isDict(resources), `${username} has no resources.`);
    for (const [name, amount] of Object.entries(resources)) {
      check(RESOURCES.includes(name) || SPECIAL.includes(name), `${username} has an unknown resource: ${name}.`);
      check(isCount(amount), `${username} must have a whole number of ${name}, not ${show(amount)}.`);
    }
    check(relicsTapped === undefined || isCount(relicsTapped), `${username} must have a whole number of tapped relics.`);
    players[id] = { id, username, connected: true, resources: { ...resources }, ...(relicsTapped === undefined ? {} : { relicsTapped }) };
  }
  const isPlayer = (id: unknown): id is string => typeof id === "string" && order.includes(id);
  const isOwner = (id: unknown) => isPlayer(id) || id === CITY_STATES;
  const isTile = (tile: unknown) => Number.isInteger(tile) && (tile as number) >= -1 && (tile as number) < TILE_COUNT;
  const nameOf = (id: string) => people.get(id) ?? id;

  // Board
  check(Array.isArray(saved.terrain) && saved.terrain.length === TILE_COUNT && saved.terrain.every(terrain => TERRAINS.includes(terrain)), `The board needs ${TILE_COUNT} tiles with a known terrain.`);
  check(Array.isArray(saved.tappedTiles) && saved.tappedTiles.every(tile => isTile(tile) && tile >= 0), "A tapped tile is not on the board.");
  const tapped = new Set(saved.tappedTiles);
  const tiles = saved.terrain.map((terrain, index) => ({ col: tileCol(index), row: tileRow(index), terrain, tapped: tapped.has(index) }));
  const unique = (list: unknown, what: string) => {
    check(Array.isArray(list) && list.every(isDict), `The ${what} must be a list.`);
    const ids = list.map(entry => entry.id);
    check(ids.every(id => typeof id === "string" && id), `One of the ${what} has no id.`);
    const double = ids.find((id, index) => ids.indexOf(id) !== index);
    check(double === undefined, `Two of the ${what} have the id ${show(double)}.`);
  };
  unique(saved.buildings, "buildings");
  for (const building of saved.buildings) {
    const def = buildingById(building.def);
    check(def, `Building ${building.id} is an unknown building: ${show(building.def)}.`);
    check(def.kind === building.kind, `Building ${building.id} (${def.name}) must have the kind ${def.kind}.`);
    check(building.owner === null || isOwner(building.owner), `Building ${building.id} (${def.name}) belongs to an unknown player.`);
    check(isTile(building.tile), `Building ${building.id} (${def.name}) is on a tile that does not exist.`);
    check(building.side === undefined || (isCount(building.side) && building.side < (building.tile < 0 ? 12 : 6)), `Building ${building.id} (${def.name}) is on an unknown side of its tile.`);
    check(building.to === undefined || isTile(building.to), `Building ${building.id} (${def.name}) reaches a tile that does not exist.`);
  }
  unique(saved.armies, "armies");
  for (const army of saved.armies) {
    check(isOwner(army.owner), `Army ${army.id} belongs to an unknown player.`);
    check(isTile(army.tile), `Army ${army.id} is on a tile that does not exist.`);
    check(isCount(army.strength) && army.strength > 0, `Army ${army.id} needs a strength of at least 1, not ${show(army.strength)}.`);
    check(army.status === undefined || ["exhausted", "overexhausted"].includes(army.status), `Army ${army.id} has an unknown status.`);
  }
  check(saved.blocks === undefined || (Array.isArray(saved.blocks) && saved.blocks.every(block => isDict(block) && isTile(block.tile) && ["ruins", "treasure", "relic"].includes(block.kind as string))), "One of the blocks has an unknown kind or tile.");

  // Cards
  const inCourt = (zone: unknown, owner: unknown, what: string) => {
    check(typeof zone === "string", `${what} has no zone.`);
    if (!zone.startsWith("court:")) return;
    const holder = zone.slice("court:".length);
    check(isPlayer(holder), `${what} is in the court of an unknown player.`);
    check(owner === holder, `${what} is in the court of ${nameOf(holder)}, so ${nameOf(holder)} must be its owner too.`);
  };
  unique(saved.items, "cards");
  for (const item of saved.items) {
    const def = cardById(item.def);
    check(def, `Card ${item.id} is an unknown card: ${show(item.def)}.`);
    inCourt(item.zone, item.owner, `Card ${item.id} (${def.name})`);
  }
  check(isDict(saved.cards), "The characters are missing.");
  for (const [id, card] of Object.entries(saved.cards)) {
    const def = isDict(card) && card.id === id ? characterById(card.def) : undefined;
    check(def, `There is no character ${show(id)}.`);
    inCourt(card.zone, card.owner, def.name);
    check(card.hostageOf === undefined || isPlayer(card.hostageOf), `${def.name} is a hostage of an unknown player.`);
  }
  const known = (list: unknown, isKnown: (id: string) => boolean, what: string) => {
    if (list === undefined) return;
    check(Array.isArray(list), `The ${what} must be a list.`);
    for (const id of list) check(typeof id === "string" && isKnown(id), `There is no card ${show(id)} for the ${what}.`);
  };
  const isTactic = (id: string) => id === "secret" || [...TACTICS_CARDS, ...SUBTERFUGE_CARDS].some(card => card.id === id);
  for (const pile of [saved.laws, saved.commonwealth?.regularLaws]) {
    known(pile?.deck, id => !!lawById(id), "law deck");
    known(pile?.discard, id => !!lawById(id), "discarded laws");
    check(!pile?.enacted || lawById(pile.enacted), `There is no law ${show(pile?.enacted)}.`);
  }
  for (const [what, board] of [["tactics", saved.tactics], ["subterfuge", saved.subterfuge]] as const) {
    if (!board) continue;
    known(board.deck, isTactic, `${what} deck`);
    known(board.discard, isTactic, `${what} discard pile`);
    check(isDict(board.hands), `The ${what} hands are missing.`);
    for (const [id, hand] of Object.entries(board.hands)) {
      check(isPlayer(id), `The ${what} cards belong to an unknown player.`);
      known(hand, isTactic, `${what} cards of ${nameOf(id)}`);
    }
  }

  // Setup and turn
  const world = saved.world;
  check(isDict(world) && SETUP_STEPS.includes(world.step as string), "The setup has an unknown step.");
  check(isDict(world.kinPicks), "The Kin of the players are missing.");
  for (const [id, kin] of Object.entries(world.kinPicks)) check(isPlayer(id) && kinById(kin), `There is no Kin ${show(kin)}.`);
  check(new Set(Object.values(world.kinPicks)).size === Object.keys(world.kinPicks).length, "Two players have the same Kin.");
  check(isDict(world.rivers) && Object.entries(world.rivers).every(([edge, river]) => isCount(river) && edge.split("|").length === 2 && edge.split("|").every(isVertex)), "One of the rivers is not on the board.");
  const play = saved.play;
  check(play === null || isDict(play), "The turn is missing.");
  if (play) {
    check(["event", "discovery", "expansion", "control"].includes(play.phase as string), `The phase of the turn must be event, discovery, expansion or control, not ${show(play.phase)}.`);
    check(isPlayer(play.turn), "It is the turn of an unknown player.");
    check(isCount(play.passes), "The number of passes must be a whole number.");
    const { move, battle } = saved.play!;
    check(!move || saved.armies.some(army => army.id === move.army), "The army of the Move in progress does not exist.");
    // The attacking army can be gone already while a player answers a question after the dice, like Relic Seekers or Bulu.
    check(!battle || (isPlayer(battle.attacker) && isTile(battle.tile) && (saved.armies.some(army => army.id === battle.army) || battle.round?.report?.disbanded?.includes(battle.army))), "The battle in progress has an unknown player, army or tile.");
  }
  check(world.step !== "done" || play || saved.chapter?.pending || saved.result, "The setup is done, but nobody has the turn.");
  check(saved.phase !== "results" || isDict(saved.result), "A finished game needs a result.");

  const state: KinState = {
    ...createState(0),
    phase: saved.phase,
    options: { mode: saved.options.mode, chapter: saved.options.chapter, leader: isPlayer(saved.options.leader) ? saved.options.leader : null, testing: saved.options.testing === true },
    players,
    order: [...order],
    seats: [...order],
    rng: { seed: saved.rng.seed, state: saved.rng.state },
    round: saved.round,
    cards: saved.cards,
    buildings: saved.buildings,
    armies: saved.armies,
    items: saved.items,
    tiles,
    world: saved.world,
    play: saved.play,
    history: readHistory(saved.history, isPlayer),
    gameId: typeof saved.gameId === "string" && /^[\w-]{8,64}$/.test(saved.gameId) ? saved.gameId : crypto.randomUUID(),
    recorded: saved.recorded === true
  };
  for (const key of OPTIONAL) if (saved[key] !== undefined) Object.assign(state, { [key]: saved[key] });
  addForgottenCards(state);
  return state;
}

const isCount32 = (value: unknown) => Number.isInteger(value) && (value as number) >= 0 && (value as number) <= 0xffffffff;

function readHistory(value: unknown, isPlayer: (id: unknown) => id is string): HistoryEntry[] {
  if (value === undefined) return [];
  check(Array.isArray(value) && value.length <= MAX_HISTORY, `The history must be a list of at most ${MAX_HISTORY} lines.`);
  return value.map((entry: unknown, index) => {
    check(isDict(entry) && typeof entry.text === "string" && isCount(entry.round) && typeof entry.phase === "string", `Line ${index + 1} of the history needs a round, a phase and a text.`);
    return {
      id: index + 1, round: entry.round, phase: entry.phase.slice(0, 20),
      ...(isPlayer(entry.player) ? { player: entry.player } : {}),
      text: entry.text.slice(0, 1000),
      ...(typeof entry.secret === "string" ? { secret: entry.secret.slice(0, 1000) } : {})
    };
  });
}

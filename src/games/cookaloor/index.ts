import type { GameModule } from "../types";
import { COOKALOOR_INGREDIENTS, COOKALOOR_TILES, COOKALOOR_TOOLS } from "./data.generated";
import { COOKALOOR_RECIPES } from "./recipes";
import {
  COOKALOOR_KITCHENS as KITCHENS, createImpastaKitchen, createLegacyImpastaKitchen,
  DEFAULT_IMPASTA_KITCHEN_ID, IMPASTA_LAYOUTS, impastaTraySlots, LEGACY_IMPASTA_TRAY_SLOTS, MAX_PLAYERS
} from "./kitchens";
import { applyCombinations, applyTransition } from "./transitions";

const INGREDIENTS = COOKALOOR_INGREDIENTS as Record<string, { name: string; img: string }>;
const TOOLS = COOKALOOR_TOOLS as Record<string, { name: string; img: string }>;
const TILES = COOKALOOR_TILES as Record<string, { name: string; img: string; charges: number; dispenserRate: number; isBlocking: boolean; action: string; dispenserItem: string; isForTools: boolean; progress: number; progressType: string }>;

type Mode = "cooperative" | "versus" | "impasta";
type Phase = "lobby" | "playing" | "results";
type ImpastaRole = "regular" | "imposter";
type Direction = "up" | "down" | "left" | "right" | "up-left" | "up-right" | "down-left" | "down-right";

interface CookPlayer {
  id: string;
  username: string;
  connected: boolean;
  team: 1 | 2;
  impastaRole: ImpastaRole | null;
  banned: boolean;
  bannedBy: string | null;
  banUsed: boolean;
  banMenuOpen: boolean;
  x: number;
  y: number;
  direction: Direction;
  movement: { up: boolean; down: boolean; left: boolean; right: boolean };
  slip: { ticks: number; dx: number; dy: number } | null;
  slipCheckedItems: string[];
  hands: { ingredients: string[]; tool: string | null; progress: number; progressType: string };
}

interface GroundItem {
  id: string;
  x: number;
  y: number;
  ingredients: string[];
  tool: string | null;
  progress: number;
  progressType: string;
  processingPlayerId?: string;
}

interface CookRecipe {
  id: string;
  name: string;
  ingredients: string[];
  points: number;
  difficulty: number;
  team: 1 | 2;
  timer: number;
  ownerId?: string;
}

interface ImpastaMeal {
  id: number;
  ownerId: string;
  x: number;
  y: number;
  ingredients: string[];
  tool: string | null;
  completedRecipeId?: string;
}

interface CookaloorState {
  phase: Phase;
  mode: Mode;
  kitchenId: string;
  players: Record<string, CookPlayer>;
  order: string[];
  seats: string[];
  highScorePlayers: { id: string; username: string }[] | null;
  // The kitchen's record when the round started (0 without one); null when unknown.
  previousHighScore: number | null;
  items: GroundItem[];
  itemSequence: number;
  recipeSequence: number;
  submissionSequence: number;
  submissions: { id: number; x: number; y: number; success: boolean; points: number | null; expiresAt: number }[];
  dispensers: { x: number; y: number; tile: string; charges: number; pendingReturns: number; returnTicks: number }[];
  plateReturnIndex: number;
  recipes: CookRecipe[];
  elapsed: number;
  elapsedTicks: number;
  countdownEndsAt: number;
  difficulty: number;
  lives: Record<1 | 2, number>;
  scores: Record<1 | 2, number>;
  completed: Record<1 | 2, number>;
  failed: Record<1 | 2, number>;
  expired: Record<1 | 2, number>;
  fiveMinuteRecipeAdded: boolean;
  winner: 1 | 2 | null;
  impastaWinner: ImpastaRole | null;
  impastaDurationSeconds: number;
  impastaEndsAt: number;
  impastaResultRemainingSeconds: number | null;
  trayMeals: ImpastaMeal[];
  trayMealSequence: number;
  recorded: boolean;
  rngSeed: number;
  log: { action: Record<string, unknown>; seq: number }[];
}

// Movement is only broadcast; a running round is saved this often, and at once after every other action.
const SAVE_INTERVAL_SECONDS = 5;
const CONNECTION_CHECK_TICKS = 7;
const FIRST_RECIPE_STAGGER_SECONDS = 30;
const MIN_IMPASTA_PLAYERS = 3;
const MAX_IMPASTA_RECIPES = 7;
const IMPASTA_RECIPE_COUNT = 6;
const MAX_USERS = 20;
const RECIPE_DURATION = 120;
const IMPASTA_DEFAULT_DURATION_SECONDS = 6 * 60;
const INFINITY_CHARGE = -1;
const MOVEMENT_UPDATES_PER_SECOND = 28;
const TILE_SIZE = 64;
const COLLISION_SIZE = 30 / TILE_SIZE;
const COLLISION_Y_OFFSET = 10 / TILE_SIZE;
// Room between the feet and a table below, so only the hands reach over its edge.
const TABLE_CLEARANCE = 5 / TILE_SIZE;
// How far the feet reach below a chef's position.
const FEET = 0.5 + COLLISION_Y_OFFSET + COLLISION_SIZE;
const PICKUP_DISTANCE = 40 / TILE_SIZE;
const COUNTER_ITEM_LIFT = Math.floor(TILE_SIZE / 3) / TILE_SIZE;
const PLATE_RETURN_SECONDS = 10;
const START_COUNTDOWN_STEP_MS = 1500;
const START_COUNTDOWN_SECONDS = 3 * START_COUNTDOWN_STEP_MS / 1000;
const SUBMISSION_EFFECT_MS = 1700;
const SLIP_RADIUS = 1 / 6;
const SLIP_DURATION_TICKS = 2 * MOVEMENT_UPDATES_PER_SECOND;
const SLIP_SLIDE_TICKS = 7;
const SLIP_SLIDE_DISTANCE = 0.25;
const FLOOR_ITEM_CENTER_Y = 0.5 + 1 / 3 - 4 / TILE_SIZE;

const tileName = (tile: string) => TILES[tile]?.name ?? tile;
const floorTile = (tile: string) => ["floor1", "floorblack", "floorred", "floorblue", "flooryellow"].includes(tile);
const ingredientNames = Object.keys(INGREDIENTS);
const toolNames = Object.keys(TOOLS);

const IMPASTA_KITCHENS: Record<string, ReturnType<typeof createImpastaKitchen>[]> = Object.fromEntries(
  Object.keys(IMPASTA_LAYOUTS).map(id => {
    if (impastaTraySlots(id).length < MAX_IMPASTA_RECIPES) {
      throw new Error(`Impasta kitchen ${id} needs at least ${MAX_IMPASTA_RECIPES} tray locations.`);
    }
    const starts = IMPASTA_LAYOUTS[id].grid.flat().filter(cell => /^ [0-9a-i] $/.test(cell));
    if (starts.length !== new Set(starts).size || createImpastaKitchen(0, id).starts.length < MAX_PLAYERS) {
      throw new Error(`Impasta kitchen ${id} needs distinct starting markers and room for ${MAX_PLAYERS} chefs.`);
    }
    return [id, Array.from({ length: MAX_IMPASTA_RECIPES + 1 }, (_, trayCount) =>
      createImpastaKitchen(trayCount, id))];
  })
);
const legacyImpastaKitchens = new Map<number, ReturnType<typeof createLegacyImpastaKitchen>>();

function random(state: CookaloorState, max: number) {
  state.rngSeed = (Math.imul(state.rngSeed || 1, 1664525) + 1013904223) >>> 0;
  return max <= 0 ? 0 : state.rngSeed % max;
}

function secureRandomIndex(max: number) {
  if (max <= 1) return 0;
  const limit = Math.floor(0x1_0000_0000 / max) * max;
  const value = new Uint32Array(1);
  do {
    crypto.getRandomValues(value);
  } while (value[0] >= limit);
  return value[0] % max;
}

function shuffled<T>(items: readonly T[]) {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index--) {
    const swap = secureRandomIndex(index + 1);
    [result[index], result[swap]] = [result[swap], result[index]];
  }
  return result;
}

function emptyHands() {
  return { ingredients: [] as string[], tool: null as string | null, progress: 0, progressType: "" };
}

function startCountdownSeconds(state: CookaloorState) {
  return Math.max(0, (state.countdownEndsAt - Date.now()) / 1000);
}

function kitchen(state: CookaloorState) {
  if (state.mode === "impasta") {
    const trayCount = state.recipes.length || Math.min(state.seats.length, MAX_IMPASTA_RECIPES);
    if (state.recipes.length > MAX_IMPASTA_RECIPES) {
      let legacy = legacyImpastaKitchens.get(trayCount);
      if (!legacy) {
        legacy = createLegacyImpastaKitchen(trayCount);
        legacyImpastaKitchens.set(trayCount, legacy);
      }
      return legacy;
    }
    const kitchens = IMPASTA_KITCHENS[state.kitchenId];
    if (!kitchens) throw new Error(`Unknown Impasta kitchen: ${state.kitchenId}`);
    return kitchens[trayCount];
  }
  return KITCHENS[state.kitchenId] ?? KITCHENS["groupbananza"];
}

function playableKitchens(mode: Mode) {
  if (mode === "impasta") {
    return Object.entries(IMPASTA_KITCHENS)
      .map(([id, kitchens]) => ({ id, name: kitchens[0].name, teamsize: kitchens[0].teamsize, minPlayers: MIN_IMPASTA_PLAYERS }));
  }
  return Object.entries(KITCHENS)
    .filter(([, value]) => {
      const hasTeamGates = value.grid.some(row => row.some(tile =>
        tile === "floorred" || tile === "floorblue" || tile === "flooryellow"
      ));
      if (mode === "versus") return hasTeamGates;
      return !hasTeamGates && value.grid.some(row => row.includes("table1"));
    })
    .map(([id, value]) => ({ id, name: value.name, teamsize: value.teamsize, minPlayers: mode === "versus" ? 2 : value.minPlayers }));
}

function smallestTeam(state: CookaloorState): 1 | 2 {
  const players = Object.values(state.players);
  return players.filter(player => player.team === 2).length < players.filter(player => player.team === 1).length ? 2 : 1;
}

function impastaImposterCount(playerCount: number) {
  if (playerCount >= 13) return 4;
  if (playerCount >= 9) return 3;
  if (playerCount >= 6) return 2;
  return 1;
}

function createRecipe(state: CookaloorState, team: 1 | 2, timer = RECIPE_DURATION): CookRecipe {
  const eligible = COOKALOOR_RECIPES.filter(recipe =>
    recipe.difficulty === state.difficulty
  );
  const pool = eligible.length ? eligible : COOKALOOR_RECIPES.filter(recipe => recipe.difficulty === 1);
  const def = pool[secureRandomIndex(pool.length)];
  return {
    id: `recipe-${++state.recipeSequence}`,
    name: def.name,
    ingredients: [...def.ingredients],
    points: def.points,
    difficulty: def.difficulty,
    team,
    timer
  };
}

function createPlayer(id: string, username: string, state: CookaloorState, team: 1 | 2 = 1, spawnIndex?: number) {
  const selectedKitchen = kitchen(state);
  const starts = selectedKitchen.starts.filter(position => position.team === team);
  const fallback = selectedKitchen.starts.find(position => position.team === team) ?? selectedKitchen.starts[0];
  const teamIndex = spawnIndex ?? Object.values(state.players).filter(player => player.team === team).length;
  const position = starts[teamIndex % Math.max(1, starts.length)] ?? fallback ?? { x: 1, y: 1 };
  // Chefs start at the distance they would also stop at above a table.
  const aboveTable = isBlockingTile(state, position.x, position.y + 1, team);
  return {
    id,
    username,
    connected: true,
    team,
    impastaRole: null,
    banned: false,
    bannedBy: null,
    banUsed: false,
    banMenuOpen: false,
    x: position.x,
    y: aboveTable ? position.y + 1 - TABLE_CLEARANCE - FEET : position.y,
    direction: "down" as Direction,
    movement: { up: false, down: false, left: false, right: false },
    slip: null,
    slipCheckedItems: [] as string[],
    hands: emptyHands()
  };
}

function assignImpastaRecipes(state: CookaloorState) {
  const difficulties = shuffled(Array.from({ length: IMPASTA_RECIPE_COUNT }, (_, index) => index + 1));
  for (let index = 0; index < difficulties.length; index++) {
    const difficulty = difficulties[index];
    const definition = shuffled(COOKALOOR_RECIPES.filter(recipe => recipe.difficulty === difficulty)).pop();
    if (!definition) throw new Error(`No Cookaloor recipe is available for difficulty ${difficulty}.`);
    state.recipes.push({
      id: `impasta-${index + 1}`,
      name: definition.name,
      ingredients: [...definition.ingredients],
      points: definition.points,
      difficulty,
      team: 1,
      timer: state.impastaDurationSeconds
    });
  }
}

function completeImpastaMeals(state: CookaloorState) {
  const claimed = new Set(state.trayMeals.flatMap(meal => meal.completedRecipeId ? [meal.completedRecipeId] : []));
  for (const meal of state.trayMeals) {
    if (meal.completedRecipeId || meal.tool !== "plate") continue;
    const recipe = state.recipes.find(candidate =>
      !claimed.has(candidate.id) &&
      candidate.ingredients.length === meal.ingredients.length &&
      candidate.ingredients.every((ingredient, index) => ingredient === meal.ingredients[index])
    );
    if (recipe) {
      meal.completedRecipeId = recipe.id;
      claimed.add(recipe.id);
    }
  }
}

function impastaTrayMatchesOrders(state: CookaloorState) {
  if (state.recipes.length === 0 || state.trayMeals.length !== state.recipes.length) return false;
  const unmatched = [...state.recipes];
  for (const meal of state.trayMeals) {
    if (meal.tool !== "plate") return false;
    const matchIndex = unmatched.findIndex(recipe =>
      recipe.ingredients.length === meal.ingredients.length &&
      recipe.ingredients.every((ingredient, index) => ingredient === meal.ingredients[index])
    );
    if (matchIndex === -1) return false;
    unmatched.splice(matchIndex, 1);
  }
  return unmatched.length === 0;
}

function finishImpasta(state: CookaloorState, winner: ImpastaRole, now = Date.now()) {
  state.impastaWinner = winner;
  state.impastaResultRemainingSeconds = state.impastaEndsAt > 0
    ? Math.max(0, Math.ceil((state.impastaEndsAt - now) / 1000))
    : null;
  state.phase = "results";
  state.recorded = false;
}

function clearImpastaRound(state: CookaloorState) {
  state.impastaWinner = null;
  state.impastaEndsAt = 0;
  state.impastaResultRemainingSeconds = null;
  state.trayMeals = [];
  state.trayMealSequence = 0;
  for (const player of Object.values(state.players)) {
    player.impastaRole = null;
    player.banned = false;
    player.bannedBy = null;
    player.banUsed = false;
    player.banMenuOpen = false;
  }
}

function resolveImpastaDeadlines(state: CookaloorState, now = Date.now()) {
  if (state.mode !== "impasta" || state.phase !== "playing" || startCountdownSeconds(state) > 0) return false;
  if (state.impastaEndsAt > 0 && now >= state.impastaEndsAt) {
    finishImpasta(state, "imposter", now);
    return true;
  }
  if (impastaTrayMatchesOrders(state)) {
    finishImpasta(state, "regular", now);
    return true;
  }
  return false;
}

function getTile(state: CookaloorState, x: number, y: number) {
  const grid = kitchen(state).grid;
  return grid[y]?.[x] ?? "XXX";
}

function isBlockingTile(state: CookaloorState, x: number, y: number, team: 1 | 2) {
  const tile = getTile(state, x, y);
  const def = TILES[tile];
  if (!def?.isBlocking) {
    if (state.mode === "versus" && tile === "floorred") return team !== 1;
    if (state.mode === "versus" && tile === "floorblue") return team !== 2;
  }
  return !!def?.isBlocking;
}

function groundAt(state: CookaloorState, x: number, y: number) {
  return state.items.find(item => item.x === x && item.y === y);
}

function targetCoords(player: CookPlayer) {
  const horizontal = player.direction.endsWith("left") || player.direction === "left"
    ? -1 / 1.1
    : player.direction.endsWith("right") || player.direction === "right" ? 1 / 1.1 : 0;
  const vertical = player.direction.startsWith("up") || player.direction === "up"
    ? -1 / 1.1
    : player.direction.startsWith("down") || player.direction === "down" ? 1 / 1.1 : 0;
  return {
    x: Math.floor(player.x + 0.5 + horizontal),
    // The current collider is anchored at its top; the original used its bottom.
    y: Math.floor(player.y + 0.5 + COLLISION_Y_OFFSET + COLLISION_SIZE / 2 + vertical)
  };
}

const DIRECTIONS: Direction[] = ["up", "down", "left", "right", "up-left", "up-right", "down-left", "down-right"];

function reachesBanButton(state: CookaloorState, player: CookPlayer) {
  return DIRECTIONS.some(direction => {
    const target = targetCoords({ ...player, direction });
    return getTile(state, target.x, target.y) === "banbutton";
  });
}

// A chef pressed sideways against the button can aim at the empty floor one row below it.
function facesBanButton(state: CookaloorState, player: CookPlayer) {
  const target = targetCoords(player);
  if (getTile(state, target.x, target.y) === "banbutton") return true;
  return (player.direction === "left" || player.direction === "right") &&
    floorTile(getTile(state, target.x, target.y)) && !groundAt(state, target.x, target.y) &&
    getTile(state, target.x, Math.floor(player.y + 0.5)) === "banbutton";
}

function closestItem(state: CookaloorState, player: CookPlayer) {
  const left = player.direction.endsWith("left");
  const right = player.direction.endsWith("right");
  const up = player.direction.startsWith("up");
  const down = player.direction.startsWith("down");
  const playerX = player.x + 0.5;
  const playerY = player.y + 0.5 + COLLISION_Y_OFFSET + COLLISION_SIZE;
  const pickupX = playerX + (right ? 1 : left ? -1 : 0) * COLLISION_SIZE * 1.5;
  const pickupY = playerY - COLLISION_SIZE + (down ? 1 : up ? -1 : 0) * COLLISION_SIZE * 1.5;
  let nearest: GroundItem | undefined;
  let distance = PICKUP_DISTANCE;
  for (const item of state.items) {
    const x = item.x + 0.5;
    const y = item.y + 0.5 - (floorTile(getTile(state, item.x, item.y)) ? 0 : COUNTER_ITEM_LIFT);
    if ((left && x > playerX) || (right && x < playerX) || (up && y > playerY) || (down && y < playerY)) continue;
    const candidate = Math.hypot(x - pickupX, y - pickupY);
    if (candidate <= distance) {
      nearest = item;
      distance = candidate;
    }
  }
  return nearest;
}

function addGroundItem(state: CookaloorState, x: number, y: number, contents: CookPlayer["hands"]) {
  let id: string;
  do { id = `item-${state.rngSeed}-${state.itemSequence++}`; } while (state.items.some(item => item.id === id));
  const item: GroundItem = { id, x, y, ...contents, ingredients: [...contents.ingredients] };
  state.items.push(item);
  return item;
}

function mergeStack(existing: Pick<GroundItem, "ingredients" | "tool">, held: CookPlayer["hands"]) {
  existing.ingredients.push(...held.ingredients);
  const keepTool = !!existing.tool && !!held.tool;
  if (!existing.tool) existing.tool = held.tool;
  const combined = applyCombinations(existing);
  return { hands: { ...emptyHands(), tool: keepTool ? held.tool : null }, combined };
}

function takeIngredientsOntoPlate(existing: Pick<GroundItem, "ingredients" | "tool">, player: CookPlayer) {
  if (player.hands.tool !== "plate" || player.hands.ingredients.length || !existing.tool || !existing.ingredients.length) return false;
  player.hands.ingredients = existing.ingredients;
  existing.ingredients = [];
  player.hands.progress = 0;
  player.hands.progressType = "";
  applyCombinations(player.hands);
  return true;
}

function closestDropTile(state: CookaloorState, player: CookPlayer) {
  const occupied = new Set(state.items.map(item => `${item.x},${item.y}`));
  for (const other of Object.values(state.players)) {
    if (other.id !== player.id) {
      occupied.add(`${Math.floor(other.x + 0.5)},${Math.floor(other.y + 0.5)}`);
    }
  }
  let closest: { x: number; y: number } | undefined;
  let distance = Infinity;
  kitchen(state).grid.forEach((row, y) => row.forEach((tile, x) => {
    if ((!floorTile(tile) && tile !== "table1") || occupied.has(`${x},${y}`)) return;
    const candidate = (x - player.x) ** 2 + (y - player.y) ** 2;
    if (candidate < distance) {
      closest = { x, y };
      distance = candidate;
    }
  }));
  return closest;
}

function movementDirection(movement: CookPlayer["movement"]): Direction | null {
  if (movement.left && !movement.right && movement.up && !movement.down) return "up-left";
  if (movement.right && !movement.left && movement.up && !movement.down) return "up-right";
  if (movement.left && !movement.right && movement.down && !movement.up) return "down-left";
  if (movement.right && !movement.left && movement.down && !movement.up) return "down-right";
  if (movement.up && !movement.down) return "up";
  if (movement.down && !movement.up) return "down";
  if (movement.left && !movement.right) return "left";
  if (movement.right && !movement.left) return "right";
  return null;
}

function inBounds(state: CookaloorState, x: number, y: number) {
  const grid = kitchen(state).grid;
  return y >= 0 && y < grid.length && x >= 0 && x < (grid[y]?.length ?? 0);
}

function canOccupy(state: CookaloorState, player: CookPlayer, x: number, y: number) {
  const collisionSize = COLLISION_SIZE;
  const halfCollisionSize = collisionSize / 2;
  const centerX = x + 0.5;
  const groundY = y + 0.5 + COLLISION_Y_OFFSET;
  const points = [
    [centerX - halfCollisionSize, groundY],
    [centerX + halfCollisionSize, groundY],
    [centerX - halfCollisionSize, groundY + collisionSize],
    [centerX + halfCollisionSize, groundY + collisionSize]
  ];
  for (const [pointX, pointY] of points) {
    const tileX = Math.floor(pointX);
    const tileY = Math.floor(pointY);
    if (!inBounds(state, tileX, tileY)) return false;
    if (isBlockingTile(state, tileX, tileY, player.team)) return false;
  }
  for (const other of Object.values(state.players)) {
    if (other.id === player.id) continue;
    if (Math.hypot(other.x - x, other.y - y) < 0.55) return false;
  }
  return true;
}

// Puts a chef who is too close to a table below, or who was stopped by it within `reach`, at the same
// distance every time. This only ever moves the chef; it never blocks one who starts right above a table.
function keepOffTableBelow(state: CookaloorState, player: CookPlayer, reach = 0) {
  const row = Math.floor(player.y + FEET);
  const columns = [-1, 1].map(side => Math.floor(player.x + 0.5 + side * COLLISION_SIZE / 2));
  if (columns.some(column => isBlockingTile(state, column, row, player.team))) return;
  if (!columns.some(column => isBlockingTile(state, column, row + 1, player.team))) return;
  const y = row + 1 - TABLE_CLEARANCE - FEET;
  if (y - player.y <= reach && canOccupy(state, player, player.x, y)) player.y = y;
}

function itemOverlapsSweep(x1: number, y1: number, x2: number, y2: number, item: GroundItem) {
  const left = Math.min(x1, x2) + 0.5 - COLLISION_SIZE / 2;
  const right = Math.max(x1, x2) + 0.5 + COLLISION_SIZE / 2;
  const top = Math.min(y1, y2) + 0.5 + COLLISION_Y_OFFSET;
  const bottom = Math.max(y1, y2) + 0.5 + COLLISION_Y_OFFSET + COLLISION_SIZE;
  const itemX = item.x + 0.5;
  const itemY = item.y + FLOOR_ITEM_CENTER_Y;
  const dx = Math.max(left - itemX, 0, itemX - right);
  const dy = Math.max(top - itemY, 0, itemY - bottom);
  return dx * dx + dy * dy <= SLIP_RADIUS * SLIP_RADIUS;
}

function crossedItem(x: number, y: number, nextX: number, nextY: number, item: GroundItem) {
  // Movement resolves the horizontal and vertical axes separately.
  return itemOverlapsSweep(x, y, nextX, y, item) || itemOverlapsSweep(nextX, y, nextX, nextY, item);
}

function checkFloorItems(state: CookaloorState, player: CookPlayer, previousX: number, previousY: number, rolling: boolean) {
  const checked = new Set(player.slipCheckedItems);
  for (const item of state.items) {
    if (!floorTile(getTile(state, item.x, item.y))) continue;
    if (!rolling || checked.has(item.id) || !crossedItem(previousX, previousY, player.x, player.y, item)) continue;
    if (random(state, 0x100000000) < 0x80000000) {
      const dx = player.x - previousX;
      const dy = player.y - previousY;
      const distance = Math.hypot(dx, dy);
      player.slip = { ticks: SLIP_DURATION_TICKS, dx: dx / distance, dy: dy / distance };
      stopManualProcessing(state, player.id);
      break;
    }
  }
  // Mark every currently overlapping item even during a slide; do not reroll until it is left.
  player.slipCheckedItems = state.items
    .filter(item => floorTile(getTile(state, item.x, item.y)) && itemOverlapsSweep(player.x, player.y, player.x, player.y, item))
    .map(item => item.id);
}

function movePlayers(state: CookaloorState) {
  const step = (18 / 64) * (14 / MOVEMENT_UPDATES_PER_SECOND);
  for (const player of Object.values(state.players)) {
    if (player.slip) {
      const previousX = player.x;
      const previousY = player.y;
      if (player.slip.ticks > SLIP_DURATION_TICKS - SLIP_SLIDE_TICKS) {
        const slide = SLIP_SLIDE_DISTANCE / SLIP_SLIDE_TICKS;
        if (canOccupy(state, player, player.x + player.slip.dx * slide, player.y)) player.x += player.slip.dx * slide;
        if (canOccupy(state, player, player.x, player.y + player.slip.dy * slide)) player.y += player.slip.dy * slide;
        keepOffTableBelow(state, player);
      }
      if (player.x !== previousX || player.y !== previousY) stopManualProcessing(state, player.id);
      checkFloorItems(state, player, previousX, previousY, false);
      if (--player.slip.ticks === 0) player.slip = null;
      continue;
    }
    const movement = player.movement;
    if (!movement.up && !movement.down && !movement.left && !movement.right) continue;
    // Opposite directions cancel each other out.
    const horizontal = Number(movement.right) - Number(movement.left);
    const vertical = Number(movement.down) - Number(movement.up);
    if (horizontal === 0 && vertical === 0) continue;
    const walkingStep = state.mode === "impasta" && player.banned ? step * 0.85 : step;
    let dx = horizontal * walkingStep;
    let dy = vertical * walkingStep;
    if (horizontal !== 0 && vertical !== 0) {
      dx *= 0.71;
      dy *= 0.71;
    }
    player.direction = movementDirection(movement) ?? player.direction;
    const previousX = player.x;
    const previousY = player.y;
    if (canOccupy(state, player, player.x + dx, player.y)) player.x += dx;
    if (canOccupy(state, player, player.x, player.y + dy)) {
      player.y += dy;
      keepOffTableBelow(state, player);
    } else keepOffTableBelow(state, player, Math.max(0, dy));
    if (player.x !== previousX || player.y !== previousY) {
      stopManualProcessing(state, player.id);
      checkFloorItems(state, player, previousX, previousY, true);
    }
  }
}

// Nobody is steering the chef of a player who lost connection.
function stopDisconnectedPlayers(state: CookaloorState, connected: () => Set<string>) {
  const moving = Object.values(state.players).filter(player => Object.values(player.movement).some(Boolean));
  if (!moving.length) return;
  const ids = connected();
  for (const player of moving) {
    if (!ids.has(player.id)) player.movement = { up: false, down: false, left: false, right: false };
  }
}

function stopManualProcessing(state: CookaloorState, playerId: string) {
  let changed = false;
  for (const item of state.items) {
    if (item.processingPlayerId === playerId) {
      delete item.processingPlayerId;
      changed = true;
    }
  }
  return changed;
}

function beginProcessing(state: CookaloorState, item: GroundItem, player: CookPlayer) {
  const def = TILES[getTile(state, item.x, item.y)];
  if (!["chop", "cook", "clean"].includes(def?.action)) return;
  if (def.isForTools ? !item.tool : !item.ingredients.length) return;
  // Food on a plate or in a pan is safe on the cutting board.
  if (def.action === "chop" && item.tool) return;
  if (item.progressType !== def.action) item.progress = 0;
  item.progressType = def.action;
  if (def.progressType === "manual") item.processingPlayerId = player.id;
  else delete item.processingPlayerId;
}

function processingActive(state: CookaloorState, item: GroundItem) {
  const def = TILES[getTile(state, item.x, item.y)];
  return !!item.progressType && def?.action === item.progressType && (def.progressType === "auto" || !!item.processingPlayerId);
}

function processingDuration(action: string, tileName?: string) {
  const tile = tileName ? TILES[tileName] : undefined;
  const def = tile?.action === action ? tile : Object.values(TILES).find(candidate => candidate.action === action && candidate.progress > 0);
  return def ? def.progress + 1 : 0;
}

function updateProcessing(state: CookaloorState) {
  for (const item of state.items) {
    if (!processingActive(state, item)) continue;
    const def = TILES[getTile(state, item.x, item.y)];
    if (def.progressType === "manual") {
      const player = item.processingPlayerId ? state.players[item.processingPlayerId] : undefined;
      const target = player ? targetCoords(player) : null;
      if (!player || !target || ((target.x !== item.x || target.y !== item.y) && closestItem(state, player) !== item)) {
        delete item.processingPlayerId;
        continue;
      }
    }
    const duration = def.progress + 1;
    const ticks = Math.round(item.progress * MOVEMENT_UPDATES_PER_SECOND) + 1;
    item.progress = Math.min(duration, ticks / MOVEMENT_UPDATES_PER_SECOND);
    if (ticks >= duration * MOVEMENT_UPDATES_PER_SECOND) {
      if (!applyTransition(item, item.progressType)) item.ingredients = ["poop"];
      item.progress = 0;
      item.progressType = def.progressType === "auto" && item.ingredients[0] !== "poop" ? def.action : "";
      delete item.processingPlayerId;
    }
  }
}

function queueDirtyPlate(state: CookaloorState) {
  const plates = state.dispensers.filter(dispenser => TILES[dispenser.tile]?.dispenserItem === "dirty_plate");
  if (!plates.length) return;
  state.plateReturnIndex = (state.plateReturnIndex + 1) % plates.length;
  const dispenser = plates[state.plateReturnIndex];
  if (dispenser.pendingReturns === 0) dispenser.returnTicks = 0;
  dispenser.pendingReturns++;
}

function updatePlateReturns(state: CookaloorState) {
  for (const dispenser of state.dispensers) {
    if (dispenser.pendingReturns <= 0) continue;
    dispenser.returnTicks++;
    if (dispenser.returnTicks < PLATE_RETURN_SECONDS * MOVEMENT_UPDATES_PER_SECOND) continue;
    dispenser.charges++;
    dispenser.pendingReturns--;
    dispenser.returnTicks = 0;
  }
}

function replaceOnTeam(state: CookaloorState, team: 1 | 2, timer?: number) {
  state.recipes.push(createRecipe(state, team, timer));
}

function expireRecipe(state: CookaloorState, recipe: CookRecipe) {
  state.recipes = state.recipes.filter(item => item.id !== recipe.id);
  state.expired[recipe.team]++;
  if (state.mode === "cooperative") {
    state.scores[1] = Math.max(0, state.scores[1] - 50);
    state.lives[1]--;
    replaceOnTeam(state, 1);
  } else {
    state.lives[recipe.team]--;
    const other = recipe.team === 1 ? 2 : 1;
    state.recipes.push({ ...createRecipe(state, other), name: recipe.name, ingredients: [...recipe.ingredients], points: recipe.points, difficulty: recipe.difficulty, team: other, timer: RECIPE_DURATION });
  }
}

function submitStack(state: CookaloorState, player: CookPlayer, stack: GroundItem) {
  if (!stack.tool || TOOLS[stack.tool]?.name !== "plate") return;
  const team = state.mode === "cooperative" ? 1 : player.team;
  const candidates = state.recipes.filter(recipe => recipe.team === team);
  const match = candidates.find(recipe =>
    recipe.ingredients.length === stack.ingredients.length &&
    recipe.ingredients.every((ingredient, index) => ingredient === stack.ingredients[index])
  );
  let points: number | null = null;
  if (match) {
    state.recipes = state.recipes.filter(recipe => recipe.id !== match.id);
    state.completed[team]++;
    if (state.mode === "cooperative") {
      const bonus = 1 + 0.5 * Math.min(1, match.timer / RECIPE_DURATION);
      points = Math.floor(match.points * bonus);
      state.scores[1] += points;
      replaceOnTeam(state, 1);
    } else {
      replaceOnTeam(state, team === 1 ? 2 : 1);
    }
  } else if (state.mode === "cooperative") {
    state.scores[1] = Math.max(0, state.scores[1] - 25);
  }
  state.submissions.push({
    id: ++state.submissionSequence,
    x: stack.x,
    y: stack.y,
    success: !!match,
    points,
    expiresAt: Date.now() + SUBMISSION_EFFECT_MS
  });
  if (!match) state.failed[team]++;
  state.items = state.items.filter(item => item !== stack);
  queueDirtyPlate(state);
}

function checkWin(state: CookaloorState) {
  if (state.mode === "impasta") return;
  if (state.mode === "cooperative") {
    if (state.lives[1] <= 0) {
      state.phase = "results";
      state.winner = null;
      state.recorded = false;
    }
  } else {
    if (state.lives[1] <= 0 || state.lives[2] <= 0) {
      // Both teams running out together is a draw.
      state.winner = state.lives[1] > 0 ? 1 : state.lives[2] > 0 ? 2 : null;
      state.phase = "results";
      state.recorded = false;
    }
  }
}

function startGame(state: CookaloorState) {
  state.highScorePlayers = state.mode === "cooperative"
    ? state.order.map(id => ({ id, username: state.players[id].username }))
    : null;
  state.phase = "playing";
  state.elapsed = 0;
  state.elapsedTicks = 0;
  state.countdownEndsAt = Date.now() + START_COUNTDOWN_SECONDS * 1000;
  state.impastaEndsAt = state.mode === "impasta"
    ? state.countdownEndsAt + state.impastaDurationSeconds * 1000
    : 0;
  state.trayMeals = [];
  state.trayMealSequence = 0;
  state.impastaWinner = null;
  state.impastaResultRemainingSeconds = null;
  state.difficulty = 1;
  state.scores = { 1: 0, 2: 0 };
  state.completed = { 1: 0, 2: 0 };
  state.failed = { 1: 0, 2: 0 };
  state.expired = { 1: 0, 2: 0 };
  state.lives = { 1: 3, 2: 3 };
  state.winner = null;
  state.rngSeed = secureRandomIndex(0x1_0000_0000) || 1;
  state.fiveMinuteRecipeAdded = false;
  state.recipes = [];
  state.items = [];
  state.itemSequence = 0;
  state.submissions = [];
  state.plateReturnIndex = 0;
  if (state.mode === "impasta") assignImpastaRecipes(state);
  const selectedKitchen = kitchen(state);
  selectedKitchen.preplaced?.forEach(item => state.items.push({
    id: `pre-${item.x}-${item.y}`,
    x: item.x,
    y: item.y,
    ingredients: [...item.ingredients],
    tool: item.tool,
    progress: 0,
    progressType: ""
  }));
  state.dispensers = [];
  selectedKitchen.grid.forEach((row, y) => row.forEach((tile, x) => {
    const def = TILES[tile];
    if (def?.action === "dispenser") {
      const charges = state.mode === "impasta" && def.dispenserItem === "dirty_plate"
        ? INFINITY_CHARGE
        : def.charges;
      state.dispensers.push({ x, y, tile, charges, pendingReturns: 0, returnTicks: 0 });
    }
  }));
  state.order.forEach((id, index) => {
    const player = state.players[id];
    const team = state.mode !== "versus" ? 1 : (player.team ?? (index % 2 === 0 ? 1 : 2));
    const teamIndex = state.order
      .slice(0, index)
      .filter(previousId => state.players[previousId].team === team).length;
    state.players[id] = createPlayer(id, player.username, state, team, teamIndex);
  });
  if (state.mode === "impasta") {
    const imposters = new Set(shuffled(state.order).slice(0, impastaImposterCount(state.order.length)));
    for (const id of state.order) state.players[id].impastaRole = imposters.has(id) ? "imposter" : "regular";
    return;
  }
  const startCount = state.mode === "cooperative" ? 3 : 2;
  for (let i = 0; i < startCount; i++) {
    if (state.mode === "cooperative") replaceOnTeam(state, 1, RECIPE_DURATION + i * FIRST_RECIPE_STAGGER_SECONDS);
    else {
      replaceOnTeam(state, 1);
      replaceOnTeam(state, 2);
    }
  }
}

export const cookaloor: GameModule<CookaloorState> = {
  info: { id: "cookaloor", name: "Cookaloor", description: "A cooperative, versus, and hidden-role kitchen game.", maxPlayers: MAX_PLAYERS, maxUsers: MAX_USERS },
  perViewer: true,
  create: () => ({
    phase: "lobby",
    mode: "cooperative",
    kitchenId: "groupbananza",
    players: {},
    order: [],
    seats: [],
    highScorePlayers: null,
    previousHighScore: null,
    items: [],
    itemSequence: 0,
    recipeSequence: 0,
    submissionSequence: 0,
    submissions: [],
    dispensers: [],
    plateReturnIndex: 0,
    recipes: [],
    elapsed: 0,
    elapsedTicks: 0,
    countdownEndsAt: 0,
    difficulty: 1,
    lives: { 1: 3, 2: 3 },
    scores: { 1: 0, 2: 0 },
    completed: { 1: 0, 2: 0 },
    failed: { 1: 0, 2: 0 },
    expired: { 1: 0, 2: 0 },
    fiveMinuteRecipeAdded: false,
    winner: null,
    impastaWinner: null,
    impastaDurationSeconds: IMPASTA_DEFAULT_DURATION_SECONDS,
    impastaEndsAt: 0,
    impastaResultRemainingSeconds: null,
    trayMeals: [],
    trayMealSequence: 0,
    recorded: false,
    rngSeed: 1,
    log: []
  }),
  migrate(state) {
    state.highScorePlayers ??= null;
    state.previousHighScore ??= null;
    state.recipeSequence ??= 0;
    state.dispensers ??= [];
    state.items ??= [];
    state.itemSequence ??= 0;
    state.submissionSequence ??= 0;
    state.submissions ??= [];
    state.recipes ??= [];
    state.impastaWinner ??= null;
    state.impastaDurationSeconds ??= IMPASTA_DEFAULT_DURATION_SECONDS;
    state.impastaEndsAt ??= 0;
    state.impastaResultRemainingSeconds ??= null;
    state.trayMeals ??= [];
    state.trayMealSequence ??= 0;
    if (state.mode === "impasta") {
      if (!IMPASTA_KITCHENS[state.kitchenId]) state.kitchenId = DEFAULT_IMPASTA_KITCHEN_ID;
      const slots = state.recipes.length > MAX_IMPASTA_RECIPES
        ? LEGACY_IMPASTA_TRAY_SLOTS : impastaTraySlots(state.kitchenId);
      state.trayMeals = state.trayMeals.map((meal, index) => ({
        ...meal,
        x: typeof meal.x === "number" ? meal.x : slots[index % slots.length].x,
        y: typeof meal.y === "number" ? meal.y : slots[index % slots.length].y
      }));
      completeImpastaMeals(state);
    }
    state.lives ??= { 1: 3, 2: 3 };
    state.elapsedTicks ??= 0;
    state.countdownEndsAt ??= 0;
    state.plateReturnIndex ??= 0;
    for (const dispenser of state.dispensers) {
      dispenser.pendingReturns ??= 0;
      dispenser.returnTicks ??= 0;
    }
    for (const player of Object.values(state.players as Record<string, CookPlayer>)) {
      player.movement ??= { up: false, down: false, left: false, right: false };
      player.slip ??= null;
      player.slipCheckedItems ??= [];
      player.impastaRole ??= null;
      player.banned ??= false;
      player.bannedBy ??= null;
      player.banUsed ??= false;
      player.banMenuOpen ??= false;
      if (player.banned) player.banMenuOpen = false;
      // Older rounds spent the ban when opening the selection.
      if (state.mode === "impasta" && state.phase === "playing" && player.banMenuOpen && !player.banned) {
        player.banUsed = false;
      }
    }
  },
  stableFields: ["grid"],
  async prepare(state, actor, message, env) {
    if (message.type !== "start" || state.phase !== "lobby" || !actor.isHost) return;
    state.previousHighScore = null;
    if (state.mode !== "cooperative") return;
    try {
      const row = await env.DB.prepare(`SELECT "score" FROM "cookaloorHighScores" WHERE "kitchenId" = ?1`)
        .bind(state.kitchenId).first<{ score: number }>();
      state.previousHighScore = row?.score ?? 0;
    } catch (error) {
      // Only the "new high score" message depends on this, so the round can still start.
      console.error("Could not load the Cookaloor high score.", error);
    }
  },
  connect(state, userId) {
    const player = state.players[userId];
    if (!player || player.connected) return false;
    player.connected = true;
    return true;
  },
  disconnect() {
    return false;
  },
  kick(state, userId) {
    const player = state.players[userId];
    if (!player) return false;
    stopManualProcessing(state, userId);
    if (state.phase === "playing" && (player.hands.ingredients.length || player.hands.tool)) {
      const drop = closestDropTile(state, player) ?? { x: Math.floor(player.x + 0.5), y: Math.floor(player.y + 0.5) };
      addGroundItem(state, drop.x, drop.y, player.hands);
    }
    delete state.players[userId];
    state.seats = state.seats.filter(id => id !== userId);
    state.order = state.order.filter(id => id !== userId);
    return true;
  },
  openSpots(state, userId) {
    if (state.phase !== "lobby" || state.players[userId] || state.seats.length >= MAX_PLAYERS) return [];
    return [{ type: "seat" }];
  },
  botMove(state, botId) {
    const player = state.players[botId];
    if (!player || state.phase !== "playing" || startCountdownSeconds(state) > 0) return null;
    // Autopilot never bans; an admin controlling the bot still can.
    const atBanButton = state.mode === "impasta" && facesBanButton(state, player);
    if (!player.banned && !atBanButton && Math.random() < 0.5) return { type: "act", direction: player.direction };
    const directions: Direction[] = ["up", "down", "left", "right"];
    return { type: "move", direction: directions[Math.floor(Math.random() * directions.length)] };
  },
  participants: state => new Set(state.seats),
  tickMs(state) {
    if (state.phase !== "playing") return null;
    if (state.countdownEndsAt > 0) {
      const remaining = state.countdownEndsAt - Date.now();
      return remaining <= 0 ? 0 : (remaining % START_COUNTDOWN_STEP_MS || START_COUNTDOWN_STEP_MS);
    }
    return Math.round(1000 / MOVEMENT_UPDATES_PER_SECOND);
  },
  tick(state, connected) {
    if (state.phase !== "playing") return "ignore";
    if (state.countdownEndsAt > 0) {
      if (startCountdownSeconds(state) === 0) state.countdownEndsAt = 0;
      return "save";
    }
    if (resolveImpastaDeadlines(state)) return "save";
    state.elapsedTicks++;
    state.submissions = state.submissions.filter(submission => submission.expiresAt > Date.now());
    if (connected && state.elapsedTicks % CONNECTION_CHECK_TICKS === 0) stopDisconnectedPlayers(state, connected);
    movePlayers(state);
    updateProcessing(state);
    updatePlateReturns(state);
    if (state.elapsedTicks % MOVEMENT_UPDATES_PER_SECOND !== 0) return "volatile";
    state.elapsed++;
    if (state.mode !== "impasta") state.difficulty = Math.min(6, 1 + Math.floor(state.elapsed / 240));
    if (state.mode === "versus" && state.elapsed === 300 && !state.fiveMinuteRecipeAdded) {
      state.fiveMinuteRecipeAdded = true;
      replaceOnTeam(state, 1);
      replaceOnTeam(state, 2);
    }
    if (state.mode !== "impasta") {
      for (const recipe of [...state.recipes]) {
        recipe.timer--;
        if (recipe.timer <= 0) expireRecipe(state, recipe);
      }
    }
    checkWin(state);
    return state.phase !== "playing" || state.elapsed % SAVE_INTERVAL_SECONDS === 0 ? "save" : "volatile";
  },
  takeResult(state) {
    if (state.phase !== "results" || state.recorded) return null;
    state.recorded = true;
    if (state.mode === "impasta") {
      return {
        players: state.seats
          .filter(id => !id.startsWith("bot-"))
          .map(id => {
            const player = state.players[id];
            return {
              userId: id,
              role: player.impastaRole === "imposter" ? "imposter" : "chef",
              won: player.impastaRole === state.impastaWinner,
            };
          })
      };
    }
    return {
      ...(state.mode === "cooperative" && state.highScorePlayers?.length &&
        state.highScorePlayers.every(player => !player.id.startsWith("bot-"))
        ? { cookaloorHighScore: { kitchenId: state.kitchenId, score: state.scores[1], players: state.highScorePlayers } }
        : {}),
      players: state.seats
        .filter(id => !id.startsWith("bot-"))
        .map(id => {
          const player = state.players[id];
          const team = state.mode === "cooperative" ? 1 : player.team;
          const won = state.mode === "cooperative" ? state.winner === null && state.lives[1] > 0 : state.winner === team;
          return {
            userId: id,
            role: state.mode === "cooperative" ? "cook" : team === 1 ? "red" : "blue",
            won,
            score: state.mode === "cooperative" ? state.scores[1] : state.scores[team],
            extra: state.mode === "cooperative" ? state.completed[1] : state.completed[team]
          };
        })
    };
  },
  snapshot(state, viewerId, connected) {
    const selected = kitchen(state);
    const now = Date.now();
    return {
      phase: state.phase,
      mode: state.mode,
      maxPlayers: MAX_PLAYERS,
      kitchenId: state.kitchenId,
      kitchenName: selected.name,
      kitchens: playableKitchens(state.mode),
      grid: selected.grid,
      width: selected.grid[0]?.length ?? 25,
      height: selected.grid.length,
      players: Object.values(state.players).map(player => ({
        id: player.id,
        username: player.username,
        team: player.team,
        banned: player.banned,
        bannedBy: state.mode === "impasta" && state.phase === "results" ? player.bannedBy : null,
        isImposter: state.mode === "impasta" &&
          (viewerId === player.id || player.banned || state.phase === "results")
          ? player.impastaRole === "imposter"
          : null,
        x: player.x,
        y: player.y,
        direction: player.direction,
        slipTicks: player.slip?.ticks ?? 0,
        hands: { ...player.hands, progressMax: processingDuration(player.hands.progressType) },
        connected: connected.has(player.id)
      })),
      seats: state.seats,
      order: state.order,
      items: state.items.map(item => ({
        ...item,
        progressMax: processingDuration(item.progressType, getTile(state, item.x, item.y)),
        processingActive: processingActive(state, item)
      })),
      submissions: state.submissions
        .filter(submission => submission.expiresAt > now)
        .map(({ expiresAt, ...submission }) => ({ ...submission, remainingMs: expiresAt - now })),
      dispensers: state.dispensers,
      recipes: state.mode === "impasta"
        ? state.recipes.map(({ ownerId: _ownerId, ...recipe }) => recipe)
        : state.recipes,
      trayMeals: state.trayMeals.map(({ id, x, y, ingredients, tool, completedRecipeId }) =>
        ({ id, x, y, ingredients, tool, completed: !!completedRecipeId, completedRecipeId: completedRecipeId ?? null })),
      impastaDurationSeconds: state.impastaDurationSeconds,
      impastaResultRemainingSeconds: state.impastaResultRemainingSeconds,
      impastaRemainingSeconds: state.mode !== "impasta" || state.phase === "results"
        ? 0
        : state.countdownEndsAt > now
          ? state.impastaDurationSeconds
          : Math.max(0, Math.ceil((state.impastaEndsAt - now) / 1000)),
      yourRole: state.mode === "impasta" ? state.players[viewerId]?.impastaRole ?? null : null,
      canBan: state.mode === "impasta" &&
        state.phase === "playing" &&
        state.players[viewerId]?.impastaRole === "regular" &&
        !state.players[viewerId]?.banned &&
        !state.players[viewerId]?.banUsed,
      yourBanMenuOpen: state.players[viewerId]?.banMenuOpen ?? false,
      yourBanUsed: state.players[viewerId]?.banUsed ?? false,
      impastaWinner: state.impastaWinner,
      elapsed: state.elapsed,
      countdownSeconds: startCountdownSeconds(state),
      difficulty: state.difficulty,
      lives: state.lives,
      scores: state.scores,
      completed: state.completed,
      failed: state.failed,
      expired: state.expired,
      newHighScore: state.phase === "results" && state.mode === "cooperative" && state.previousHighScore !== null &&
        !!state.highScorePlayers?.length && state.highScorePlayers.every(player => !player.id.startsWith("bot-")) &&
        state.scores[1] > state.previousHighScore,
      winner: state.winner,
      you: state.players[viewerId]?.id ?? null
    };
  },
  handle(state, actor, message) {
    if (typeof message.type !== "string") return "ignore";
    const type = message.type;
    if (resolveImpastaDeadlines(state)) return "save";
    if (type === "seat") {
      if (state.phase !== "lobby" || state.players[actor.userId]) return "ignore";
      if (state.seats.length >= MAX_PLAYERS) return { error: "The player slots are full." };
      const team = state.mode === "versus"
        ? (message.team === 1 || message.team === 2 ? message.team : smallestTeam(state))
        : 1;
      const player = createPlayer(actor.userId, actor.username, state, team);
      state.players[actor.userId] = player;
      state.seats.push(actor.userId);
      state.order.push(actor.userId);
      return "save";
    }
    if (type === "setTeam") {
      if (state.phase !== "lobby" || state.mode !== "versus") return "ignore";
      // The host can also move other chefs.
      const playerId = typeof message.userId === "string" ? message.userId : actor.userId;
      if (playerId !== actor.userId && !actor.isHost) return "ignore";
      const player = Object.hasOwn(state.players, playerId) ? state.players[playerId] : undefined;
      if (!player) return "ignore";
      player.team = message.team === 2 ? 2 : 1;
      return "save";
    }
    if (type === "setMode") {
      if (state.phase !== "lobby" || !actor.isHost) return "ignore";
      if (message.mode !== "cooperative" && message.mode !== "versus" && message.mode !== "impasta") {
        return { error: "Choose cooperative, versus, or Impasta." };
      }
      if (state.mode === message.mode) return "ignore";
      state.mode = message.mode;
      state.order.forEach((id, index) => {
        state.players[id].team = state.mode === "versus" && index % 2 === 1 ? 2 : 1;
      });
      state.kitchenId = state.mode === "versus" ? "classico"
        : state.mode === "impasta" ? DEFAULT_IMPASTA_KITCHEN_ID
          : "groupbananza";
      return "save";
    }
    if (type === "setImpastaDuration") {
      if (state.phase !== "lobby" || state.mode !== "impasta" || !actor.isHost) return "ignore";
      const seconds = message.seconds;
      if (typeof seconds !== "number" || !Number.isInteger(seconds) || seconds < 60 || seconds > 30 * 60 || seconds % 60 !== 0) {
        return { error: "Choose a whole number of minutes from 1 to 30." };
      }
      state.impastaDurationSeconds = seconds;
      return "save";
    }
    if (type === "setKitchen") {
      if (state.phase !== "lobby" || !actor.isHost) return "ignore";
      const id = String(message.kitchenId);
      if (!playableKitchens(state.mode).some(candidate => candidate.id === id)) return { error: "That kitchen is not available in this mode." };
      state.kitchenId = id;
      return "save";
    }
    if (type === "start") {
      if (state.phase !== "lobby" || !actor.isHost) return "ignore";
      if (state.seats.length === 0) return { error: "At least one player is required." };
      if (state.mode === "impasta" && state.seats.length < MIN_IMPASTA_PLAYERS) return { error: `Impasta needs at least ${MIN_IMPASTA_PLAYERS} chefs.` };
      if (state.mode === "versus" && ([1, 2] as const).some(team => !Object.values(state.players).some(player => player.team === team))) {
        return { error: "Both teams need at least one chef." };
      }
      if (state.mode === "cooperative" && state.seats.length < kitchen(state).minPlayers) {
        return { error: `${kitchen(state).name} needs at least ${kitchen(state).minPlayers} chefs.` };
      }
      if (state.seats.length > MAX_PLAYERS) return { error: `The kitchen has room for at most ${MAX_PLAYERS} chefs.` };
      startGame(state);
      return "save";
    }
    if (type === "abort") {
      if ((!actor.isHost && !actor.isAdmin) || state.phase === "lobby") return "ignore";
      if (startCountdownSeconds(state) > START_COUNTDOWN_SECONDS - 1) return "ignore";
      state.phase = "lobby";
      state.elapsed = 0;
      state.elapsedTicks = 0;
      state.countdownEndsAt = 0;
      state.items = [];
      state.submissions = [];
      state.recipes = [];
      clearImpastaRound(state);
      state.scores = { 1: 0, 2: 0 };
      state.lives = { 1: 3, 2: 3 };
      return "save";
    }
    if (type === "exit") {
      if (!actor.isHost || state.phase !== "results") return "ignore";
      state.phase = "lobby";
      state.elapsed = 0;
      state.elapsedTicks = 0;
      state.countdownEndsAt = 0;
      state.items = [];
      state.submissions = [];
      state.recipes = [];
      clearImpastaRound(state);
      state.scores = { 1: 0, 2: 0 };
      state.lives = { 1: 3, 2: 3 };
      return "save";
    }
    if (type === "move") {
      if (state.phase !== "playing" || startCountdownSeconds(state) > 0) return "ignore";
      const player = state.players[actor.userId];
      if (!player) return "ignore";
      const direction = message.direction as Direction;
      const movement = message.movement as CookPlayer["movement"] | undefined;
      if (movement) {
        player.movement = {
          up: movement.up === true,
          down: movement.down === true,
          left: movement.left === true,
          right: movement.right === true
        };
      } else {
        if (!["up", "down", "left", "right"].includes(direction)) return "ignore";
        player.movement = {
          up: direction === "up",
          down: direction === "down",
          left: direction === "left",
          right: direction === "right"
        };
      }
      if (player.banMenuOpen && Object.values(player.movement).some(Boolean)) player.banMenuOpen = false;
      if (!player.slip) player.direction = movementDirection(player.movement) ?? player.direction;
      return "volatile";
    }
    if (type === "stop") {
      if (state.phase !== "playing") return "ignore";
      const player = state.players[actor.userId];
      if (!player) return "ignore";
      player.movement = { up: false, down: false, left: false, right: false };
      return "volatile";
    }
    if (type === "cancelBan") {
      if (state.phase !== "playing") return "ignore";
      const player = state.players[actor.userId];
      if (!player?.banMenuOpen) return "ignore";
      player.banMenuOpen = false;
      return "save";
    }
    if (type === "ban") {
      if (state.phase !== "playing" || state.mode !== "impasta") return "ignore";
      const player = state.players[actor.userId];
      const targetId = typeof message.targetId === "string" ? message.targetId : "";
      const target = state.players[targetId];
      if (!player || player.impastaRole !== "regular" || player.banned || player.banUsed || !player.banMenuOpen) return "ignore";
      if (!target || targetId === actor.userId || target.banned) return { error: "Choose another chef who is still in the kitchen." };
      if (!reachesBanButton(state, player)) {
        player.banMenuOpen = false;
        return { error: "Stand by the kitchen ban button before choosing a chef." };
      }
      if (target.hands.ingredients.length > 0 || target.hands.tool) {
        const drop = closestDropTile(state, target);
        if (!drop) return { error: "There is no empty floor or counter tile for that chef's items." };
        addGroundItem(state, drop.x, drop.y, target.hands);
      }
      stopManualProcessing(state, targetId);
      target.banned = true;
      target.bannedBy = player.username;
      target.banMenuOpen = false;
      target.hands = emptyHands();
      player.banUsed = true;
      player.banMenuOpen = false;
      return "save";
    }
    if (type === "act") {
      if (state.phase !== "playing" || startCountdownSeconds(state) > 0) return "ignore";
      const player = state.players[actor.userId];
      if (!player || player.banned) return "ignore";
      if (message.direction !== undefined && !["up", "down", "left", "right", "up-left", "up-right", "down-left", "down-right"].includes(String(message.direction))) return "ignore";
      const directionChanged = typeof message.direction === "string" && player.direction !== message.direction;
      if (typeof message.direction === "string") player.direction = message.direction as Direction;
      const target = targetCoords(player);
      const tile = getTile(state, target.x, target.y);
      const def = TILES[tile];
      if (state.mode === "impasta" && (message.banButton === true ? reachesBanButton(state, player) : facesBanButton(state, player))) {
        if (player.impastaRole !== "regular") return { error: "You cannot ban anyone." };
        if (player.banUsed) return { error: "You have already used your ban." };
        player.banMenuOpen = true;
        return "save";
      }
      const interrupted = stopManualProcessing(state, player.id);
      const idleOutcome = interrupted || directionChanged ? "save" : "ignore";
      if (state.mode === "impasta" && def?.action === "serve" &&
        state.trayMeals.some(meal => meal.x === target.x && meal.y === target.y && meal.completedRecipeId)) return idleOutcome;

      if (player.hands.ingredients.length > 0 || player.hands.tool) {
        if (!inBounds(state, target.x, target.y) || (def?.action === "dispenser" && def.isForTools)) return idleOutcome;
        if (state.mode === "impasta" && def?.action === "serve") {
          const ground = groundAt(state, target.x, target.y);
          let meal = state.trayMeals.find(entry => entry.x === target.x && entry.y === target.y);
          const existing = meal ?? ground;
          if (existing) {
            if (takeIngredientsOntoPlate(existing, player)) {
              if (ground && !meal) {
                delete ground.processingPlayerId;
                ground.progress = 0;
                ground.progressType = "";
              }
              return "save";
            }
            if (!player.hands.ingredients.length && existing.tool && player.hands.tool) return idleOutcome;
            player.hands = mergeStack(existing, player.hands).hands;
            if (ground && !meal) {
              meal = { id: ++state.trayMealSequence, ownerId: actor.userId, x: target.x, y: target.y,
                ingredients: ground.ingredients, tool: ground.tool };
              state.items = state.items.filter(item => item !== ground);
              state.trayMeals.push(meal);
            }
          } else {
            state.trayMeals.push({
              id: ++state.trayMealSequence,
              ownerId: actor.userId,
              x: target.x,
              y: target.y,
              ingredients: [...player.hands.ingredients],
              tool: player.hands.tool
            });
            player.hands = emptyHands();
          }
          completeImpastaMeals(state);
          if (impastaTrayMatchesOrders(state)) finishImpasta(state, "regular");
          return "save";
        }
        const held = {
          ...player.hands,
          ingredients: [...player.hands.ingredients],
        };
        if (def?.action === "delete") {
          const discarded = groundAt(state, target.x, target.y);
          if (discarded) state.items = state.items.filter(item => item !== discarded);
          player.hands = { ...emptyHands(), tool: held.tool === "plate" ? "dirty_plate" : held.tool };
          return "save";
        }
        const existing = closestItem(state, player) ?? groundAt(state, target.x, target.y);
        let stack: GroundItem;
        if (existing) {
          if (takeIngredientsOntoPlate(existing, player)) {
            delete existing.processingPlayerId;
            existing.progress = 0;
            existing.progressType = "";
            return "save";
          }
          delete existing.processingPlayerId;
          if (held.ingredients.length) {
            existing.progress = 0;
            existing.progressType = "";
          }
          const merged = mergeStack(existing, held);
          player.hands = merged.hands;
          if (merged.combined) {
            existing.progress = 0;
            existing.progressType = "";
          }
          stack = existing;
        } else {
          stack = addGroundItem(state, target.x, target.y, held);
          player.hands = emptyHands();
        }
        if (TILES[getTile(state, stack.x, stack.y)]?.action === "submit") submitStack(state, player, stack);
        else beginProcessing(state, stack, player);
        return "save";
      }

      if (state.mode === "impasta" && def?.action === "serve") {
        const trayIndex = state.trayMeals.findIndex(meal => meal.x === target.x && meal.y === target.y);
        if (trayIndex >= 0) {
          const [meal] = state.trayMeals.splice(trayIndex, 1);
          player.hands = {
            ingredients: [...meal.ingredients],
            tool: meal.tool,
            progress: 0,
            progressType: ""
          };
          return "save";
        }
      }

      const item = closestItem(state, player);
      if (item) {
        player.hands = {
          ingredients: [...item.ingredients],
          tool: item.tool,
          progress: item.progress,
          progressType: item.progressType
        };
        if (applyCombinations(player.hands)) {
          player.hands.progress = 0;
          player.hands.progressType = "";
        }
        state.items = state.items.filter(candidate => candidate.id !== item.id);
        return "save";
      }
      if (def?.action === "dispenser") {
        const dispenser = state.dispensers.find(entry => entry.x === target.x && entry.y === target.y);
        if (!dispenser || dispenser.charges === 0) return idleOutcome;
        const itemName = def.dispenserItem;
        if (ingredientNames.includes(itemName)) player.hands.ingredients = [itemName];
        else if (toolNames.includes(itemName)) player.hands.tool = itemName;
        if (dispenser.charges > 0) dispenser.charges--;
        return "save";
      }
      return idleOutcome;
    }
    return "ignore";
  }
};

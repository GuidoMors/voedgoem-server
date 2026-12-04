import type { GameModule } from "../types";
import { COOKALOOR_KITCHENS, COOKALOOR_INGREDIENTS, COOKALOOR_RECIPES, COOKALOOR_TILES, COOKALOOR_TOOLS } from "./data.generated";
import { applyCombinations, applyTransition } from "./transitions";

const INGREDIENTS = COOKALOOR_INGREDIENTS as Record<string, { name: string; img: string }>;
const TOOLS = COOKALOOR_TOOLS as Record<string, { name: string; img: string }>;
const TILES = COOKALOOR_TILES as Record<string, { name: string; img: string; charges: number; dispenserRate: number; isBlocking: boolean; action: string; dispenserItem: string; isForTools: boolean; progress: number; progressType: string }>;
const KITCHENS = COOKALOOR_KITCHENS as Record<string, { id: number; name: string; teamsize: number; grid: string[][]; starts: { x: number; y: number; team: number }[]; preplaced: { x: number; y: number; ingredients: string[]; tool: string; progress: number; progressType: string }[] }>;

type Mode = "cooperative" | "versus";
type Phase = "lobby" | "playing" | "results";
type Direction = "up" | "down" | "left" | "right" | "up-left" | "up-right" | "down-left" | "down-right";

interface CookPlayer {
  id: string;
  username: string;
  connected: boolean;
  team: 1 | 2;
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
}

interface CookaloorState {
  phase: Phase;
  mode: Mode;
  kitchenId: string;
  players: Record<string, CookPlayer>;
  order: string[];
  seats: string[];
  items: GroundItem[];
  itemSequence: number;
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
  recorded: boolean;
  rngSeed: number;
  log: { action: Record<string, unknown>; seq: number }[];
}

const MAX_PLAYERS = 8;
const MAX_USERS = 20;
const RECIPE_DURATION = 120;
const INFINITY_CHARGE = -1;
const MOVEMENT_UPDATES_PER_SECOND = 28;
const TILE_SIZE = 64;
const COLLISION_SIZE = 30 / TILE_SIZE;
const PICKUP_DISTANCE = 40 / TILE_SIZE;
const COUNTER_ITEM_LIFT = Math.floor(TILE_SIZE / 3) / TILE_SIZE;
const PLATE_RETURN_SECONDS = 10;
const START_COUNTDOWN_STEP_MS = 1500;
const START_COUNTDOWN_SECONDS = 3 * START_COUNTDOWN_STEP_MS / 1000;
const SUBMISSION_EFFECT_MS = 1700;
const SLIP_RADIUS = 1 / 6;
const SLIP_DURATION_TICKS = MOVEMENT_UPDATES_PER_SECOND;
const SLIP_SLIDE_TICKS = 7;
const SLIP_SLIDE_DISTANCE = 0.25;
const FLOOR_ITEM_CENTER_Y = 0.5 + 1 / 3 - 4 / TILE_SIZE;

const tileName = (tile: string) => TILES[tile]?.name ?? tile;
const floorTile = (tile: string) => ["floor1", "floorred", "floorblue", "flooryellow"].includes(tile);
const ingredientNames = Object.keys(INGREDIENTS);
const toolNames = Object.keys(TOOLS);

function random(state: CookaloorState, max: number) {
  state.rngSeed = (Math.imul(state.rngSeed || 1, 1664525) + 1013904223) >>> 0;
  return max <= 0 ? 0 : state.rngSeed % max;
}

function emptyHands() {
  return { ingredients: [] as string[], tool: null as string | null, progress: 0, progressType: "" };
}

function startCountdownSeconds(state: CookaloorState) {
  return Math.max(0, (state.countdownEndsAt - Date.now()) / 1000);
}

function kitchen(state: CookaloorState) {
  return KITCHENS[state.kitchenId] ?? KITCHENS["groupbananza"];
}

function playableKitchens(mode: Mode) {
  return Object.entries(KITCHENS)
    .filter(([, value]) => value.grid.some(row => row.includes(mode === "versus" ? "floorred" : "table1")))
    .map(([id, value]) => ({ id, name: value.name, teamsize: value.teamsize }));
}

function createRecipe(state: CookaloorState, team: 1 | 2): CookRecipe {
  const eligible = COOKALOOR_RECIPES.filter(recipe =>
    recipe.difficulty === state.difficulty
  );
  const pool = eligible.length ? eligible : COOKALOOR_RECIPES.filter(recipe => recipe.difficulty === 1);
  const def = pool[random(state, pool.length)];
  return {
    id: `r${state.rngSeed}-${state.recipes.length}-${team}`,
    name: def.name,
    ingredients: [...def.ingredients],
    points: def.points,
    difficulty: def.difficulty,
    team,
    timer: RECIPE_DURATION
  };
}

function createPlayer(id: string, username: string, state: CookaloorState, team: 1 | 2 = 1, spawnIndex?: number) {
  const selectedKitchen = kitchen(state);
  const starts = selectedKitchen.starts.filter(position => position.team === team);
  const fallback = selectedKitchen.starts.find(position => position.team === team) ?? selectedKitchen.starts[0];
  const teamIndex = spawnIndex ?? Object.values(state.players).filter(player => player.team === team).length;
  const position = starts[teamIndex % Math.max(1, starts.length)] ?? fallback ?? { x: 1, y: 1 };
  return {
    id,
    username,
    connected: true,
    team,
    x: position.x,
    y: position.y,
    direction: "down" as Direction,
    movement: { up: false, down: false, left: false, right: false },
    slip: null,
    slipCheckedItems: [] as string[],
    hands: emptyHands()
  };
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
    y: Math.floor(player.y + 0.5 + COLLISION_SIZE / 2 + vertical)
  };
}

function closestItem(state: CookaloorState, player: CookPlayer) {
  const left = player.direction.endsWith("left");
  const right = player.direction.endsWith("right");
  const up = player.direction.startsWith("up");
  const down = player.direction.startsWith("down");
  const playerX = player.x + 0.5;
  const playerY = player.y + 0.5 + COLLISION_SIZE;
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
  const groundY = y + 0.5;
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

function itemOverlapsSweep(x1: number, y1: number, x2: number, y2: number, item: GroundItem) {
  const left = Math.min(x1, x2) + 0.5 - COLLISION_SIZE / 2;
  const right = Math.max(x1, x2) + 0.5 + COLLISION_SIZE / 2;
  const top = Math.min(y1, y2) + 0.5;
  const bottom = Math.max(y1, y2) + 0.5 + COLLISION_SIZE;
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
      }
      if (player.x !== previousX || player.y !== previousY) stopManualProcessing(state, player.id);
      checkFloorItems(state, player, previousX, previousY, false);
      if (--player.slip.ticks === 0) player.slip = null;
      continue;
    }
    const movement = player.movement;
    if (!movement.up && !movement.down && !movement.left && !movement.right) continue;
    const horizontal = movement.left ? -1 : movement.right ? 1 : 0;
    const vertical = movement.up ? -1 : movement.down ? 1 : 0;
    let dx = horizontal * step;
    let dy = vertical * step;
    if (horizontal !== 0 && vertical !== 0) {
      dx *= 0.71;
      dy *= 0.71;
    }
    player.direction = movementDirection(movement) ?? player.direction;
    const previousX = player.x;
    const previousY = player.y;
    if (canOccupy(state, player, player.x + dx, player.y)) player.x += dx;
    if (canOccupy(state, player, player.x, player.y + dy)) player.y += dy;
    if (player.x !== previousX || player.y !== previousY) {
      stopManualProcessing(state, player.id);
      checkFloorItems(state, player, previousX, previousY, true);
    }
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

function replaceOnTeam(state: CookaloorState, team: 1 | 2) {
  state.recipes.push(createRecipe(state, team));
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
      const bonus = 1 + 0.5 * (match.timer / RECIPE_DURATION);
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
  if (state.mode === "cooperative" || !match) state.failed[team]++;
  state.items = state.items.filter(item => item !== stack);
  queueDirtyPlate(state);
}

function checkWin(state: CookaloorState) {
  if (state.mode === "cooperative") {
    if (state.lives[1] <= 0) {
      state.phase = "results";
      state.winner = null;
      state.recorded = false;
    }
  } else {
    if (state.lives[1] <= 0 || state.lives[2] <= 0) {
      state.winner = state.lives[1] <= 0 ? 2 : 1;
      state.phase = "results";
      state.recorded = false;
    }
  }
}

function startGame(state: CookaloorState) {
  state.phase = "playing";
  state.elapsed = 0;
  state.elapsedTicks = 0;
  state.countdownEndsAt = Date.now() + START_COUNTDOWN_SECONDS * 1000;
  state.difficulty = 1;
  state.scores = { 1: 0, 2: 0 };
  state.completed = { 1: 0, 2: 0 };
  state.failed = { 1: 0, 2: 0 };
  state.expired = { 1: 0, 2: 0 };
  state.lives = { 1: 3, 2: state.mode === "versus" ? 3 : 3 };
  state.fiveMinuteRecipeAdded = false;
  state.recipes = [];
  state.items = [];
  state.itemSequence = 0;
  state.submissions = [];
  state.plateReturnIndex = 0;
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
    if (def?.action === "dispenser") state.dispensers.push({ x, y, tile, charges: def.charges, pendingReturns: 0, returnTicks: 0 });
  }));
  state.order.forEach((id, index) => {
    const player = state.players[id];
    const team = state.mode === "cooperative" ? 1 : (player.team ?? (index % 2 === 0 ? 1 : 2));
    const teamIndex = state.order
      .slice(0, index)
      .filter(previousId => state.players[previousId].team === team).length;
    state.players[id] = createPlayer(id, player.username, state, team, teamIndex);
  });
  const startCount = state.mode === "cooperative" ? 3 : 2;
  for (let i = 0; i < startCount; i++) {
    if (state.mode === "cooperative") replaceOnTeam(state, 1);
    else {
      replaceOnTeam(state, 1);
      replaceOnTeam(state, 2);
    }
  }
}

export const cookaloor: GameModule<CookaloorState> = {
  info: { id: "cookaloor", name: "Cookaloor", description: "A cooperative and versus kitchen game.", maxPlayers: MAX_PLAYERS, maxUsers: MAX_USERS },
  perViewer: false,
  create: () => ({
    phase: "lobby",
    mode: "cooperative",
    kitchenId: "groupbananza",
    players: {},
    order: [],
    seats: [],
    items: [],
    itemSequence: 0,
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
    recorded: false,
    rngSeed: 1,
    log: []
  }),
  migrate(state) {
    state.dispensers ??= [];
    state.items ??= [];
    state.itemSequence ??= 0;
    state.submissionSequence ??= 0;
    state.submissions ??= [];
    state.recipes ??= [];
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
    if (!state.players[userId]) return false;
    stopManualProcessing(state, userId);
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
    if (Math.random() < 0.5) return { type: "act", direction: player.direction };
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
  tick(state) {
    if (state.phase !== "playing") return "ignore";
    if (state.countdownEndsAt > 0) {
      if (startCountdownSeconds(state) === 0) state.countdownEndsAt = 0;
      return "save";
    }
    state.elapsedTicks++;
    state.submissions = state.submissions.filter(submission => submission.expiresAt > Date.now());
    movePlayers(state);
    updateProcessing(state);
    updatePlateReturns(state);
    if (state.elapsedTicks % MOVEMENT_UPDATES_PER_SECOND !== 0) return "volatile";
    state.elapsed++;
    if (state.mode === "cooperative") state.difficulty = Math.min(6, 1 + Math.floor(state.elapsed / 240));
    if (state.mode === "versus" && state.elapsed === 300 && !state.fiveMinuteRecipeAdded) {
      state.fiveMinuteRecipeAdded = true;
      replaceOnTeam(state, 1);
      replaceOnTeam(state, 2);
    }
    for (const recipe of [...state.recipes]) {
      recipe.timer--;
      if (recipe.timer <= 0) expireRecipe(state, recipe);
    }
    checkWin(state);
    return state.phase !== "playing" ? "save" : "volatile";
  },
  takeResult(state) {
    if (state.phase !== "results" || state.recorded) return null;
    state.recorded = true;
    return {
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
      recipes: state.recipes,
      elapsed: state.elapsed,
      countdownSeconds: startCountdownSeconds(state),
      difficulty: state.difficulty,
      lives: state.lives,
      scores: state.scores,
      completed: state.completed,
      failed: state.failed,
      winner: state.winner,
      you: state.players[viewerId]?.id ?? null
    };
  },
  handle(state, actor, message) {
    if (typeof message.type !== "string") return "ignore";
    const type = message.type;
    if (type === "seat") {
      if (state.phase !== "lobby" || state.players[actor.userId]) return "ignore";
      if (state.seats.length >= MAX_PLAYERS) return { error: "The player slots are full." };
      const team = state.mode === "versus"
        ? (message.team === 2 ? 2 : 1)
        : 1;
      const player = createPlayer(actor.userId, actor.username, state, team);
      state.players[actor.userId] = player;
      state.seats.push(actor.userId);
      state.order.push(actor.userId);
      return "save";
    }
    if (type === "setTeam") {
      if (state.phase !== "lobby" || state.mode !== "versus") return "ignore";
      const player = state.players[actor.userId];
      if (!player) return "ignore";
      player.team = message.team === 2 ? 2 : 1;
      return "save";
    }
    if (type === "setMode") {
      if (state.phase !== "lobby" || !actor.isHost) return "ignore";
      if (message.mode !== "cooperative" && message.mode !== "versus") return { error: "Choose cooperative or versus." };
      state.mode = message.mode;
      for (const player of Object.values(state.players)) player.team = state.mode === "cooperative" ? 1 : player.team;
      state.kitchenId = state.mode === "cooperative" ? "groupbananza" : "classico";
      return "save";
    }
    if (type === "setKitchen") {
      if (state.phase !== "lobby" || !actor.isHost) return "ignore";
      const id = String(message.kitchenId);
      if (!KITCHENS[id]) return { error: "Unknown kitchen." };
      state.kitchenId = id;
      return "save";
    }
    if (type === "start") {
      if (state.phase !== "lobby" || !actor.isHost) return "ignore";
      if (state.seats.length === 0) return { error: "At least one player is required." };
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
      if (!player.slip) player.direction = movementDirection(player.movement) ?? player.direction;
      return "save";
    }
    if (type === "stop") {
      if (state.phase !== "playing") return "ignore";
      const player = state.players[actor.userId];
      if (!player) return "ignore";
      player.movement = { up: false, down: false, left: false, right: false };
      return "save";
    }
    if (type === "act") {
      if (state.phase !== "playing" || startCountdownSeconds(state) > 0) return "ignore";
      const player = state.players[actor.userId];
      if (!player) return "ignore";
      if (message.direction !== undefined && !["up", "down", "left", "right", "up-left", "up-right", "down-left", "down-right"].includes(String(message.direction))) return "ignore";
      const directionChanged = typeof message.direction === "string" && player.direction !== message.direction;
      if (typeof message.direction === "string") player.direction = message.direction as Direction;
      const target = targetCoords(player);
      const tile = getTile(state, target.x, target.y);
      const def = TILES[tile];
      const interrupted = stopManualProcessing(state, player.id);
      const idleOutcome = interrupted || directionChanged ? "save" : "ignore";

      if (player.hands.ingredients.length > 0 || player.hands.tool) {
        if (!inBounds(state, target.x, target.y) || (def?.action === "dispenser" && def.isForTools)) return idleOutcome;
        const held = {
          ...player.hands,
          ingredients: [...player.hands.ingredients],
        };
        if (def?.action === "delete") {
          const discarded = groundAt(state, target.x, target.y);
          if (discarded) state.items = state.items.filter(item => item !== discarded);
          player.hands = { ...emptyHands(), tool: held.tool };
          return "save";
        }
        const existing = closestItem(state, player) ?? groundAt(state, target.x, target.y);
        let stack: GroundItem;
        if (existing) {
          delete existing.processingPlayerId;
          if (held.ingredients.length) {
            existing.progress = 0;
            existing.progressType = "";
          }
          existing.ingredients.push(...held.ingredients);
          const keepTool = !!existing.tool && !!held.tool;
          if (!existing.tool) existing.tool = held.tool;
          player.hands = { ...emptyHands(), tool: keepTool ? held.tool : null };
          if (applyCombinations(existing)) {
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

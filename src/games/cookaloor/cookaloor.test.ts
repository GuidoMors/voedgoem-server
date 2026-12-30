import assert from "node:assert/strict";
import test from "node:test";
import { cookaloor } from "./index";
import { readFileSync } from "node:fs";
import { COOKALOOR_INGREDIENTS, COOKALOOR_TRANSITIONS } from "./data.generated";
import { COOKALOOR_RECIPES } from "./recipes";
import { buildKitchen, COOKALOOR_KITCHENS, createImpastaKitchen, IMPASTA_LAYOUTS } from "./kitchens";
import { IMPASTA_LAYOUT } from "./kitchen-layouts";
import { applyCombinations } from "./transitions";

const cook = { userId: "u1", username: "Ada", isHost: true };
const rival = { userId: "rival", username: "Rival", isHost: false };

// Takes the host's seat, and in versus also fills the other team so that the round can start.
function joinKitchen(state: ReturnType<typeof cookaloor.create>) {
  cookaloor.handle(state, cook, { type: "seat" });
  if (state.mode === "versus") cookaloor.handle(state, rival, { type: "seat" });
}

test("all Cookaloor modes select recipes from the editable recipe list", () => {
  const names = COOKALOOR_RECIPES.map(recipe => recipe.name);
  try {
    COOKALOOR_RECIPES.forEach(recipe => { recipe.name = `Editable: ${recipe.name}`; });
    for (const mode of ["cooperative", "versus"] as const) {
      const state = cookaloor.create();
      cookaloor.handle(state, cook, { type: "setMode", mode });
      joinKitchen(state);
      assert.equal(cookaloor.handle(state, cook, { type: "start" }), "save");
      assert.ok(state.recipes.length > 0);
      assert.ok(state.recipes.every(recipe => recipe.name.startsWith("Editable: ")));
    }
    const impasta = impastaGame(12);
    assert.equal(impasta.recipes.length, 6);
    assert.ok(impasta.recipes.every(recipe => recipe.name.startsWith("Editable: ")));
  } finally {
    COOKALOOR_RECIPES.forEach((recipe, index) => { recipe.name = names[index]; });
  }
});

test("editable kitchen codes preserve tiles, starting positions and preplaced items", () => {
  const kitchen = buildKitchen({
    id: 1, name: "Test", teamsize: 2,
    grid: [["XXX", "XpX", "fur", "111", "222"], ["   ", " 0 ", " a ", "cut", "platedispenser1"]]
  });
  assert.deepEqual(kitchen.grid, [
    ["table1", "table1", "furnace1", "floorred", "floorblue"],
    ["floor1", "floor1", "floor1", "cuttingboard1", "platedispenser1"]
  ]);
  assert.deepEqual(kitchen.starts.filter(({ team }) => team === 2)[0], { x: 2, y: 1, team: 2 });
  assert.deepEqual(kitchen.starts[0], { x: 1, y: 1, team: 1 });
  assert.deepEqual(kitchen.preplaced, [
    { x: 1, y: 0, ingredients: [], tool: "plate", progress: 0, progressType: "" },
    { x: 2, y: 0, ingredients: [], tool: "pan", progress: 0, progressType: "" }
  ]);
  assert.throws(() => buildKitchen({ id: 1, name: "Test", teamsize: 1, grid: [["oops"]] }), /Unknown kitchen tile/);
  assert.throws(() => buildKitchen({ id: 1, name: "Test", teamsize: 1, grid: [["constructor"]] }), /Unknown kitchen tile/);
});

test("BBB creates walkable black floor with normal floor item behavior", () => {
  const id = "test-black-floor";
  const map = buildKitchen({
    id: 99, name: "Black floor test", teamsize: 1,
    grid: [
      ["XXX", "XXX", "XXX", "XXX", "XXX"],
      ["XXX", "   ", "   ", "   ", "XXX"],
      ["XXX", " 0 ", "BBB", "   ", "XXX"],
      ["XXX", "   ", "   ", "   ", "XXX"],
      ["XXX", "XXX", "XXX", "XXX", "XXX"]
    ]
  });
  assert.equal(map.grid[2][2], "floorblack");
  assert.equal(buildKitchen({ id: 99, name: "Full ID", teamsize: 1, grid: [["floorblack"]] }).grid[0][0], "floorblack");
  COOKALOOR_KITCHENS[id] = map;
  try {
    const state = cookaloor.create();
    state.kitchenId = id;
    cookaloor.handle(state, cook, { type: "seat" });
    startPlaying(state);
    state.items = [];
    const player = state.players.u1;
    cookaloor.handle(state, cook, { type: "move", direction: "right" });
    tickFor(state, 8);
    assert.ok(player.x > 2, "the chef can move onto the black floor");
    cookaloor.handle(state, cook, { type: "stop" });

    state.items = [{ id: "spill", x: 2, y: 2, ingredients: ["tomato"], tool: null, progress: 0, progressType: "" }];
    player.x = 2 - 0.53;
    player.y = 2 + 1 / 3 - 4 / 64 - (30 / 64) / 2;
    state.rngSeed = 1;
    cookaloor.handle(state, cook, { type: "move", direction: "right" });
    cookaloor.tick(state);
    assert.equal(player.slip?.ticks, 56, "items on black floor can cause slips");

    player.slip = null;
    player.x = 2 - 1.25;
    player.y = 2;
    player.direction = "right";
    cookaloor.handle(state, cook, { type: "act" });
    assert.equal(state.items.length, 0, "black-floor items use the usual floor pickup range");
    assert.deepEqual(player.hands.ingredients, ["tomato"]);
  } finally {
    delete COOKALOOR_KITCHENS[id];
  }
});

test("editable Impasta tray markers activate in numeric order and start with plates", () => {
  const layout = { id: 1, name: "Test", teamsize: 1, grid: [["t02", "   ", "t01", "bnb", "XXX", "fur"]] };
  const kitchen = buildKitchen(layout, 1);
  assert.deepEqual(kitchen.grid, [["table1", "floor1", "servingtray", "banbutton", "table1", "furnace1"]]);
  assert.deepEqual(kitchen.starts, [{ x: 1, y: 0, team: 1 }]);
  assert.deepEqual(kitchen.preplaced, [
    { x: 5, y: 0, ingredients: [], tool: "pan", progress: 0, progressType: "" },
    { x: 2, y: 0, ingredients: [], tool: "plate", progress: 0, progressType: "" }
  ]);
  assert.throws(() => buildKitchen(layout, 3), /not have enough tray locations/);
  assert.throws(() => buildKitchen({ ...layout, grid: [["t01", "t01"]] }, 1), /duplicate tray/);
});

test("legacy Impasta meals migrate to the ordered tray locations", () => {
  const state = cookaloor.create();
  cookaloor.handle(state, cook, { type: "setMode", mode: "impasta" });
  state.trayMeals = [
    { id: 1, ownerId: "u1", x: 0, y: 0, ingredients: [], tool: "plate" },
    { id: 2, ownerId: "u2", x: 0, y: 0, ingredients: [], tool: "plate" }
  ];
  for (const meal of state.trayMeals) {
    Reflect.deleteProperty(meal, "x");
    Reflect.deleteProperty(meal, "y");
  }
  cookaloor.migrate!(state);
  const expected = ["t01", "t02"].map(marker => {
    const y = IMPASTA_LAYOUT.hellskitchen.grid.findIndex(row => row.includes(marker));
    assert.notEqual(y, -1, `${marker} must exist in the Impasta layout`);
    return { x: IMPASTA_LAYOUT.hellskitchen.grid[y].indexOf(marker), y };
  });
  assert.deepEqual(state.trayMeals.map(({ x, y }) => ({ x, y })), expected);
});

function choppingGame(ingredient = "tomato") {
  const state = cookaloor.create();
  cookaloor.handle(state, cook, { type: "seat" });
  startPlaying(state);
  const grid = cookaloor.snapshot(state, "u1", new Set(["u1"])).grid;
  const board = grid.flatMap((row, y) => row.map((tile, x) => ({ tile, x, y })))
    .find(({ tile, x, y }) => tile === "cuttingboard1" && grid[y + 1]?.[x] === "floor1");
  assert.ok(board, "the test kitchen needs a cutting board accessible from below");
  const player = state.players.u1;
  player.x = board.x;
  player.y = board.y + 0.8;
  player.direction = "up";
  player.hands.ingredients = [ingredient];
  return { state, player, board };
}

function tickFor(state: ReturnType<typeof cookaloor.create>, ticks: number) {
  for (let i = 0; i < ticks; i++) cookaloor.tick(state);
}

function startPlaying(state: ReturnType<typeof cookaloor.create>) {
  cookaloor.handle(state, cook, { type: "start" });
  state.countdownEndsAt = Date.now();
  cookaloor.tick(state);
}

function impastaGame(count = 3) {
  const state = cookaloor.create();
  cookaloor.handle(state, cook, { type: "setMode", mode: "impasta" });
  for (let index = 0; index < count; index++) {
    const id = `u${index + 1}`;
    cookaloor.handle(state, {
      userId: id,
      username: index === 0 ? cook.username : `Chef ${index + 1}`,
      isHost: index === 0
    }, { type: "seat" });
  }
  cookaloor.handle(state, cook, { type: "start" });
  state.countdownEndsAt = Date.now();
  cookaloor.tick(state);
  return state;
}

function faceImpastaTile(state: ReturnType<typeof cookaloor.create>, playerId: string, tile: string) {
  const grid = cookaloor.snapshot(state, playerId, new Set()).grid;
  const station = grid.flatMap((row, y) => row.map((name, x) => ({ name, x, y })))
    .find(point => point.name === tile);
  assert.ok(station, `the Impasta kitchen needs a ${tile} tile`);
  const approach = [
    { x: station.x, y: station.y + 1, direction: "up" },
    { x: station.x, y: station.y - 1, direction: "down" },
    { x: station.x + 1, y: station.y, direction: "left" },
    { x: station.x - 1, y: station.y, direction: "right" },
    { x: station.x - 1, y: station.y - 1, direction: "down-right" },
    { x: station.x + 1, y: station.y - 1, direction: "down-left" },
    { x: station.x - 1, y: station.y + 1, direction: "up-right" },
    { x: station.x + 1, y: station.y + 1, direction: "up-left" }
  ].find(point => grid[point.y]?.[point.x] === "floor1");
  assert.ok(approach, `${tile} must be accessible`);
  Object.assign(state.players[playerId], approach);
}

function impastaTrayPositions(state: ReturnType<typeof cookaloor.create>) {
  return cookaloor.snapshot(state, cook.userId, new Set()).grid.flatMap((row, y) =>
    row.flatMap((tile, x) => tile === "servingtray" ? [{ x, y }] : [])
  );
}

function faceTile(state: ReturnType<typeof cookaloor.create>, x: number, y: number) {
  const grid = cookaloor.snapshot(state, cook.userId, new Set([cook.userId])).grid;
  // Place the offset collision footprint on floor and within pickup range of the station.
  const approach = [
    { x, y: y + 0.8, direction: "up", floorX: x, floorY: y + 1 },
    { x, y: y - 1.2, direction: "down", floorX: x, floorY: y - 1 },
    { x: x + 1, y, direction: "left", floorX: x + 1, floorY: y },
    { x: x - 1, y, direction: "right", floorX: x - 1, floorY: y }
  ].find(point => grid[point.floorY]?.[point.floorX]?.startsWith("floor"));
  assert.ok(approach, "the station must be accessible");
  Object.assign(state.players.u1, { x: approach.x, y: approach.y, direction: approach.direction });
}

function stationGame(tile: string, ingredients: string[] = [], tool: string | null = null) {
  const { state, player } = choppingGame();
  state.items = [];
  const grid = cookaloor.snapshot(state, cook.userId, new Set([cook.userId])).grid;
  const station = grid.flatMap((row, y) => row.map((name, x) => ({ name, x, y }))).find(point =>
    point.name === tile && [[point.x - 1, point.y], [point.x + 1, point.y], [point.x, point.y - 1], [point.x, point.y + 1]]
      .some(([x, y]) => grid[y]?.[x]?.startsWith("floor"))
  );
  assert.ok(station);
  faceTile(state, station.x, station.y);
  player.hands = { ingredients, tool, progress: 0, progressType: "" };
  return { state, player, station };
}

test("Cookaloor starts cooperative with one team, three lives and three recipes", t => {
  t.mock.timers.enable({ apis: ["Date"], now: 1000 });
  const state = cookaloor.create();
  cookaloor.handle(state, { userId: "u1", username: "Ada", isHost: true }, { type: "seat" });
  assert.equal(cookaloor.handle(state, { userId: "u1", username: "Ada", isHost: true }, { type: "start" }), "save");
  assert.equal(state.phase, "playing");
  assert.equal(cookaloor.snapshot(state, cook.userId, new Set()).countdownSeconds, 4.5);
  assert.equal(state.mode, "cooperative");
  assert.equal(state.lives[1], 3);
  assert.equal(state.recipes.length, 3);
  assert.equal(state.recipes.every(recipe => recipe.team === 1), true);
});

test("Cookaloor versus starts two teams and two recipes per team", () => {
  const state = cookaloor.create();
  cookaloor.handle(state, { userId: "u1", username: "Red", isHost: true }, { type: "setMode", mode: "versus" });
  cookaloor.handle(state, { userId: "u1", username: "Red", isHost: true }, { type: "seat", team: 1 });
  cookaloor.handle(state, { userId: "u2", username: "Blue", isHost: false }, { type: "seat", team: 2 });
  cookaloor.handle(state, { userId: "u1", username: "Red", isHost: true }, { type: "start" });
  assert.equal(state.mode, "versus");
  assert.equal(state.recipes.filter(recipe => recipe.team === 1).length, 2);
  assert.equal(state.recipes.filter(recipe => recipe.team === 2).length, 2);
  assert.equal(state.lives[1], 3);
  assert.equal(state.lives[2], 3);
});

test("cooperative kitchen choices exclude every map with team gates", () => {
  const teamGateMaps = Object.entries(COOKALOOR_KITCHENS)
    .filter(([, kitchen]) => kitchen.grid.some(row => row.some(tile =>
      tile === "floorred" || tile === "floorblue" || tile === "flooryellow"
    )))
    .map(([id]) => id);
  assert.ok(teamGateMaps.length > 0);

  const state = cookaloor.create();
  const cooperative = cookaloor.snapshot(state, cook.userId, new Set()).kitchens.map(kitchen => kitchen.id);
  assert.ok(teamGateMaps.every(id => !cooperative.includes(id)));

  cookaloor.handle(state, cook, { type: "setMode", mode: "versus" });
  const versus = cookaloor.snapshot(state, cook.userId, new Set()).kitchens.map(kitchen => kitchen.id);
  assert.ok(teamGateMaps.every(id => versus.includes(id)));
});

test("Impasta shares six recipes, one at each difficulty, for every player count", () => {
  for (let players = 3; players <= 20; players++) {
    const state = impastaGame(players);
    const expectedImposters = players < 6 ? 1 : players < 9 ? 2 : players < 13 ? 3 : 4;
    assert.equal(Object.values(state.players).filter(player => player.impastaRole === "imposter").length, expectedImposters);
    assert.equal(state.recipes.length, 6);
    const difficulties = state.recipes.map(recipe => recipe.difficulty);
    assert.deepEqual([...difficulties].sort((a, b) => a - b), [1, 2, 3, 4, 5, 6]);
    for (const recipe of state.recipes) {
      assert.ok(COOKALOOR_RECIPES.some(definition =>
        definition.name === recipe.name && definition.difficulty === recipe.difficulty &&
        JSON.stringify(definition.ingredients) === JSON.stringify(recipe.ingredients)
      ), "recipes must actually contain the ingredients of a recipe at that difficulty");
    }
    for (const viewerId of state.order) {
      const snapshot = cookaloor.snapshot(state, viewerId, new Set(state.order));
      assert.deepEqual(snapshot.recipes, state.recipes);
      assert.equal(snapshot.players.find(player => player.id === viewerId)?.isImposter,
        state.players[viewerId].impastaRole === "imposter");
      assert.ok(snapshot.players.filter(player => player.id !== viewerId).every(player => player.isImposter === null));
    }
    const spectator = cookaloor.snapshot(state, "spectator", new Set(state.order));
    assert.deepEqual(spectator.recipes, state.recipes);
    assert.ok(spectator.players.every(player => player.isImposter === null));
  }
});

test("Impasta requires three chefs and supports up to twenty", () => {
  const state = cookaloor.create();
  cookaloor.handle(state, cook, { type: "setMode", mode: "impasta" });
  cookaloor.handle(state, cook, { type: "seat" });
  cookaloor.handle(state, { userId: "u2", username: "Chef 2", isHost: false }, { type: "seat" });
  assert.deepEqual(cookaloor.handle(state, cook, { type: "start" }), { error: "Impasta needs at least 3 chefs." });
  for (let index = 3; index <= 20; index++) {
    cookaloor.handle(state, { userId: `u${index}`, username: `Chef ${index}`, isHost: false }, { type: "seat" });
  }
  assert.equal(cookaloor.snapshot(state, cook.userId, new Set()).maxPlayers, 20);
  assert.deepEqual(cookaloor.handle(state, { userId: "u21", username: "Chef 21", isHost: false }, { type: "seat" }),
    { error: "The player slots are full." });
  assert.deepEqual(cookaloor.openSpots!(state, "u21"), []);
  state.seats.push("legacy-extra");
  assert.deepEqual(cookaloor.handle(state, cook, { type: "start" }), { error: "The kitchen has room for at most 20 chefs." });
});

test("Co-op and Versus seat twenty chefs, each on a free tile in their own part of the kitchen", () => {
  for (const mode of ["cooperative", "versus"]) {
    const lobby = cookaloor.create();
    if (mode === "versus") cookaloor.handle(lobby, cook, { type: "setMode", mode });
    for (let index = 1; index <= 20; index++) {
      const chef = { userId: `u${index}`, username: `Chef ${index}`, isHost: index === 1 };
      // The most uneven teams possible: one chef against nineteen.
      assert.equal(cookaloor.handle(lobby, chef, { type: "seat", team: index === 1 ? 1 : 2 }), "save");
    }
    assert.deepEqual(cookaloor.handle(lobby, { userId: "u21", username: "Chef 21", isHost: false }, { type: "seat" }),
      { error: "The player slots are full." });
    for (const { id } of cookaloor.snapshot(lobby, cook.userId, new Set()).kitchens) {
      const state = structuredClone(lobby);
      cookaloor.handle(state, cook, { type: "setKitchen", kitchenId: id });
      assert.equal(cookaloor.handle(state, cook, { type: "start" }), "save");
      const chefs = Object.values(state.players);
      const { grid } = cookaloor.snapshot(state, cook.userId, new Set());
      assert.equal(new Set(chefs.map(({ x, y }) => `${x},${y}`)).size, 20, `${mode} in ${id}`);
      assert.ok(chefs.every(({ x, y }) => grid[Math.ceil(y)][x] === "floor1"), `${mode} in ${id}`);
    }
  }
});

test("Impasta accepts only host-selected whole minutes from 1 to 30 and uses the selected duration", () => {
  const state = cookaloor.create();
  const other = { userId: "u2", username: "Chef 2", isHost: false };
  assert.equal(state.impastaDurationSeconds, 360);
  assert.equal(cookaloor.handle(state, cook, { type: "setImpastaDuration", seconds: 420 }), "ignore");
  cookaloor.handle(state, cook, { type: "setMode", mode: "impasta" });
  assert.equal(cookaloor.handle(state, other, { type: "setImpastaDuration", seconds: 420 }), "ignore");
  assert.equal(state.impastaDurationSeconds, 360);
  for (const seconds of [60, 240, 420, 1800]) {
    assert.equal(cookaloor.handle(state, cook, { type: "setImpastaDuration", seconds }), "save");
    assert.equal(cookaloor.snapshot(state, cook.userId, new Set()).impastaDurationSeconds, seconds);
  }
  for (const seconds of [0, 59, 90, 1801, 1860, NaN, Infinity, "420", null, undefined]) {
    assert.deepEqual(cookaloor.handle(state, cook, { type: "setImpastaDuration", seconds }),
      { error: "Choose a whole number of minutes from 1 to 30." });
    assert.equal(state.impastaDurationSeconds, 1800);
  }
  cookaloor.handle(state, cook, { type: "setImpastaDuration", seconds: 420 });
  cookaloor.handle(state, cook, { type: "seat" });
  cookaloor.handle(state, other, { type: "seat" });
  cookaloor.handle(state, { userId: "u3", username: "Chef 3", isHost: false }, { type: "seat" });
  assert.equal(cookaloor.handle(state, cook, { type: "start" }), "save");
  assert.equal(state.impastaEndsAt - state.countdownEndsAt, 420 * 1000);
  assert.equal(cookaloor.handle(state, cook, { type: "setImpastaDuration", seconds: 60 }), "ignore");
  assert.equal(state.impastaDurationSeconds, 420);
});

test("Impasta uses its Small Kitchen map with exactly one clean-plated tray per order", () => {
  for (const playerCount of [3, 7, 8, 12]) {
    const state = impastaGame(playerCount);
    const snapshot = cookaloor.snapshot(state, cook.userId, new Set());
    const trayPositions = impastaTrayPositions(state);
    assert.equal(snapshot.kitchenId, "impasta-small-kitchen");
    assert.equal(snapshot.kitchenName, IMPASTA_LAYOUT.hellskitchen.name);
    assert.equal(snapshot.kitchens.length, 2);
    assert.equal(snapshot.kitchens[0].id, "impasta-small-kitchen");
    assert.equal(trayPositions.length, 6);
    assert.equal(snapshot.items.filter(item => item.tool === "plate" &&
      snapshot.grid[item.y]?.[item.x] === "servingtray").length, 6);
    for (const { x, y } of trayPositions) {
      const plate = snapshot.items.find(item => item.x === x && item.y === y);
      assert.deepEqual(plate?.ingredients, []);
      assert.equal(plate?.tool, "plate");
      assert.ok([
        [x - 1, y - 1], [x, y - 1], [x + 1, y - 1],
        [x - 1, y], [x + 1, y],
        [x - 1, y + 1], [x, y + 1], [x + 1, y + 1]
      ].some(([approachX, approachY]) => snapshot.grid[approachY]?.[approachX] === "floor1"),
      "every tray has an accessible approach");
    }
    assert.ok(!snapshot.grid.flat().some(tile =>
      ["submitcounter1", "floorred", "floorblue", "flooryellow", "platedispenser1"].includes(tile)
    ));
    const banButtons = snapshot.grid.flatMap((row, y) => row.flatMap((tile, x) => tile === "banbutton" ? [{ x, y }] : []));
    const expectedBanButtons = IMPASTA_LAYOUT.hellskitchen.grid.flatMap((row, y) => row.flatMap((tile, x) => tile === "bnb" ? [{ x, y }] : []));
    assert.equal(banButtons.length, 1);
    assert.deepEqual(banButtons, expectedBanButtons);
  }

  const regular = cookaloor.snapshot(cookaloor.create(), cook.userId, new Set());
  assert.ok(!regular.kitchens.some(kitchen => kitchen.id === "impasta-small-kitchen"));
});

test("the host can select either Impasta kitchen and chefs start on its numbered positions", () => {
  for (const [id, layout] of [
    ["impasta-small-kitchen", IMPASTA_LAYOUT.hellskitchen],
    ["impasta-cubicles", IMPASTA_LAYOUT.cubicles]
  ] as const) {
    const state = cookaloor.create();
    assert.equal(cookaloor.handle(state, cook, { type: "setMode", mode: "impasta" }), "save");
    const lobby = cookaloor.snapshot(state, cook.userId, new Set());
    assert.deepEqual(lobby.kitchens.map(kitchen => kitchen.id), ["impasta-small-kitchen", "impasta-cubicles"]);
    assert.equal(lobby.kitchenId, "impasta-small-kitchen");
    assert.equal(cookaloor.handle(state, { userId: "u2", username: "Chef", isHost: false }, { type: "setKitchen", kitchenId: id }), "ignore");
    assert.deepEqual(cookaloor.handle(state, cook, { type: "setKitchen", kitchenId: "unknown" }),
      { error: "That kitchen is not available in this mode." });
    assert.equal(cookaloor.handle(state, cook, { type: "setKitchen", kitchenId: id }), "save");
    for (let index = 0; index < 20; index++) {
      cookaloor.handle(state, { userId: `u${index + 1}`, username: `Chef ${index + 1}`, isHost: index === 0 }, { type: "seat" });
    }
    assert.equal(cookaloor.handle(state, cook, { type: "start" }), "save");
    const snapshot = cookaloor.snapshot(state, cook.userId, new Set());
    assert.equal(snapshot.kitchenId, id);
    assert.equal(snapshot.kitchenName, layout.name);
    assert.equal(snapshot.width, layout.grid[0].length);
    assert.equal(snapshot.height, layout.grid.length);
    if (id === "impasta-cubicles") assert.ok(!snapshot.grid.flat().includes("trash"));
    assert.equal(cookaloor.handle(state, cook, { type: "setKitchen", kitchenId: "impasta-cubicles" }), "ignore");
    assert.equal(cookaloor.handle(state, cook, { type: "setMode", mode: "cooperative" }), "ignore");
    assert.equal(state.kitchenId, id);
    assert.ok(layout.grid.every(row => row.length === snapshot.width));
    const starts = layout.grid.flatMap((row, y) => row.flatMap((cell, x) =>
      /^ [0-9a-i] $/.test(cell) ? [{ x, y, order: parseInt(cell.trim(), 36) }] : []
    )).sort((a, b) => a.order - b.order);
    assert.ok(starts.length >= 12);
    const places = state.order.map(playerId => ({ x: state.players[playerId].x, y: Math.ceil(state.players[playerId].y) }));
    assert.deepEqual(places.slice(0, starts.length), starts.map(({ x, y }) => ({ x, y })));
    assert.equal(new Set(places.map(({ x, y }) => `${x},${y}`)).size, 20, "every chef starts on a tile of their own");
    const trays = impastaTrayPositions(state);
    assert.equal(trays.length, state.recipes.length);
    assert.equal(trays.length, 6);
    assert.ok(trays.every(({ x, y }) => state.items.some(item =>
      item.x === x && item.y === y && item.tool === "plate" && item.ingredients.length === 0)));

    const reachable = new Set<string>();
    const queue = [{ x: starts[0].x, y: starts[0].y }];
    for (let index = 0; index < queue.length; index++) {
      const { x, y } = queue[index];
      const key = `${x},${y}`;
      if (reachable.has(key)) continue;
      reachable.add(key);
      for (const [dx, dy] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) {
        if (["floor1", "floorblack"].includes(snapshot.grid[y + dy]?.[x + dx])) queue.push({ x: x + dx, y: y + dy });
      }
    }
    assert.ok(starts.every(({ x, y }) => reachable.has(`${x},${y}`)));
    const requiredStations = ["banbutton", "cuttingboard1", "furnace1", "sink_bottom_1",
      "sausagedispenser", "meatdispenser", "tomatodispenser", "cheesedispenser",
      "bundispenser", "potatodispenser", "cabbagedispenser", "cucumberdispenser"];
    for (const tile of requiredStations) assert.ok(snapshot.grid.some(row => row.includes(tile)), `${id} needs ${tile}`);
    for (const { x, y } of [...trays, ...snapshot.grid.flatMap((row, y) =>
      row.flatMap((tile, x) => requiredStations.includes(tile) ? [{ x, y }] : []))]) {
      assert.ok([[0, 1], [1, 0], [0, -1], [-1, 0]].some(([dx, dy]) => reachable.has(`${x + dx},${y + dy}`)));
    }
    state.countdownEndsAt = Date.now();
    cookaloor.tick(state);
    for (const { x, y } of trays) {
      faceTile(state, x, y);
      const direction = state.players.u1.direction;
      cookaloor.handle(state, cook, { type: "act", direction });
      assert.equal(state.players.u1.hands.tool, "plate");
      assert.ok(!state.items.some(item => item.x === x && item.y === y), `${id} tray ${x},${y} should be picked up`);
      cookaloor.handle(state, cook, { type: "act", direction });
      assert.equal(state.players.u1.hands.tool, null);
      assert.ok(state.trayMeals.some(meal => meal.x === x && meal.y === y && meal.tool === "plate"));
    }
    const reloaded = structuredClone(state);
    cookaloor.migrate!(reloaded);
    assert.equal(cookaloor.snapshot(reloaded, cook.userId, new Set()).kitchenId, id);
    reloaded.trayMeals = [{ id: 1, ownerId: "u1", x: 0, y: 0, ingredients: [], tool: "plate" }];
    Reflect.deleteProperty(reloaded.trayMeals[0], "x");
    Reflect.deleteProperty(reloaded.trayMeals[0], "y");
    cookaloor.migrate!(reloaded);
    const trayRow = layout.grid.findIndex(row => row.includes("t01"));
    assert.deepEqual({ x: reloaded.trayMeals[0].x, y: reloaded.trayMeals[0].y },
      { x: layout.grid[trayRow].indexOf("t01"), y: trayRow });
  }
});

test("an existing Impasta round retains its larger tray layout and exposes its recipes without old ownership", () => {
  const state = impastaGame(12);
  state.recipes = Array.from({ length: 13 }, (_, index) => ({
    ...state.recipes[index % state.recipes.length],
    id: `old-${index}`,
    ownerId: `u${index + 1}`
  }));
  const snapshot = cookaloor.snapshot(state, "spectator", new Set());
  assert.equal(snapshot.grid.flat().filter(tile => tile === "servingtray").length, 13);
  assert.equal(snapshot.grid[5][8], "servingtray");
  assert.equal(snapshot.recipes.length, 13);
  assert.ok(snapshot.recipes.every(recipe => !("ownerId" in recipe)));
  state.trayMeals = Array.from({ length: 8 }, (_, index) => ({
    id: index, ownerId: "u1", x: 0, y: 0, ingredients: [], tool: "plate"
  }));
  for (const meal of state.trayMeals) {
    Reflect.deleteProperty(meal, "x");
    Reflect.deleteProperty(meal, "y");
  }
  cookaloor.migrate!(state);
  assert.deepEqual({ x: state.trayMeals[7].x, y: state.trayMeals[7].y }, { x: 8, y: 5 });
});

test("Impasta chefs can take the clean plate from an individual serving tray", () => {
  const state = impastaGame();
  const playerId = state.order[0];
  const player = state.players[playerId];
  const [tray] = impastaTrayPositions(state);
  player.x = tray.x - 0.5;
  player.y = tray.y - 1;
  player.direction = "down-right";
  cookaloor.handle(state, { userId: playerId, username: player.username, isHost: false }, {
    type: "act", direction: player.direction
  });
  assert.deepEqual(player.hands.ingredients, []);
  assert.equal(player.hands.tool, "plate");
  assert.ok(!state.items.some(item => item.x === tray.x && item.y === tray.y));
});

test("Impasta trays accept and return incorrect meals even with an obsolete bell pending", () => {
  const state = impastaGame();
  const playerId = state.order.find(id => state.players[id].impastaRole === "regular")!;
  const player = state.players[playerId];
  const ingredients = ["poop"];
  const [trayPosition] = impastaTrayPositions(state);
  state.items = [];
  faceImpastaTile(state, playerId, "servingtray");
  player.hands = { ingredients: [...ingredients], tool: "plate", progress: 0, progressType: "" };
  cookaloor.handle(state, { userId: playerId, username: player.username, isHost: playerId === cook.userId }, {
    type: "act", direction: player.direction
  });
  assert.equal(state.trayMeals.length, 1);
  assert.deepEqual(state.trayMeals[0].ingredients, ingredients);
  assert.equal(state.trayMeals[0].x, trayPosition.x);
  assert.equal(state.trayMeals[0].y, trayPosition.y);
  assert.equal(player.hands.tool, null);

  Object.assign(state, { bellEndsAt: Date.now() + 10_000, bellRungBy: playerId });
  faceImpastaTile(state, playerId, "servingtray");
  assert.equal(cookaloor.handle(state, { userId: playerId, username: player.username, isHost: false }, {
    type: "act", direction: player.direction
  }), "save");
  assert.equal(state.trayMeals.length, 0);
  assert.deepEqual(player.hands.ingredients, ingredients);
});

test("correct Impasta meals lock their tray for every chef and survive reload", () => {
  const state = impastaGame();
  const [playerId, otherId] = state.order;
  const player = state.players[playerId];
  state.recipes[0].ingredients = ["bun"];
  for (const recipe of state.recipes.slice(1)) recipe.ingredients = ["tomato", "cucumber"];
  state.items = [];
  faceImpastaTile(state, playerId, "servingtray");
  const actor = { userId: playerId, username: player.username, isHost: false };
  player.hands = { ingredients: ["bun"], tool: "plate", progress: 0, progressType: "" };
  assert.equal(cookaloor.handle(state, actor, { type: "act", direction: player.direction }), "save");
  assert.equal(state.phase, "playing");
  assert.equal(state.trayMeals[0].completedRecipeId, state.recipes[0].id);
  assert.equal(cookaloor.snapshot(state, otherId, new Set()).trayMeals[0].completed, true);
  assert.equal(cookaloor.snapshot(state, otherId, new Set()).trayMeals[0].completedRecipeId, state.recipes[0].id);

  const reloaded = structuredClone(state);
  cookaloor.migrate(reloaded);
  assert.equal(cookaloor.snapshot(reloaded, otherId, new Set()).trayMeals[0].completed, true);
  assert.equal(cookaloor.snapshot(reloaded, otherId, new Set()).trayMeals[0].completedRecipeId, state.recipes[0].id);
  for (const id of [playerId, otherId]) {
    faceImpastaTile(reloaded, id, "servingtray");
    const chef = reloaded.players[id];
    const chefActor = { userId: id, username: chef.username, isHost: false };
    const meal = structuredClone(reloaded.trayMeals[0]);
    chef.hands = { ingredients: [], tool: null, progress: 0, progressType: "" };
    assert.equal(cookaloor.handle(reloaded, chefActor, { type: "act", direction: chef.direction }), "ignore");
    assert.equal(chef.hands.tool, null);
    chef.hands = { ingredients: [], tool: "plate", progress: 0, progressType: "" };
    assert.equal(cookaloor.handle(reloaded, chefActor, { type: "act", direction: chef.direction }), "ignore");
    assert.deepEqual(chef.hands.ingredients, []);
    assert.equal(chef.hands.tool, "plate");
    chef.hands = { ingredients: ["cheese"], tool: "pan", progress: 0, progressType: "" };
    assert.equal(cookaloor.handle(reloaded, chefActor, { type: "act", direction: chef.direction }), "ignore");
    assert.deepEqual(chef.hands.ingredients, ["cheese"]);
    assert.equal(chef.hands.tool, "pan");
    assert.deepEqual(reloaded.trayMeals[0], meal);
  }
});

test("completing an order by stacking onto the starting plate locks the tray", () => {
  const state = impastaGame();
  const playerId = state.order[0];
  const player = state.players[playerId];
  state.recipes[0].ingredients = ["bun"];
  for (const recipe of state.recipes.slice(1)) recipe.ingredients = ["tomato", "cucumber"];
  faceImpastaTile(state, playerId, "servingtray");
  player.hands = { ingredients: ["bun"], tool: "pan", progress: 0, progressType: "" };
  assert.equal(cookaloor.handle(state, { userId: playerId, username: player.username, isHost: false }, {
    type: "act", direction: player.direction
  }), "save");
  assert.equal(state.trayMeals[0].completedRecipeId, state.recipes[0].id);
  assert.equal(state.trayMeals[0].tool, "plate");
  assert.equal(player.hands.tool, "pan");
});

test("legacy matching meals claim at most the available number of duplicate recipes", () => {
  const state = impastaGame();
  state.recipes[0].ingredients = ["bun"];
  state.recipes[1].ingredients = ["bun"];
  for (const recipe of state.recipes.slice(2)) recipe.ingredients = ["tomato"];
  state.trayMeals = impastaTrayPositions(state).slice(0, 3).map((tray, index) => ({
    id: index + 1, ownerId: state.order[0], ...tray, ingredients: ["bun"], tool: "plate"
  }));
  cookaloor.migrate(state);
  assert.deepEqual(state.trayMeals.map(meal => meal.completedRecipeId ?? null),
    [state.recipes[0].id, state.recipes[1].id, null]);
  assert.deepEqual(cookaloor.snapshot(state, state.order[0], new Set()).trayMeals.map(meal => meal.completed),
    [true, true, false]);
  for (const viewer of [state.order[0], state.order[1], "spectator"]) {
    assert.deepEqual(cookaloor.snapshot(state, viewer, new Set()).trayMeals.map(meal => meal.completedRecipeId),
      [state.recipes[0].id, state.recipes[1].id, null]);
  }
});

test("Impasta tray stacking transfers ingredients from a held tool onto the starting plate", () => {
  const state = impastaGame();
  const playerId = state.order[0];
  const player = state.players[playerId];
  for (const recipe of state.recipes) recipe.ingredients = ["bun", "bun", "bun"];
  const [tray] = impastaTrayPositions(state);
  faceImpastaTile(state, playerId, "servingtray");
  const actor = { userId: playerId, username: player.username, isHost: false };
  player.hands = { ingredients: ["cucumber"], tool: "pan", progress: 0, progressType: "" };
  assert.equal(cookaloor.handle(state, actor, { type: "act", direction: player.direction }), "save");
  assert.equal(state.items.some(item => item.x === tray.x && item.y === tray.y), false);
  assert.deepEqual(state.trayMeals.map(meal => ({ x: meal.x, y: meal.y, ingredients: meal.ingredients, tool: meal.tool })), [
    { ...tray, ingredients: ["cucumber"], tool: "plate" }
  ]);
  assert.deepEqual(player.hands.ingredients, []);
  assert.equal(player.hands.tool, "pan");

  assert.equal(cookaloor.handle(state, actor, { type: "act", direction: player.direction }), "ignore");
  assert.equal(player.hands.tool, "pan");
  player.hands.ingredients = ["tomato"];
  assert.equal(cookaloor.handle(state, actor, { type: "act", direction: player.direction }), "save");
  assert.deepEqual(state.trayMeals[0].ingredients, ["cucumber", "tomato"]);
  assert.equal(state.trayMeals[0].tool, "plate");
  assert.equal(player.hands.tool, "pan");

  player.hands = { ingredients: [], tool: null, progress: 0, progressType: "" };
  assert.equal(cookaloor.handle(state, actor, { type: "act", direction: player.direction }), "save");
  assert.deepEqual(player.hands.ingredients, ["cucumber", "tomato"]);
  assert.equal(player.hands.tool, "plate");
  assert.equal(state.trayMeals.length, 0);
});

test("completing the final Impasta tray by stacking on its starting plate wins immediately", () => {
  const state = impastaGame();
  const playerId = state.order[0];
  const player = state.players[playerId];
  const trays = impastaTrayPositions(state);
  state.recipes[0].ingredients = ["cucumber"];
  state.trayMeals = state.recipes.slice(1).map((recipe, index) => ({
    id: index + 1, ownerId: playerId, ...trays[index + 1], ingredients: [...recipe.ingredients], tool: "plate"
  }));
  state.trayMealSequence = state.trayMeals.length;
  faceImpastaTile(state, playerId, "servingtray");
  player.hands = { ingredients: ["cucumber"], tool: "pan", progress: 0, progressType: "" };
  assert.equal(cookaloor.handle(state, { userId: playerId, username: player.username, isHost: false }, {
    type: "act", direction: player.direction
  }), "save");
  assert.equal(state.phase, "results");
  assert.equal(state.impastaWinner, "regular");
  assert.equal(player.hands.tool, "pan");
});

test("a held plate can complete an unplated Impasta tray", () => {
  const state = impastaGame();
  const playerId = state.order[0];
  const player = state.players[playerId];
  const trays = impastaTrayPositions(state);
  state.items = [];
  state.recipes[0].ingredients = ["cucumber"];
  state.trayMeals = state.recipes.map((recipe, index) => ({
    id: index + 1, ownerId: playerId, ...trays[index], ingredients: [...recipe.ingredients],
    tool: index === 0 ? null : "plate"
  }));
  faceImpastaTile(state, playerId, "servingtray");
  player.hands = { ingredients: [], tool: "plate", progress: 0, progressType: "" };
  assert.equal(cookaloor.handle(state, { userId: playerId, username: player.username, isHost: false }, {
    type: "act", direction: player.direction
  }), "save");
  assert.equal(state.phase, "results");
  assert.equal(state.impastaWinner, "regular");
  assert.equal(state.trayMeals[0].tool, "plate");
  assert.equal(player.hands.tool, null);
});

test("placing the final correct Impasta meal immediately wins, including duplicate recipes", t => {
  t.mock.timers.enable({ apis: ["Date"], now: 1_000_000 });
  const state = impastaGame();
  state.impastaEndsAt = Date.now() + 125_250;
  const playerId = state.order[0];
  const player = state.players[playerId];
  state.recipes[1].ingredients = [...state.recipes[0].ingredients];
  const trays = impastaTrayPositions(state);
  state.items = [];
  state.trayMeals = state.recipes.slice(1).map((recipe, index) => ({
    id: index + 1,
    ownerId: playerId,
    ...trays[index + 1],
    ingredients: [...recipe.ingredients],
    tool: "plate"
  }));
  state.trayMealSequence = state.trayMeals.length;
  faceImpastaTile(state, playerId, "servingtray");
  player.hands = { ingredients: [...state.recipes[0].ingredients], tool: "plate", progress: 0, progressType: "" };
  assert.equal(cookaloor.handle(state, { userId: playerId, username: player.username, isHost: false }, {
    type: "act", direction: player.direction
  }), "save");
  assert.equal(state.phase, "results");
  assert.equal(state.impastaWinner, "regular");
  assert.equal(cookaloor.snapshot(state, "spectator", new Set()).recipes.length, 6);
  assert.equal(cookaloor.snapshot(state, "spectator", new Set()).impastaResultRemainingSeconds, 126);
  t.mock.timers.tick(10_000);
  const saved = structuredClone(state);
  cookaloor.migrate(saved);
  assert.equal(cookaloor.snapshot(saved, "spectator", new Set()).impastaResultRemainingSeconds, 126);
  assert.ok(cookaloor.snapshot(state, "spectator", new Set()).players.every(player => player.isImposter !== null));
  assert.equal(cookaloor.handle(state, cook, { type: "exit" }), "save");
  assert.equal(state.impastaResultRemainingSeconds, null);
  assert.equal(cookaloor.handle(state, cook, { type: "start" }), "save");
  assert.equal(state.impastaResultRemainingSeconds, null);
});

test("incomplete or incorrect Impasta trays remain playable", async t => {
  const invalidTray = (state: ReturnType<typeof cookaloor.create>, kind: string) => {
    const trayPositions = impastaTrayPositions(state);
    const meals = state.recipes.map((recipe, index) => ({
      id: index + 1,
      ownerId: state.order[0],
      ...trayPositions[index],
      ingredients: [...recipe.ingredients],
      tool: "plate" as string | null
    }));
    if (kind === "missing") return meals.slice(1);
    if (kind === "extra") return [...meals, { id: meals.length + 1, ownerId: "extra", x: -1, y: -1, ingredients: ["poop"], tool: "plate" }];
    if (kind === "incorrect") meals[0].ingredients[0] = "poop";
    if (kind === "unplated") meals[0].tool = null;
    return meals;
  };
  for (const kind of ["missing", "extra", "incorrect", "unplated"]) {
    await t.test(kind, () => {
      const state = impastaGame();
      state.trayMeals = invalidTray(state, kind);
      Object.assign(state, { bellEndsAt: Date.now() - 1, bellRungBy: state.order[0] });
      assert.equal(cookaloor.tick(state), "volatile");
      assert.equal(state.phase, "playing");
      assert.equal(state.impastaWinner, null);
    });
  }
});

test("a legacy completed Impasta tray wins on the next tick or action, with timeout taking precedence", () => {
  for (const result of ["tick", "action", "expired"] as const) {
    const state = impastaGame();
    const trays = impastaTrayPositions(state);
    state.trayMeals = state.recipes.map((recipe, index) => ({
      id: index + 1, ownerId: state.order[0], ...trays[index],
      ingredients: [...recipe.ingredients], tool: "plate"
    }));
    Object.assign(state, { bellEndsAt: Date.now() - 1, bellRungBy: state.order[0] });
    if (result === "expired") state.impastaEndsAt = Date.now() - 1;
    assert.equal(result === "tick" ? cookaloor.tick(state) : cookaloor.handle(state, cook, { type: "stop" }), "save");
    assert.equal(state.phase, "results");
    assert.equal(state.impastaWinner, result === "expired" ? "imposter" : "regular");
  }
});

test("a wrong final Impasta meal can be replaced to complete a duplicate recipe multiset", () => {
  const state = impastaGame();
  const playerId = state.order[0];
  const player = state.players[playerId];
  state.recipes[0].ingredients = ["bun"];
  state.recipes[1].ingredients = ["bun"];
  state.recipes[2].ingredients = ["tomato"];
  const trays = impastaTrayPositions(state);
  state.items = [];
  state.trayMeals = [
    { id: 1, ownerId: playerId, ...trays[1], ingredients: ["bun"], tool: "plate" },
    { id: 2, ownerId: playerId, ...trays[2], ingredients: ["tomato"], tool: "plate" },
    ...state.recipes.slice(3).map((recipe, index) => ({
      id: index + 3, ownerId: playerId, ...trays[index + 3], ingredients: [...recipe.ingredients], tool: "plate"
    }))
  ];
  state.trayMealSequence = state.trayMeals.length;
  faceImpastaTile(state, playerId, "servingtray");
  const actor = { userId: playerId, username: player.username, isHost: false };
  player.hands = { ingredients: ["tomato"], tool: "plate", progress: 0, progressType: "" };
  assert.equal(cookaloor.handle(state, actor, { type: "act" }), "save");
  assert.equal(state.phase, "playing");
  assert.equal(cookaloor.handle(state, actor, { type: "act" }), "save");
  assert.deepEqual(player.hands.ingredients, ["tomato"]);
  player.hands.ingredients = ["bun"];
  assert.equal(cookaloor.handle(state, actor, { type: "act" }), "save");
  assert.equal(state.phase, "results");
  assert.equal(state.impastaWinner, "regular");
});

test("a meal placed after the Impasta timer expires cannot win", () => {
  const state = impastaGame();
  const playerId = state.order[0];
  const player = state.players[playerId];
  const trays = impastaTrayPositions(state);
  state.items = [];
  state.trayMeals = state.recipes.slice(1).map((recipe, index) => ({
    id: index + 1, ownerId: playerId, ...trays[index + 1],
    ingredients: [...recipe.ingredients], tool: "plate"
  }));
  faceImpastaTile(state, playerId, "servingtray");
  player.hands = { ingredients: [...state.recipes[0].ingredients], tool: "plate", progress: 0, progressType: "" };
  state.impastaEndsAt = Date.now() - 1;
  assert.equal(cookaloor.handle(state, { userId: playerId, username: player.username, isHost: false }, {
    type: "act", direction: player.direction
  }), "save");
  assert.equal(state.impastaWinner, "imposter");
  assert.equal(state.trayMeals.length, state.recipes.length - 1);
});

test("Imposters win when the Impasta round timer expires", () => {
  const state = impastaGame();
  state.impastaEndsAt = Date.now() - 1;
  assert.equal(cookaloor.tick(state), "save");
  assert.equal(state.phase, "results");
  assert.equal(state.impastaWinner, "imposter");
  assert.equal(cookaloor.snapshot(state, "spectator", new Set()).impastaResultRemainingSeconds, 0);
  const legacy = structuredClone(state);
  Reflect.deleteProperty(legacy, "impastaResultRemainingSeconds");
  cookaloor.migrate(legacy);
  assert.equal(cookaloor.snapshot(legacy, "spectator", new Set()).impastaResultRemainingSeconds, null);
});

test("canceling the kitchen-ban selection preserves the Good Chef's one ban", () => {
  const state = impastaGame();
  const regularId = state.order.find(id => state.players[id].impastaRole === "regular")!;
  const regular = state.players[regularId];
  const actor = { userId: regularId, username: regular.username, isHost: false };
  faceImpastaTile(state, regularId, "banbutton");
  for (let attempt = 0; attempt < 2; attempt++) {
    assert.equal(cookaloor.handle(state, actor, { type: "act", direction: regular.direction }), "save");
    assert.equal(regular.banUsed, false);
    assert.equal(cookaloor.snapshot(state, regularId, new Set()).canBan, true);
    assert.deepEqual(cookaloor.handle(state, actor, { type: "ban", targetId: regularId }),
      { error: "Choose another chef who is still in the kitchen." });
    assert.equal(regular.banUsed, false);
    assert.equal(cookaloor.handle(state, actor, { type: "cancelBan" }), "save");
    assert.equal(regular.banMenuOpen, false);
    assert.equal(regular.banUsed, false);
  }
  assert.equal(cookaloor.handle(state, actor, { type: "act" }), "save");
  const targetId = state.order.find(id => id !== regularId)!;
  assert.equal(cookaloor.handle(state, actor, { type: "ban", targetId }), "save");
  assert.equal(regular.banUsed, true);
  assert.equal(cookaloor.snapshot(state, regularId, new Set()).canBan, false);
  regular.banMenuOpen = true;
  assert.equal(cookaloor.handle(state, actor, { type: "ban", targetId: state.order.find(id => id !== regularId && id !== targetId)! }), "ignore");
  assert.equal(state.players[state.order.find(id => id !== regularId && id !== targetId)!].banned, false);
});

test("a Good Chef standing off-centre against the ban button can still open it and ban", () => {
  const positions = [
    // Clicking the button from below, where the click direction becomes diagonal.
    { x: -0.375, y: 0.4375, message: { type: "act", direction: "up-right", banButton: true } },
    { x: 0.375, y: 0.4375, message: { type: "act", direction: "up-left", banButton: true } },
    // Pressed against its side, by click and by keyboard.
    { x: -0.86, y: 0.3, message: { type: "act", direction: "right", banButton: true } },
    { x: -0.86, y: 0.3, message: { type: "act" } }
  ];
  for (const { x, y, message } of positions) {
    const state = impastaGame();
    const regularId = state.order.find(id => state.players[id].impastaRole === "regular")!;
    const targetId = state.order.find(id => id !== regularId)!;
    const regular = state.players[regularId];
    const actor = { userId: regularId, username: regular.username, isHost: false };
    const grid = cookaloor.snapshot(state, regularId, new Set()).grid;
    const row = grid.findIndex(line => line.includes("banbutton"));
    Object.assign(regular, { x: grid[row].indexOf("banbutton") + x, y: row + y, direction: "right" });
    assert.equal(cookaloor.handle(state, actor, message), "save");
    assert.equal(regular.banMenuOpen, true);
    assert.equal(cookaloor.handle(state, actor, { type: "ban", targetId }), "save");
    assert.equal(state.players[targetId].banned, true);
  }
});

test("a controlled test bot can ban, but Autopilot never presses the ban button", () => {
  const state = cookaloor.create();
  cookaloor.handle(state, cook, { type: "setMode", mode: "impasta" });
  for (const id of ["bot-1", "bot-2", "bot-3"]) {
    cookaloor.handle(state, { userId: id, username: id, isHost: false }, { type: "seat" });
  }
  cookaloor.handle(state, cook, { type: "start" });
  state.countdownEndsAt = Date.now();
  cookaloor.tick(state);
  const botId = state.order.find(id => state.players[id].impastaRole === "regular")!;
  const targetId = state.order.find(id => id !== botId)!;
  const actor = { userId: botId, username: botId, isHost: false };
  faceImpastaTile(state, botId, "banbutton");
  for (let attempt = 0; attempt < 50; attempt++) {
    assert.equal((cookaloor.botMove!(state, botId) as { type: string }).type, "move");
  }
  assert.equal(cookaloor.handle(state, actor, { type: "act" }), "save");
  assert.equal(state.players[botId].banMenuOpen, true);
  assert.equal(cookaloor.handle(state, actor, { type: "ban", targetId }), "save");
  assert.equal(state.players[targetId].banned, true);
});

test("clicking the ban button from a distance does not open it", () => {
  const state = impastaGame();
  const regularId = state.order.find(id => state.players[id].impastaRole === "regular")!;
  const regular = state.players[regularId];
  faceImpastaTile(state, regularId, "banbutton");
  regular.y += 3;
  cookaloor.handle(state, { userId: regularId, username: regular.username, isHost: false },
    { type: "act", direction: "up", banButton: true });
  assert.equal(regular.banMenuOpen, false);
});

test("walking away from an open Impasta ban selection does not use the ban", () => {
  const state = impastaGame();
  const regularId = state.order.find(id => state.players[id].impastaRole === "regular")!;
  const regular = state.players[regularId];
  const actor = { userId: regularId, username: regular.username, isHost: false };
  faceImpastaTile(state, regularId, "banbutton");
  assert.equal(cookaloor.handle(state, actor, { type: "act" }), "save");
  assert.equal(cookaloor.handle(state, actor, { type: "move", direction: "down" }), "volatile");
  assert.equal(regular.banMenuOpen, false);
  assert.equal(regular.banUsed, false);
  faceImpastaTile(state, regularId, "banbutton");
  assert.equal(cookaloor.handle(state, actor, { type: "act" }), "save");
});

test("an Impasta cannot open or submit a kitchen ban, even with a stale open menu", () => {
  const state = impastaGame();
  const imposterId = state.order.find(id => state.players[id].impastaRole === "imposter")!;
  const imposter = state.players[imposterId];
  const targetId = state.order.find(id => id !== imposterId)!;
  const actor = { userId: imposterId, username: imposter.username, isHost: false };
  faceImpastaTile(state, imposterId, "banbutton");
  assert.deepEqual(cookaloor.handle(state, actor, { type: "act" }), { error: "You cannot ban anyone." });
  assert.equal(cookaloor.snapshot(state, imposterId, new Set()).canBan, false);
  imposter.banMenuOpen = true;
  assert.equal(cookaloor.handle(state, actor, { type: "ban", targetId }), "ignore");
  assert.equal(state.players[targetId].banned, false);
});

test("an open legacy Impasta ban selection migrates without consuming the ban", () => {
  const state = impastaGame();
  const regularId = state.order.find(id => state.players[id].impastaRole === "regular")!;
  const otherId = state.order.find(id => id !== regularId)!;
  state.players[regularId].banUsed = true;
  state.players[regularId].banMenuOpen = true;
  state.players[otherId].banUsed = true;
  cookaloor.migrate!(state);
  assert.equal(state.players[regularId].banUsed, false);
  assert.equal(state.players[regularId].banMenuOpen, true);
  assert.equal(state.players[otherId].banUsed, true);
});

test("Impasta results attribute successful bans, including after reload or the banning chef leaves", () => {
  const state = impastaGame(4);
  const chefs = state.order.filter(id => state.players[id].impastaRole === "regular").slice(0, 2);
  const targets = state.order.filter(id => !chefs.includes(id));
  for (const [index, chefId] of chefs.entries()) {
    const chef = state.players[chefId];
    const actor = { userId: chefId, username: chef.username, isHost: false };
    faceImpastaTile(state, chefId, "banbutton");
    assert.equal(cookaloor.handle(state, actor, { type: "act" }), "save");
    assert.equal(cookaloor.handle(state, actor, { type: "ban", targetId: targets[index] }), "save");
    assert.equal(state.players[targets[index]].bannedBy, chef.username);
  }
  for (const viewer of [...state.order, "spectator"]) {
    const live = cookaloor.snapshot(state, viewer, new Set());
    assert.ok(live.players.every(player => player.bannedBy === null));
  }
  const names = chefs.map(id => state.players[id].username);
  cookaloor.kick!(state, chefs[0]);
  const restored = JSON.parse(JSON.stringify(state)) as typeof state;
  cookaloor.migrate!(restored);
  restored.phase = "results";
  const results = cookaloor.snapshot(restored, "spectator", new Set());
  for (const [index, targetId] of targets.entries()) {
    assert.equal(results.players.find(player => player.id === targetId)?.bannedBy, names[index]);
  }
  assert.equal(cookaloor.handle(restored, cook, { type: "exit" }), "save");
  assert.ok(Object.values(restored.players).every(player => !player.banned && player.bannedBy === null));
});

test("older Impasta bans without attribution migrate as unknown", () => {
  const state = impastaGame();
  const player = state.players[state.order[0]];
  player.banned = true;
  Reflect.deleteProperty(player, "bannedBy");
  cookaloor.migrate!(state);
  state.phase = "results";
  assert.equal(cookaloor.snapshot(state, "spectator", new Set()).players.find(entry => entry.id === player.id)?.bannedBy, null);
});

test("banning an imposter reveals the role but does not end Impasta or waive recipes", () => {
  const state = impastaGame();
  const recipes = [...state.recipes];
  const regularId = state.order.find(id => state.players[id].impastaRole === "regular")!;
  const imposterId = state.order.find(id => state.players[id].impastaRole === "imposter")!;
  const regular = state.players[regularId];
  const imposter = state.players[imposterId];
  faceImpastaTile(state, imposterId, "banbutton");
  assert.deepEqual(cookaloor.handle(state, { userId: imposterId, username: imposter.username, isHost: false }, {
    type: "act", direction: imposter.direction
  }), { error: "You cannot ban anyone." });
  assert.equal(imposter.banMenuOpen, false);
  faceImpastaTile(state, regularId, "banbutton");
  cookaloor.handle(state, { userId: regularId, username: regular.username, isHost: false }, {
    type: "act", direction: regular.direction
  });
  assert.equal(regular.banMenuOpen, true);
  assert.equal(regular.banUsed, false, "opening the selection does not consume the ban");
  const uninvolvedViewer = state.order.find(id => id !== imposterId)!;
  assert.equal(cookaloor.snapshot(state, uninvolvedViewer, new Set()).players.find(player => player.id === imposterId)?.isImposter, null);
  assert.equal(cookaloor.handle(state, { userId: regularId, username: regular.username, isHost: false }, {
    type: "ban", targetId: imposterId
  }), "save");
  assert.equal(imposter.banned, true);
  assert.equal(regular.banUsed, true);
  assert.equal(state.phase, "playing");
  assert.deepEqual(state.recipes, recipes, "all shared recipes remain required");
  assert.equal(cookaloor.snapshot(state, uninvolvedViewer, new Set()).players.find(player => player.id === imposterId)?.isImposter, true);
  assert.equal(cookaloor.handle(state, { userId: regularId, username: regular.username, isHost: false }, {
    type: "ban", targetId: state.order.find(id => id !== regularId && id !== imposterId)!
  }), "ignore");
  faceImpastaTile(state, regularId, "banbutton");
  assert.deepEqual(cookaloor.handle(state, { userId: regularId, username: regular.username, isHost: false }, {
    type: "act", direction: regular.direction
  }), { error: "You have already used your ban." }, "a regular chef cannot reopen the menu after using their ban");
  cookaloor.tick(state);
  assert.equal(state.phase, "playing", "removing every imposter is not an immediate regular-chef win");
});

test("banned chefs drop their entire stack on the nearest unoccupied floor or counter", () => {
  for (const blocked of ["none", "active", "banned"] as const) {
    const state = impastaGame();
    const regularId = state.order.find(id => state.players[id].impastaRole === "regular")!;
    const targetId = state.order.find(id => id !== regularId)!;
    const otherId = state.order.find(id => id !== regularId && id !== targetId)!;
    const regular = state.players[regularId];
    const target = state.players[targetId];
    faceImpastaTile(state, regularId, "banbutton");
    cookaloor.handle(state, { userId: regularId, username: regular.username, isHost: false }, { type: "act" });
    state.items = [];
    Object.assign(target, { x: 5.25, y: 1 });
    const held = { ingredients: ["tomato", "bun"], tool: "plate", progress: 17, progressType: "cutting" };
    target.hands = { ...held, ingredients: [...held.ingredients] };
    if (blocked !== "none") {
      Object.assign(state.players[otherId], { x: 5, y: 1 });
      state.players[otherId].banned = blocked === "banned";
      state.items.push({ id: "occupied", x: 6, y: 1, ingredients: ["cheese"], tool: null, progress: 0, progressType: "" });
    } else {
      Object.assign(state.players[otherId], { x: 20, y: 10 });
    }
    assert.equal(cookaloor.handle(state, { userId: regularId, username: regular.username, isHost: false }, {
      type: "ban", targetId
    }), "save");
    const dropped = state.items.find(item => item.tool === "plate");
    assert.ok(dropped);
    assert.deepEqual({ x: dropped.x, y: dropped.y }, blocked !== "none" ? { x: 5, y: 0 } : { x: 5, y: 1 });
    assert.deepEqual({ ingredients: dropped.ingredients, tool: dropped.tool, progress: dropped.progress, progressType: dropped.progressType }, held);
    assert.equal(target.banned, true);
    assert.deepEqual(target.hands.ingredients, []);
    assert.equal(target.hands.tool, null);
    if (blocked !== "none") assert.deepEqual(state.items.find(item => item.id === "occupied")?.ingredients, ["cheese"]);
  }
});

test("banned chefs keep walking but cannot pick up items or use stations", () => {
  const state = impastaGame();
  const regularId = state.order.find(id => state.players[id].impastaRole === "regular")!;
  const targetId = state.order.find(id => id !== regularId)!;
  const otherId = state.order.find(id => id !== regularId && id !== targetId)!;
  const regular = state.players[regularId];
  const target = state.players[targetId];
  const regularActor = { userId: regularId, username: regular.username, isHost: false };
  const targetActor = { userId: targetId, username: target.username, isHost: false };
  faceImpastaTile(state, regularId, "banbutton");
  assert.equal(cookaloor.handle(state, regularActor, { type: "act" }), "save");
  const grid = cookaloor.snapshot(state, targetId, new Set()).grid;
  const spot = grid.flatMap((row, y) => row.map((tile, x) => ({ tile, x, y }))).find(({ tile, x, y }) =>
    tile === "floor1" && grid[y]?.[x + 1] === "floor1" && grid[y + 1]?.[x] === "floor1" &&
    grid[y + 1]?.[x + 1] === "floor1" && Math.hypot(x - regular.x, y - regular.y) > 2
  );
  assert.ok(spot);
  Object.assign(target, { x: spot.x, y: spot.y });
  Object.assign(state.players[otherId], { x: spot.x + 5, y: spot.y });
  target.hands = { ingredients: ["tomato"], tool: "plate", progress: 0, progressType: "" };
  state.items = [];
  assert.equal(cookaloor.handle(state, targetActor, { type: "move", direction: "right" }), "volatile");
  target.banMenuOpen = true;
  target.slip = { ticks: 20, dx: 1, dy: 0 };
  assert.equal(cookaloor.handle(state, regularActor, { type: "ban", targetId }), "save");
  assert.equal(target.banMenuOpen, false);
  assert.equal(target.movement.right, true, "held movement continues after the ban");
  assert.deepEqual(target.slip, { ticks: 20, dx: 1, dy: 0 }, "a ban does not interrupt an existing slip");
  assert.deepEqual(target.hands.ingredients, []);
  assert.equal(target.hands.tool, null);
  assert.deepEqual(state.items[0].ingredients, ["tomato"]);
  assert.equal(state.items[0].tool, "plate");
  state.rngSeed = 0x80000001;
  target.slip = null;
  const initialX = target.x;
  tickFor(state, 2);
  assert.ok(Math.abs(target.x - initialX - 2 * (18 / 64) * (14 / 28) * 0.85) < 1e-10,
    "held movement continues at the reduced speed immediately after a ban");
  assert.equal(cookaloor.handle(state, targetActor, { type: "move", direction: "left" }), "volatile");
  assert.equal(cookaloor.handle(state, targetActor, { type: "stop" }), "volatile");
  const items = structuredClone(state.items);
  Object.assign(target, { x: items[0].x - 1.25, y: items[0].y, direction: "right" });
  const allowed = structuredClone(state);
  allowed.players[targetId].banned = false;
  assert.equal(cookaloor.handle(allowed, targetActor, { type: "act", direction: "right" }), "save");
  assert.deepEqual(allowed.players[targetId].hands.ingredients, ["tomato"]);
  assert.equal(cookaloor.handle(state, targetActor, { type: "act", direction: "right" }), "ignore");
  faceImpastaTile(state, targetId, "banbutton");
  assert.equal(cookaloor.handle(state, targetActor, { type: "act", direction: target.direction }), "ignore");
  faceImpastaTile(state, targetId, "servingtray");
  assert.equal(cookaloor.handle(state, targetActor, { type: "act", direction: target.direction }), "ignore");
  assert.deepEqual(state.items, items);
  assert.deepEqual(target.hands.ingredients, []);
  assert.equal(target.hands.tool, null);
  assert.equal(target.banMenuOpen, false);
  for (let index = 0; index < 10; index++) {
    assert.equal(cookaloor.botMove!(state, targetId)?.type, "move");
  }
  const legacy = structuredClone(state);
  legacy.players[targetId].banMenuOpen = true;
  cookaloor.migrate(legacy);
  assert.equal(legacy.players[targetId].banMenuOpen, false);
});

test("a ban preserves held items when no free drop tile exists, but empty-handed bans still work", () => {
  const state = impastaGame();
  const regularId = state.order.find(id => state.players[id].impastaRole === "regular")!;
  const targetId = state.order.find(id => id !== regularId)!;
  const regular = state.players[regularId];
  const target = state.players[targetId];
  faceImpastaTile(state, regularId, "banbutton");
  cookaloor.handle(state, { userId: regularId, username: regular.username, isHost: false }, { type: "act" });
  const grid = cookaloor.snapshot(state, regularId, new Set()).grid;
  state.items = grid.flatMap((row, y) => row.flatMap((tile, x) =>
    tile === "floor1" || tile === "floorblack" || tile === "table1"
      ? [{ id: `${x},${y}`, x, y, ingredients: ["bun"], tool: null, progress: 0, progressType: "" }]
      : []
  ));
  target.hands = { ingredients: ["tomato"], tool: "plate", progress: 8, progressType: "cutting" };
  const before = structuredClone(target);
  const itemCount = state.items.length;
  assert.deepEqual(cookaloor.handle(state, { userId: regularId, username: regular.username, isHost: false }, {
    type: "ban", targetId
  }), { error: "There is no empty floor or counter tile for that chef's items." });
  assert.deepEqual(target, before);
  assert.equal(target.bannedBy, null);
  assert.equal(state.items.length, itemCount);
  assert.equal(regular.banMenuOpen, true);
  assert.equal(regular.banUsed, false);
  target.hands = { ingredients: [], tool: null, progress: 0, progressType: "" };
  assert.equal(cookaloor.handle(state, { userId: regularId, username: regular.username, isHost: false }, {
    type: "ban", targetId
  }), "save");
  assert.equal(target.banned, true);
  assert.equal(target.bannedBy, regular.username);
  assert.equal(state.items.length, itemCount);
});

test("Cookaloor snapshots expose grid, recipes and player positions", () => {
  const state = cookaloor.create();
  cookaloor.handle(state, { userId: "u1", username: "Ada", isHost: true }, { type: "seat" });
  cookaloor.handle(state, { userId: "u1", username: "Ada", isHost: true }, { type: "start" });
  const snapshot = cookaloor.snapshot(state, "u1", new Set(["u1"]));
  assert.ok(snapshot.grid.length > 0);
  assert.equal(snapshot.players.length, 1);
  assert.equal(snapshot.recipes.length, 3);
  assert.equal(snapshot.you, "u1");
});

test("Cookaloor spreads players across the kitchen's team starting positions", () => {
  const state = cookaloor.create();
  for (let index = 0; index < 4; index++) {
    cookaloor.handle(
      state,
      { userId: `u${index + 1}`, username: `Player ${index + 1}`, isHost: index === 0 },
      { type: "seat" }
    );
  }
  cookaloor.handle(state, { userId: "u1", username: "Player 1", isHost: true }, { type: "start" });
  const positions = state.order.map(id => {
    const player = state.players[id];
    return `${player.x},${player.y}`;
  });
  assert.equal(new Set(positions).size, 4);
});

test("Cookaloor countdown expires a cooperative recipe and replaces it", () => {
  const state = cookaloor.create();
  cookaloor.handle(state, { userId: "u1", username: "Ada", isHost: true }, { type: "seat" });
  startPlaying(state);
  state.recipes[0].timer = 1;
  for (let i = 0; i < 28; i++) cookaloor.tick(state);
  assert.equal(state.recipes.length, 3);
  assert.equal(state.lives[1], 2);
  assert.equal(state.expired[1], 1);
});

test("finished matches persist before hibernation and can return durably to the lobby", async t => {
  for (const mode of ["cooperative", "versus"] as const) {
    await t.test(mode, () => {
      const state = cookaloor.create();
      cookaloor.handle(state, cook, { type: "setMode", mode });
      joinKitchen(state);
      startPlaying(state);
      state.lives[1] = 1;
      state.recipes[0].timer = 1;
      state.elapsedTicks = 27;

      assert.equal(cookaloor.tick(state), "save", "the terminal tick must commit, not only broadcast");
      assert.equal(state.phase, "results");
      assert.equal(cookaloor.tickMs!(state), null);
      const result = cookaloor.takeResult!(state);
      assert.ok(result);
      if (mode === "cooperative") {
        assert.deepEqual(result.cookaloorHighScore, {
          kitchenId: state.kitchenId, score: state.scores[1], players: [{ id: "u1", username: "Ada" }]
        });
      } else {
        assert.equal(result.cookaloorHighScore, undefined);
      }
      const restored = structuredClone(state);
      cookaloor.migrate(restored);
      assert.equal(cookaloor.takeResult!(restored), null, "reloading must not record the result twice");
      assert.equal(cookaloor.snapshot(restored, cook.userId, new Set([cook.userId])).phase, "results");

      assert.equal(cookaloor.handle(restored, { ...cook, isHost: false }, { type: "exit" }), "ignore");
      assert.equal(cookaloor.handle(restored, cook, { type: "exit" }), "save");
      const lobby = structuredClone(restored);
      cookaloor.migrate(lobby);
      assert.equal(cookaloor.snapshot(lobby, cook.userId, new Set([cook.userId])).phase, "lobby");
      assert.equal(cookaloor.tick(lobby), "ignore");
      assert.equal(cookaloor.tickMs!(lobby), null);
      assert.deepEqual(lobby.seats, mode === "versus" ? [cook.userId, rival.userId] : [cook.userId]);
    });
  }
});

test("banned Impasta chefs walk at 85% speed without slowing their slips", () => {
  const state = impastaGame();
  const grid = cookaloor.snapshot(state, cook.userId, new Set()).grid;
  const isFloor = (tile: string | undefined) => tile === "floor1" || tile === "floorblack";
  const spot = grid.flatMap((row, y) => row.map((tile, x) => ({ tile, x, y })))
    .find(({ tile, x, y }) => isFloor(tile) && isFloor(grid[y]?.[x + 1]) &&
      isFloor(grid[y + 1]?.[x]) && isFloor(grid[y + 1]?.[x + 1]));
  assert.ok(spot);
  state.items = [];
  const player = state.players[cook.userId];
  Object.assign(player, { x: spot.x, y: spot.y });
  const step = (18 / 64) * (14 / 28);
  for (const diagonal of [false, true]) {
    player.movement = { up: false, down: diagonal, left: false, right: true };
    const normal = structuredClone(state);
    const banned = structuredClone(state);
    banned.players[cook.userId].banned = true;
    cookaloor.tick(normal);
    cookaloor.tick(banned);
    const normalPlayer = normal.players[cook.userId];
    const bannedPlayer = banned.players[cook.userId];
    const expected = step * (diagonal ? 0.71 : 1);
    assert.ok(Math.abs(normalPlayer.x - spot.x - expected) < 1e-10);
    assert.ok(Math.abs(bannedPlayer.x - spot.x - expected * 0.85) < 1e-10);
    assert.ok(Math.abs(normalPlayer.y - spot.y - (diagonal ? expected : 0)) < 1e-10);
    assert.ok(Math.abs(bannedPlayer.y - spot.y - (diagonal ? expected * 0.85 : 0)) < 1e-10);
  }
  player.slip = { ticks: 100, dx: 1, dy: 0 };
  const normal = structuredClone(state);
  const banned = structuredClone(state);
  banned.players[cook.userId].banned = true;
  cookaloor.tick(normal);
  cookaloor.tick(banned);
  assert.ok(Math.abs(normal.players[cook.userId].x - spot.x - 0.25 / 7) < 1e-10);
  assert.equal(banned.players[cook.userId].x, normal.players[cook.userId].x);
});

test("cooperative high scores retain the starting humans and exclude bot-assisted and legacy rounds", () => {
  const state = cookaloor.create();
  cookaloor.handle(state, cook, { type: "seat" });
  cookaloor.handle(state, { userId: "u2", username: "Bea", isHost: false }, { type: "seat" });
  startPlaying(state);
  state.scores[1] = 1234;
  cookaloor.kick!(state, "u2");
  state.phase = "results";
  assert.deepEqual(cookaloor.takeResult!(state)?.cookaloorHighScore, {
    kitchenId: state.kitchenId, score: 1234,
    players: [{ id: "u1", username: "Ada" }, { id: "u2", username: "Bea" }]
  });

  const bots = cookaloor.create();
  cookaloor.handle(bots, cook, { type: "seat" });
  cookaloor.handle(bots, { userId: "bot-1", username: "Bot", isHost: false }, { type: "seat" });
  startPlaying(bots);
  cookaloor.kick!(bots, "bot-1");
  bots.phase = "results";
  assert.equal(cookaloor.takeResult!(bots)?.cookaloorHighScore, undefined);

  const legacy = cookaloor.create();
  cookaloor.handle(legacy, cook, { type: "seat" });
  startPlaying(legacy);
  Reflect.deleteProperty(legacy, "highScorePlayers");
  cookaloor.migrate(legacy);
  legacy.phase = "results";
  assert.equal(cookaloor.takeResult!(legacy)?.cookaloorHighScore, undefined);

  const versus = cookaloor.create();
  cookaloor.handle(versus, cook, { type: "setMode", mode: "versus" });
  joinKitchen(versus);
  startPlaying(versus);
  versus.phase = "results";
  assert.equal(cookaloor.takeResult!(versus)?.cookaloorHighScore, undefined);
});

test("Cookaloor movement advances continuously instead of jumping one tile", () => {
  const state = cookaloor.create();
  cookaloor.handle(state, { userId: "u1", username: "Ada", isHost: true }, { type: "seat" });
  startPlaying(state);
  const player = state.players.u1;
  const startX = player.x;
  cookaloor.handle(state, { userId: "u1", username: "Ada", isHost: true }, { type: "move", direction: "right" });
  cookaloor.tick(state);
  assert.ok(player.x > startX);
  assert.ok(player.x - startX < 1);
  cookaloor.handle(state, { userId: "u1", username: "Ada", isHost: true }, { type: "stop" });
  const stoppedX = player.x;
  cookaloor.tick(state);
  assert.equal(player.x, stoppedX);
});

test("Cookaloor moves diagonally when two perpendicular directions are held", () => {
  const state = cookaloor.create();
  cookaloor.handle(state, { userId: "u1", username: "Ada", isHost: true }, { type: "seat" });
  startPlaying(state);
  const player = state.players.u1;
  const start = { x: player.x, y: player.y };
  cookaloor.handle(state, { userId: "u1", username: "Ada", isHost: true }, {
    type: "move",
    direction: "right",
    movement: { up: false, down: true, left: false, right: true }
  });
  cookaloor.tick(state);
  assert.ok(player.x > start.x);
  assert.ok(player.y > start.y);
  assert.ok(Math.abs((player.x - start.x) - (player.y - start.y)) < 0.0001);
  assert.equal(player.direction, "down-right");
});

test("vertical movement stops at the shifted foot collision bounds on either side of a counter", () => {
  const state = cookaloor.create();
  cookaloor.handle(state, cook, { type: "seat" });
  startPlaying(state);
  state.items = [];
  const grid = cookaloor.snapshot(state, cook.userId, new Set()).grid;
  const obstacle = grid.flatMap((row, y) => row.map((tile, x) => ({ tile, x, y })))
    .find(({ tile, x, y }) => tile === "table1" &&
      grid[y - 1]?.[x] === "floor1" && grid[y + 1]?.[x] === "floor1");
  assert.ok(obstacle, "the test kitchen needs a counter between walkable tiles");

  const { x, y } = obstacle;
  const player = state.players[cook.userId];
  const step = (18 / 64) * (14 / 28);
  const collisionSize = 30 / 64;
  const collisionOffset = 10 / 64;
  player.x = x;
  player.y = y - 2;
  cookaloor.handle(state, cook, { type: "move", direction: "down" });
  tickFor(state, 30);
  const downLimit = y - 0.5 - collisionOffset - collisionSize;
  assert.ok(player.y < downLimit && player.y > downLimit - step, "moving down stops before entering the counter");

  player.movement = { up: true, down: false, left: false, right: false };
  player.y = y + 2;
  tickFor(state, 30);
  const upLimit = y + 0.5 - collisionOffset;
  assert.ok(player.y >= upLimit && player.y < upLimit + step, "moving up can approach the counter face");
});

function slippingGame(mode: "cooperative" | "versus" = "cooperative") {
  const state = cookaloor.create();
  cookaloor.handle(state, cook, { type: "setMode", mode });
  joinKitchen(state);
  startPlaying(state);
  const grid = cookaloor.snapshot(state, cook.userId, new Set()).grid;
  const spot = grid.flatMap((row, y) => row.map((tile, x) => ({ tile, x, y })))
    .find(({ tile, x, y }) => {
      const walkable = (value: string | undefined) => value === "floor1" || value === "flooryellow" || value === "floorred";
      return walkable(tile) && walkable(grid[y]?.[x - 1]) && walkable(grid[y]?.[x + 1]);
    });
  assert.ok(spot, "the kitchen needs a horizontal floor route");
  state.items = [{ id: "spill", x: spot.x, y: spot.y, ingredients: ["tomato"], tool: null, progress: 0, progressType: "" }];
  const player = state.players.u1;
  player.x = spot.x - 0.53;
  player.y = spot.y + 1 / 3 - 4 / 64 - (30 / 64) / 2;
  return { state, player, spot };
}

test("floor items can cause a two-second slip and collision-checked slide in both modes", async t => {
  for (const mode of ["cooperative", "versus"] as const) {
    await t.test(mode, () => {
      const { state, player } = slippingGame(mode);
      state.rngSeed = 1;
      cookaloor.handle(state, cook, { type: "move", direction: "right" });
      cookaloor.tick(state);
      assert.equal(player.slip?.ticks, 56);
      assert.equal(cookaloor.snapshot(state, cook.userId, new Set()).players[0].slipTicks, 56);
      const start = player.x;
      cookaloor.handle(state, cook, { type: "move", direction: "left" });
      tickFor(state, 7);
      assert.ok(Math.abs(player.x - start - 0.25) < 1e-8);
      const slid = player.x;
      tickFor(state, 48);
      assert.equal(player.x, slid);
      assert.equal(player.slip?.ticks, 1);
      cookaloor.tick(state);
      assert.equal(player.x, slid);
      assert.equal(player.slip, null);
      cookaloor.tick(state);
      assert.ok(player.x < slid, "held movement resumes after the lock");
    });
  }
});

test("slip chance is rolled once per entry, not every tick, and rerolls on re-entry", () => {
  const { state, player } = slippingGame();
  state.rngSeed = 0x80000001;
  cookaloor.handle(state, cook, { type: "move", direction: "right" });
  cookaloor.tick(state);
  assert.equal(player.slip, null);
  state.rngSeed = 1;
  tickFor(state, 2);
  assert.equal(player.slip, null);
  assert.equal(state.rngSeed, 1);
  tickFor(state, 4);
  cookaloor.handle(state, cook, { type: "move", direction: "left" });
  cookaloor.tick(state);
  assert.equal(player.slip?.ticks, 56);
});

test("walking over an item with the edge of the player footprint can trigger a slip", () => {
  const { state, player } = slippingGame("versus");
  player.y -= 0.24;
  state.rngSeed = 1;
  cookaloor.handle(state, cook, { type: "move", direction: "right" });
  cookaloor.tick(state);
  assert.equal(player.slip?.ticks, 56);
});

test("evenly distributed random states produce a 50% floor-slip rate", () => {
  const { state, player } = slippingGame();
  const start = { x: player.x, y: player.y };
  cookaloor.handle(state, cook, { type: "move", direction: "right" });
  let slips = 0;
  for (let i = 0; i < 256; i++) {
    player.x = start.x;
    player.y = start.y;
    player.slip = null;
    player.slipCheckedItems = [];
    state.rngSeed = i * 0x1000000 || 1;
    cookaloor.tick(state);
    if (player.slip) slips++;
  }
  assert.equal(slips, 128);
});

test("repeated complete crossings each get a fresh slip roll", () => {
  const { state, player, spot } = slippingGame();
  state.recipes = [];
  state.rngSeed = 123456789;
  let slips = 0;
  for (let pass = 0; pass < 100; pass++) {
    const right = pass % 2 === 0;
    cookaloor.handle(state, cook, { type: "move", direction: right ? "right" : "left" });
    const previousSeed = state.rngSeed;
    let passSlips = 0;
    for (let tick = 0; tick < 100 && (right ? player.x < spot.x + 0.65 : player.x > spot.x - 0.65); tick++) {
      cookaloor.tick(state);
      if (player.slip?.ticks === 56) passSlips++;
    }
    assert.ok(right ? player.x >= spot.x + 0.65 : player.x <= spot.x - 0.65, "the cook completed the crossing");
    assert.notEqual(state.rngSeed, previousSeed, "every crossing rolled");
    assert.ok(passSlips <= 1, "one pass cannot roll repeatedly while overlapping");
    slips += passSlips;
  }
  assert.ok(slips >= 35 && slips <= 65, `expected roughly half of 100 passes to slip, got ${slips}`);
});

test("slips only check the small floor-item footprint, not nearby or counter items", () => {
  const { state, player, spot } = slippingGame();
  state.rngSeed = 1;
  player.y += 0.41;
  cookaloor.handle(state, cook, { type: "move", direction: "right" });
  tickFor(state, 4);
  assert.equal(player.slip, null);
  assert.equal(state.rngSeed, 1);

  const grid = cookaloor.snapshot(state, cook.userId, new Set()).grid;
  const counter = grid.flatMap((row, y) => row.map((tile, x) => ({ tile, x, y }))).find(point => point.tile === "table1");
  assert.ok(counter);
  state.items[0].x = counter.x;
  state.items[0].y = counter.y;
  player.x = spot.x - 0.53;
  player.y = spot.y + 1 / 3 - 4 / 64 - (30 / 64) / 2;
  tickFor(state, 4);
  assert.equal(player.slip, null);
  assert.equal(state.rngSeed, 1);
});

test("slip slides respect walls and legacy players migrate with no slip", () => {
  const { state, player } = slippingGame();
  const legacy = structuredClone(state);
  Reflect.deleteProperty(legacy.players.u1, "slip");
  Reflect.deleteProperty(legacy.players.u1, "slipCheckedItems");
  cookaloor.migrate(legacy);
  assert.equal(legacy.players.u1.slip, null);
  assert.deepEqual(legacy.players.u1.slipCheckedItems, []);

  player.x = 5.2;
  player.y = 6;
  player.slip = { ticks: 56, dx: 1, dy: 0 };
  tickFor(state, 7);
  assert.ok(player.x < 5.3, "sliding must not cross the blocking wall");
});

test("Cookaloor collision footprint cannot enter a blocking tile", () => {
  const state = cookaloor.create();
  cookaloor.handle(state, { userId: "u1", username: "Ada", isHost: true }, { type: "seat" });
  startPlaying(state);
  const player = state.players.u1;
  player.x = 5;
  player.y = 6;
  cookaloor.handle(state, { userId: "u1", username: "Ada", isHost: true }, { type: "move", direction: "right" });
  for (let i = 0; i < 20; i++) cookaloor.tick(state);
  assert.ok(player.x < 5.3, "the 30px collision footprint must stop before the blocking wall");
});

test("Cookaloor vertical collision extends below the rendered anchor", () => {
  const state = cookaloor.create();
  cookaloor.handle(state, { userId: "u1", username: "Ada", isHost: true }, { type: "seat" });
  startPlaying(state);
  const player = state.players.u1;
  player.x = 3;
  player.y = 7;
  cookaloor.handle(state, { userId: "u1", username: "Ada", isHost: true }, { type: "move", direction: "up" });
  for (let i = 0; i < 80; i++) cookaloor.tick(state);
  assert.ok(player.y <= 0.7, "the upward edge starts at the rendered anchor");
  cookaloor.handle(state, { userId: "u1", username: "Ada", isHost: true }, { type: "stop" });
  player.y = 9.5;
  cookaloor.handle(state, { userId: "u1", username: "Ada", isHost: true }, { type: "move", direction: "down" });
  for (let i = 0; i < 10; i++) cookaloor.tick(state);
  assert.ok(player.y < 10.1, "the downward collider extends 30px below the anchor");
});

test("chefs always stop at the same distance above a table and can still use it", () => {
  const { state, player } = choppingGame();
  const grid = cookaloor.snapshot(state, cook.userId, new Set()).grid;
  const table = grid.flatMap((row, y) => row.map((tile, x) => ({ tile, x, y }))).find(({ tile, x, y }) =>
    tile === "table1" && grid[y][x + 1] === "table1" && [1, 2].every(up => grid[y - up]?.[x] === "floor1" && grid[y - up]?.[x + 1] === "floor1"));
  assert.ok(table);
  // The feet reach 1.125 tiles below the chef's position; 5 of the 64 pixels of a tile stay free.
  const stop = table.y - 1.125 - 5 / 64;
  const walk = (direction: string, ticks = 20) => {
    cookaloor.handle(state, cook, { type: "move", direction });
    tickFor(state, ticks);
    cookaloor.handle(state, cook, { type: "stop" });
  };
  for (let pixels = 0; pixels < 9; pixels++) {
    Object.assign(player, { x: table.x, y: table.y - 2 - pixels / 64, hands: { ingredients: ["tomato"], tool: null, progress: 0, progressType: "" } });
    state.items = [];
    walk("down");
    assert.equal(player.y, stop);
    cookaloor.handle(state, cook, { type: "act", direction: "down" });
    assert.ok(state.items.some(item => item.x === table.x && item.y === table.y), "the table is within reach");
    cookaloor.handle(state, cook, { type: "act", direction: "down" });
    assert.deepEqual(player.hands.ingredients, ["tomato"]);
  }
  Object.assign(player, { x: table.x, y: table.y - 1.13 });
  walk("right", 1);
  assert.equal(player.y, stop, "walking along the table keeps the same distance");
  Object.assign(player, { x: table.x, y: table.y - 1 });
  walk("up");
  assert.ok(player.y < stop, "a chef who starts right above a table can walk away");
});

test("chefs start at the same distance above a table as where they stop", () => {
  let above = 0;
  for (const mode of ["cooperative", "versus", "impasta"]) {
    for (const { id } of cookaloor.snapshot(cookaloor.create(), cook.userId, new Set()).kitchens) {
      const state = cookaloor.create();
      for (let n = 1; n <= 20; n++) cookaloor.handle(state, { ...cook, userId: n === 1 ? cook.userId : `p${n}` }, { type: "seat" });
      cookaloor.handle(state, cook, { type: "setMode", mode });
      cookaloor.handle(state, cook, { type: "setKitchen", kitchenId: id });
      cookaloor.handle(state, cook, { type: "start" });
      const { grid } = cookaloor.snapshot(state, cook.userId, new Set());
      for (const player of Object.values(state.players)) {
        const row = Math.ceil(player.y);
        if (grid[row + 1][player.x].startsWith("table")) {
          above++;
          assert.equal(player.y, row + 1 - 1.125 - 5 / 64, `${mode} ${id}`);
        }
      }
    }
  }
  assert.ok(above > 0);
});

test("only the host can switch another chef's team, in the versus lobby", () => {
  const state = cookaloor.create();
  const guest = { userId: "u2", username: "Chef 2", isHost: false };
  cookaloor.handle(state, cook, { type: "seat" });
  cookaloor.handle(state, guest, { type: "seat" });
  assert.equal(cookaloor.handle(state, cook, { type: "setTeam", userId: "u2", team: 2 }), "ignore", "co-op has no teams");
  cookaloor.handle(state, cook, { type: "setMode", mode: "versus" });
  assert.equal(state.players.u2.team, 2);
  assert.equal(cookaloor.handle(state, cook, { type: "setTeam", userId: "u2", team: 1 }), "save");
  assert.equal(state.players.u2.team, 1);
  assert.equal(cookaloor.handle(state, guest, { type: "setTeam", userId: cook.userId, team: 2 }), "ignore");
  assert.equal(state.players[cook.userId].team, 1);
  assert.equal(cookaloor.handle(state, guest, { type: "setTeam", team: 2 }), "save", "chefs still switch themselves");
  assert.equal(cookaloor.handle(state, cook, { type: "setTeam", userId: "nobody", team: 2 }), "ignore");
  cookaloor.handle(state, cook, { type: "start" });
  assert.equal(cookaloor.handle(state, cook, { type: "setTeam", userId: "u2", team: 1 }), "ignore");
});

test("Admin or host can abort an active Cookaloor game", () => {
  const state = cookaloor.create();
  cookaloor.handle(state, { userId: "u1", username: "Ada", isHost: true, isAdmin: false }, { type: "seat" });
  startPlaying(state);
  cookaloor.tick(state);
  cookaloor.tick(state);
  assert.equal(cookaloor.handle(state, { userId: "u2", username: "Admin", isHost: false, isAdmin: true }, { type: "abort" }), "save");
  assert.equal(state.phase, "lobby");
  assert.equal(state.countdownEndsAt, 0);
});

test("the 4.5-second start countdown freezes gameplay and timers in both modes", async t => {
  for (const mode of ["cooperative", "versus"]) {
    await t.test(mode, t => {
      t.mock.timers.enable({ apis: ["Date"], now: 0 });
      const state = cookaloor.create();
      cookaloor.handle(state, cook, { type: "setMode", mode });
      joinKitchen(state);
      cookaloor.handle(state, cook, { type: "start" });
      const player = state.players.u1;
      player.hands.ingredients = ["tomato"];
      const position = { x: player.x, y: player.y, direction: player.direction };
      const pan = state.items.find(item => item.tool === "pan")!;
      assert.ok(pan);
      pan.ingredients = ["meat"];
      pan.progressType = "cook";
      const dispenser = state.dispensers.find(item => item.tile === "platedispenser1")!;
      dispenser.pendingReturns = 1;
      const initialCharges = dispenser.charges;
      let duration = 0;
      for (let step = 0; step < 3; step++) {
        assert.equal(cookaloor.snapshot(state, cook.userId, new Set()).countdownSeconds, 4.5 - step * 1.5);
        assert.equal(cookaloor.tickMs!(state), 1500);
        duration += cookaloor.tickMs!(state)!;
        assert.equal(cookaloor.handle(state, cook, { type: "move", direction: "right" }), "ignore");
        assert.equal(cookaloor.handle(state, cook, { type: "act" }), "ignore");
        assert.equal(cookaloor.botMove!(state, cook.userId), null);
        t.mock.timers.tick(1500);
        assert.equal(cookaloor.tick(state), "save");
      }
      assert.equal(duration, 4500);
      assert.equal(cookaloor.snapshot(state, cook.userId, new Set()).countdownSeconds, 0);
      assert.equal(state.elapsed, 0);
      assert.equal(state.elapsedTicks, 0);
      const timers = mode === "cooperative" ? [120, 150, 180] : [120, 120, 120, 120];
      assert.deepEqual(state.recipes.map(recipe => recipe.timer), timers);
      assert.deepEqual({ x: player.x, y: player.y, direction: player.direction }, position);
      assert.deepEqual(player.hands.ingredients, ["tomato"]);
      assert.deepEqual(player.movement, { up: false, down: false, left: false, right: false });
      assert.equal(pan.progress, 0);
      assert.equal(dispenser.returnTicks, 0);
      assert.equal(dispenser.charges, initialCharges);
      assert.equal(cookaloor.tickMs!(state), Math.round(1000 / 28));
      assert.equal(cookaloor.handle(state, cook, { type: "move", direction: "right" }), "volatile");
      tickFor(state, 28);
      assert.equal(state.elapsed, 1);
      assert.deepEqual(state.recipes.map(recipe => recipe.timer), timers.map(timer => timer - 1));
      assert.equal(pan.progress, 1);
      assert.equal(dispenser.returnTicks, 28);
    });
  }
});

test("countdown persistence, legacy games and restarting do not replay or retain an old countdown", t => {
  t.mock.timers.enable({ apis: ["Date"], now: 0 });
  const state = cookaloor.create();
  cookaloor.handle(state, cook, { type: "seat" });
  cookaloor.handle(state, cook, { type: "start" });
  t.mock.timers.tick(1000);
  cookaloor.tick(state);
  const restored = structuredClone(state);
  cookaloor.migrate!(restored);
  assert.equal(cookaloor.snapshot(restored, cook.userId, new Set()).countdownSeconds, 3.5);
  t.mock.timers.tick(3500);
  cookaloor.tick(restored);
  assert.equal(restored.countdownEndsAt, 0);
  Reflect.deleteProperty(restored, "countdownEndsAt");
  cookaloor.migrate!(restored);
  assert.equal(restored.countdownEndsAt, 0);
  assert.equal(cookaloor.handle(state, cook, { type: "abort" }), "save");
  assert.equal(state.countdownEndsAt, 0);
  cookaloor.handle(state, cook, { type: "start" });
  assert.equal(cookaloor.snapshot(state, cook.userId, new Set()).countdownSeconds, 4.5);
});

test("early or delayed server ticks cannot shorten or restart the 4.5-second countdown", t => {
  t.mock.timers.enable({ apis: ["Date"], now: 0 });
  const state = cookaloor.create();
  cookaloor.handle(state, cook, { type: "seat" });
  cookaloor.handle(state, cook, { type: "start" });
  t.mock.timers.tick(25);
  cookaloor.tick(state);
  assert.equal(cookaloor.snapshot(state, cook.userId, new Set()).countdownSeconds, 4.475);
  assert.equal(cookaloor.tickMs!(state), 1475);
  t.mock.timers.tick(1975);
  cookaloor.tick(state);
  assert.equal(cookaloor.snapshot(state, cook.userId, new Set()).countdownSeconds, 2.5);
  assert.equal(cookaloor.tickMs!(state), 1000);
  t.mock.timers.tick(1000);
  cookaloor.tick(state);
  assert.equal(cookaloor.snapshot(state, cook.userId, new Set()).countdownSeconds, 1.5);
  t.mock.timers.tick(1499);
  cookaloor.tick(state);
  assert.equal(cookaloor.snapshot(state, cook.userId, new Set()).countdownSeconds, 0.001);
  assert.equal(cookaloor.handle(state, cook, { type: "move", direction: "right" }), "ignore");
  assert.equal(cookaloor.tickMs!(state), 1);
  t.mock.timers.tick(1);
  cookaloor.tick(state);
  assert.equal(state.countdownEndsAt, 0);
  assert.equal(state.elapsedTicks, 0);
  assert.equal(Date.now(), 4500);
});

test("Cookaloor ignores click-through aborts for the first second of the start transition", t => {
  t.mock.timers.enable({ apis: ["Date"], now: 1000 });
  const state = cookaloor.create();
  cookaloor.handle(state, { userId: "u1", username: "Ada", isHost: true, isAdmin: false }, { type: "seat" });
  cookaloor.handle(state, { userId: "u1", username: "Ada", isHost: true, isAdmin: false }, { type: "start" });
  assert.equal(cookaloor.handle(state, { userId: "u1", username: "Ada", isHost: true, isAdmin: false }, { type: "abort" }), "ignore");
  assert.equal(state.phase, "playing");
  t.mock.timers.tick(999);
  assert.equal(cookaloor.handle(state, cook, { type: "abort" }), "ignore");
  t.mock.timers.tick(1);
  assert.equal(cookaloor.handle(state, cook, { type: "abort" }), "save");
  assert.equal(state.phase, "lobby");
});

test("placing on a board chops exactly once according to each JSON chop transition", async t => {
  const source = JSON.parse(readFileSync(new URL("../../../prompts/cookaloor/resources/transitions.json", import.meta.url), "utf8"));
  assert.deepEqual(COOKALOOR_TRANSITIONS, source, "generated rules must match transitions.json");
  for (const transition of COOKALOOR_TRANSITIONS.filter(rule => rule.action === "chop")) {
    await t.test(`${transition.input[0]} -> ${transition.output[0]}`, () => {
      const { state, player, board } = choppingGame(transition.input[0]);
      // Start part-way through a global second: chopping still needs six full seconds.
      tickFor(state, 13);
      cookaloor.handle(state, cook, { type: "act" });
      const item = state.items.find(candidate => candidate.x === board.x && candidate.y === board.y)!;
      assert.deepEqual(player.hands.ingredients, []);
      assert.equal(item.processingPlayerId, player.id);
      assert.equal(item.progressType, "chop");
      tickFor(state, 6 * 28 - 1);
      assert.deepEqual(item.ingredients, transition.input);
      cookaloor.tick(state);
      assert.deepEqual(item.ingredients, transition.output);
      assert.equal(item.progressType, "");
      assert.equal(item.processingPlayerId, undefined);
      tickFor(state, 6 * 28);
      assert.deepEqual(item.ingredients, transition.output, "completion must not start another chop automatically");
    });
  }
});

test("movement pauses chopping, carrying cannot finish it, and replacing resumes partial progress", () => {
  const { state, player, board } = choppingGame();
  cookaloor.handle(state, cook, { type: "act" });
  const item = state.items.find(candidate => candidate.x === board.x && candidate.y === board.y)!;
  tickFor(state, 2 * 28);
  assert.equal(item.progress, 2);
  const startX = player.x;
  cookaloor.handle(state, cook, { type: "move", direction: "right" });
  cookaloor.tick(state);
  assert.notEqual(player.x, startX);
  assert.equal(item.processingPlayerId, undefined);
  cookaloor.handle(state, cook, { type: "stop" });
  tickFor(state, 6 * 28);
  assert.equal(item.progress, 2);
  assert.deepEqual(item.ingredients, ["tomato"]);

  player.x = board.x;
  player.y = board.y + 0.8;
  player.direction = "up";
  cookaloor.handle(state, cook, { type: "act" });
  assert.equal(player.hands.progress, 2);
  assert.equal(state.items.includes(item), false);
  tickFor(state, 6 * 28);
  assert.deepEqual(player.hands.ingredients, ["tomato"]);
  assert.equal(player.hands.progress, 2);
  cookaloor.handle(state, cook, { type: "act" });
  const resumed = state.items.find(candidate => candidate.x === board.x && candidate.y === board.y)!;
  assert.equal(resumed.processingPlayerId, player.id);
  tickFor(state, 4 * 28 - 1);
  assert.deepEqual(resumed.ingredients, ["tomato"]);
  cookaloor.tick(state);
  assert.deepEqual(resumed.ingredients, ["tomato_chopped"]);
});

test("blocked movement and releasing movement do not interrupt a stationary cook", () => {
  const { state, player, board } = choppingGame();
  player.y = board.y + 1 - 0.5 - 10 / 64;
  cookaloor.handle(state, cook, { type: "act" });
  const item = state.items.find(candidate => candidate.processingPlayerId === player.id)!;
  cookaloor.handle(state, cook, { type: "move", direction: "up" });
  tickFor(state, 28);
  assert.equal(player.y, board.y + 1 - 0.5 - 10 / 64);
  assert.equal(item.processingPlayerId, player.id);
  assert.equal(item.progress, 1);
  cookaloor.handle(state, cook, { type: "stop" });
  tickFor(state, 5 * 28);
  assert.deepEqual(item.ingredients, ["tomato_chopped"]);
});

test("picking up another player's chopping stack stops processing at its previous location", () => {
  const { state, player, board } = choppingGame();
  cookaloor.handle(state, cook, { type: "act" });
  tickFor(state, 28);
  const other = { ...player, id: "u2", username: "Bob", hands: { ingredients: [], tool: null, progress: 0, progressType: "" } };
  state.players.u2 = other;
  cookaloor.handle(state, { userId: "u2", username: "Bob", isHost: false }, { type: "act" });
  assert.equal(state.items.some(item => item.x === board.x && item.y === board.y), false);
  tickFor(state, 6 * 28);
  assert.deepEqual(other.hands.ingredients, ["tomato"]);
  assert.equal(other.hands.progress, 1);
});

test("chopping snapshots expose active ownership and server duration, and removing the cook pauses it", () => {
  const { state, player, board } = choppingGame();
  cookaloor.handle(state, cook, { type: "act" });
  tickFor(state, 28);
  const snapshot = cookaloor.snapshot(state, player.id, new Set([player.id]));
  const item = snapshot.items.find(candidate => candidate.x === board.x && candidate.y === board.y)!;
  assert.equal(item.processingPlayerId, player.id);
  assert.equal(item.progressMax, 6);
  cookaloor.kick!(state, player.id);
  tickFor(state, 6 * 28);
  const paused = state.items.find(candidate => candidate.x === board.x && candidate.y === board.y)!;
  assert.equal(paused.processingPlayerId, undefined);
  assert.equal(paused.progress, 1);
  assert.deepEqual(paused.ingredients, ["tomato"]);
});

test("chopping ignores a bare tool and uses the original failed-processing result for unmatched ingredients", () => {
  const { state, player, board } = choppingGame();
  player.hands = { ingredients: [], tool: "plate", progress: 0, progressType: "" };
  cookaloor.handle(state, cook, { type: "act" });
  const item = state.items.find(candidate => candidate.x === board.x && candidate.y === board.y)!;
  assert.equal(item.processingPlayerId, undefined);
  assert.equal(item.progressType, "");
  const unmatched = choppingGame("bun");
  cookaloor.handle(unmatched.state, cook, { type: "act" });
  const failed = unmatched.state.items.find(candidate => candidate.processingPlayerId === unmatched.player.id)!;
  tickFor(unmatched.state, 6 * 28);
  assert.deepEqual(failed.ingredients, ["poop"]);
  assert.equal(failed.tool, null);
  assert.equal(failed.processingPlayerId, undefined);
});

test("automatic furnace processing still completes without an attending cook", () => {
  const { state } = choppingGame();
  const grid = cookaloor.snapshot(state, cook.userId, new Set([cook.userId])).grid;
  const furnace = grid.flatMap((row, y) => row.map((tile, x) => ({ tile, x, y }))).find(cell => cell.tile === "furnace1")!;
  const pan = state.items.find(item => item.x === furnace.x && item.y === furnace.y)!;
  pan.ingredients = ["meat"];
  pan.progressType = "cook";
  tickFor(state, 11 * 28);
  assert.deepEqual(pan.ingredients, ["meat_cooked"]);
  assert.equal(pan.processingPlayerId, undefined);
});

test("furnaces repeat JSON cooking transitions unattended until failure and pause while carried", () => {
  const { state, player, station } = stationGame("furnace1", ["meat"], "pan");
  cookaloor.handle(state, cook, { type: "act" });
  const pan = state.items[0];
  tickFor(state, 11 * 28 - 1);
  assert.deepEqual(pan.ingredients, ["meat"]);
  cookaloor.tick(state);
  assert.deepEqual(pan.ingredients, ["meat_cooked"]);
  assert.equal(cookaloor.snapshot(state, cook.userId, new Set()).items[0].processingActive, true);
  cookaloor.handle(state, cook, { type: "act" });
  tickFor(state, 12 * 28);
  assert.deepEqual(player.hands.ingredients, ["meat_cooked"]);
  assert.equal(player.hands.progress, 0);
  cookaloor.handle(state, cook, { type: "act" });
  const replaced = state.items[0];
  player.x = 2;
  player.y = 3;
  tickFor(state, 11 * 28);
  assert.deepEqual(replaced.ingredients, ["meat_burned"]);
  tickFor(state, 11 * 28);
  assert.deepEqual(replaced.ingredients, ["poop"]);
  assert.equal(replaced.tool, "pan");
  assert.equal(replaced.progressType, "");
  assert.equal(cookaloor.snapshot(state, cook.userId, new Set()).items[0].processingActive, false);
  assert.equal(replaced.x, station.x);
});

test("empty pans do not start cooking, and adding only a second tool preserves progress and that tool", () => {
  const { state, player } = stationGame("furnace1", [], "pan");
  cookaloor.handle(state, cook, { type: "act" });
  const pan = state.items[0];
  assert.equal(pan.progressType, "");
  player.hands.ingredients = ["meat"];
  cookaloor.handle(state, cook, { type: "act" });
  tickFor(state, 2 * 28);
  player.hands.tool = "dirty_plate";
  cookaloor.handle(state, cook, { type: "act" });
  assert.equal(pan.progress, 2);
  assert.equal(pan.tool, "pan");
  assert.equal(player.hands.tool, "dirty_plate");
  player.hands.ingredients = ["meat"];
  cookaloor.handle(state, cook, { type: "act" });
  assert.equal(pan.progress, 0);
  assert.deepEqual(pan.ingredients, ["meat", "meat"]);
  assert.deepEqual(player.hands.ingredients, []);
  assert.equal(player.hands.tool, "dirty_plate");
});

test("sink washing places the dish down, pauses on movement and carrying, then resumes for four total seconds", () => {
  const { state, player, station } = stationGame("sink_bottom_1", [], "dirty_plate");
  cookaloor.handle(state, cook, { type: "act" });
  const dish = state.items[0];
  assert.equal(player.hands.tool, null);
  assert.equal(dish.processingPlayerId, player.id);
  tickFor(state, 2 * 28);
  const oldX = player.x;
  const oldY = player.y;
  cookaloor.handle(state, cook, { type: "move", direction: "right" });
  tickFor(state, 1);
  cookaloor.handle(state, cook, { type: "stop" });
  assert.ok(player.x !== oldX || player.y !== oldY);
  assert.equal(dish.processingPlayerId, undefined);
  tickFor(state, 4 * 28);
  assert.equal(dish.tool, "dirty_plate");
  assert.equal(dish.progress, 2);
  faceTile(state, station.x, station.y);
  cookaloor.handle(state, cook, { type: "act" });
  assert.equal(player.hands.tool, "dirty_plate");
  tickFor(state, 4 * 28);
  assert.equal(player.hands.tool, "dirty_plate");
  cookaloor.handle(state, cook, { type: "act" });
  const resumed = state.items[0];
  tickFor(state, 2 * 28 - 1);
  assert.equal(resumed.tool, "dirty_plate");
  cookaloor.tick(state);
  assert.equal(resumed.tool, "plate");
  assert.equal(resumed.progressType, "");
});

test("plate dispensers start with one dirty dish, reject drops, and prioritize nearby pickup", () => {
  const { state, player, station } = stationGame("platedispenser1");
  const dispenser = state.dispensers.find(point => point.x === station.x && point.y === station.y)!;
  assert.equal(dispenser.charges, 1);
  cookaloor.handle(state, cook, { type: "act" });
  assert.equal(player.hands.tool, "dirty_plate");
  assert.equal(dispenser.charges, 0);
  cookaloor.handle(state, cook, { type: "act" });
  assert.equal(player.hands.tool, "dirty_plate");
  assert.equal(state.items.length, 0);
  player.hands.tool = null;
  state.items.push({ id: "on-dispenser", x: station.x, y: station.y, ingredients: ["tomato"], tool: null, progress: 0, progressType: "" });
  dispenser.charges = 1;
  cookaloor.handle(state, cook, { type: "act" });
  assert.deepEqual(player.hands.ingredients, ["tomato"]);
  assert.equal(dispenser.charges, 1);
});

test("submissions consume correct and incorrect plates and queue round-robin ten-second dish returns without overwriting stacks", () => {
  const { state, player } = stationGame("submitcounter1");
  const plates = state.dispensers.filter(dispenser => dispenser.tile === "platedispenser1");
  assert.ok(plates.length > 0);
  const existing = { id: "protected", x: plates[0].x, y: plates[0].y, ingredients: ["tomato"], tool: "pan", progress: 0, progressType: "" };
  state.items.push(existing);
  const expected = plates.map(() => 0);
  for (let submission = 0; submission < plates.length + 1; submission++) {
    player.hands = { ingredients: submission === 0 ? [...state.recipes[0].ingredients] : ["meat_burned"], tool: "plate", progress: 0, progressType: "" };
    cookaloor.handle(state, cook, { type: "act" });
    expected[(submission + 1) % plates.length]++;
  }
  assert.equal(state.completed[1], 1);
  assert.equal(state.items.length, 1);
  assert.deepEqual(state.items[0], existing);
  assert.deepEqual(plates.map(dispenser => dispenser.pendingReturns), expected);
  assert.ok(plates.every(dispenser => dispenser.charges === 1));
  tickFor(state, 10 * 28 - 1);
  assert.ok(plates.every(dispenser => dispenser.charges === 1));
  cookaloor.tick(state);
  assert.ok(plates.every(dispenser => dispenser.charges === 2));
  tickFor(state, 10 * 28);
  assert.deepEqual(plates.map(dispenser => dispenser.charges), expected.map(returns => 1 + returns));
  assert.ok(plates.every(dispenser => dispenser.pendingReturns === 0));
  assert.deepEqual(state.items, [existing]);
});

test("plate submissions report the exact awarded points and counter location without merging simultaneous feedback", t => {
  t.mock.timers.enable({ apis: ["Date"], now: 1000 });
  const { state, player, station } = stationGame("submitcounter1");
  state.recipes[0].points = 200;
  state.recipes[0].timer = 60;
  player.hands = { ingredients: [...state.recipes[0].ingredients], tool: "plate", progress: 0, progressType: "" };
  cookaloor.handle(state, cook, { type: "act" });
  assert.equal(state.scores[1], 250);
  assert.deepEqual(cookaloor.snapshot(state, cook.userId, new Set()).submissions, [
    { id: 1, x: station.x, y: station.y, success: true, points: 250, remainingMs: 1700 }
  ]);
  player.hands = { ingredients: ["meat_burned"], tool: "plate", progress: 0, progressType: "" };
  cookaloor.handle(state, cook, { type: "act" });
  assert.equal(state.scores[1], 225);
  assert.deepEqual(cookaloor.snapshot(state, cook.userId, new Set()).submissions[1], {
    id: 2, x: station.x, y: station.y, success: false, points: null, remainingMs: 1700
  });
  player.hands = { ingredients: ["tomato"], tool: "pan", progress: 0, progressType: "" };
  cookaloor.handle(state, cook, { type: "act" });
  assert.equal(state.submissions.length, 2, "unplated food is not a submission");
});

test("submission feedback retains its deadline across reload, expires, and clears when returning to the lobby", t => {
  t.mock.timers.enable({ apis: ["Date"], now: 1000 });
  const { state, player } = stationGame("submitcounter1");
  player.hands = { ingredients: [...state.recipes[0].ingredients], tool: "plate", progress: 0, progressType: "" };
  cookaloor.handle(state, cook, { type: "act" });
  const restored = JSON.parse(JSON.stringify(state));
  cookaloor.migrate?.(restored);
  t.mock.timers.tick(1699);
  assert.equal(cookaloor.snapshot(restored, cook.userId, new Set()).submissions[0].remainingMs, 1);
  t.mock.timers.tick(1);
  assert.deepEqual(cookaloor.snapshot(restored, cook.userId, new Set()).submissions, []);
  cookaloor.tick?.(restored);
  assert.deepEqual(restored.submissions, []);
  cookaloor.handle(state, cook, { type: "abort" });
  assert.deepEqual(state.submissions, []);
  startPlaying(state);
  assert.deepEqual(state.submissions, []);
  const legacy = JSON.parse(JSON.stringify(state));
  delete legacy.submissions;
  delete legacy.submissionSequence;
  cookaloor.migrate?.(legacy);
  assert.deepEqual(cookaloor.snapshot(legacy, cook.userId, new Set()).submissions, []);
  assert.equal(legacy.submissionSequence, 0);
});

test("versus submissions show success feedback without introducing point scoring", () => {
  const { state, player } = stationGame("submitcounter1");
  state.mode = "versus";
  player.hands = { ingredients: [...state.recipes[0].ingredients], tool: "plate", progress: 0, progressType: "" };
  cookaloor.handle(state, cook, { type: "act" });
  assert.equal(state.completed[1], 1);
  assert.deepEqual(state.scores, { 1: 0, 2: 0 });
  assert.equal(state.submissions[0].success, true);
  assert.equal(state.submissions[0].points, null);
});

test("ordered wildcard combinations require their inputs, preserve surrounding order and duplicates, and cascade", () => {
  for (const ingredients of [["tomato"], ["tomato_chopped", "cabbage_chopped"]]) {
    const unchanged = { ingredients: [...ingredients], tool: "plate" };
    assert.equal(applyCombinations(unchanged), false);
    assert.deepEqual(unchanged, { ingredients, tool: "plate" });
  }
  const stack = { ingredients: ["bun", "cabbage_chopped", "tomato_chopped", "cabbage_chopped", "tomato_chopped", "bun"], tool: "plate" };
  assert.equal(applyCombinations(stack), true);
  assert.deepEqual(stack, { ingredients: ["bun", "salad", "salad", "bun"], tool: "plate" });
  const dirty = { ingredients: ["bun", "poop", "tomato", "tomato"], tool: "plate" };
  applyCombinations(dirty);
  assert.deepEqual(dirty, { ingredients: ["bun", "poop", "tomato", "tomato"], tool: "dirty_plate" });
});

test("trash empties stacks and dirties clean plates while preserving other tools", () => {
  for (const [tool, ingredients, expectedTool] of [
    ["plate", [], "dirty_plate"],
    ["plate", ["tomato", "bun"], "dirty_plate"],
    ["dirty_plate", ["tomato"], "dirty_plate"],
    ["pan", ["tomato"], "pan"],
    [null, ["tomato"], null]
  ] as const) {
    const { state, player } = stationGame("trash1", [...ingredients], tool);
    assert.equal(cookaloor.handle(state, cook, { type: "act" }), "save");
    assert.deepEqual(player.hands, { ingredients: [], tool: expectedTool, progress: 0, progressType: "" });
  }
});

test("submitting ingredients onto an existing plate consumes the plate without losing the carried pan", () => {
  const { state, player, station } = stationGame("submitcounter1");
  state.items.push({ id: "submitted-plate", x: station.x, y: station.y, ingredients: [], tool: "plate", progress: 0, progressType: "" });
  player.hands = { ingredients: [...state.recipes[0].ingredients], tool: "pan", progress: 0, progressType: "" };
  cookaloor.handle(state, cook, { type: "act" });
  assert.equal(state.completed[1], 1);
  assert.equal(state.items.length, 0);
  assert.equal(player.hands.tool, "pan");
  assert.deepEqual(player.hands.ingredients, []);
});

test("an empty plate takes a tool's ingredients and leaves the tool with processing reset", () => {
  for (const tile of ["table1", "furnace1", "cuttingboard1", "floor1"]) {
    const { state, player, station } = stationGame(tile, [], "plate");
    const item = { id: "food", ...station, ingredients: ["bun", "tomato"], tool: "pan",
      progress: 10, progressType: "cook", processingPlayerId: "another-chef" };
    state.items = [item];
    assert.equal(cookaloor.handle(state, cook, { type: "act" }), "save");
    assert.deepEqual(player.hands, { ingredients: ["bun", "tomato"], tool: "plate", progress: 0, progressType: "" });
    assert.deepEqual(item.ingredients, []);
    assert.equal(item.tool, "pan");
    assert.equal(item.progress, 0);
    assert.equal(item.progressType, "");
    assert.equal(item.processingPlayerId, undefined);
    assert.equal(state.items[0], item);
  }
});

test("plate pickup preserves ordinary stacking for a filled plate or a tool-less pile", () => {
  const filled = stationGame("table1", ["bun"], "plate");
  filled.state.items = [{ id: "food", ...filled.station, ingredients: ["tomato"], tool: "pan", progress: 0, progressType: "" }];
  assert.equal(cookaloor.handle(filled.state, cook, { type: "act" }), "save");
  assert.deepEqual(filled.state.items[0].ingredients, ["tomato", "bun"]);
  assert.equal(filled.state.items[0].tool, "pan");
  assert.equal(filled.player.hands.tool, "plate");
  assert.deepEqual(filled.player.hands.ingredients, []);

  const toolLess = stationGame("table1", [], "plate");
  toolLess.state.items = [{ id: "food", ...toolLess.station, ingredients: ["tomato"], tool: null, progress: 0, progressType: "" }];
  assert.equal(cookaloor.handle(toolLess.state, cook, { type: "act" }), "save");
  assert.deepEqual(toolLess.state.items[0].ingredients, ["tomato"]);
  assert.equal(toolLess.state.items[0].tool, "plate");
  assert.equal(toolLess.player.hands.tool, null);
});

test("an empty plate collects ingredients from an unfinished Impasta tray", () => {
  for (const source of ["ground", "meal"]) {
    const state = impastaGame();
    const playerId = state.order[0];
    const player = state.players[playerId];
    const [tray] = impastaTrayPositions(state);
    state.items = [];
    if (source === "ground") {
      state.items.push({ id: "food", ...tray, ingredients: ["tomato"], tool: "pan", progress: 7, progressType: "cook" });
    } else {
      state.trayMeals = [{ id: 1, ownerId: playerId, ...tray, ingredients: ["tomato"], tool: "pan" }];
    }
    faceImpastaTile(state, playerId, "servingtray");
    player.hands = { ingredients: [], tool: "plate", progress: 0, progressType: "" };
    assert.equal(cookaloor.handle(state, { userId: playerId, username: player.username, isHost: false }, { type: "act" }), "save");
    assert.deepEqual(player.hands.ingredients, ["tomato"]);
    assert.equal(player.hands.tool, "plate");
    const remaining = source === "ground" ? state.items[0] : state.trayMeals[0];
    assert.deepEqual(remaining.ingredients, []);
    assert.equal(remaining.tool, "pan");
    if (source === "ground") assert.equal(state.items[0].progress, 0);
  }
});

test("merging a stack preserves its plate, retains the carried pan, and applies all ordered combinations", () => {
  const { state, player } = stationGame("table1", ["bun", "cabbage_chopped", "tomato_chopped"], "plate");
  cookaloor.handle(state, cook, { type: "act" });
  player.hands = { ingredients: ["cabbage_chopped", "tomato_chopped", "bun"], tool: "pan", progress: 0, progressType: "" };
  cookaloor.handle(state, cook, { type: "act" });
  assert.equal(state.items.length, 1);
  assert.deepEqual(state.items[0].ingredients, ["bun", "salad", "salad", "bun"]);
  assert.equal(state.items[0].tool, "plate");
  assert.equal(player.hands.tool, "pan");
  assert.deepEqual(player.hands.ingredients, []);
});

test("pickup uses the exact forward range for both ground and counter item heights, not just the target cell", () => {
  for (const tile of ["floor1", "cuttingboard1"]) {
    const { state, player, station } = stationGame(tile);
    state.items = [{ id: "pickup", x: station.x, y: station.y, ingredients: ["tomato"], tool: null, progress: 0, progressType: "" }];
    player.direction = "right";
    player.x = station.x - 1.328125 - 0.001;
    // Align the pickup point vertically with the floor or raised counter stack.
    player.y = station.y - 10 / 64 - (tile === "floor1" ? 0 : 21 / 64);
    cookaloor.handle(state, cook, { type: "act" });
    assert.equal(state.items.length, 1);
    player.x += 0.002;
    cookaloor.handle(state, cook, { type: "act" });
    assert.equal(state.items.length, 0);
    assert.deepEqual(player.hands.ingredients, ["tomato"]);
  }
});

test("pickup selects the nearest eligible stack even across target-cell boundaries and rejects stacks behind the facing direction", () => {
  const { state, player } = stationGame("table1");
  const grid = cookaloor.snapshot(state, cook.userId, new Set()).grid;
  const floor = grid.flatMap((row, y) => row.map((tile, x) => ({ tile, x, y }))).find(point =>
    point.tile === "floor1" && grid[point.y]?.[point.x + 1] === "floor1" && grid[point.y - 1]?.[point.x] === "floor1"
  )!;
  assert.ok(floor);
  const base = { ingredients: ["tomato"], tool: null, progress: 0, progressType: "" };
  const first = { ...base, id: "first", x: floor.x, y: floor.y };
  const closest = { ...base, id: "closest", x: floor.x + 1, y: floor.y };
  state.items = [first, closest];
  player.x = floor.x + 0.55;
  player.y = floor.y - 0.9;
  player.direction = "down";
  cookaloor.handle(state, cook, { type: "act" });
  assert.deepEqual(state.items.map(item => item.id), ["first"]);
  player.hands = { ingredients: [], tool: null, progress: 0, progressType: "" };
  cookaloor.handle(state, cook, { type: "act" });
  assert.equal(state.items.length, 0);
  state.items = [first];
  player.hands = { ingredients: [], tool: null, progress: 0, progressType: "" };
  player.x = floor.x;
  player.y = floor.y - 0.2;
  cookaloor.handle(state, cook, { type: "act" });
  assert.equal(state.items.length, 1);
});

test("every recipe uses known ingredients and can be made in every kitchen", () => {
  const sources: Record<string, string[]> = {
    sausage_cooked: ["sausage"], meat_cooked: ["meat"], fries: ["potato"], ketchup: ["tomato"], tomato_chopped: ["tomato"],
    cheese_chopped: ["cheese"], cucumber_chopped: ["cucumber"], salad: ["cabbage", "tomato"]
  };
  const kitchens = [
    ...Object.values(COOKALOOR_KITCHENS),
    ...Object.keys(IMPASTA_LAYOUTS).map(id => createImpastaKitchen(6, id))
  ];
  for (const recipe of COOKALOOR_RECIPES) {
    for (const ingredient of recipe.ingredients) {
      assert.ok(ingredient in COOKALOOR_INGREDIENTS, `${recipe.name} uses unknown ingredient ${ingredient}`);
      for (const kitchen of kitchens) {
        for (const source of sources[ingredient] ?? [ingredient]) {
          assert.ok(kitchen.grid.some(row => row.includes(`${source}dispenser`)), `${kitchen.name} cannot make ${recipe.name}`);
        }
      }
    }
  }
});

test("Twowork needs three chefs and puts the third one in the lower half", () => {
  const state = cookaloor.create();
  cookaloor.handle(state, cook, { type: "setKitchen", kitchenId: "twowork" });
  cookaloor.handle(state, cook, { type: "seat" });
  cookaloor.handle(state, { userId: "u2", username: "Bea", isHost: false }, { type: "seat" });
  assert.deepEqual(cookaloor.handle(state, cook, { type: "start" }), { error: "Twowork needs at least 3 chefs." });
  cookaloor.handle(state, { userId: "u3", username: "Cas", isHost: false }, { type: "seat" });
  assert.equal(cookaloor.handle(state, cook, { type: "start" }), "save");
  assert.deepEqual(state.order.map(id => state.players[id].y < 8), [true, true, false]);
});

test("a chef who leaves during a round drops what they hold", () => {
  const state = impastaGame();
  const plates = () => state.items.filter(item => item.tool === "plate").length;
  const before = plates();
  const taken = state.items.find(item => item.tool === "plate")!;
  state.items = state.items.filter(item => item !== taken);
  state.players.u2.hands = { ingredients: ["bun"], tool: "plate", progress: 0, progressType: "" };
  assert.equal(cookaloor.kick!(state, "u2"), true);
  assert.equal(plates(), before);
  assert.deepEqual(state.items.at(-1)!.ingredients, ["bun"]);
});

test("versus needs both teams, splits chefs evenly and can end in a draw", () => {
  const state = cookaloor.create();
  cookaloor.handle(state, cook, { type: "seat" });
  for (const id of ["u2", "u3", "u4"]) cookaloor.handle(state, { userId: id, username: id, isHost: false }, { type: "seat" });
  cookaloor.handle(state, cook, { type: "setMode", mode: "versus" });
  assert.deepEqual(state.order.map(id => state.players[id].team), [1, 2, 1, 2]);
  for (const id of ["u2", "u4"]) cookaloor.handle(state, { userId: id, username: id, isHost: false }, { type: "setTeam", team: 1 });
  assert.deepEqual(cookaloor.handle(state, cook, { type: "start" }), { error: "Both teams need at least one chef." });
  cookaloor.handle(state, { userId: "u2", username: "u2", isHost: false }, { type: "setTeam", team: 2 });
  startPlaying(state);
  state.lives = { 1: 1, 2: 1 };
  state.recipes.forEach(recipe => { recipe.timer = 1; });
  tickFor(state, 28);
  assert.equal(state.phase, "results");
  assert.equal(state.winner, null);
  assert.ok(cookaloor.takeResult!(state)!.players.every(player => !player.won));
});

test("versus recipes get harder every four minutes", () => {
  const state = cookaloor.create();
  cookaloor.handle(state, cook, { type: "setMode", mode: "versus" });
  joinKitchen(state);
  startPlaying(state);
  state.elapsed = 239;
  tickFor(state, 28);
  assert.equal(state.difficulty, 2);
});

test("only wrong dishes count as failed, and early dishes keep the normal maximum bonus", () => {
  const { state, player } = stationGame("submitcounter1");
  const recipe = state.recipes[2];
  recipe.points = 100;
  assert.equal(recipe.timer, 180);
  state.recipes = [recipe];
  player.hands = { ingredients: [...recipe.ingredients], tool: "plate", progress: 0, progressType: "" };
  cookaloor.handle(state, cook, { type: "act" });
  assert.deepEqual([state.scores[1], state.completed[1], state.failed[1]], [150, 1, 0]);
  player.hands = { ingredients: ["poop"], tool: "plate", progress: 0, progressType: "" };
  cookaloor.handle(state, cook, { type: "act" });
  assert.equal(state.failed[1], 1);
});

test("new lobbies do not all start with the same orders, and recipe ids stay unique", () => {
  const starts = new Set<string>();
  for (let game = 0; game < 30; game++) {
    const state = cookaloor.create();
    cookaloor.handle(state, cook, { type: "seat" });
    cookaloor.handle(state, cook, { type: "start" });
    starts.add(state.recipes.map(recipe => recipe.name).join());
    assert.equal(new Set(state.recipes.map(recipe => recipe.id)).size, 3);
  }
  assert.ok(starts.size > 1);
});

test("opposite directions cancel out and disconnected chefs stop walking", () => {
  const state = cookaloor.create();
  cookaloor.handle(state, cook, { type: "seat" });
  startPlaying(state);
  const player = state.players.u1;
  Object.assign(player, { x: 10, y: 3 });
  cookaloor.handle(state, cook, { type: "move", movement: { up: false, down: false, left: true, right: true } });
  tickFor(state, 5);
  assert.equal(player.x, 10);
  cookaloor.handle(state, cook, { type: "move", movement: { up: false, down: false, left: false, right: true } });
  for (let i = 0; i < 14; i++) cookaloor.tick!(state, () => new Set(["u1"]));
  assert.ok(player.x > 11);
  for (let i = 0; i < 7; i++) cookaloor.tick!(state, () => new Set());
  const stopped = player.x;
  for (let i = 0; i < 14; i++) cookaloor.tick!(state, () => new Set());
  assert.equal(player.x, stopped);
});

test("food on a plate or in a pan is not chopped", () => {
  for (const tool of ["plate", "pan"]) {
    const { state, player, board } = choppingGame("tomato_chopped");
    state.items.push({ id: "food", x: board.x, y: board.y, ingredients: ["tomato_chopped"], tool: null, progress: 0, progressType: "" });
    player.hands = { ingredients: [], tool, progress: 0, progressType: "" };
    cookaloor.handle(state, cook, { type: "act" });
    tickFor(state, 10 * 28);
    const food = state.items.find(item => item.id === "food")!;
    assert.deepEqual([food.ingredients, food.tool], [["tomato_chopped"], tool]);
  }
});

test("a running round is saved every five seconds", () => {
  const state = cookaloor.create();
  cookaloor.handle(state, cook, { type: "seat" });
  startPlaying(state);
  const start = state.elapsedTicks;
  const saves = Array.from({ length: 10 * 28 }, () => cookaloor.tick!(state)).flatMap((outcome, i) => outcome === "save" ? [start + i + 1] : []);
  assert.deepEqual(saves, [5 * 28, 10 * 28]);
});

test("results report a new high score only when the record is beaten", async () => {
  const round = async (record: number | null | Error, score: number) => {
    const state = cookaloor.create();
    cookaloor.handle(state, cook, { type: "seat" });
    const env = { DB: { prepare: () => ({ bind: () => ({ first: async () => {
      if (record instanceof Error) throw record;
      return record === null ? null : { score: record };
    } }) }) } };
    const log = console.error;
    console.error = () => {};
    try { await cookaloor.prepare!(state, cook as never, { type: "start" }, env as never); } finally { console.error = log; }
    startPlaying(state);
    state.scores[1] = score;
    assert.equal(cookaloor.snapshot(state, "u1", new Set()).newHighScore, false, "not during the round");
    state.phase = "results";
    return cookaloor.snapshot(state, "u1", new Set()).newHighScore;
  };
  assert.equal(await round(200, 201), true);
  assert.equal(await round(200, 200), false);
  assert.equal(await round(null, 50), true);
  assert.equal(await round(null, 0), false);
  assert.equal(await round(new Error("offline"), 500), false);
});

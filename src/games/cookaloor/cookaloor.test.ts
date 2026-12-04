import assert from "node:assert/strict";
import test from "node:test";
import { cookaloor } from "./index";
import { readFileSync } from "node:fs";
import { COOKALOOR_TRANSITIONS } from "./data.generated";
import { applyCombinations } from "./transitions";

const cook = { userId: "u1", username: "Ada", isHost: true };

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
  player.y = board.y + 1;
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

function faceTile(state: ReturnType<typeof cookaloor.create>, x: number, y: number) {
  const grid = cookaloor.snapshot(state, cook.userId, new Set([cook.userId])).grid;
  const approach = [
    { x, y: y + 1, direction: "up" },
    { x, y: y - 1, direction: "down" },
    { x: x + 1, y, direction: "left" },
    { x: x - 1, y, direction: "right" }
  ].find(point => grid[point.y]?.[point.x]?.startsWith("floor"));
  assert.ok(approach, "the station must be accessible");
  Object.assign(state.players.u1, approach);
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
      cookaloor.handle(state, cook, { type: "seat" });
      startPlaying(state);
      state.lives[1] = 1;
      state.recipes[0].timer = 1;
      state.elapsedTicks = 27;

      assert.equal(cookaloor.tick(state), "save", "the terminal tick must commit, not only broadcast");
      assert.equal(state.phase, "results");
      assert.equal(cookaloor.tickMs!(state), null);
      assert.ok(cookaloor.takeResult!(state));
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
      assert.deepEqual(lobby.seats, [cook.userId]);
    });
  }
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

function slippingGame(mode: "cooperative" | "versus" = "cooperative") {
  const state = cookaloor.create();
  cookaloor.handle(state, cook, { type: "setMode", mode });
  cookaloor.handle(state, cook, { type: "seat" });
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

test("floor items can cause a one-second slip and collision-checked slide in both modes", async t => {
  for (const mode of ["cooperative", "versus"] as const) {
    await t.test(mode, () => {
      const { state, player } = slippingGame(mode);
      state.rngSeed = 1;
      cookaloor.handle(state, cook, { type: "move", direction: "right" });
      cookaloor.tick(state);
      assert.equal(player.slip?.ticks, 28);
      assert.equal(cookaloor.snapshot(state, cook.userId, new Set()).players[0].slipTicks, 28);
      const start = player.x;
      cookaloor.handle(state, cook, { type: "move", direction: "left" });
      tickFor(state, 7);
      assert.ok(Math.abs(player.x - start - 0.25) < 1e-8);
      const slid = player.x;
      tickFor(state, 20);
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
  assert.equal(player.slip?.ticks, 28);
});

test("walking over an item with the edge of the player footprint can trigger a slip", () => {
  const { state, player } = slippingGame("versus");
  player.y -= 0.24;
  state.rngSeed = 1;
  cookaloor.handle(state, cook, { type: "move", direction: "right" });
  cookaloor.tick(state);
  assert.equal(player.slip?.ticks, 28);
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
  state.rngSeed = 123456789;
  let slips = 0;
  for (let pass = 0; pass < 100; pass++) {
    const right = pass % 2 === 0;
    cookaloor.handle(state, cook, { type: "move", direction: right ? "right" : "left" });
    const previousSeed = state.rngSeed;
    let passSlips = 0;
    for (let tick = 0; tick < 60 && (right ? player.x < spot.x + 0.65 : player.x > spot.x - 0.65); tick++) {
      cookaloor.tick(state);
      if (player.slip?.ticks === 28) passSlips++;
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
  player.slip = { ticks: 28, dx: 1, dy: 0 };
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
      cookaloor.handle(state, cook, { type: "seat" });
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
      assert.ok(state.recipes.every(recipe => recipe.timer === 120));
      assert.deepEqual({ x: player.x, y: player.y, direction: player.direction }, position);
      assert.deepEqual(player.hands.ingredients, ["tomato"]);
      assert.deepEqual(player.movement, { up: false, down: false, left: false, right: false });
      assert.equal(pan.progress, 0);
      assert.equal(dispenser.returnTicks, 0);
      assert.equal(dispenser.charges, initialCharges);
      assert.equal(cookaloor.tickMs!(state), Math.round(1000 / 28));
      assert.equal(cookaloor.handle(state, cook, { type: "move", direction: "right" }), "save");
      tickFor(state, 28);
      assert.equal(state.elapsed, 1);
      assert.ok(state.recipes.every(recipe => recipe.timer === 119));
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
  player.y = board.y + 1;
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
  player.y = board.y + 0.5;
  cookaloor.handle(state, cook, { type: "act" });
  const item = state.items.find(candidate => candidate.processingPlayerId === player.id)!;
  cookaloor.handle(state, cook, { type: "move", direction: "up" });
  tickFor(state, 28);
  assert.equal(player.y, board.y + 0.5);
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
  player.hands.tool = "plate";
  cookaloor.handle(state, cook, { type: "act" });
  assert.equal(pan.progress, 2);
  assert.equal(pan.tool, "pan");
  assert.equal(player.hands.tool, "plate");
  player.hands.ingredients = ["meat"];
  cookaloor.handle(state, cook, { type: "act" });
  assert.equal(pan.progress, 0);
  assert.deepEqual(pan.ingredients, ["meat", "meat"]);
  assert.deepEqual(player.hands.ingredients, []);
  assert.equal(player.hands.tool, "plate");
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
    player.y = station.y - (tile === "floor1" ? 0 : 21 / 64);
    cookaloor.handle(state, cook, { type: "act" });
    assert.equal(state.items.length, 1);
    player.x += 0.001;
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

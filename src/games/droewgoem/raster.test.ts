import assert from "node:assert/strict";
import { test } from "node:test";
import { MAX_TILES, drawingSize, DRAWING_COORDINATE_MAX, DRAWING_HEIGHT, DRAWING_WIDTH, DrawingRaster, TILE_COLUMNS, TILE_ROWS, TILE_SIZE, isDrawingTileCursor } from "./raster";

test("Snapshot cursors accept the entire enlarged tile grid", () => {
  assert.equal(isDrawingTileCursor(-1), true);
  assert.equal(isDrawingTileCursor(400), true);
  assert.equal(isDrawingTileCursor(MAX_TILES - 1), true);
  for (const cursor of [-2, MAX_TILES, 1.5, "1"]) assert.equal(isDrawingTileCursor(cursor), false);
});

test("Raster loads and changes only the tiles touched by a stroke", () => {
  const loaded: number[] = [];
  const raster = new DrawingRaster(index => { loaded.push(index); return undefined; });
  raster.apply({ color: "#ffffff", width: 1, points: [[0, 0], [20, 0]] });
  const changes = raster.changes();
  assert.deepEqual(loaded, [0]);
  assert.equal(changes.length, 1);
  assert.ok(changes[0].before.every(value => value === 0));
  assert.deepEqual([...changes[0].after.slice(0, 17)], Array(17).fill(0xffffff));
});

test("Fill respects solid boundaries and records tiles before changes", () => {
  const tiles = new Map<number, Uint32Array>();
  const paint = (color: string, points: [number, number][], tool?: "fill") => {
    const raster = new DrawingRaster(index => tiles.get(index));
    raster.apply({ color, width: 1, points, tool });
    for (const change of raster.changes()) tiles.set(change.index, change.after);
    return raster.changes();
  };
  paint("#ffffff", [[DRAWING_COORDINATE_MAX / 2, 0], [DRAWING_COORDINATE_MAX / 2, DRAWING_COORDINATE_MAX]]);
  const changes = paint("#e53935", [[0, 0]], "fill");
  const pixel = (x: number, y: number) => tiles.get(Math.floor(y / TILE_SIZE) * TILE_COLUMNS + Math.floor(x / TILE_SIZE))?.[(y % TILE_SIZE) * TILE_SIZE + x % TILE_SIZE] ?? 0;
  assert.equal(pixel(0, 0), 0xe53935);
  assert.equal(pixel(DRAWING_WIDTH / 2, DRAWING_HEIGHT - 1), 0xffffff);
  assert.equal(pixel(DRAWING_WIDTH - 1, 0), 0);
  const original = changes.find(change => change.index === 0);
  assert.ok(original);
  assert.equal(original.before[0], 0);
  assert.equal(original.after[0], 0xe53935);
});

test("Pixel coordinates at the far edge are clamped inside the canvas", () => {
  const raster = new DrawingRaster(() => undefined);
  raster.apply({ color: "#ffffff", width: 1, points: [[DRAWING_COORDINATE_MAX, DRAWING_COORDINATE_MAX]] });
  const [tile] = raster.changes();
  const x = DRAWING_WIDTH - 1;
  const y = DRAWING_HEIGHT - 1;
  assert.equal(tile.index, Math.floor(y / TILE_SIZE) * TILE_COLUMNS + Math.floor(x / TILE_SIZE));
  assert.equal(tile.after[(y % TILE_SIZE) * TILE_SIZE + x % TILE_SIZE], 0xffffff);
});


test("A drawing with another shape is filled to its own edges", () => {
  for (const aspect of [3 / 4, 21 / 9]) {
    const { width, height } = drawingSize(aspect);
    const raster = new DrawingRaster(() => undefined, width, height);
    raster.apply({ color: "#ffffff", width: 1, points: [[0, 0]], tool: "fill" });
    const painted = raster.changes().reduce((sum, tile) => sum + tile.after.filter(color => color === 0xffffff).length, 0);
    assert.equal(painted, width * height);
  }
});

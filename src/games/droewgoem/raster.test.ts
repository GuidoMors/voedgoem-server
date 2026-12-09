import assert from "node:assert/strict";
import { test } from "node:test";
import { DRAWING_HEIGHT, DRAWING_WIDTH, DrawingRaster, TILE_COLUMNS, TILE_SIZE } from "./raster";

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
  paint("#ffffff", [[500, 0], [500, 1000]]);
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
  raster.apply({ color: "#ffffff", width: 1, points: [[1000, 1000]] });
  const [tile] = raster.changes();
  assert.equal(tile.index, Math.floor(499 / TILE_SIZE) * TILE_COLUMNS + Math.floor(799 / TILE_SIZE));
  assert.equal(tile.after[(499 % TILE_SIZE) * TILE_SIZE + 799 % TILE_SIZE], 0xffffff);
});


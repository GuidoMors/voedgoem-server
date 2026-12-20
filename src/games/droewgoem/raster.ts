export const DRAWING_WIDTH = 1600;
export const DRAWING_HEIGHT = 1000;
export const DRAWING_COORDINATE_MAX = 2000;
export const MAX_BRUSH_WIDTH = 80;
export const TILE_SIZE = 32;
export const TILE_COLUMNS = Math.ceil(DRAWING_WIDTH / TILE_SIZE);
export const TILE_ROWS = Math.ceil(DRAWING_HEIGHT / TILE_SIZE);
const TILE_PIXELS = TILE_SIZE * TILE_SIZE;

export function isDrawingTileCursor(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= -1 && value < TILE_COLUMNS * TILE_ROWS;
}

export interface RasterStroke {
  color: string;
  width: number;
  points: [number, number][];
  tool?: "fill";
}

export interface ChangedTile {
  index: number;
  before: Uint32Array;
  after: Uint32Array;
}

/** A tile in a drawing event: colors as [color, count, ...] runs, or base64 pixels when that is smaller. */
export interface EncodedTile { index: number; runs?: number[]; pixels?: string }

export function encodeTile(index: number, pixels: Uint32Array | null): EncodedTile {
  if (!pixels) return { index, runs: [0, TILE_PIXELS] };
  const runs: number[] = [];
  for (const color of pixels) {
    if (runs.length && runs[runs.length - 2] === color) runs[runs.length - 1]++;
    else runs.push(color, 1);
  }
  if (runs.length <= 800) return { index, runs };
  let binary = "";
  for (const byte of new Uint8Array(pixels.buffer, pixels.byteOffset, pixels.byteLength)) binary += String.fromCharCode(byte);
  return { index, pixels: btoa(binary) };
}

export class DrawingRaster {
  private readonly tiles = new Map<number, Uint32Array>();
  private readonly originals = new Map<number, Uint32Array>();

  constructor(private readonly loadTile: (index: number) => Uint32Array | undefined) {}

  private tile(index: number) {
    let tile = this.tiles.get(index);
    if (!tile) {
      tile = this.loadTile(index) ?? new Uint32Array(TILE_PIXELS);
      if (tile.length !== TILE_PIXELS) throw new Error("Invalid drawing tile.");
      tile = tile.slice();
      this.tiles.set(index, tile);
    }
    return tile;
  }

  private read(x: number, y: number) {
    const index = Math.floor(y / TILE_SIZE) * TILE_COLUMNS + Math.floor(x / TILE_SIZE);
    return this.tile(index)[(y % TILE_SIZE) * TILE_SIZE + x % TILE_SIZE];
  }

  private write(x: number, y: number, color: number) {
    if (x < 0 || y < 0 || x >= DRAWING_WIDTH || y >= DRAWING_HEIGHT) return;
    const index = Math.floor(y / TILE_SIZE) * TILE_COLUMNS + Math.floor(x / TILE_SIZE);
    const tile = this.tile(index);
    const offset = (y % TILE_SIZE) * TILE_SIZE + x % TILE_SIZE;
    if (tile[offset] === color) return;
    if (!this.originals.has(index)) this.originals.set(index, tile.slice());
    tile[offset] = color;
  }

  apply(stroke: RasterStroke) {
    if (!stroke.points.length) return;
    const color = Number.parseInt(stroke.color.slice(1), 16);
    const pixel = (point: [number, number]): [number, number] => [
      Math.min(DRAWING_WIDTH - 1, Math.floor(point[0] * DRAWING_WIDTH / DRAWING_COORDINATE_MAX)),
      Math.min(DRAWING_HEIGHT - 1, Math.floor(point[1] * DRAWING_HEIGHT / DRAWING_COORDINATE_MAX))
    ];
    let [x, y] = pixel(stroke.points[0]);
    if (stroke.tool === "fill") {
      const target = this.read(x, y);
      if (target === color) return;
      const queue = new Uint32Array(DRAWING_WIDTH * DRAWING_HEIGHT);
      let head = 0;
      let tail = 0;
      const enqueue = (index: number) => {
        const col = index % DRAWING_WIDTH;
        const row = Math.floor(index / DRAWING_WIDTH);
        if (this.read(col, row) !== target) return;
        this.write(col, row, color);
        queue[tail++] = index;
      };
      enqueue(y * DRAWING_WIDTH + x);
      while (head < tail) {
        const index = queue[head++];
        const column = index % DRAWING_WIDTH;
        if (column > 0) enqueue(index - 1);
        if (column + 1 < DRAWING_WIDTH) enqueue(index + 1);
        if (index >= DRAWING_WIDTH) enqueue(index - DRAWING_WIDTH);
        if (index < DRAWING_WIDTH * (DRAWING_HEIGHT - 1)) enqueue(index + DRAWING_WIDTH);
      }
      return;
    }

    const diameter = Math.max(1, Math.round(stroke.width));
    const radius = diameter / 2;
    const rows: { y: number; left: number; length: number }[] = [];
    for (let row = 0; row < diameter; row++) {
      const dy = row + 0.5 - radius;
      const half = Math.sqrt(radius * radius - dy * dy);
      const left = Math.ceil(radius - half - 0.5);
      const right = Math.floor(radius + half - 0.5);
      if (left <= right) rows.push({ y: row - Math.floor(radius), left: left - Math.floor(radius), length: right - left + 1 });
    }
    const stamp = () => {
      for (const row of rows) {
        for (let col = 0; col < row.length; col++) this.write(x + row.left + col, y + row.y, color);
      }
    };
    stamp();
    for (const point of stroke.points.slice(1)) {
      const [targetX, targetY] = pixel(point);
      const dx = Math.abs(targetX - x);
      const dy = Math.abs(targetY - y);
      const sx = x < targetX ? 1 : -1;
      const sy = y < targetY ? 1 : -1;
      let error = dx - dy;
      while (x !== targetX || y !== targetY) {
        const twice = 2 * error;
        if (twice > -dy) { error -= dy; x += sx; }
        if (twice < dx) { error += dx; y += sy; }
        stamp();
      }
    }
  }

  changes(): ChangedTile[] {
    return [...this.originals].map(([index, before]) => ({ index, before, after: this.tiles.get(index)! }));
  }
}

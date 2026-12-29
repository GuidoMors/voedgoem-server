import { COOKALOOR_TILES } from "./data.generated";
import { COOKALOOR_KITCHEN_LAYOUTS, IMPASTA_LAYOUT } from "./kitchen-layouts";

interface KitchenLayout {
  id: number;
  name: string;
  teamsize: number;
  // Fewest chefs that can play this kitchen; 1 when omitted.
  minPlayers?: number;
  grid: string[][];
}

export const MAX_PLAYERS = 20;

export const DEFAULT_IMPASTA_KITCHEN_ID = "impasta-small-kitchen";
export const IMPASTA_LAYOUTS: Record<string, KitchenLayout> = Object.fromEntries(
  Object.entries(IMPASTA_LAYOUT).map(([id, layout]) =>
    [id === "hellskitchen" ? DEFAULT_IMPASTA_KITCHEN_ID : `impasta-${id}`, layout])
);

const tileCodes: Record<string, string> = {
  XXX: "table1", XpX: "table1", BBB: "floorblack", "111": "floorred", "222": "floorblue", "333": "flooryellow",
  fur: "furnace1", cut: "cuttingboard1", sub: "submitcounter1", trs: "trash1",
  sil: "sink_left_1", sir: "sink_right_1", sit: "sink_top_1", sib: "sink_bottom_1",
  pld: "platedispenser1", pod: "potatodispenser", chd: "cheesedispenser", cad: "cabbagedispenser",
  bud: "bundispenser", med: "meatdispenser", cud: "cucumberdispenser", tod: "tomatodispenser",
  sad: "sausagedispenser", bnb: "banbutton"
};

// The marked starting places come first; the rest are the nearest free floor tiles, so everybody in a
// full team starts on a tile of their own. A team only leaves its room through its own gate.
function withEnoughStarts(grid: string[][], starts: { x: number; y: number; team: number }[]) {
  return [1, 2].flatMap(team => {
    const places = starts.filter(start => start.team === team).map(({ x, y }) => ({ x, y, team }));
    const gate = team === 1 ? "floorred" : "floorblue";
    const queue = [...places];
    const seen = new Set(queue.map(({ x, y }) => `${x},${y}`));
    for (let index = 0; index < queue.length && places.length < MAX_PLAYERS; index++) {
      for (const [dx, dy] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) {
        const next = { x: queue[index].x + dx, y: queue[index].y + dy, team };
        const tile = grid[next.y]?.[next.x];
        const key = `${next.x},${next.y}`;
        if ((tile !== "floor1" && tile !== gate) || seen.has(key)) continue;
        seen.add(key);
        queue.push(next);
        if (tile === "floor1" && places.length < MAX_PLAYERS) places.push(next);
      }
    }
    return places;
  });
}

export function buildKitchen(layout: KitchenLayout, trayCount?: number) {
  const starts: { x: number; y: number; team: number; order?: number }[] = [];
  const impastaStarts: { x: number; y: number; order: number }[] = [];
  const preplaced: { x: number; y: number; ingredients: string[]; tool: string; progress: number; progressType: string }[] = [];
  const trays: { x: number; y: number; order: number }[] = [];
  const grid = layout.grid.map((row, y) => row.map((cell, x) => {
    const spawn = /^ ([0-9a-z]) $/.exec(cell);
    if (spawn) {
      if (trayCount !== undefined && /^[0-9a-i]$/.test(spawn[1])) {
        impastaStarts.push({ x, y, order: parseInt(spawn[1], 36) });
      } else {
        if (/^[0-9]$/.test(spawn[1])) starts.push({ x, y, team: 1, order: parseInt(spawn[1], 36) });
        if (/^[a-i]$/.test(spawn[1])) starts.push({ x, y, team: 2, order: parseInt(spawn[1], 36) });
      }
      return "floor1";
    }
    if (cell === "   ") return "floor1";
    if (/^t[0-9]{2}$/.test(cell)) {
      if (trayCount === undefined) throw new Error(`Impasta tray ${cell} in regular kitchen ${layout.name}.`);
      const order = Number(cell.slice(1));
      if (order === 0 || trays.some(tray => tray.order === order)) {
        throw new Error(`Invalid or duplicate tray ${cell} in ${layout.name}.`);
      }
      trays.push({ x, y, order });
      return "table1";
    }
    const tile = Object.prototype.hasOwnProperty.call(tileCodes, cell)
      ? tileCodes[cell]
      : Object.prototype.hasOwnProperty.call(COOKALOOR_TILES, cell) ? cell : undefined;
    if (!tile) throw new Error(`Unknown kitchen tile ${JSON.stringify(cell)} in ${layout.name} at ${x},${y}.`);
    if (tile === "furnace1") preplaced.push({ x, y, ingredients: [], tool: "pan", progress: 0, progressType: "" });
    if (cell === "XpX") preplaced.push({ x, y, ingredients: [], tool: "plate", progress: 0, progressType: "" });
    return tile;
  }));
  if (trayCount !== undefined) {
    trays.sort((a, b) => a.order - b.order);
    if (!Number.isInteger(trayCount) || trayCount < 0 || trayCount > trays.length) {
      throw new Error(`Kitchen ${layout.name} does not have enough tray locations for ${trayCount} orders.`);
    }
    for (const { x, y } of trays.slice(0, trayCount)) {
      grid[y][x] = "servingtray";
      preplaced.push({ x, y, ingredients: [], tool: "plate", progress: 0, progressType: "" });
    }
    starts.length = 0;
    if (impastaStarts.length) {
      impastaStarts.sort((a, b) => a.order - b.order);
      starts.push(...impastaStarts.map(({ x, y }) => ({ x, y, team: 1 })));
    } else {
      grid.forEach((row, y) => row.forEach((tile, x) => {
        if (tile === "floor1") starts.push({ x, y, team: 1 });
      }));
    }
  }
  if (trayCount === undefined) starts.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  return {
    id: layout.id, name: layout.name, teamsize: layout.teamsize, minPlayers: layout.minPlayers ?? 1, grid,
    starts: withEnoughStarts(grid, starts), preplaced
  };
}

export const COOKALOOR_KITCHENS = Object.fromEntries(
  Object.entries(COOKALOOR_KITCHEN_LAYOUTS).map(([id, layout]) => [id, buildKitchen(layout)])
);

export function impastaTraySlots(kitchenId: string) {
  const layout = IMPASTA_LAYOUTS[kitchenId];
  if (!layout) throw new Error(`Unknown Impasta kitchen: ${kitchenId}`);
  return layout.grid.flatMap((row, y) => row.flatMap((cell, x) =>
    /^t[0-9]{2}$/.test(cell) ? [{ x, y, order: Number(cell.slice(1)) }] : []
  )).sort((a, b) => a.order - b.order);
}

// Active rounds created before the seven-recipe limit used these fixed tray positions.
export const LEGACY_IMPASTA_TRAY_SLOTS = [
  ...Array.from({ length: 7 }, (_, index) => ({ x: index + 9, y: 8 })),
  ...Array.from({ length: 7 }, (_, index) => ({ x: index + 8, y: 5 })),
  ...Array.from({ length: 6 }, (_, index) => ({ x: index + 8, y: 11 }))
];

export function createImpastaKitchen(trayCount: number, kitchenId = DEFAULT_IMPASTA_KITCHEN_ID) {
  const layout = IMPASTA_LAYOUTS[kitchenId];
  if (!layout) throw new Error(`Unknown Impasta kitchen: ${kitchenId}`);
  return buildKitchen(layout, trayCount);
}

export function createLegacyImpastaKitchen(trayCount: number) {
  const layout = IMPASTA_LAYOUT.hellskitchen;
  const grid = layout.grid.map(row => row.map(cell => /^t[0-9]{2}$/.test(cell) ? "   " : cell));
  LEGACY_IMPASTA_TRAY_SLOTS.forEach(({ x, y }, index) => {
    if (grid[y]?.[x] === undefined) throw new Error("The Impasta layout cannot accommodate legacy tray locations.");
    grid[y][x] = `t${String(index + 1).padStart(2, "0")}`;
  });
  return buildKitchen({ ...layout, grid }, trayCount);
}

import assert from "node:assert/strict";
import { test } from "node:test";
import { DrawingTileStore } from "./tile-store";
import { DRAWING_COORDINATE_MAX, DRAWING_WIDTH, TILE_COLUMNS, TILE_ROWS } from "./raster";
import { canViewDrawing, droewgoem, reconcileDrawingMetadata } from "./index";
import type { Actor, Context, DrawingEvent } from "../types";

let DatabaseSync: typeof import("node:sqlite").DatabaseSync | undefined;
try {
  ({ DatabaseSync } = await import("node:sqlite"));
} catch (error) {
  if (!(error instanceof Error) || !("code" in error) ||
      (error.code !== "ERR_UNKNOWN_BUILTIN_MODULE" && error.code !== "ERR_MODULE_NOT_FOUND")) throw error;
}
const sqliteUnavailable = DatabaseSync ? false : "Node's built-in SQLite is unavailable";

function storage() {
  if (!DatabaseSync) throw new Error("Node's built-in SQLite is unavailable.");
  const db = new DatabaseSync(":memory:");
  const sql = {
    exec(query: string, ...values: (string | number | ArrayBuffer | null)[]) {
      const statement = db.prepare(query);
      const bindings = values.map(value => value instanceof ArrayBuffer ? new Uint8Array(value) : value);
      if (!/^(SELECT|PRAGMA)/i.test(query)) {
        statement.run(...bindings);
        return [];
      }
      return statement.all(...bindings).map(row => Object.fromEntries(
        Object.entries(row).map(([key, value]) => [key, value instanceof Uint8Array ? Uint8Array.from(value).buffer : value])
      ));
    }
  };
  const transaction = <T>(run: () => T) => {
    db.exec("BEGIN");
    try {
      const result = run();
      db.exec("COMMIT");
      return result;
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
  };
  return { store: new DrawingTileStore(sql, transaction), db };
}

test("Tile storage bounds undo history without limiting strokes", { skip: sqliteUnavailable }, () => {
  const { store, db } = storage();
  try {
    for (let index = 0; index < 14; index++) {
      const result = store.apply("board", { id: String(index), color: "#ffffff", width: 1, points: [[index * 10, 0]] });
      assert.equal(result.undoCount, Math.min(index + 1, 10));
    }
    for (let index = 0; index < 10; index++) assert.ok(store.undo("board"));
    assert.equal(store.undo("board"), null);
    const snapshot = store.snapshot("board");
    assert.equal(snapshot.tiles.length, 1);
    const pixels = new Uint32Array(snapshot.tiles[0].pixels as ArrayBuffer);
    assert.deepEqual([pixels[0], pixels[8], pixels[16], pixels[24], pixels[31]], [0xffffff, 0xffffff, 0xffffff, 0xffffff, 0]);
    assert.equal(store.apply("board", { id: "after-undo", color: "#e53935", width: 1, points: [[100, 0]] }).undoCount, 1);
    assert.ok(store.undo("board"));
  } finally { db.close(); }
});

test("Chunks of one stroke undo together and invalid continuations roll back", { skip: sqliteUnavailable }, () => {
  const { store, db } = storage();
  try {
    const stroke = { id: "line", color: "#ffffff", width: 1, points: [[0, 0], [100, 0]] as [number, number][] };
    assert.equal(store.apply("board", stroke).revision, 1);
    assert.equal(store.apply("board", { ...stroke, points: [[100, 0], [200, 0]] }).undoCount, 1);
    assert.throws(() => store.apply("board", { ...stroke, color: "#e53935" }), /continuation/);
    assert.equal(store.snapshot("board").revision, 2);
    assert.ok(store.undo("board"));
    assert.deepEqual(store.snapshot("board").tiles, []);
  } finally { db.close(); }
});

test("A long continuous stroke retains bounded tile history and undoes as one action", { skip: sqliteUnavailable }, () => {
  const { store, db } = storage();
  try {
    for (let index = 0; index < 2048; index++) {
      const x = Math.floor((index % DRAWING_WIDTH) * DRAWING_COORDINATE_MAX / DRAWING_WIDTH);
      store.apply("board", { id: "long", color: "#ffffff", width: 1, points: [[x, 0]] });
    }
    const actions = db.prepare("SELECT COUNT(*) AS count FROM droew_actions WHERE board = ?").get("board");
    const tiles = db.prepare("SELECT COUNT(*) AS count FROM droew_undo_tiles WHERE board = ?").get("board");
    assert.equal(actions?.count, 1);
    assert.ok(typeof tiles?.count === "number" && tiles.count <= TILE_COLUMNS * TILE_ROWS);
    assert.ok(store.undo("board"));
    assert.deepEqual(store.snapshot("board").tiles, []);
  } finally { db.close(); }
});

test("Fill, undo, clear and board deletion stay isolated", { skip: sqliteUnavailable }, () => {
  const { store, db } = storage();
  try {
    const fill = { id: "fill", color: "#e53935", width: 1, points: [[0, 0]] as [number, number][], tool: "fill" as const };
    store.apply("a", fill);
    store.apply("b", fill);
    assert.equal(store.snapshot("a").tiles.length, TILE_COLUMNS * TILE_ROWS);
    assert.ok(store.undo("a"));
    assert.deepEqual(store.snapshot("a").tiles, []);
    assert.equal(store.snapshot("b").tiles.length, TILE_COLUMNS * TILE_ROWS);
    assert.equal(store.beginSnapshot("b", "alice", "full", 100), 1);
    let after = -1;
    let recovered = 0;
    let done = false;
    while (!done) {
      const chunk = store.snapshotChunk("full", "alice", after, 200);
      assert.ok(chunk);
      for (const tile of chunk.tiles) {
        assert.equal(tile.tile, recovered++);
        after = Number(tile.tile);
      }
      done = chunk.done;
    }
    assert.equal(recovered, TILE_COLUMNS * TILE_ROWS);
    assert.equal(after, TILE_COLUMNS * TILE_ROWS - 1);
    store.seal("b");
    assert.equal(store.undo("b"), null);
    assert.equal(store.snapshot("b").tiles.length, TILE_COLUMNS * TILE_ROWS);
    store.apply("b", { id: "dot", color: "#ffffff", width: 1, points: [[0, 0]] });
    assert.equal(store.undo("b")?.hasDrawing, true);
    store.clear("b");
    assert.deepEqual(store.snapshot("b").tiles, []);
    assert.equal(store.undo("b"), null);
    store.delete("a");
    assert.equal(store.snapshot("a").revision, 0);
  } finally { db.close(); }
});

test("Recovery snapshots are immutable, owner-bound and concurrency-limited", { skip: sqliteUnavailable }, () => {
  const { store, db } = storage();
  try {
    store.apply("board", { id: "first", color: "#ffffff", width: 1, points: [[0, 0]] });
    assert.equal(store.beginSnapshot("board", "alice", "one", 100), 1);
    assert.equal(store.beginSnapshot("board", "bob", "two", 100), 1);
    assert.equal(store.beginSnapshot("board", "charlie", "three", 100), null);
    store.apply("board", { id: "second", color: "#e53935", width: 1, points: [[0, 0]] });
    assert.equal(store.snapshotChunk("one", "bob", -1, 200), null);
    const chunk = store.snapshotChunk("one", "alice", -1, 200);
    assert.ok(chunk);
    assert.equal(chunk.revision, 1);
    assert.equal(new Uint32Array(chunk.tiles[0].pixels as ArrayBuffer)[0], 0xffffff);
    assert.equal(chunk.done, true);
    assert.equal(store.beginSnapshot("board", "charlie", "three", 200), 2);
    assert.equal(store.beginSnapshot("board", "david", "four", 60_201), 2);
  } finally { db.close(); }
});

test("Rounds supports drawings beyond the old limits with ten undo steps", { skip: sqliteUnavailable }, () => {
  const { store, db } = storage();
  try {
    const events: DrawingEvent[] = [];
    const context: Context = { connected: new Map([["a", "A"], ["b", "B"]]), drawing: {
      apply: (id, stroke) => store.apply(id, stroke), undo: id => store.undo(id),
      clear: id => store.clear(id), emit: event => events.push(event)
    } };
    const actor = (id: string): Actor => ({ userId: id, username: id, isHost: id === "a", isAdmin: id === "a" });
    const state = droewgoem.create();
    for (const id of ["a", "b"]) assert.equal(droewgoem.handle(state, actor(id), { type: "seat" }, context), "save");
    state.pool = ["apple", "banana", "cat", "dog", "elephant", "frog"].map(word =>
      ({ category: "animals", preSentence: "with", word, current: false }));
    assert.equal(droewgoem.handle(state, actor("a"), { type: "start" }, context), "save");
    while (state.selections.a.choices.length) assert.equal(droewgoem.handle(state, actor("a"), { type: "choose", index: 0 }, context), "save");
    assert.ok(state.drawing);
    for (let index = 0; index < 110; index++) {
      const points: [number, number][] = Array.from({ length: 10 }, (_, n) => [index * 5 + n, index * 5]);
      assert.equal(droewgoem.handle(state, actor("a"), { type: "stroke", stroke: { id: String(index), color: "#ffffff", width: 1, points } }, context), "volatile");
    }
    assert.equal(state.drawing.undoCount, 10);
    assert.equal(state.drawing.revision, 110);
    assert.equal(state.strokes.length, 0);
    assert.equal(events.length, 110);
    assert.equal(canViewDrawing(state, "spectator", state.drawing.id), true);
    for (let index = 0; index < 10; index++) assert.equal(droewgoem.handle(state, actor("a"), { type: "undo" }, context), "save");
    assert.equal(droewgoem.handle(state, actor("a"), { type: "undo" }, context), "ignore");
    assert.equal(state.drawing.hasDrawing, true);
    state.drawing.revision = 0;
    reconcileDrawingMetadata(state, id => store.info(id));
    assert.equal(state.drawing.revision, 120);
  } finally { db.close(); }
});

test("Telephone drawings are private until assigned or revealed", { skip: sqliteUnavailable }, () => {
  const { store, db } = storage();
  try {
    const events: DrawingEvent[] = [];
    const context: Context = { connected: new Map([["a", "A"], ["b", "B"]]), drawing: {
      apply: (id, stroke) => store.apply(id, stroke), undo: id => store.undo(id),
      clear: id => store.clear(id), emit: event => events.push(event)
    } };
    const actor = (id: string): Actor => ({ userId: id, username: id, isHost: id === "a", isAdmin: id === "a" });
    const state = droewgoem.create();
    for (const id of ["a", "b"]) droewgoem.handle(state, actor(id), { type: "seat" }, context);
    state.mode = "telephone";
    state.pool = ["apple", "banana", "cat", "dog", "elephant", "frog", "giraffe", "horse", "iguana"].map((word, index) =>
      ({ category: `category-${index % 3}`, preSentence: "with", word, current: false }));
    droewgoem.handle(state, actor("a"), { type: "start" }, context);
    for (const id of ["a", "b"]) while (state.selections[id].choices.length) droewgoem.handle(state, actor(id), { type: "choose", index: 0 }, context);
    const board = state.drafts.a.drawing!;
    assert.equal(droewgoem.handle(state, actor("a"), { type: "stroke", stroke: { id: "one", color: "#ffffff", width: 5, points: [[20, 20]] } }, context), "volatile");
    assert.equal(canViewDrawing(state, "a", board.id), true);
    assert.equal(canViewDrawing(state, "b", board.id), false);
    assert.equal(canViewDrawing(state, "spectator", board.id), false);
    assert.equal(droewgoem.handle(state, actor("a"), { type: "finished", done: true }, context), "save");
    assert.equal(droewgoem.handle(state, actor("a"), { type: "finished", done: false }, context), "ignore");
    assert.equal(droewgoem.handle(state, actor("a"), { type: "stroke", stroke: { id: "two", color: "#ffffff", width: 5, points: [[30, 30]] } }, context), "volatile");
    assert.equal(droewgoem.handle(state, actor("a"), { type: "undo" }, context), "save");
    assert.equal(droewgoem.handle(state, actor("a"), { type: "clear" }, context), "save");
    assert.equal(droewgoem.handle(state, actor("a"), { type: "stroke", stroke: { id: "final", color: "#ffffff", width: 5, points: [[40, 40]] } }, context), "volatile");
    const finalRevision = board.revision;
    assert.equal(droewgoem.handle(state, actor("b"), { type: "finished", done: true }, context), "save");
    assert.equal(state.chains[0].entries[0].drawing?.revision, finalRevision);
    assert.equal(canViewDrawing(state, "a", board.id), false);
    assert.equal(canViewDrawing(state, "b", board.id), true);
    assert.equal(canViewDrawing(state, "spectator", board.id), false);
    assert.equal(events[0].mode, "telephone");
  } finally { db.close(); }
});

test("Undo reports its tiles compactly, once, and abandoned loads do not block others for long", { skip: sqliteUnavailable }, () => {
  const { store, db } = storage();
  try {
    const context = { connected: new Map([["a", "A"], ["b", "B"]]), drawing: {
      apply: store.apply.bind(store), undo: store.undo.bind(store), clear: store.clear.bind(store),
      emit: (event: DrawingEvent) => { events.push(event); }
    } } as Context;
    const events: DrawingEvent[] = [];
    const state = droewgoem.create();
    const handle = (id: string, message: Record<string, unknown>) =>
      droewgoem.handle(state, { userId: id, username: id, isHost: id === "a", isAdmin: false } as Actor, message, context);
    for (const id of ["a", "b"]) handle(id, { type: "seat" });
    state.pool = ["x", "y", "z"].map(word => ({ category: "c", preSentence: "", word, current: false }));
    handle("a", { type: "start" });
    handle("a", { type: "choose", index: 0 });
    const stroke = (id: string, tool?: "fill") => handle("a", { type: "stroke", stroke: { id, color: "#1e88e5", width: 5, points: [[900, 900]], tool } });
    stroke("fill", "fill");
    assert.equal(handle("a", { type: "undo" }), "save");
    const undo = events.at(-1)!;
    assert.equal(undo.tiles?.length, 1600);
    assert.deepEqual(undo.tiles?.[0], { index: 0, runs: [0, 1024] });
    assert.ok(JSON.stringify(undo).length < 100_000);
    stroke("pen");
    assert.equal(events.at(-1)!.tiles, undefined);
    assert.ok(!("changedTiles" in state.drawing!));
    assert.equal(handle("a", { type: "clear" }), "save");
    assert.equal(events.at(-1)!.cleared, true);
    const board = state.drawing!.id;
    handle("a", { type: "skip_turn" });
    assert.ok(canViewDrawing(state, "b", board));

    store.beginSnapshot(board, "gone", "g1", 0);
    store.beginSnapshot(board, "gone", "g2", 0);
    assert.equal(store.beginSnapshot(board, "b", "b1", 10_000), null);
    assert.notEqual(store.beginSnapshot(board, "b", "b2", 16_000), null);
  } finally { db.close(); }
});

test("The drawer sets the shape of a drawing until the first stroke", { skip: sqliteUnavailable }, () => {
  const { store, db } = storage();
  try {
    const context: Context = { connected: new Map(), drawing: {
      apply: (...args) => store.apply(...args), undo: id => store.undo(id), clear: id => store.clear(id), emit: () => undefined
    } };
    const actor = (userId: string): Actor => ({ userId, username: userId, isHost: false, isAdmin: false });
    const board = { id: "b", revision: 0, undoCount: 0, hasDrawing: false, width: 1600, height: 1000 };
    const state = {
      phase: "playing", mode: "telephone", step: "draw", drawingFormat: "tiles", deadline: Date.now() + 60_000, messages: [], strokes: [],
      players: ["ann", "ben"].map(id => ({ id, username: id, active: true, score: 0, correct: 0 })),
      drafts: { ann: { strokes: [], text: "", done: false, drawing: board }, ben: { strokes: [], text: "", done: false } }, chains: []
    } as unknown as Parameters<typeof droewgoem.handle>[0];
    const shape = (user: string, aspect: unknown, boardId = "b") => droewgoem.handle(state, actor(user), { type: "drawing_shape", boardId, aspect }, context);
    assert.equal(shape("ben", 2), "ignore");
    assert.equal(shape("ann", 2, "other"), "ignore");
    for (const aspect of [0, -1, Infinity, "2"]) assert.equal(typeof shape("ann", aspect), "object");
    assert.equal(shape("ann", 100), "save");
    assert.deepEqual([board.width, board.height], [1932, 828]);
    assert.equal(droewgoem.handle(state, actor("ann"), { type: "stroke", stroke: { id: "s", color: "#ffffff", width: 1, points: [[2000, 2000]] } }, context), "volatile");
    assert.equal(store.snapshot("b").tiles[0].tile, 61 * 26 - 1);
    assert.equal(shape("ann", 1), "ignore");
    assert.deepEqual([board.width, board.height], [1932, 828]);
  } finally { db.close(); }
});

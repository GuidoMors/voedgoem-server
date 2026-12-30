import { DrawingRaster, encodeTile, MAX_TILES, TILE_SIZE, type EncodedTile, type RasterStroke } from "./raster";

type Value = string | number | ArrayBuffer | null;
interface DrawingSql {
  exec(query: string, ...bindings: Value[]): Iterable<Record<string, Value>>;
}

interface Stroke extends RasterStroke { id: string }

const UNDO_STEPS = 10;
/** A load that asks for no more tiles for this long is abandoned, so that it does not keep others waiting. */
const SNAPSHOT_IDLE_MS = 15_000;

export class InvalidStrokeContinuation extends Error {}

export class DrawingTileStore {
  constructor(private readonly sql: DrawingSql, private readonly transaction: <T>(run: () => T) => T) {
    sql.exec("CREATE TABLE IF NOT EXISTS droew_boards (id TEXT PRIMARY KEY, revision INTEGER NOT NULL, next_action INTEGER NOT NULL, baseline INTEGER NOT NULL)");
    sql.exec("CREATE TABLE IF NOT EXISTS droew_tiles (board TEXT NOT NULL, tile INTEGER NOT NULL, pixels BLOB NOT NULL, PRIMARY KEY (board, tile))");
    sql.exec("CREATE TABLE IF NOT EXISTS droew_actions (board TEXT NOT NULL, seq INTEGER NOT NULL, stroke TEXT NOT NULL, color TEXT NOT NULL, width REAL NOT NULL, tool TEXT, PRIMARY KEY (board, seq))");
    sql.exec("CREATE TABLE IF NOT EXISTS droew_undo_tiles (board TEXT NOT NULL, seq INTEGER NOT NULL, tile INTEGER NOT NULL, pixels BLOB, PRIMARY KEY (board, seq, tile))");
    sql.exec("CREATE TABLE IF NOT EXISTS droew_snapshots (id TEXT PRIMARY KEY, board TEXT NOT NULL, owner TEXT NOT NULL, revision INTEGER NOT NULL, touched INTEGER NOT NULL)");
    sql.exec("CREATE TABLE IF NOT EXISTS droew_snapshot_tiles (snapshot TEXT NOT NULL, tile INTEGER NOT NULL, pixels BLOB NOT NULL, PRIMARY KEY (snapshot, tile))");
  }

  private board(id: string) {
    this.sql.exec("INSERT OR IGNORE INTO droew_boards VALUES (?, 0, 0, 0)", id);
    const row = [...this.sql.exec("SELECT revision, next_action, baseline FROM droew_boards WHERE id = ?", id)][0];
    if (!row || typeof row.revision !== "number" || typeof row.next_action !== "number" || typeof row.baseline !== "number") throw new Error("Invalid drawing board.");
    return { revision: row.revision, nextAction: row.next_action, baseline: row.baseline === 1 };
  }

  private tile(board: string, index: number) {
    const row = [...this.sql.exec("SELECT pixels FROM droew_tiles WHERE board = ? AND tile = ?", board, index)][0];
    if (!row) return undefined;
    if (!(row.pixels instanceof ArrayBuffer) || row.pixels.byteLength !== TILE_SIZE * TILE_SIZE * 4) {
      throw new Error("Invalid stored drawing tile.");
    }
    return new Uint32Array(row.pixels);
  }

  private saveTile(board: string, index: number, pixels: Uint32Array) {
    if (pixels.every(color => color === 0)) this.sql.exec("DELETE FROM droew_tiles WHERE board = ? AND tile = ?", board, index);
    else this.sql.exec("INSERT OR REPLACE INTO droew_tiles (board, tile, pixels) VALUES (?, ?, ?)", board, index, new Uint32Array(pixels).buffer);
  }

  /** The size must stay the same for all strokes of a board. */
  apply(boardId: string, stroke: Stroke, width?: number, height?: number) {
    return this.transaction(() => {
      const board = this.board(boardId);
      const previous = [...this.sql.exec("SELECT seq, stroke, color, width, tool FROM droew_actions WHERE board = ? ORDER BY seq DESC LIMIT 1", boardId)][0];
      let action: number;
      if (previous && previous.stroke === stroke.id) {
        if (previous.color !== stroke.color || previous.width !== stroke.width || previous.tool !== null || stroke.tool) {
          throw new InvalidStrokeContinuation("Invalid drawing stroke continuation.");
        }
        if (typeof previous.seq !== "number") throw new Error("Invalid drawing action.");
        action = previous.seq;
      } else {
        action = board.nextAction + 1;
        const oldCount = [...this.sql.exec("SELECT COUNT(*) AS count FROM droew_actions WHERE board = ?", boardId)][0]?.count;
        if (typeof oldCount !== "number") throw new Error("Invalid drawing undo count.");
        this.sql.exec("INSERT INTO droew_actions VALUES (?, ?, ?, ?, ?, ?)", boardId, action, stroke.id, stroke.color, stroke.width, stroke.tool ?? null);
        this.sql.exec("DELETE FROM droew_undo_tiles WHERE board = ? AND seq NOT IN (SELECT seq FROM droew_actions WHERE board = ? ORDER BY seq DESC LIMIT ?)", boardId, boardId, UNDO_STEPS);
        this.sql.exec("DELETE FROM droew_actions WHERE board = ? AND seq NOT IN (SELECT seq FROM droew_actions WHERE board = ? ORDER BY seq DESC LIMIT ?)", boardId, boardId, UNDO_STEPS);
        this.sql.exec("UPDATE droew_boards SET next_action = ?, baseline = ? WHERE id = ?", action, board.baseline || oldCount >= UNDO_STEPS ? 1 : 0, boardId);
      }
      const raster = new DrawingRaster(index => this.tile(boardId, index), width, height);
      raster.apply(stroke);
      for (const change of raster.changes()) {
        const before = change.before.every(color => color === 0) ? null : new Uint32Array(change.before).buffer;
        this.sql.exec("INSERT OR IGNORE INTO droew_undo_tiles VALUES (?, ?, ?, ?)", boardId, action, change.index, before);
        this.saveTile(boardId, change.index, change.after);
      }
      const revision = board.revision + 1;
      this.sql.exec("UPDATE droew_boards SET revision = ? WHERE id = ?", revision, boardId);
      const count = [...this.sql.exec("SELECT COUNT(*) AS count FROM droew_actions WHERE board = ?", boardId)][0]?.count;
      if (typeof count !== "number") throw new Error("Invalid drawing undo count.");
      return { revision, undoCount: count, hasDrawing: true };
    });
  }

  undo(boardId: string) {
    return this.transaction(() => {
      const board = this.board(boardId);
      const action = [...this.sql.exec("SELECT seq FROM droew_actions WHERE board = ? ORDER BY seq DESC LIMIT 1", boardId)][0];
      if (!action) return null;
      if (typeof action.seq !== "number") throw new Error("Invalid drawing action.");
      const tiles = [...this.sql.exec("SELECT tile, pixels FROM droew_undo_tiles WHERE board = ? AND seq = ?", boardId, action.seq)];
      const changedTiles: EncodedTile[] = [];
      for (const tile of tiles) {
        if (typeof tile.tile !== "number") throw new Error("Invalid undo tile.");
        if (tile.pixels === null) {
          changedTiles.push(encodeTile(tile.tile, null));
          this.sql.exec("DELETE FROM droew_tiles WHERE board = ? AND tile = ?", boardId, tile.tile);
        } else {
          if (!(tile.pixels instanceof ArrayBuffer) || tile.pixels.byteLength !== TILE_SIZE * TILE_SIZE * 4) throw new Error("Invalid undo tile.");
          changedTiles.push(encodeTile(tile.tile, new Uint32Array(tile.pixels)));
          this.sql.exec("INSERT OR REPLACE INTO droew_tiles VALUES (?, ?, ?)", boardId, tile.tile, tile.pixels);
        }
      }
      this.sql.exec("DELETE FROM droew_undo_tiles WHERE board = ? AND seq = ?", boardId, action.seq);
      this.sql.exec("DELETE FROM droew_actions WHERE board = ? AND seq = ?", boardId, action.seq);
      const revision = board.revision + 1;
      this.sql.exec("UPDATE droew_boards SET revision = ? WHERE id = ?", revision, boardId);
      const count = [...this.sql.exec("SELECT COUNT(*) AS count FROM droew_actions WHERE board = ?", boardId)][0]?.count;
      if (typeof count !== "number") throw new Error("Invalid drawing undo count.");
      return { revision, changedTiles, undoCount: count, hasDrawing: board.baseline || count > 0 };
    });
  }

  clear(boardId: string) {
    return this.transaction(() => {
      const board = this.board(boardId);
      this.sql.exec("DELETE FROM droew_tiles WHERE board = ?", boardId);
      this.sql.exec("DELETE FROM droew_undo_tiles WHERE board = ?", boardId);
      this.sql.exec("DELETE FROM droew_actions WHERE board = ?", boardId);
      const revision = board.revision + 1;
      this.sql.exec("UPDATE droew_boards SET revision = ?, baseline = 0 WHERE id = ?", revision, boardId);
      return revision;
    });
  }

  seal(boardId: string) {
    this.transaction(() => {
      this.sql.exec("UPDATE droew_boards SET baseline = 1 WHERE id = ? AND EXISTS (SELECT 1 FROM droew_actions WHERE board = ?)", boardId, boardId);
      this.sql.exec("DELETE FROM droew_undo_tiles WHERE board = ?", boardId);
      this.sql.exec("DELETE FROM droew_actions WHERE board = ?", boardId);
    });
  }

  snapshot(boardId: string) {
    const board = [...this.sql.exec("SELECT revision FROM droew_boards WHERE id = ?", boardId)][0];
    if (!board) return { revision: 0, tiles: [] };
    if (typeof board.revision !== "number") throw new Error("Invalid drawing board.");
    const rows = [...this.sql.exec("SELECT tile, pixels FROM droew_tiles WHERE board = ? ORDER BY tile", boardId)];
    for (const row of rows) {
      if (typeof row.tile !== "number" || row.tile < 0 || row.tile >= MAX_TILES ||
          !(row.pixels instanceof ArrayBuffer) || row.pixels.byteLength !== TILE_SIZE * TILE_SIZE * 4) {
        throw new Error("Invalid stored drawing tile.");
      }

    }
    return { revision: board.revision, tiles: rows };
  }

  info(boardId: string) {
    const board = [...this.sql.exec("SELECT revision, baseline FROM droew_boards WHERE id = ?", boardId)][0];
    if (!board) return { revision: 0, undoCount: 0, hasDrawing: false };
    const count = [...this.sql.exec("SELECT COUNT(*) AS count FROM droew_actions WHERE board = ?", boardId)][0]?.count;
    if (typeof board.revision !== "number" || typeof board.baseline !== "number" || typeof count !== "number") throw new Error("Invalid drawing board.");
    return { revision: board.revision, undoCount: count, hasDrawing: board.baseline === 1 || count > 0 };
  }

  boardIds() {
    return [...this.sql.exec("SELECT id FROM droew_boards")].map(row => {
      if (typeof row.id !== "string") throw new Error("Invalid drawing board ID.");
      return row.id;
    });
  }

  beginSnapshot(boardId: string, owner: string, id: string, now: number) {
    return this.transaction(() => {
      this.sql.exec("DELETE FROM droew_snapshot_tiles WHERE snapshot IN (SELECT id FROM droew_snapshots WHERE touched < ?)", now - SNAPSHOT_IDLE_MS);
      this.sql.exec("DELETE FROM droew_snapshots WHERE touched < ?", now - SNAPSHOT_IDLE_MS);
      const count = [...this.sql.exec("SELECT COUNT(*) AS count FROM droew_snapshots")][0]?.count;
      if (typeof count !== "number") throw new Error("Invalid drawing snapshot count.");
      if (count >= 2) return null;
      const board = this.board(boardId);
      this.sql.exec("INSERT INTO droew_snapshots VALUES (?, ?, ?, ?, ?)", id, boardId, owner, board.revision, now);
      this.sql.exec("INSERT INTO droew_snapshot_tiles SELECT ?, tile, pixels FROM droew_tiles WHERE board = ?", id, boardId);
      return board.revision;
    });
  }

  snapshotChunk(id: string, owner: string, after: number, now: number) {
    return this.transaction(() => {
      const snapshot = [...this.sql.exec("SELECT board, revision FROM droew_snapshots WHERE id = ? AND owner = ?", id, owner)][0];
      if (!snapshot || typeof snapshot.board !== "string" || typeof snapshot.revision !== "number") return null;
      const tiles = [...this.sql.exec("SELECT tile, pixels FROM droew_snapshot_tiles WHERE snapshot = ? AND tile > ? ORDER BY tile LIMIT 16", id, after)];
      for (const tile of tiles) {
        if (typeof tile.tile !== "number" || tile.tile < 0 || tile.tile >= MAX_TILES ||
            !(tile.pixels instanceof ArrayBuffer) || tile.pixels.byteLength !== TILE_SIZE * TILE_SIZE * 4) {
          throw new Error("Invalid stored drawing snapshot.");
        }

      }
      const done = tiles.length < 16;
      if (done) {
        this.sql.exec("DELETE FROM droew_snapshot_tiles WHERE snapshot = ?", id);
        this.sql.exec("DELETE FROM droew_snapshots WHERE id = ?", id);
      } else this.sql.exec("UPDATE droew_snapshots SET touched = ? WHERE id = ?", now, id);
      return { board: snapshot.board, revision: snapshot.revision, tiles, done };
    });
  }

  cancelSnapshot(id: string, owner: string) {
    this.transaction(() => {
      this.sql.exec("DELETE FROM droew_snapshot_tiles WHERE snapshot IN (SELECT id FROM droew_snapshots WHERE id = ? AND owner = ?)", id, owner);
      this.sql.exec("DELETE FROM droew_snapshots WHERE id = ? AND owner = ?", id, owner);
    });
  }

  delete(boardId: string) {
    this.transaction(() => {
      this.sql.exec("DELETE FROM droew_snapshot_tiles WHERE snapshot IN (SELECT id FROM droew_snapshots WHERE board = ?)", boardId);
      this.sql.exec("DELETE FROM droew_snapshots WHERE board = ?", boardId);
      this.sql.exec("DELETE FROM droew_tiles WHERE board = ?", boardId);
      this.sql.exec("DELETE FROM droew_undo_tiles WHERE board = ?", boardId);
      this.sql.exec("DELETE FROM droew_actions WHERE board = ?", boardId);
      this.sql.exec("DELETE FROM droew_boards WHERE id = ?", boardId);
    });
  }
}

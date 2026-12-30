import assert from "node:assert/strict";
import { register } from "node:module";
import { test, type TestContext } from "node:test";

// Loading a save through the real Lobby object. Only the parts of the Workers runtime that this needs are imitated.
const runtime = "export class DurableObject { constructor(ctx, env) { this.ctx = ctx; this.env = env; } }";
register(`data:text/javascript,${encodeURIComponent(`export async function resolve(specifier, context, next) {
  return specifier === "cloudflare:workers"
    ? { url: ${JSON.stringify(`data:text/javascript,${encodeURIComponent(runtime)}`)}, shortCircuit: true }
    : next(specifier, context);
}`)}`);
(globalThis as any).WebSocket = { READY_STATE_OPEN: 1 };

interface Attachment { userId: string; username: string; isAuthenticated?: boolean; passwordHash?: string; isDisplay?: boolean; connectionActivated?: boolean }

async function lobbyWith(attachments: Attachment[], game = "kin") {
  const { Lobby } = await import("./lobby");
  const { MODULES } = await import("./games/registry");
  const stored = new Map<string, unknown>();
  const sent: Record<string, any>[] = [];
  const failures = { put: false };
  stored.set("state", { game, name: "Test", hostId: "u1", hostName: "Anna", data: MODULES[game].create() });
  const sockets = attachments.map(attachment => ({
    readyState: 1, deserializeAttachment: () => attachment, serializeAttachment: () => undefined, close: () => undefined,
    send: (text: string) => { sent.push(JSON.parse(text)); }
  }));
  const ready: Promise<unknown>[] = [];
  const ctx = {
    id: { toString: () => "test" },
    blockConcurrencyWhile: (run: () => Promise<unknown>) => { ready.push(run()); },
    getWebSockets: () => sockets,
    storage: {
      get: async (key: string) => structuredClone(stored.get(key)),
      put: async (key: string, value: unknown) => {
        if (failures.put) throw new Error("too large");
        stored.set(key, structuredClone(value));
      },
      delete: async (key: string) => stored.delete(key),
      setAlarm: async () => undefined,
      deleteAlarm: async () => undefined
    }
  };
  const lobby = new Lobby(ctx as never, {} as never);
  await Promise.all(ready);
  const load = async (body: string, userId = "u1") => {
    const response = await lobby.fetch(new Request("https://lobby/load", { method: "POST", headers: { "x-user-id": userId }, body }));
    return { status: response.status, error: response.status === 204 ? null : (await response.json() as { error: string }).error };
  };
  const download = async (userId: string) => {
    const response = await lobby.fetch(new Request("https://lobby/save", { headers: { "x-user-id": userId } }));
    return { status: response.status, body: await response.json() as any };
  };
  // The game as the lobby has it in memory, and as it is stored.
  const current = () => (lobby as any).state.data;
  return { load, download, sent, failures, current, saved: () => (stored.get("state") as any).data };
}

const anna: Attachment = { userId: "u1", username: "Anna", isAuthenticated: true, connectionActivated: true };

// A game that has just started, as the browser uploads it.
async function save() {
  const { createState, dispatch } = await import("./games/kin/engine");
  const { saveRest } = await import("./games/kin/saves");
  const state = createState(3);
  const actor = { id: "u1", username: "Anna", isHost: true };
  for (const type of ["join", "start"]) assert.equal(dispatch(state, { type, actor }), null);
  return { ...saveRest(state), terrain: state.tiles.map(tile => tile.terrain), buildings: [], armies: [], items: [], history: [] };
}

test("a loaded game replaces the one in the lobby, is stored and is sent to everybody", async () => {
  const { load, sent, current, saved } = await lobbyWith([anna]);
  assert.deepEqual(await load(JSON.stringify(await save())), { status: 204, error: null });
  assert.equal(current().phase, "draft");
  assert.equal(saved().phase, "draft");
  assert.equal(sent.at(-1)!.type, "snapshot");
  assert.equal(sent.at(-1)!.phase, "draft");
});

test("only somebody who is in the lobby can load a game", async () => {
  const people: Attachment[] = [
    anna,
    { userId: "locked", username: "Locked", passwordHash: "hash", isAuthenticated: false },
    { userId: "screen", username: "Screen", isAuthenticated: true, isDisplay: true, connectionActivated: true }
  ];
  const { load, current, sent } = await lobbyWith(people);
  const text = JSON.stringify(await save());
  for (const user of ["stranger", "locked", "screen", ""]) assert.equal((await load(text, user)).status, 403, user);
  assert.equal(current().phase, "lobby");
  assert.equal(sent.length, 0);
});

test("somebody in the lobby can save a game that has started; nobody else gets it", async () => {
  const { load, download, current } = await lobbyWith([
    anna,
    { userId: "locked", username: "Locked", passwordHash: "hash", isAuthenticated: false },
    { userId: "screen", username: "Screen", isAuthenticated: true, isDisplay: true, connectionActivated: true }
  ]);
  assert.deepEqual(await download("u1"), { status: 400, body: { error: "There is no game to save yet." } });
  await load(JSON.stringify(await save()));
  for (const user of ["stranger", "locked", "screen", ""]) {
    const { status, body } = await download(user);
    assert.equal(status, 403, user);
    assert.deepEqual(Object.keys(body), ["error"]);
  }
  const { status, body } = await download("u1");
  assert.equal(status, 200);
  assert.equal(body.save.phase, "draft");
  assert.deepEqual(body.world.board, current().tiles.map((tile: { terrain: string }) => tile.terrain));
});

test("the current game stays when the file is wrong", async () => {
  const { load, current, saved, sent } = await lobbyWith([anna]);
  const before = current();
  const unreadable = await load("{ nope");
  assert.equal(unreadable.status, 400);
  assert.match(unreadable.error!, /could not be read/);
  const wrong = await load(JSON.stringify({ ...await save(), round: -1 }));
  assert.equal(wrong.status, 400);
  assert.match(wrong.error!, /round must be/);
  assert.equal(current(), before);
  assert.equal(saved().phase, "lobby");
  assert.equal(sent.length, 0);
});

test("the current game stays when the loaded one cannot be stored", async (context: TestContext) => {
  context.mock.method(console, "error", () => undefined);
  const { load, current, failures, sent } = await lobbyWith([anna]);
  const before = current();
  failures.put = true;
  const result = await load(JSON.stringify(await save()));
  assert.equal(result.status, 413);
  assert.match(result.error!, /too large/);
  assert.equal(current(), before);
  assert.equal(sent.length, 0);
});

test("a game without save files refuses to load one", async () => {
  const { load } = await lobbyWith([anna], "tetris");
  const result = await load("{}");
  assert.equal(result.status, 400);
  assert.match(result.error!, /cannot load/);
});

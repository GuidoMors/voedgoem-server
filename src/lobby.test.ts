import assert from "node:assert/strict";
import { test } from "node:test";
import {
  isLobbyAuthenticated,
  passwordFailure,
  shouldCommitDisconnect,
  shouldActivateSocket,
  shouldDisconnectSocket,
  shouldHandleLobbyPassword,
  acceptLobbyPassword,
  isDisplaySocket,
  isParticipatingSocket,
  canManageBots,
  gameActionError,
  canKickLobbyMember,
  botSnapshotsForAdmin,
  removeBotMembership,
  lobbySummaryFields,
  humanResultPlayers,
  omitSentFields,
  omitSentLogEntries
} from "./lobby-helpers";

test("Drawing errors identify the affected player or controlled bot", () => {
  assert.deepEqual(gameActionError("droewgoem", "stroke", "player", "Drawing limit reached."), {
    type: "error", message: "Drawing limit reached.", action: "stroke", actorId: "player"
  });
  assert.deepEqual(gameActionError("droewgoem", "stroke", "bot-1", "Bot: Invalid stroke."), {
    type: "error", message: "Bot: Invalid stroke.", action: "stroke", actorId: "bot-1"
  });
  assert.deepEqual(gameActionError("droewgoem", "guess", "player", "Invalid guess."), {
    type: "error", message: "Invalid guess."
  });
  assert.deepEqual(gameActionError("other", "stroke", "player", "Invalid action."), {
    type: "error", message: "Invalid action."
  });
});

test("password protection remains unauthenticated until password succeeds", () => {
  assert.equal(isLobbyAuthenticated({ passwordHash: "stored", passwordAttempts: 0 }), false);
  assert.equal(isLobbyAuthenticated({ isAuthenticated: true, passwordHash: "stored" }), true);
  assert.equal(isLobbyAuthenticated({}), true);
});

test("five incorrect lobby passwords close the socket", () => {
  assert.deepEqual(passwordFailure(0), { close: false, attempts: 1 });
  assert.deepEqual(passwordFailure(3), { close: false, attempts: 4 });
  assert.deepEqual(passwordFailure(4), { close: true, attempts: 5 });
});

test("disconnect is committed only for the last authenticated socket", () => {
  assert.equal(shouldCommitDisconnect(true, true, true), true);
  assert.equal(shouldCommitDisconnect(true, false, false), false);
  assert.equal(shouldCommitDisconnect(true, true, false), false);
  assert.equal(shouldCommitDisconnect(false, true, false), false);
});

test("human result filtering excludes every bot id", () => {
  const players = [
    { userId: "user-1", role: "player", won: true },
    { userId: "bot-1", role: "player", won: false },
    { userId: "bot-20", role: "player", won: false }
  ];
  assert.deepEqual(humanResultPlayers(players), [players[0]]);
});

test("first socket activates while duplicate and display sockets do not", () => {
  assert.equal(shouldActivateSocket(true, false, false), true);
  assert.equal(shouldActivateSocket(true, false, true), false);
  assert.equal(shouldActivateSocket(true, true, false), false);
  assert.equal(shouldActivateSocket(false, false, false), false);
});

test("disconnect occurs only after the final activated socket closes", () => {
  assert.equal(shouldDisconnectSocket(true, true, false, 0), true);
  assert.equal(shouldDisconnectSocket(true, true, false, 1), false);
  assert.equal(shouldDisconnectSocket(true, true, true, 0), false);
  assert.equal(shouldDisconnectSocket(false, true, false, 0), false);
  assert.equal(shouldDisconnectSocket(true, false, false, 0), false);
});

test("password messages are handled only before authentication", () => {
  assert.equal(shouldHandleLobbyPassword(false, "lobby:password", "secret", true), true);
  assert.equal(shouldHandleLobbyPassword(true, "lobby:password", "secret", true), false);
  assert.equal(shouldHandleLobbyPassword(false, "chat:send", "secret", true), false);
  assert.equal(shouldHandleLobbyPassword(false, "lobby:password", 123, true), false);
  assert.equal(shouldHandleLobbyPassword(false, "lobby:password", "secret", false), false);
});

test("successful password authentication clears password state", () => {
  assert.deepEqual(acceptLobbyPassword({
    passwordHash: "stored",
    passwordAttempts: 4
  }), {
    isAuthenticated: true,
    passwordHash: undefined,
    passwordAttempts: undefined
  });
});

test("display sockets never participate or activate", () => {
  assert.equal(isDisplaySocket({ isDisplay: true }), true);
  assert.equal(isDisplaySocket({ isDisplay: false }), false);
  assert.equal(isParticipatingSocket(true, true), false);
  assert.equal(isParticipatingSocket(true, false), true);
  assert.equal(isParticipatingSocket(false, false), false);
});

test("hosts and admins can kick lobby members", () => {
  assert.equal(canKickLobbyMember(true, false), true);
  assert.equal(canKickLobbyMember(false, true), true);
  assert.equal(canKickLobbyMember(true, true), true);
  assert.equal(canKickLobbyMember(false, false), false);
});

test("only admins can manage bots and receive bot snapshots", () => {
  assert.equal(canManageBots(true), true);
  assert.equal(canManageBots(false), false);
  assert.equal(botSnapshotsForAdmin(false, [{ id: "bot-1" }], id => ({ id })), null);
  assert.deepEqual(
    botSnapshotsForAdmin(true, [{ id: "bot-1" }, { id: "bot-2" }], id => ({ id })),
    { "bot-1": { id: "bot-1" }, "bot-2": { id: "bot-2" } }
  );
});

test("bot removal uses kick membership cleanup instead of view disconnect cleanup", () => {
  let kicked = false;
  let disconnected = false;
  const game = {
    kick: (_state: unknown, botId: string) => {
      kicked = botId === "bot-1";
      return kicked;
    },
    disconnect: (_state: unknown, _botId: string) => {
      disconnected = true;
      return false;
    }
  };

  assert.equal(removeBotMembership(game, {}, "bot-1"), true);
  assert.equal(kicked, true);
  assert.equal(disconnected, false);

  const disconnectOnly = {
    disconnect: (_state: unknown, botId: string) => botId === "bot-2"
  };
  assert.equal(removeBotMembership(disconnectOnly, {}, "bot-2"), true);
});

test("lobby summary exposes aggregate counts without player details", () => {
  const lifecycle = {
    connectionsActivated: 2,
    disconnects: 1
  };
  assert.deepEqual(lobbySummaryFields(4, 3, lifecycle), {
    playerCount: 4,
    pendingResultCount: 3,
    lifecycle
  });
});

test("stable snapshot fields are sent once per connection and again when they change", () => {
  const grid = [["floor1"]];
  const sent = new Map<string, unknown>();
  const snapshot = { grid, timer: 1, botViews: { "bot-1": { grid, role: "x" } } };
  const first = omitSentFields(snapshot, ["grid"], sent);
  assert.equal(first.grid, grid);
  assert.equal(first.unchanged, undefined);
  assert.deepEqual(first.botViews, { "bot-1": { role: "x" } });
  const second = omitSentFields({ grid, timer: 2 }, ["grid"], sent);
  assert.deepEqual(second, { timer: 2, unchanged: ["grid"] });
  const changed = omitSentFields({ grid: [["table1"]], timer: 3 }, ["grid"], sent);
  assert.deepEqual(changed.grid, [["table1"]]);
  assert.deepEqual(omitSentFields({ grid }, ["grid"], new Map()).grid, grid, "another connection gets its own copy");
  assert.equal(snapshot.grid, grid, "the original snapshot is untouched");
});

test("log entries are sent once per connection, also for each bot's view", () => {
  const sent = new Map<string, Set<number>>();
  const view = (ids: number[], bot = ids) => ({ messages: ids.map(id => ({ id })), botViews: { "bot-1": { messages: bot.map(id => ({ id })) } } });
  assert.deepEqual(omitSentLogEntries(view([1, 2]), ["messages"], sent), view([1, 2]));
  assert.deepEqual(omitSentLogEntries(view([2, 3], [1, 2]), ["messages"], sent), {
    logChanges: { messages: { added: [{ id: 3 }], removed: [1] } },
    botViews: { "bot-1": { logChanges: { messages: { added: [], removed: [] } } } }
  });
  assert.deepEqual(omitSentLogEntries(view([2, 3]), ["messages"], new Map()), view([2, 3]), "another connection gets everything");
});

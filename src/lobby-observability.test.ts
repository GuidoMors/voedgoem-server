import assert from "node:assert/strict";
import { test } from "node:test";
import {
  createLobbyLifecycleCounters,
  logLobbyEvent
} from "./lobby-observability";

test("lobby lifecycle counters start at zero", () => {
  assert.deepEqual(createLobbyLifecycleCounters(), {
    connectionsActivated: 0,
    duplicateConnectionsIgnored: 0,
    displaysOpened: 0,
    disconnects: 0,
    passwordFailures: 0,
    passwordSuccesses: 0,
    passwordSocketsClosed: 0,
    resultFlushes: 0,
    resultFlushFailures: 0,
    alarmFailures: 0
  });
});

test("structured lobby event contains required operational fields", () => {
  const originalLog = console.log;
  let captured: string | undefined;
  console.log = (value?: unknown) => {
    captured = String(value);
  };
  try {
    logLobbyEvent("lobby-1", "connection_activated", { userId: "user-1" });
  } finally {
    console.log = originalLog;
  }

  assert.ok(captured);
  const event = JSON.parse(captured);
  assert.equal(event.component, "lobby");
  assert.equal(event.lobbyId, "lobby-1");
  assert.equal(event.event, "connection_activated");
  assert.equal(event.userId, "user-1");
});

test("lobby event helper does not add sensitive fields implicitly", () => {
  const originalLog = console.log;
  let captured: string | undefined;
  console.log = (value?: unknown) => {
    captured = String(value);
  };
  try {
    logLobbyEvent("lobby-2", "lobby_password_failed", { attempts: 2 });
  } finally {
    console.log = originalLog;
  }

  assert.ok(captured);
  const event = JSON.parse(captured);
  assert.equal("password" in event, false);
  assert.equal("passwordHash" in event, false);
  assert.equal("token" in event, false);
  assert.equal(event.attempts, 2);
});

test("counter fields remain aggregate and numeric", () => {
  const counters = createLobbyLifecycleCounters();
  counters.connectionsActivated++;
  counters.passwordFailures += 3;
  counters.resultFlushFailures++;
  assert.equal(counters.connectionsActivated, 1);
  assert.equal(counters.passwordFailures, 3);
  assert.equal(counters.resultFlushFailures, 1);
  assert.equal(Object.values(counters).every(value => Number.isInteger(value)), true);
});

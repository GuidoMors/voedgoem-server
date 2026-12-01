export interface LobbyLifecycleCounters {
  connectionsActivated: number;
  duplicateConnectionsIgnored: number;
  displaysOpened: number;
  disconnects: number;
  passwordFailures: number;
  passwordSuccesses: number;
  passwordSocketsClosed: number;
  resultFlushes: number;
  resultFlushFailures: number;
  alarmFailures: number;
}

export const createLobbyLifecycleCounters = (): LobbyLifecycleCounters => ({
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

export function logLobbyEvent(
  lobbyId: string,
  event: string,
  fields: Record<string, unknown> = {}
) {
  console.log(JSON.stringify({
    component: "lobby",
    lobbyId,
    event,
    ...fields
  }));
}

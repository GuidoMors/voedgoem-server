export interface LobbyAttachmentState {
  isAuthenticated?: boolean;
  passwordHash?: string;
  isDisplay?: boolean;
}

export const isLobbyAuthenticated = (who: LobbyAttachmentState) =>
  who.isAuthenticated ?? !who.passwordHash;

export function gameActionError(game: string, action: unknown, actorId: string, message: string) {
  const drawingError = game === "droewgoem" && action === "stroke";
  return { type: "error", message, ...(drawingError ? { action: "stroke", actorId } : {}) };
}

export function passwordFailure(attempts: number) {
  const nextAttempts = attempts + 1;
  return { close: nextAttempts >= 5, attempts: nextAttempts };
}

export function shouldHandleLobbyPassword(
  authenticated: boolean,
  messageType: unknown,
  password: unknown,
  hasPasswordHash: boolean
) {
  if (authenticated) return false;
  return messageType === "lobby:password" &&
    typeof password === "string" &&
    hasPasswordHash;
}

export function acceptLobbyPassword(who: LobbyAttachmentState & {
  passwordAttempts?: number;
  passwordHash?: string;
}) {
  return {
    isAuthenticated: true,
    passwordHash: undefined,
    passwordAttempts: undefined
  };
}

export function shouldCommitDisconnect(
  authenticated: boolean,
  noRemainingUserSockets: boolean,
  disconnectChangedState: boolean
) {
  return authenticated && noRemainingUserSockets && disconnectChangedState;
}

export function shouldActivateSocket(
  authenticated: boolean,
  isDisplay: boolean,
  connectionActivated: boolean
) {
  return authenticated && !isDisplay && !connectionActivated;
}

export function shouldDisconnectSocket(
  connectionActivated: boolean,
  authenticated: boolean,
  isDisplay: boolean,
  remainingActivatedSocketCount: number
) {
  return connectionActivated &&
    authenticated &&
    !isDisplay &&
    remainingActivatedSocketCount === 0;
}

export function humanResultPlayers<T extends { userId: string }>(players: T[]) {
  return players.filter(player => !player.userId.startsWith("bot-"));
}

export function isDisplaySocket(who: LobbyAttachmentState) {
  return who.isDisplay === true;
}

export function isParticipatingSocket(
  authenticated: boolean,
  isDisplay: boolean
) {
  return authenticated && !isDisplay;
}

export function canManageBots(isAdmin: boolean) {
  return isAdmin;
}

export function canKickLobbyMember(isHost: boolean, isAdmin: boolean) {
  return isHost || isAdmin;
}

export function botSnapshotsForAdmin(
  isAdmin: boolean,
  bots: Array<{ id: string }>,
  snapshot: (botId: string) => Record<string, unknown>
) {
  if (!isAdmin) return null;
  return Object.fromEntries(bots.map(bot => [bot.id, snapshot(bot.id)]));
}

// Leaves out the stable fields this connection already has, and lists them so the client keeps its own copy.
// `sent` remembers what the connection has; call this only for a snapshot that is really sent.
export function omitSentFields(
  snapshot: Record<string, unknown>,
  fields: readonly string[],
  sent: Map<string, unknown>
) {
  const result = { ...snapshot };
  const unchanged: string[] = [];
  for (const field of fields) {
    if (sent.has(field) && sent.get(field) === snapshot[field]) {
      delete result[field];
      unchanged.push(field);
    } else {
      sent.set(field, snapshot[field]);
    }
  }
  if (unchanged.length) result.unchanged = unchanged;
  // A bot's view is shown on top of the main snapshot, so it never needs its own copy.
  if (snapshot.botViews && typeof snapshot.botViews === "object") {
    result.botViews = Object.fromEntries(Object.entries(snapshot.botViews as Record<string, Record<string, unknown>>)
      .map(([id, view]) => [id, Object.fromEntries(Object.entries(view).filter(([key]) => !fields.includes(key)))]));
  }
  return result;
}

interface LogEntry { id: number }

// Replaces each log field the connection already has by the entries added and the ids removed since then.
// `sent` remembers the ids per field; call this only for a snapshot that is really sent.
export function omitSentLogEntries(
  snapshot: Record<string, unknown>,
  fields: readonly string[],
  sent: Map<string, Set<number>>,
  prefix = ""
): Record<string, unknown> {
  const result = { ...snapshot };
  const logChanges: Record<string, { added: LogEntry[]; removed: number[] }> = {};
  for (const field of fields) {
    const entries = snapshot[field];
    if (!Array.isArray(entries)) continue;
    const key = prefix + field;
    const previous = sent.get(key);
    const ids = new Set((entries as LogEntry[]).map(entry => entry.id));
    sent.set(key, ids);
    if (!previous) continue;
    delete result[field];
    logChanges[field] = {
      added: (entries as LogEntry[]).filter(entry => !previous.has(entry.id)),
      removed: [...previous].filter(id => !ids.has(id))
    };
  }
  if (Object.keys(logChanges).length) result.logChanges = logChanges;
  if (snapshot.botViews && typeof snapshot.botViews === "object") {
    result.botViews = Object.fromEntries(Object.entries(snapshot.botViews as Record<string, Record<string, unknown>>)
      .map(([id, view]) => [id, omitSentLogEntries(view, fields, sent, `${id}/`)]));
  }
  return result;
}

export function removeBotMembership(
  game: {
    kick?: (state: unknown, userId: string) => boolean;
    disconnect: (state: unknown, userId: string) => boolean;
  },
  state: unknown,
  botId: string
) {
  if (game.kick) return game.kick(state, botId);
  return game.disconnect(state, botId);
}

export function lobbySummaryFields(
  playerCount: number,
  pendingResultCount: number,
  lifecycle: Record<string, number>
) {
  return {
    playerCount,
    pendingResultCount,
    lifecycle
  };
}

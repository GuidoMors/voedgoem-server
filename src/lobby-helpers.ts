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

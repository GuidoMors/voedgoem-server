import { DurableObject } from "cloudflare:workers";
import { parseStoredAvatar, type Avatar } from "./avatar";
import { verifyPassword } from "./auth";
import type { Env } from "./env";
import { DISPLAY_VIEWER } from "./viewer";
import { MODULES } from "./games/registry";
import type { Actor, DrawingEvent } from "./games/types";
import { canViewDrawing, drawingReferences, reconcileDrawingMetadata, type DroewgoemState } from "./games/droewgoem/index";
import { DrawingTileStore } from "./games/droewgoem/tile-store";
import { isDrawingTileCursor } from "./games/droewgoem/raster";
import { flushPendingGameResults, type PendingGameResult } from "./game-results";
import {
  acceptLobbyPassword,
  botSnapshotsForAdmin,
  canKickLobbyMember,
  canManageBots,
  gameActionError,
  humanResultPlayers,
  isDisplaySocket,
  isLobbyAuthenticated,
  isParticipatingSocket,
  omitSentFields,
  omitSentLogEntries,
  passwordFailure,
  removeBotMembership,
  shouldHandleLobbyPassword
} from "./lobby-helpers";
import {
  createLobbyLifecycleCounters,
  logLobbyEvent,
  type LobbyLifecycleCounters
} from "./lobby-observability";

interface Bot {
  id: string;
  username: string;
  forcePass?: boolean;
}

interface State {
  game: string;
  name: string;
  hostId: string;
  hostName: string;
  data: unknown;
  bots?: Bot[];
  nextBot?: number;
  // Admin test bots take their own moves when the game supports it.
  autoBots?: boolean;
  // Avatars of people who connected, so players keep theirs while temporarily offline.
  avatars?: Record<string, Avatar>;
  pendingGameResults?: PendingGameResult[];
  matchSequence?: number;
}

interface ChatMessage {
  id: string;
  username: string;
  text: string;
  createdAt: number;
}

interface Attachment {
  userId: string;
  username: string;
  isAdmin?: boolean;
  isDisplay?: boolean;
  isAuthenticated?: boolean;
  connectionActivated?: boolean;
  passwordHash?: string;
  passwordAttempts?: number;
  avatar?: Avatar;
  // The client keeps stable snapshot fields itself, so they need not be repeated.
  keepsStableFields?: boolean;
  // The client keeps log fields, such as messages, and only needs what changed in them.
  keepsLogs?: boolean;
}

const isAuthenticated = (who: Attachment) => isLobbyAuthenticated(who);

const MAX_BOTS = 20;

// Room for the largest Kin barter: two written promises, every new treaty and all characters stay under 2,700 characters.
const MAX_MESSAGE_LENGTH = 4000;
const MAX_CHAT_MESSAGE_LENGTH = 500;
const MAX_CHAT_MESSAGES = 100;
const CHAT_RETENTION_MS = 30 * 24 * 60 * 60 * 1000;
const VOLATILE_BROADCAST_MS = 100;

export class Lobby extends DurableObject<Env> {
  private readonly runtimeEnv: Env;
  private state: State | null = null;
  private lifecycleCounters: LobbyLifecycleCounters = createLobbyLifecycleCounters();
  private chatMessages: ChatMessage[] = [];
  private lastChatByUser = new Map<string, number>();
  // Stable snapshot fields each connection already has. Empty after a restart, so they are then sent again.
  private sentFields = new WeakMap<WebSocket, Map<string, unknown>>();
  private sentLogs = new WeakMap<WebSocket, Map<string, Set<number>>>();
  // Drawing loads each connection has started, so that they can be released when it closes.
  private drawingLoads = new WeakMap<WebSocket, Set<string>>();
  private lastVolatileBroadcast = 0;
  private volatileTimer: ReturnType<typeof setTimeout> | null = null;
  private drawingStore: DrawingTileStore | null = null;
  private sealedDrawings = new Set<string>();

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    this.runtimeEnv = env;
    ctx.blockConcurrencyWhile(() => this.load());
  }

  private tickTimer: ReturnType<typeof setTimeout> | null = null;
  private tickDue = 0;

  // Games with a real-time loop (e.g. team Tetris gravity) are ticked from here while they ask for it.
  private scheduleTick() {
    const state = this.state;
    if (!state) return;
    const wait = this.module().tickMs?.(state.data);
    if (wait == null) return;
    // Keep a pending timer unless the game now needs a tick sooner.
    if (this.tickTimer) {
      if (this.tickDue <= Date.now() + wait) return;
      clearTimeout(this.tickTimer);
    }
    this.tickDue = Date.now() + wait;
    this.tickTimer = setTimeout(() => {
      this.tickTimer = null;
      void this.runTick();
    }, wait);
  }

  private async runTick() {
    const state = this.state;
    if (!state) return;
    const game = this.module();
    const botOutcome = game.realtimeBots ? this.runAutoBots(state) : "ignore";
    const outcome = game.tick?.(state.data, () => new Set(this.connectedUserIds().keys()));
    if (outcome === "save" || botOutcome === "save") await this.commit();
    else if (outcome === "volatile" || botOutcome === "volatile") this.broadcastThrottled();
    this.scheduleTick();
  }

  private async load() {
    const ctx = this.ctx;
    const stored = await ctx.storage.get<any>("state");
    if (stored) {
      if ("data" in stored) {
        this.state = stored as State;
      } else {
        // Lobbies created before multiple games existed stored Tetris state flat.
        const { game, name, hostId, hostName, ...data } = stored;
        this.state = { game, name, hostId, hostName, data };
      }
      if (this.state?.game === "saboteur") this.state.game = "dworf";
      if (this.state) MODULES[this.state.game]?.migrate?.(this.state.data);
      if (this.state?.game === "droewgoem") {
        const game = this.state.data as DroewgoemState;
        const drawings = this.drawings();
        reconcileDrawingMetadata(game, id => drawings.info(id));
        this.cleanupDrawings();
      }
    }
    await this.loadChat();
    this.scheduleTick();
    await this.flushResultOutbox();
    await this.scheduleResultRetry();
  }

  private async loadChat() {
    const stored = await this.ctx.storage.get<ChatMessage[]>("chatMessages");
    const messages = Array.isArray(stored) ? stored : [];
    this.chatMessages = messages
      .filter(message => message && typeof message.text === "string" && typeof message.createdAt === "number" && message.createdAt + CHAT_RETENTION_MS > Date.now())
      .slice(-MAX_CHAT_MESSAGES);
    if (this.chatMessages.length !== messages.length) await this.persistChat();
    else await this.scheduleChatExpiry();
  }

  private async persistChat() {
    if (this.chatMessages.length) await this.ctx.storage.put("chatMessages", this.chatMessages);
    else await this.ctx.storage.delete("chatMessages");
    await this.scheduleChatExpiry();
  }

  private async scheduleChatExpiry() {
    await this.scheduleNextAlarm();
  }

  private async scheduleNextAlarm() {
    const chatExpiry = this.chatMessages[0]?.createdAt + CHAT_RETENTION_MS;
    const nextResultAttempt = this.state?.pendingGameResults
      ?.reduce((earliest, result) => Math.min(earliest, result.nextAttemptAt), Number.POSITIVE_INFINITY);
    const deadlines = [chatExpiry, nextResultAttempt].filter((deadline): deadline is number => Number.isFinite(deadline));
    if (!deadlines.length) {
      await this.ctx.storage.deleteAlarm();
      return;
    }
    try {
      await this.ctx.storage.setAlarm(Math.min(...deadlines));
    } catch (error) {
      this.lifecycleCounters.alarmFailures++;
      logLobbyEvent(this.ctx.id.toString(), "alarm_scheduling_failed", {
        error: error instanceof Error ? error.message : "unknown"
      });
    }
  }

  private async flushResultOutbox() {
    const state = this.state;
    if (!state?.pendingGameResults?.length) return;
    const previous = JSON.stringify(state.pendingGameResults);
    const flushed = await flushPendingGameResults(this.runtimeEnv.DB, state.pendingGameResults);
    this.lifecycleCounters.resultFlushes++;
    if (flushed.pending.length > 0) {
      this.lifecycleCounters.resultFlushFailures++;
      logLobbyEvent(this.ctx.id.toString(), "pending_results_remaining", {
        pendingCount: flushed.pending.length
      });
    }
    state.pendingGameResults = flushed.pending;
    if (JSON.stringify(state.pendingGameResults) !== previous) await this.save();
  }

  private async scheduleResultRetry() {
    await this.scheduleNextAlarm();
  }

  async alarm() {
    const previousLength = this.chatMessages.length;
    this.chatMessages = this.chatMessages.filter(message => message.createdAt + CHAT_RETENTION_MS > Date.now());
    if (this.chatMessages.length !== previousLength) {
      await this.persistChat();
      this.broadcastChatHistory();
    }
    await this.flushResultOutbox();
    await this.scheduleNextAlarm();
  }

  private broadcastChatHistory(target?: WebSocket) {
    const payload = JSON.stringify({ type: "chat:history", messages: this.chatMessages });
    const sockets = target ? [target] : this.ctx.getWebSockets();
    for (const ws of sockets) {
      if (ws.readyState !== WebSocket.READY_STATE_OPEN) continue;
      const who = ws.deserializeAttachment() as Attachment | null;
      if (!who || !isAuthenticated(who) || who.isDisplay) continue;
      try { ws.send(payload); } catch { /* socket is going away */ }
    }
  }

  private broadcastChatMessage(message: ChatMessage) {
    const payload = JSON.stringify({ type: "chat:message", message });
    for (const ws of this.ctx.getWebSockets()) {
      if (ws.readyState !== WebSocket.READY_STATE_OPEN) continue;
      const who = ws.deserializeAttachment() as Attachment | null;
      if (!who || !isAuthenticated(who) || who.isDisplay) continue;
      try { ws.send(payload); } catch { /* socket is going away */ }
    }
  }

  private async handleChatMessage(ws: WebSocket, who: Attachment, text: unknown) {
    if (typeof text !== "string") {
      try { ws.send(JSON.stringify({ type: "error", message: "Chat message must be text." })); } catch { /* socket is going away */ }
      return;
    }
    const normalized = text.trim();
    if (!normalized || normalized.length > MAX_CHAT_MESSAGE_LENGTH) {
      try { ws.send(JSON.stringify({ type: "error", message: `Chat messages must be 1-${MAX_CHAT_MESSAGE_LENGTH} characters.` })); } catch { /* socket is going away */ }
      return;
    }
    const now = Date.now();
    if (now - (this.lastChatByUser.get(who.userId) ?? 0) < 700) {
      try { ws.send(JSON.stringify({ type: "error", message: "Please wait before sending another chat message." })); } catch { /* socket is going away */ }
      return;
    }
    this.lastChatByUser.set(who.userId, now);
    const message: ChatMessage = { id: crypto.randomUUID(), username: who.username, text: normalized, createdAt: now };
    this.chatMessages.push(message);
    this.chatMessages = this.chatMessages.filter(item => item.createdAt + CHAT_RETENTION_MS > now).slice(-MAX_CHAT_MESSAGES);
    await this.persistChat();
    this.broadcastChatMessage(message);
  }

  private module() {
    return MODULES[this.state?.game ?? ""] ?? MODULES.tetris;
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === "/chat/ws") {
      if (request.headers.get("Upgrade") !== "websocket") return new Response("Expected a WebSocket upgrade.", { status: 426 });
      const userId = request.headers.get("x-user-id");
      const username = request.headers.get("x-username");
      if (!userId || !username) return new Response("Unauthorized", { status: 401 });
      const isDisplay = request.headers.get("x-is-display") === "1";
      if (isDisplay) return new Response("Display accounts cannot use chat.", { status: 403 });
      const pair = new WebSocketPair();
      const [client, server] = Object.values(pair);
      this.ctx.acceptWebSocket(server);
      server.serializeAttachment({ userId, username, isAuthenticated: true } satisfies Attachment);
      this.broadcastChatHistory(server);
      return new Response(null, { status: 101, webSocket: client });
    }

    if (url.pathname === "/summary" && request.method === "GET") {
      return new Response(JSON.stringify({
        playerCount: this.state ? this.module().participants(this.state.data).size : 0,
        memberIds: this.state ? [...this.module().participants(this.state.data)] : [],
        maxPlayers: this.state
          ? this.module().getMaxPlayers?.(this.state.data) ?? this.module().info.maxPlayers
          : this.module().info.maxPlayers,
        pendingResultCount: this.state?.pendingGameResults?.length ?? 0,
        lifecycle: this.lifecycleCounters
      }), {
        headers: { "Content-Type": "application/json" }
      });
    }

    if (url.pathname === "/kick" && request.method === "POST") {
      const userId = request.headers.get("x-user-id");
      if (!userId || !this.state) return new Response(null, { status: 400 });
      const game = this.module();
      if (game.kick) {
        if (!game.kick(this.state.data, userId)) return new Response(null, { status: 404 });
      } else {
        const outcome = game.handle(
          this.state.data,
          { userId: this.state.hostId, username: this.state.hostName, isHost: true, isAdmin: true },
          { type: "kick", userId },
          { connected: this.connectedUserIds() }
        );
        if (typeof outcome === "object" || outcome === "ignore") return new Response(null, { status: 404 });
      }
      await this.commit();
      return new Response(null, { status: 204 });
    }

    if (url.pathname === "/save") return this.saveData(request.headers.get("x-user-id") ?? "");
    if (url.pathname === "/load" && request.method === "POST") return this.loadSave(request);

    if (url.pathname === "/close") {
      for (const ws of this.ctx.getWebSockets()) {
        try { ws.close(1000, "Lobby closed"); } catch { /* already closed */ }
      }
      await this.ctx.storage.deleteAll();
      this.state = null;
      this.chatMessages = [];
      this.lifecycleCounters = createLobbyLifecycleCounters();
      return new Response(null, { status: 204 });
    }

    if (request.headers.get("Upgrade") !== "websocket") return new Response("Expected a WebSocket upgrade.", { status: 426 });

    const userId = request.headers.get("x-user-id");
    const username = request.headers.get("x-username");
    if (!userId || !username) return new Response("Unauthorized", { status: 401 });

    if (!this.state) {
      const game = request.headers.get("x-lobby-game") ?? "tetris";
      if (!MODULES[game]) return new Response("Unknown game", { status: 400 });
      this.state = {
        game,
        name: request.headers.get("x-lobby-name") ?? "Lobby",
        hostId: request.headers.get("x-host-id") ?? userId,
        hostName: request.headers.get("x-host-name") ?? username,
        data: MODULES[game].create()
      };
      await this.save();
    }

    const isDisplay = request.headers.get("x-is-display") === "1";
    const maxUsers = this.module().info.maxUsers;
    if (maxUsers && !isDisplay) {
      const present = this.connectedUserIds();
      if (!present.has(userId) && present.size >= maxUsers) return new Response("This lobby is full.", { status: 409 });
    }
    const avatar = isDisplay ? null : parseStoredAvatar(request.headers.get("x-avatar"));
    const passwordHash = request.headers.get("x-lobby-password-hash") ?? undefined;

    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({
      userId,
      username,
      isAdmin: request.headers.get("x-is-admin") === "1",
      isDisplay,
      isAuthenticated: !passwordHash || request.headers.get("x-is-lobby-host") === "1",
      connectionActivated: false,
      passwordHash: request.headers.get("x-is-lobby-host") === "1" ? undefined : passwordHash,
      avatar: avatar ?? undefined,
      keepsStableFields: request.headers.get("x-keeps-stable-fields") === "1",
      keepsLogs: request.headers.get("x-keeps-logs") === "1",
      passwordAttempts: 0
    } satisfies Attachment);
    if (passwordHash && request.headers.get("x-is-lobby-host") !== "1") {
      server.send(JSON.stringify({ type: "password_required" }));
    } else {
      await this.activateConnection(server);
    }
    return new Response(null, { status: 101, webSocket: client });
  }

  // Replaces the game by a save file that someone in the lobby uploaded. The current game stays when anything is wrong with it.
  // What a save file needs, for everybody in the lobby who plays or watches: the files show the secrets of all players on purpose.
  private saveData(userId: string): Response {
    const answer = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
    if (!this.state || !this.connectedUserIds().has(userId) || !this.authenticatedSocketsForUser(userId).length) return answer(403, { error: "Join the lobby before you save its game." });
    const save = this.module().save?.(this.state.data);
    return save ? answer(200, save) : answer(400, { error: "There is no game to save yet." });
  }

  private async loadSave(request: Request): Promise<Response> {
    const fail = (status: number, error: string) => new Response(JSON.stringify({ error }), { status, headers: { "Content-Type": "application/json" } });
    const userId = request.headers.get("x-user-id") ?? "";
    let data: unknown;
    try { data = await request.json(); } catch { return fail(400, "The save file could not be read."); }
    const state = this.state;
    const game = this.module();
    if (!state || !game.load) return fail(400, "This game cannot load save files.");
    const connected = this.connectedUserIds();
    const username = connected.get(userId);
    if (!username || !this.authenticatedSocketsForUser(userId).length) return fail(403, "Join the lobby before you load a game.");
    const loaded = game.load(data, connected, { userId, username });
    if ("error" in loaded) return fail(400, loaded.error);
    const previous = state.data;
    state.data = loaded.state;
    try {
      await this.save();
    } catch (error) {
      console.error("Could not store a loaded game.", error);
      state.data = previous;
      return fail(413, "This saved game is too large to load.");
    }
    // The loaded log can reuse ids of entries that connections already have.
    this.sentLogs = new WeakMap();
    await this.commit();
    return new Response(null, { status: 204 });
  }

  private async activateConnection(ws: WebSocket) {
    const who = ws.deserializeAttachment() as Attachment | null;
    if (!who) return;
    if (!isParticipatingSocket(isAuthenticated(who), isDisplaySocket(who)) || who.connectionActivated) {
      if (isAuthenticated(who) && isDisplaySocket(who)) {
        this.lifecycleCounters.displaysOpened++;
        logLobbyEvent(this.ctx.id.toString(), "display_connection_opened");
        this.broadcast();
        this.broadcastChatHistory(ws);
      }
      return;
    }

    const state = this.state!;
    const game = this.module();
    let prepared = false;
    if (game.prepareConnection) {
      try {
        prepared = await game.prepareConnection(state.data, who.userId, this.runtimeEnv);
      } catch (error) {
        console.error(`Could not prepare ${state.game} lobby connection.`, error);
        try {
          ws.send(JSON.stringify({ type: "error", message: "Could not load your lobby question. Please reconnect." }));
          ws.close(1011, "Could not prepare lobby connection");
        } catch { /* socket is going away */ }
        return;
      }
      if (this.state !== state || ws.readyState !== WebSocket.READY_STATE_OPEN) return;
    }

    const alreadyActivated = this.authenticatedSocketsForUser(who.userId).length > 0;
    if (alreadyActivated) {
      this.lifecycleCounters.duplicateConnectionsIgnored++;
      logLobbyEvent(this.ctx.id.toString(), "duplicate_connection_ignored", { userId: who.userId });
      who.connectionActivated = true;
      ws.serializeAttachment(who);
      await this.save();
      this.broadcast();
      this.broadcastAvatars();
      this.broadcastChatHistory(ws);
      return;
    }

    const connectionChanged = (game.connect?.(state.data, who.userId) ?? false) || prepared;
    who.connectionActivated = true;
    this.lifecycleCounters.connectionsActivated++;
    logLobbyEvent(this.ctx.id.toString(), "connection_activated", { userId: who.userId });
    ws.serializeAttachment(who);
    const avatars = (this.state!.avatars ??= {});
    if (who.isDisplay || !who.avatar) delete avatars[who.userId];
    else avatars[who.userId] = who.avatar;
    if (connectionChanged) await this.commit();
    else {
      await this.save();
      this.broadcast();
    }
    this.broadcastAvatars();
    this.broadcastChatHistory(ws);
  }

  async webSocketMessage(ws: WebSocket, raw: string | ArrayBuffer): Promise<void> {
    const state = this.state;
    if (typeof raw !== "string") return;
    const who = ws.deserializeAttachment() as Attachment | null;
    if (!who) return;
    if (raw.length > MAX_MESSAGE_LENGTH) {
      if (isAuthenticated(who)) try { ws.send(JSON.stringify({ type: "error", message: "That message is too long to send." })); } catch { /* socket is going away */ }
      return;
    }

    let message: Record<string, unknown>;
    try {
      const parsed = JSON.parse(raw);
      if (typeof parsed !== "object" || parsed === null) return;
      message = parsed as Record<string, unknown>;
    } catch {
      return;
    }

    if (!isAuthenticated(who)) {
      if (!shouldHandleLobbyPassword(false, message.type, message.password, !!who.passwordHash)) return;
      const password = message.password;
      if (typeof password !== "string" || !who.passwordHash) return;
      if (!(await verifyPassword(password, who.passwordHash))) {
        const failure = passwordFailure(who.passwordAttempts ?? 0);
        who.passwordAttempts = failure.attempts;
        this.lifecycleCounters.passwordFailures++;
        logLobbyEvent(this.ctx.id.toString(), "lobby_password_failed", {
          attempts: failure.attempts
        });
        if (failure.close) {
          this.lifecycleCounters.passwordSocketsClosed++;
          logLobbyEvent(this.ctx.id.toString(), "lobby_password_socket_closed", {
            attempts: failure.attempts
          });
          try { ws.close(1008, "Too many incorrect password attempts"); } catch { /* socket is going away */ }
          return;
        }
        ws.serializeAttachment(who);
        try { ws.send(JSON.stringify({ type: "password_required", message: "Incorrect password. Try again." })); } catch { /* socket is going away */ }
        return;
      }
      Object.assign(who, acceptLobbyPassword(who));
      ws.serializeAttachment(who);
      this.lifecycleCounters.passwordSuccesses++;
      logLobbyEvent(this.ctx.id.toString(), "lobby_password_succeeded");
      await this.activateConnection(ws);
      return;
    }
    if (message.type === "drawing:load" || message.type === "drawing:chunk" || message.type === "drawing:cancel") {
      if (state?.game === "droewgoem") this.handleDrawingRequest(ws, who, who.isDisplay ? DISPLAY_VIEWER : who.userId, message);
      return;
    }
    if (isDisplaySocket(who)) return;
    if (message.type === "avatar:update") {
      if (!state || !who) return;
      const avatar = parseStoredAvatar(typeof message.avatar === "string" ? message.avatar : JSON.stringify(message.avatar));
      if (!avatar) return;
      who.avatar = avatar;
      ws.serializeAttachment(who);
      const avatars = (state.avatars ??= {});
      avatars[who.userId] = avatar;
      await this.save();
      this.broadcastAvatars();
      return;
    }
    if (message.type === "chat:send") {
      await this.handleChatMessage(ws, who, message.text);
      return;
    }
    if (!state) return;

    const game = this.module();
    const hostId = state.hostId;
    const drawingEvents: DrawingEvent[] = [];
    const context = () => ({
      connected: this.connectedUserIds(),
      ...(state.game === "droewgoem" ? { drawing: {
        apply: (...args: Parameters<DrawingTileStore["apply"]>) => this.drawings().apply(...args),
        undo: (boardId: string) => this.drawings().undo(boardId),
        clear: (boardId: string) => this.drawings().clear(boardId),
        emit: (event: DrawingEvent) => drawingEvents.push(event)
      } } : {})
    });
    const handleAction = (actor: Actor, action: Record<string, unknown>) => {
      try {
        return game.handle(state.data, actor, action, context());
      } catch (error) {
        if (state.game !== "droewgoem" || !["stroke", "undo", "clear"].includes(String(action.type))) throw error;
        console.error("Could not save drawing action.", error);
        return { error: "Could not save the drawing. Please reconnect." };
      }
    };
    const prepareAction = async (actor: Actor, action: Record<string, unknown>) => {
      try {
        await game.prepare?.(state.data, actor, action, this.runtimeEnv);
        return true;
      } catch (error) {
        console.error(`Could not prepare ${state.game} game action.`, error);
        const message = state.game === "codenames" || state.game === "thirtyone"
          ? "Could not prepare that game action. Please try again."
          : "Could not load the latest game questions. Please try again.";
        try { ws.send(JSON.stringify({ type: "error", message })); } catch { /* socket is going away */ }
        return false;
      }
    };

    if (message.type === "kick") {
      if (!canKickLobbyMember(who.userId === hostId, !!who.isAdmin)) return;
      const userId = typeof message.userId === "string" ? message.userId : null;
      if (!userId) return;
      if (game.kick) {
        if (!game.kick(state.data, userId)) return;
      } else {
        const outcome = game.handle(
          state.data,
          { userId: who.userId, username: who.username, isHost: who.userId === hostId, isAdmin: !!who.isAdmin },
          { type: "kick", userId },
          context()
        );
        if (outcome === "ignore" || typeof outcome === "object") return;
      }
      await this.commit();
      return;
    }

    // Admin-only testing tools: manage bots and act on their behalf.
    if (message.type === "bot:add" || message.type === "bot:remove" || message.type === "bot:act" || message.type === "bot:join" || message.type === "bot:auto" || message.type === "bot:forcePass") {
      if (!canManageBots(!!who.isAdmin)) return;
      const bots = (state.bots ??= []);
      if (message.type === "bot:add") {
        if (bots.length >= MAX_BOTS) {
          try { ws.send(JSON.stringify({ type: "error", message: `At most ${MAX_BOTS} bots.` })); } catch { /* socket is going away */ }
          return;
        }
        const number = (state.nextBot = (state.nextBot ?? 0) + 1);
        bots.push({ id: `bot-${number}`, username: `Bot ${number}`, forcePass: true });
      } else if (message.type === "bot:auto") {
        state.autoBots = message.enabled === true;
        // A Cookaloor bot walks on in its last direction until it is told to stop.
        if (!state.autoBots && state.game === "cookaloor") {
          for (const bot of bots) {
            game.handle(state.data, { userId: bot.id, username: bot.username, isHost: false, isAdmin: false }, { type: "stop" }, { connected: context().connected });
          }
        }
      } else if (message.type === "bot:join") {
        if (game.snapshot(state.data, who.userId, new Set(context().connected.keys())).phase !== "lobby") {
          ws.send(JSON.stringify({ type: "error", message: "Bots can only join before the game starts." }));
          return;
        }
        // Every spectating bot takes a random open spot, as if it had pressed a join button itself.
        const connected = new Map(context().connected);
        for (const bot of bots) connected.set(bot.id, bot.username);
        let joined = false;
        for (const bot of [...bots].sort(() => Math.random() - 0.5)) {
          const spots = game.openSpots?.(state.data, bot.id) ?? [];
          if (!spots.length) continue;
          const spot = spots[Math.floor(Math.random() * spots.length)];
          const actor = { userId: bot.id, username: bot.username, isHost: false, isAdmin: false };
          if (!await prepareAction(actor, spot)) {
            if (joined) await this.commit();
            return;
          }
          const outcome = game.handle(state.data, actor, spot, { connected });
          if (outcome === "save" || outcome === "volatile") joined = true;
        }
      } else {
        const bot = bots.find(item => item.id === message.botId);
        if (!bot) return;
        if (message.type === "bot:forcePass") {
          if (state.game !== "kin" || typeof message.enabled !== "boolean") {
            ws.send(JSON.stringify({ type: "error", message: "Choose a valid Kin bot play mode." }));
            return;
          }
          if (message.enabled) {
            const snapshot = game.snapshot(state.data, bot.id, new Set(context().connected.keys()));
            const world = snapshot.world as { play?: { turn: string } } | undefined;
            if (world?.play?.turn === bot.id) {
              const outcome = game.handle(state.data, { userId: bot.id, username: bot.username, isHost: false, isAdmin: false }, { type: "pass" }, context());
              if (typeof outcome === "object") {
                ws.send(JSON.stringify({ type: "error", message: `${bot.username}: ${outcome.error}` }));
                return;
              }
            }
          }
          bot.forcePass = message.enabled;
        } else if (message.type === "bot:remove") {
          const removed = removeBotMembership(game as Parameters<typeof removeBotMembership>[0], state.data, bot.id);
          // A game that refuses to lose a player keeps its bot, or nobody could play that seat any more.
          if (!removed && state.game === "kin" && game.participants(state.data).has(bot.id)) {
            ws.send(JSON.stringify({ type: "error", message: `${bot.username} cannot be removed while the game is running.` }));
            return;
          }
          state.bots = bots.filter(item => item.id !== bot.id);
        } else {
          const inner = message.message;
          if (typeof inner !== "object" || inner === null || Array.isArray(inner)) return;
          const actor = { userId: bot.id, username: bot.username, isHost: false, isAdmin: false };
          const action = inner as Record<string, unknown>;
          if (action.type === "drawing:load" || action.type === "drawing:chunk" || action.type === "drawing:cancel") {
            if (state.game === "droewgoem") this.handleDrawingRequest(ws, who, bot.id, action);
            return;
          }
          if (!await prepareAction(actor, action)) return;
          const outcome = handleAction(actor, action);
          if (outcome === "ignore") return;
          if (typeof outcome === "object") {
            const error = gameActionError(state.game, action.type, actor.userId, `${bot.username}: ${outcome.error}`);
            try { ws.send(JSON.stringify(error)); } catch { /* socket is going away */ }
            if (error.action === "stroke") this.broadcastThrottled();
            return;
          }
          for (const event of drawingEvents) this.broadcastDrawing(event);
          if (outcome === "volatile") {
            if (drawingEvents.length) this.scheduleTick();
            else this.broadcastThrottled();
            return;
          }
        }
      }
      await this.commit();
      return;
    }

    const actor = { userId: who.userId, username: who.username, isHost: who.userId === hostId, isAdmin: !!who.isAdmin };
    if (!await prepareAction(actor, message)) return;
    const outcome = handleAction(actor, message);
    if (outcome === "ignore") return;
    if (typeof outcome === "object") {
      const error = gameActionError(state.game, message.type, actor.userId, outcome.error);
      try { ws.send(JSON.stringify(error)); } catch { /* socket is going away */ }
      if (error.action === "stroke") this.broadcastThrottled();
      return;
    }
    for (const event of drawingEvents) this.broadcastDrawing(event);
    if (outcome === "volatile") {
      if (drawingEvents.length) this.scheduleTick();
      else this.broadcastThrottled();
      return;
    }
    if (state.game === "cookaloor" && message.type === "start" && outcome === "save") {
      await this.save();
      this.broadcast();
    }
    await this.commit();
  }

  // Saves, stores a just-finished game's results for statistics (humans only), then broadcasts.
  // Lets autopiloted bots keep moving until none of them has anything left to do.
  private runAutoBots(state: State): "ignore" | "volatile" | "save" {
    const game = this.module();
    const bots = state.bots ?? [];
    if (!state.autoBots || !game.botMove || !bots.length) return "ignore";
    let result: "ignore" | "volatile" | "save" = "ignore";
    const connected = new Map(this.connectedUserIds());
    for (const bot of bots) connected.set(bot.id, bot.username);
    for (let step = 0; step < 500; step++) {
      let moved = false;
      for (const bot of bots) {
        const move = game.botMove(state.data, bot.id, { forcePass: bot.forcePass !== false });
        if (!move) continue;
        const outcome = game.handle(state.data, { userId: bot.id, username: bot.username, isHost: false, isAdmin: false }, move, { connected });
        if (outcome !== "save" && outcome !== "volatile") continue;
        moved = true;
        if (outcome === "save" || result === "ignore") result = outcome;
      }
      if (!moved) break;
    }
    return result;
  }

  private async commit() {
    const state = this.state;
    if (state) this.runAutoBots(state);
    const result = state ? this.module().takeResult?.(state.data) : null;
    if (state && result) {
      const humans = humanResultPlayers(result.players);
      if (humans.length || result.cookaloorHighScore) {
        const matchSequence = (state.matchSequence ?? 0) + 1;
        state.matchSequence = matchSequence;
        const resultId = result.resultId ?? `${state.game}:${this.ctx.id.toString()}:${matchSequence}`;
        const pending = state.pendingGameResults ??= [];
        if (!pending.some(entry => entry.resultId === resultId)) {
          const now = Date.now();
          pending.push({
            resultId,
            game: state.game,
            players: humans,
            cookaloorHighScore: result.cookaloorHighScore,
            attempts: 0,
            nextAttemptAt: now
          });
        }
      }
    }
    await this.save();
    this.cleanupDrawings();
    await this.flushResultOutbox();
    await this.scheduleResultRetry();
    this.broadcast();
  }

  async webSocketClose(ws: WebSocket, code: number): Promise<void> {
    try { ws.close(code === 1005 ? 1000 : code, "closing"); } catch { /* already closed */ }
    await this.handleDisconnect(ws);
  }

  async webSocketError(ws: WebSocket): Promise<void> {
    await this.handleDisconnect(ws);
  }

  private async handleDisconnect(closing: WebSocket) {
    // Navigating away, closing a tab, and losing network activity are "leave"
    // views, not removal from the game. Only explicit host kick or player
    // leave/unseat actions may change game membership.
    this.releaseDrawingLoads(closing);
    this.broadcast(closing);
  }

  private releaseDrawingLoads(ws: WebSocket) {
    const loads = this.drawingLoads.get(ws);
    const who = ws.deserializeAttachment() as Attachment | null;
    if (!loads?.size || !who || this.state?.game !== "droewgoem") return;
    this.drawingLoads.delete(ws);
    try {
      for (const id of loads) this.drawings().cancelSnapshot(id, who.userId);
    } catch (error) {
      console.error("Could not release drawing loads.", error);
    }
  }

  private authenticatedSocketsForUser(userId: string, exclude?: WebSocket) {
    return this.ctx.getWebSockets().filter(ws => {
      if (ws === exclude || ws.readyState !== WebSocket.READY_STATE_OPEN) return false;
      const who = ws.deserializeAttachment() as Attachment | null;
      return !!who &&
        who.userId === userId &&
        isAuthenticated(who) &&
        !who.isDisplay &&
        who.connectionActivated === true;
    });
  }

  private connectedUserIds(exclude?: WebSocket) {
    const ids = new Map<string, string>();
    for (const ws of this.ctx.getWebSockets()) {
      if (ws === exclude || ws.readyState !== WebSocket.READY_STATE_OPEN) continue;
      const who = ws.deserializeAttachment() as Attachment | null;
      if (who && isAuthenticated(who) && !who.isDisplay) ids.set(who.userId, who.username);
    }
    for (const bot of this.state?.bots ?? []) ids.set(bot.id, bot.username);
    return ids;
  }

  private broadcastThrottled() {
    const { volatileMs = VOLATILE_BROADCAST_MS } = this.module();
    const gap = typeof volatileMs === "function" ? volatileMs(this.state?.data) : volatileMs;
    const wait = gap - (Date.now() - this.lastVolatileBroadcast);
    if (wait <= 0) {
      this.broadcast();
    } else if (!this.volatileTimer) {
      this.volatileTimer = setTimeout(() => {
        this.volatileTimer = null;
        this.broadcast();
      }, wait);
    }
  }

  private drawings() {
    if (!this.drawingStore) this.drawingStore = new DrawingTileStore(this.ctx.storage.sql, run => this.ctx.storage.transactionSync(run));
    return this.drawingStore;
  }

  private cleanupDrawings() {
    if (this.state?.game !== "droewgoem") return;
    const store = this.drawings();
    const { active, archived } = drawingReferences(this.state.data as DroewgoemState);
    for (const id of archived) {
      if (!this.sealedDrawings.has(id)) {
        store.seal(id);
        this.sealedDrawings.add(id);
      }
    }
    for (const id of store.boardIds()) {
      if (!active.has(id) && !archived.has(id)) {
        store.delete(id);
        this.sealedDrawings.delete(id);
      }
    }
  }

  private broadcastDrawing(event: DrawingEvent) {
    const bot = this.state?.bots?.some(item => item.id === event.actorId);
    const data = JSON.stringify({ type: "drawing:event", ...event });
    for (const ws of this.ctx.getWebSockets()) {
      if (ws.readyState !== WebSocket.READY_STATE_OPEN) continue;
      const who = ws.deserializeAttachment() as Attachment | null;
      if (!who || !isAuthenticated(who)) continue;
      if (event.mode === "telephone" && (who.isDisplay || (who.userId !== event.actorId && !(bot && who.isAdmin)))) continue;
      try { ws.send(data); } catch { /* socket is going away */ }
    }
  }

  private handleDrawingRequest(ws: WebSocket, who: Attachment, viewerId: string, message: Record<string, unknown>) {
    const state = this.state;
    const boardId = message.boardId;
    const requestId = message.requestId;
    if (!state || typeof boardId !== "string" || typeof requestId !== "string" ||
        !/^[a-zA-Z0-9-]{1,48}$/.test(requestId)) return;
    try {
      const store = this.drawings();
      if (message.type === "drawing:cancel") {
        store.cancelSnapshot(requestId, who.userId);
        this.drawingLoads.get(ws)?.delete(requestId);
        return;
      }
      if (!canViewDrawing(state.data as DroewgoemState, viewerId, boardId)) {
        ws.send(JSON.stringify({ type: "drawing:failure", boardId, requestId, message: "This drawing is no longer available." }));
        return;
      }
      if (message.type === "drawing:load") {
        const revision = store.beginSnapshot(boardId, who.userId, requestId, Date.now());
        if (revision !== null) {
          const loads = this.drawingLoads.get(ws) ?? new Set<string>();
          this.drawingLoads.set(ws, loads.add(requestId));
        }
        ws.send(JSON.stringify({ type: revision === null ? "drawing:busy" : "drawing:begin", boardId, requestId, revision }));
        return;
      }
      if (!isDrawingTileCursor(message.after)) return;
      const chunk = store.snapshotChunk(requestId, who.userId, message.after, Date.now());
      if (!chunk || chunk.board !== boardId) {
        ws.send(JSON.stringify({ type: "drawing:expired", boardId, requestId }));
        return;
      }
      if (chunk.done) this.drawingLoads.get(ws)?.delete(requestId);
      const tiles = chunk.tiles.map(tile => {
        if (typeof tile.tile !== "number" || !(tile.pixels instanceof ArrayBuffer)) throw new Error("Invalid drawing tile.");
        const bytes = new Uint8Array(tile.pixels);
        let binary = "";
        for (const byte of bytes) binary += String.fromCharCode(byte);
        return { index: tile.tile, pixels: btoa(binary) };
      });
      ws.send(JSON.stringify({ type: "drawing:chunk", boardId, requestId, revision: chunk.revision, tiles, done: chunk.done }));
    } catch (error) {
      console.error("Could not load drawing snapshot.", error);
      try { ws.send(JSON.stringify({ type: "drawing:failure", boardId, requestId, message: "Could not load the drawing. Please reconnect." })); } catch { /* socket is going away */ }
    }
  }

  private broadcast(exclude?: WebSocket) {
    const state = this.state;
    if (!state) return;
    this.scheduleTick();
    this.lastVolatileBroadcast = Date.now();
    const game = this.module();
    const connected = this.connectedUserIds(exclude);
    const participants = game.participants(state.data);
    const spectators = [...connected].filter(([id]) => !participants.has(id)).map(([id, username]) => ({ id, username }));
    const connectedIds = new Set(connected.keys());
    const shared = {
      type: "snapshot",
      game: state.game,
      name: state.name,
      host: { id: state.hostId, name: state.hostName },
      maxPlayers: game.getMaxPlayers?.(state.data) ?? game.info.maxPlayers,
      spectators,
      bots: (state.bots ?? []).map(bot => ({ ...bot, forcePass: bot.forcePass !== false })),
      autoBots: !!state.autoBots
    };

    const encode = (ws: WebSocket, who: Attachment, snapshot: Record<string, unknown>) => {
      if (game.logFields && who.keepsLogs) {
        let logs = this.sentLogs.get(ws);
        if (!logs) this.sentLogs.set(ws, logs = new Map());
        snapshot = omitSentLogEntries(snapshot, game.logFields, logs);
      }
      if (!game.stableFields || !who.keepsStableFields) return JSON.stringify(snapshot);
      let sent = this.sentFields.get(ws);
      if (!sent) this.sentFields.set(ws, sent = new Map());
      return JSON.stringify(omitSentFields(snapshot, game.stableFields, sent));
    };
    const view = game.views?.(state.data, connectedIds) ?? ((viewerId: string) => game.snapshot(state.data, viewerId, connectedIds));
    let cached: string | null = null;
    for (const ws of this.ctx.getWebSockets()) {
      if (ws === exclude || ws.readyState !== WebSocket.READY_STATE_OPEN) continue;
      const who = ws.deserializeAttachment() as Attachment | null;
      if (!who || !isAuthenticated(who)) continue;
      let data: string | null = null;
      if (isDisplaySocket(who)) {
        // Displays get the spectator view and never count as connected players.
        data = encode(ws, who, { ...shared, ...view(DISPLAY_VIEWER) });
      } else if (who?.isAdmin && state.bots?.length) {
        // Admins also receive each bot's own view so they can play as them.
        const botViews = botSnapshotsForAdmin(
          !!who.isAdmin,
          state.bots,
          view
        );
        data = encode(ws, who, { ...shared, ...view(who.userId), botViews });
      } else {
        data = cached;
        if (!data) {
          data = encode(ws, who, { ...shared, ...view(who.userId) });
          // Connections can differ in which stable fields they still need.
          if (!game.perViewer && !game.stableFields && !game.logFields) cached = data;
        }
      }
      try { ws.send(data); } catch { /* socket is going away */ }
    }
  }

  // Sent separately from snapshots, which are broadcast often and would otherwise carry every avatar each time.
  private broadcastAvatars() {
    const state = this.state;
    if (!state?.avatars) return;
    const relevant = new Set([...this.connectedUserIds().keys(), ...this.module().participants(state.data)]);
    for (const id of Object.keys(state.avatars)) if (!relevant.has(id)) delete state.avatars[id];
    const data = JSON.stringify({ type: "avatars", avatars: state.avatars });
    for (const ws of this.ctx.getWebSockets()) {
      if (ws.readyState !== WebSocket.READY_STATE_OPEN) continue;
      const who = ws.deserializeAttachment() as Attachment | null;
      if (!who || !isAuthenticated(who)) continue;
      try { ws.send(data); } catch { /* socket is going away */ }
    }
  }

  private async save() {
    await this.ctx.storage.put("state", this.state);
  }
}

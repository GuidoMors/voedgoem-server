# Design Decisions

This is a living record of decisions that shape the server. It describes the current approach and its rationale; the source code and migrations remain authoritative.

## Durable Objects own live lobby state

**Decision:** One Cloudflare Durable Object instance is addressed by lobby ID and owns that lobby's active WebSockets and game state.

**Rationale:** A game needs a single serialized authority for simultaneous actions, current participants, and broadcasts. The generic lobby shell can provide that without duplicating transport and persistence code in every game.

**Alternative not chosen:** Implementing separate HTTP state mutation and synchronization layers for each game would duplicate concurrency and connection handling.

## Games plug into a shared module contract

**Decision:** Each game implements `GameModule`; the module map used by `src/games/registry.ts` is generated from the game folders.

**Rationale:** The shared lobby can dispatch actions, track participants, take snapshots, handle disconnects, run optional ticks, and persist results consistently. Game-specific state and rules remain isolated.

**Alternative not chosen:** A large game switch statement in the lobby would mix generic infrastructure with game rules.

## D1 stores durable account and summary data

**Decision:** D1 stores users, sessions, lobbies, and completed per-player results; active game state belongs to the Durable Object.

**Rationale:** Account and historical records require relational queries, while live game state is naturally scoped to one lobby.

## Share accounts with CommonTime

**Decision:** Voedgoem owns accounts, passwords and sessions. CommonTime (`availability-planner`) reaches them through the `Accounts` entrypoint over a service binding, and links its own user rows by `accountId`. Both sites use one HttpOnly cookie on `voedgoem.app`, so both APIs must run on a `voedgoem.app` subdomain. Admin roles stay separate per site; only Voedgoem admins can create recovery keys.

**Rationale:** One place checks passwords and rate limits, while each site keeps its own database. The entrypoint is not reachable over public HTTP.

## Keep authentication secrets hashed

**Decision:** Passwords are PBKDF2 hashes; session tokens and recovery keys are stored only as SHA-256 hashes. Recovery keys are returned once when generated.

**Rationale:** A database read should not expose reusable credentials or recovery secrets.

## Snapshot generation is viewer-aware

**Decision:** Game snapshots receive a viewer ID and connected-player set; modules declare whether their snapshot varies per viewer.

**Rationale:** Games can have hidden information or viewer-specific identity and state. The transport sends each user the correct view and caches only snapshots that are identical for all ordinary viewers.

**Display exception:** Display accounts receive a reserved `DISPLAY_VIEWER` identity. This allows a game to grant narrowly-scoped spectator information without impersonating a player. In 31 Seconds, the display identity reveals a card only during the opposing captain's scoring period.

## Display accounts are spectators, not players

**Decision:** Display accounts cannot send WebSocket game actions and are excluded from connected-player membership.

**Rationale:** A screen can follow a lobby without occupying a seat, affecting player availability, or exercising player permissions.

## Admin provisioning is an operator action

**Decision:** Admin grants and revocations use `scripts/set-admin.mjs`, rather than a public self-service endpoint.

**Rationale:** Escalation of account privilege must remain an explicit database operator action. Admin APIs are then guarded by the authenticated `isAdmin` property.

**Hoster role:** Lobby creation can also be granted from the admin dashboard through a separate `isHoster` flag. This allows trusted users to create and host games without granting access to admin APIs, user management, recovery-key generation, or test-bot controls.

## Word lists are generated during lifecycle scripts

**Decision:** The shared JSON word library in `prompts/favored-words/word-categories/` is bundled into generated TypeScript by `scripts/build-words.mjs`, which runs before tests, typecheck, build, and deploy. Codenames uses `ALL` and `woerdgoem` entries while preserving category membership; 31 Seconds uses `ALL` and `31seconds` entries separated by difficulty. Favored question defaults are generated from each category's `pre_sentence` and `question`; admin edits are stored as per-category overrides in D1.

**Rationale:** One curated source can serve both games without mixing game-specific entries, while the Worker receives build-time modules it can import. D1 overrides let admins edit question text without trying to modify the deployed Worker's source files.

## Real-time progression is opt-in

**Decision:** A game that needs timers or automatic progression implements `tickMs` and `tick`; the generic lobby schedules only the next requested tick.

**Rationale:** Games without timed behavior do not require a constant polling loop. Timed games can still trigger authoritative updates and snapshots.

## Game-specific outcome data, shared persistence

**Decision:** Each game supplies a `takeResult()` payload through a shared per-player result type; `src/stats.ts` defines its aggregate meaning.

**Rationale:** The lobby can persist completed games uniformly while each game retains control over its roles and result semantics.

## Frontend behavior stays in the frontend repository

**Decision:** UI layout, appearance, pointer interactions, and visual presentation live in the sibling `../voedgoem` repository. The server validates corresponding game actions and permissions.

**Rationale:** Keeping the React client separate from the Worker avoids coupling presentation to server modules while retaining server authority over outcomes.

# Repository Handoff

## Session close: Droewgoem drawing time per word

- Commit `bf448fd`. `drawBaseSeconds` and `drawWordSeconds` (both 30 by default) replace the fixed drawing times of Rounds and Telephone; the host can change them without being an admin. No D1 migrations; older lobbies get the defaults.
- Validation: 1073 tests and the typecheck pass; the timers were checked in a browser.

## Session close: Wordle PvP wait countdown and scramble teams

- Commit `49daf8b`. The snapshot has `current.waitingMs` for a waiting player, and the host can send `scramble_teams` in the lobby. No migrations.
- Validation: 1071 tests and the typecheck pass; both were checked in a browser.

## Session close: Kin animations

- Commit `240d220`. No migrations. Only extra fields for the page: `card` on notices, `votes` on council results, `army` and `smite` on battle reports.
- Validation: 1068 tests, type check and `npm run kin:verify` pass.

## Session close: Kin card review

- Commit `c2947b5`, deployed. No migrations.
- Harbor Construction also unlocks Embark, and Lapsed Treaties is always on the phase board. Running games and older saves get the missing cards when they load (`addForgottenCards`).
- Snow Strider only counts for Move. Technomancers pays for every technology that becomes public, Open Source only for the Publicize action. An army on the Ark drifts along. Birchawe counts what his own player has. Bulu, Bank Heist, Veil of the Deep and treaty bans during an open Barter are fixed.
- Validation: 1068 tests, type check and `npm run kin:verify` pass.

## Session close: faster Kin updates

- Merged from `feature/kin-speed`. The server and the frontend have to be live together: with only one of them new, saving a Kin game fails. No migrations.
- What is the same for all players is worked out once per update, the choices of a turn only go to the player on turn, and the save data is only sent on request. `npm run kin:speed` compares the speed with `main`.

## Session close: Kin fixes after the review, and secret subterfuge cards

- Deploy the server before the frontend: until then the live game shows no result messages. No migrations.
- Treaties break after an attack has resolved, and the Lord picks the hostage. A collapsed Kin's technologies lock again. A Wall is next to 4 tiles. Tile and center buildings make a tile built.
- Result messages stack until each player closes them.
- Subterfuge cards are never played by themselves: secret buttons in the Barter and Defend windows, and a window for Retaliation.
- To fix later: the pause for Retaliation gives the card away. See "Subterfuge cards" in the Kin server guide.
- Validation: 1,056 server tests, 202 frontend tests, both typechecks and the frontend build. Barter, Counterattack and Retaliation were played in a browser with two players at computer size.

## Session close: Kin rule decisions of 2026-12-30

- Deploy the server before the frontend. No migrations.
- Rules: an Access Treaty passes all buildings (Forts, and Walls where a road crosses), tile buildings are no longer the terrain below them, abilities move exhausted armies, Birchawe does not tap, tactics cards are not bartered, the owner chooses the resources of an Oxylium treasure.
- Also: current power on character cards, space bar for passing, and blocks and ruins in a front corner of their tile.
- Open: whether Shoulders of Giants and Reconnaissance count as Publicize for Technomancers and Open Source.
- Validation: 1,042 server tests, 198 frontend tests, both typechecks and the frontend build. Kin was not played in a browser while closing.

## Session close: drawing anywhere, folding top bars, German Wordle

- Deploy the server before the frontend. No migrations.
- Droewgoem: a drawing takes the shape of the drawer's screen (`drawing_shape`, `drawingSize`), 3:4 to 21:9 with a constant number of pixels. The brush size selector has a black outline.
- Droewgoem, Werewolves and Pass Time: the top bar starts closed (`foldingGame` in `App.tsx`).
- Werewolves: players click or drag houses to change places, and the role pool can be larger than the village. Pass Time: results open per segment. Wordle: German words.
- Validation: 1,021 server tests, 194 frontend tests, both typechecks and the frontend build. Droewgoem was also played in a browser at desktop and phone size; the other games were not, in this session.

## Session close: Host controls, statistics and 20 chefs

- Server `a671063` and frontend `9872501`, from `feature/bots-top-bar`. Deploy the server before the frontend. No migrations.
- Cookaloor seats 20 chefs in every mode. `setTeam` accepts a `userId` from the host. Chefs stop and start 5 pixels off a table below them.
- Validation: 1,006 server tests, 183 frontend tests, both typechecks, the frontend build, and each change in a browser at computer and phone sizes. Cookaloor was not tested with 20 real people.

## Session close: accounts for Urchin

- Server `0b31a33`, from `feature/urchin-accounts`. No frontend changes. Deploy it before Urchin.
- The `Accounts` entrypoint also returns `isAdmin`, and refuses display accounts without naming CommonTime.
- Validation: 1,002 server tests, 183 frontend tests, the typecheck and both builds. Not tested with Urchin itself, which is not online yet.

## Session close: Kin playtest fixes

- Server `7420dc6` and frontend `75d0172`, from `feature/kin-fixes`. Deploy the server before the frontend.
- Fixes: Tactician auction, wrongly skipped turns (relics, Force pass), Merciful Plea with fleeing, River Toll, campaign winner, abort during a reaction, no kicking during a game.
- Rules: armies pass through but never share a tile, Barracks on any terrain, Retaliation chooses its target, Birchawe borrows without taking the ability away.
- The Kin action log is gone (`eventCount` remains; `migrate` converts older games). The lobby message limit is 4,000 characters for all games.
- Open: Influential has no button to revoke for 1 influence; building on a tile with an enemy army is still possible.
- Validation: 1,002 server tests, 183 frontend tests, both typechecks, the Kin data check, random games, and the auction, barter, Retaliation and Pass button in a browser.

## Session close: Kin rule fixes, Salvage choice and tests

- Server `f4c4aea` and frontend `1c314f6`, from `feature/kin-test-gaps`. Deploy the server before the frontend.
- Rules: Ethereal and Lumon never lead a battle, Izz'Ether ignores Lapsed Treaties, Anant also stops hostages, the Chosen Thrall and Bulu leaving, Salvage asks which basic resources a worksite gives back.
- Fixes: Vassal Treaty hostages, the cost of the Grand Observatory, and the "The turn has changed." error after an action.
- Adds tests for character abilities, faction and campaign effects and loading saves.
- Validation: 991 server tests, 183 frontend tests, both typechecks, the Kin data check, and the Salvage window in a browser.

## Session close: Kin simplified game, chapters in a short game and promises

- New game mode "Simplified game": New Dawn without characters; everybody starts with four activation cards of power 3.
- A short game can be played in any chapter, with a leader picked by the host and an extra setup step.
- Promise Treaties have a duration, and can be about an action; the server then breaks them by itself (`promises.ts`).
- Rules: Deploy costs 2 food; playing a tactics card uses the turn; publicizing costs 1 gear more than research and never Steampower; no Harvest on a tile building; outside the simplified game only a character can lead a Battle; Imperial Roads also untaps activation cards.
- Faction Treaties and bans have a bar with their power or reason.
- Validated with server tests (908 pass), frontend tests (176 pass), type-checks and the frontend build. In Chromium: lobby, setup, Barter and promises; battles in a simplified game only by automatic tests.
- The server was deployed on 2026-12-27 (version `3201fcfb`). No remote migration was needed.
- Dworf and Wordle each have a test that sometimes fails at random; not investigated.

## Session close: Kin redesign, Empire chapter and hotkeys

- Merged server `35534c7` and frontend `13e3038` to `main` from `feature/kin-ui`.
- New design for every Kin screen, with a 3D world board (three.js, loaded on demand), hotkeys for all actions and a court that can be reordered; see the frontend guide in `src/games/kin/README.md`.
- Adds the Empire chapter. Every new chapter now starts without treaties and bans. Machine Age is the only chapter that is not implemented.
- Validated with server tests (885 pass), frontend tests (173 pass), type-checks, both builds and Chromium at desktop and phone sizes. Not tested in Safari.
- The server was deployed on 2026-12-27 (version `8cc42fb4`). No remote migration was needed.

## Session close: accounts shared with CommonTime

- Merged server `8e86d1a` and frontend `da521c2` to `main` from `feature/shared-login`, with matching changes in `availability-planner` and `commontime`.
- One account and one login cookie for both sites; see DECISIONS.md in the server repository.
- Validated with server tests (864 pass), frontend tests (158 pass), type-checks, builds, and headless Chromium on both sites locally and live. Not tested in Safari.
- API version `5e4e6ff9` was deployed on 2026-12-27, at `api.voedgoem.app` and the old `workers.dev` address. The CommonTime migration ran and its 11 users were linked.

## Session close: Droewgoem redesign and fixes

- Merged server `65e5ba4` and frontend `059e768` to `main` from `feature/droewgoem-redesign`.
- New lobby, game, chat and result screens; see the frontend guide in `src/games/droewgoem/README.md`.
- Fixed kick, scoring, word choice, hint and reconnect bugs. Undo and clear no longer reload the drawing, and messages are sent once per connection.
- Validated with server tests (862 pass), frontend tests (158 pass), type-checks, the frontend build and headless Chromium at desktop and phone sizes, also with the new frontend on the previous server.
- The server was deployed on 2026-12-20 (version `77168eab`). No remote migration was needed.

## Session close: Cookaloor fixes and ticket rail redesign

- Merged server `c4a5495` and frontend `9ee925e` to `main` from `feature/cookaloor-fixes`.
- New lobby, order, status and result screens for desktop and phone; see the Interface section in the frontend's Cookaloor README.
- Fixed kitchen, team, scoring and control bugs. Co-op rounds no longer count for the win rate. Maps are sent once per connection.
- Validated with server tests (849 pass), frontend tests (150 pass), type-checks, the frontend build and headless Chromium at desktop, tablet and phone sizes.
- The server was deployed on 2026-12-20 (version `6f3aadf3`), which also released the Pass Time fixes. No remote migration was needed.

## Session close: Pass Time fixes

- Merged server `673be1a` and frontend `6e8b604` to `main` from `feature/pass-time-fixes`.
- Nobody can play for one second after a card. Results list every broken rule. Segments that do not take the selected card are grey. Two rule texts and the editor's "Lowest" choice are fixed.
- The clock list takes starter clocks from the code, no longer writes when loading and skips invalid custom clocks.
- Validated with server tests (836 pass), frontend tests (146 pass), type-checks, the frontend build and headless Chromium bot games.
- The server still needs a deploy; no remote migration is needed. Until then the frontend shows only the first broken rule, and greys segments only for `#N` rules.

## Session close: Pass Time Clockhouse redesign

- Merged server `dc156a2` and frontend `28ee060` to `main` from `feature/pass-time-clockhouse`.
- Redesigns every Pass Time screen: rules are symbols on the dial, cards hang over its rim, and the order of play is a numbered list. Host controls and test bots are in the top bar.
- The server now sends the card colors of each hand and the segment that lost the game.
- Validated with server tests (820 pass), frontend tests (141 pass), type-checks, the frontend build and headless Chromium checks with bot games on desktop, tablet and phone sizes. Not tested in Safari.
- The server was deployed on 2026-12-20 (version `324a93d8`). No remote migration was needed.

## Session close: 31 Seconds redesign

- Merged server `f4cc554` and frontend `65aac46` to `main` from `feature/thirtyone-redesign`.
- Redesigns the 31 Seconds lobby, draft, game, scoring, results and phone screens, and moves host controls and test bots into a top-bar menu. The target is always 31 points.
- Validated with server tests (818 pass), frontend tests (141 pass), type-checks, the frontend build and headless browser checks.
- No deployment or remote migration was performed. The server still needs a deploy to enforce the fixed target; the frontend works with either version.

## Session close: Werewolves redesign

- Merged server `f4db624` and frontend `71b7cf6` to `main` from `feature/werewolves-redesign`.
- Redesigns the Werewolves lobby, game screen, Game Master controls, hub bar, rules, statistics and chat; the server publishes the smelly players and the spare chain.
- Validated with server tests (817 pass), frontend tests (140 pass), type-checks, the frontend build and headless browser checks.
- No deployment or remote migration was performed.

## Session close: Dworf fixes and animations

- Merged server `e11daff` and frontend `7e55e95` to `main` from `feature/dworf-fixes`.
- Fixes leaving mid-game, targeting and dealing; adds working bots, monster and goal animations, and the restored side layout.
- Validated with server tests (815 pass), frontend tests (113 pass), type-checks, the frontend build and headless browser checks.
- No deployment or remote migration was performed.

## Session close: Werewolves lobby, rules and role fixes

- Merged server `6e29a87` and frontend `9e10d29` to `main` from `feature/werewolves-lobby-cleanup`.
- Fixes step-history growth that crashed long Werewolves lobbies with `SQLITE_TOOBIG`; older games shrink on load.
- Validated with server tests (737 pass), frontend tests (107 pass), type-checks, the frontend build and headless browser checks.
- No deployment or remote migration was performed.

## Session close: Droewgoem telephone controls

- Merged server `f007c8e` and frontend `ad446c8` to `main`, updating telephone word counts and finished controls.
- No new validation, deployment or remote migration was performed during this close.

## Session close: Droewgoem and shared game updates

- Merged server `7188178` and frontend `91d579b` to `main`.
- Focused Droewgoem and favored-word voting tests, server typecheck,
  Worker dry-run and frontend build passed during development.
- No deployment or remote migration was performed.

## Branch integration: Droewgoem and shared game updates

- Integrated Droewgoem and its drawing storage and game rules, together with
  shared Favored Question and word updates and Codenames and 31 Seconds changes.
- No new validation, deployment or remote migration was performed during
  this branch integration.

## Session close: Werewolves and Cookaloor

- Updated mayor nomination defaults and Cookaloor Impasta gameplay, kitchens,
  plate interactions and cooperative map high scores.
- Set Cloudflare observability head sampling to 10%. Apply D1 migration 0017
  before deploying the high-score changes.
- Focused game and result tests, server typechecks, SQLite checks and a Wrangler
  dry-run passed during development. No deployment or remote migration was
  performed during this close.

This document records the server baseline for future implementation prompts.
It complements `PROJECT_CONTEXT.md`, `ARCHITECTURE.md` and `REQUIREMENTS.md`.

## Baseline

- Branch: `feature/repository-handoff-2026-12-02`
- Base: `main`
- Latest local base commit: `bbaae02`
- Sibling frontend branch: `feature/repository-handoff-2026-12-02`
- Worktree state is clean before future feature edits.

## Technology and runtime

- TypeScript Cloudflare Worker with Durable Objects and D1.
- `src/index.ts` owns HTTP routing, authentication, CORS and WebSocket upgrade
  forwarding.
- `src/lobby.ts` owns lobby state, sockets, chat, bot management, broadcasts,
  ticks and result persistence.
- `src/games/types.ts` defines the shared `GameModule` contract.
- `src/games/<id>/index.ts` contains each game module.
- `src/games/registry.ts` exposes the generated module registry.
- `scripts/build-game-registry.mjs` generates `modules.generated.ts`; do not edit
  generated registry output manually.
- `src/stats.ts` defines statistics aggregates.
- `migrations/` contains ordered additive D1 schema changes.

## Registered games

The generated baseline registry contains Blokus, Codenames, Dworf, Kin, Pass
Time, Tetris, 31 Seconds, Werewolves, Wordle PvP and Waar ligt dat land
(canonical ID `waar-ligt-dat-land`).

## Development commands

```powershell
npm install
npm run db:migrate:local
npm run dev
npm test
npm run typecheck
npm run build
```

Generated words, the Wordle list and game registry are rebuilt by package
lifecycle scripts. `npm run build` is a Wrangler dry-run, not a deployment.

## Authoritative invariants

- The frontend is not authoritative for roles, permissions, turns or scoring.
- Every game action passes through its module's `handle` and normal lobby
  serialization.
- Hidden information must use `snapshot()` and `perViewer: true` when audience
  identity affects output.
- Display accounts are read-only spectators and are excluded from game
  connected-player logic.
- Bot moves are normal game actions and must pass module validation.
- Bots are excluded from persisted user results.
- Preserve lobby state across deployments through migration/defaulting logic.
- Password hashes, session-token hashes and recovery-key hashes remain server-side.
- Do not log credentials or plaintext recovery keys.

## Test-bot contract

A complete game implementation may use:

- `openSpots()` for valid join messages and capacity.
- `kick()` and `disconnect()` for membership lifecycle.
- `botMove()` for legal Autopilot actions.
- `snapshot()` for per-viewer and controlled-bot views.
- `getTurnBotId` in the sibling frontend for manual turn-based control.

Added bots start as spectators. Bots only join through an open spot, and bot
removal must remove their game membership and state.

## Results and statistics

`takeResult()` supplies user IDs and stable role, win/loss and optional
game-specific fields. `src/stats.ts` aggregates those fields. Preserve canonical
game IDs in the route and aggregate map, including hyphenated IDs such as
`pass-time`.

## Persistence and operational policy

- Use additive migrations.
- Never edit an already-applied migration for changed production behavior.
- `npm run db:migrate:local` changes only local D1 state.
- Remote migration requires explicit authorization.
- Deployment requires explicit authorization.
- The lobby's result outbox and idempotent result ID protect against duplicate
  persistence.
- Verify `CURRENT_STATUS.md` before relying on dated deployment verification.

## Cross-repository feature checklist

1. Update this server module, protocol types and tests.
2. Coordinate frontend snapshot rendering and action messages.
3. Add or update statistics and result semantics.
4. Add game and bot lifecycle tests.
5. Run tests, typecheck and dry-run build.
6. For browser work, verify the sibling app against a local server.
7. Do not migrate remotely or deploy unless explicitly authorized.

## Release policy

Do not commit, push, merge or deploy on an implementation turn unless the user
explicitly asks. At the close-session signal:

1. Commit the work on `main` in each changed repository, after required validation.
2. Push `main` and document the final commit/status.

## 2026-12-02 Plenet UI handoff

- No server protocol or game-rule change was needed for the Plenet hub-bar and
  admin-question-editor styling work.
- The existing `/api/admin/plenet-questions` routes and question data contracts
  remain the authority for the frontend editor.

# Current Status

## 2026-12-06 Impasta refinement session close

- Merged server `a753eaf` and frontend `4727569` to `main`: automatic wins,
  ban attribution and item drops, tray stacking, black floor and kitchen refinements.
- All 646 server and 68 frontend tests passed; both production builds passed.
- Live API version `f578475a-4118-4f8a-9284-0aa64815b5cb` and frontend version
  `b1d4a5a8-a587-4596-a642-ec41084cb718` were verified before close.
  No additional deployment or remote migration was performed during close.

## 2026-12-06 Impasta and favored words release

- Merged server `f65eddc` and frontend `29f8383` to `main`; applied production
  D1 migrations 0014–0016 and deployed API version
  `92495b16-0548-4f31-b7c2-0cf16bf04809`.
- Focused game tests, typecheck and Worker dry-run passed. Six Cookaloor
  movement/interaction failures in the older full suite were reproduced
  against the pre-refactor baseline.
- Production `/api/health` returned OK and both frontend hosts served the new build.

## 2026-12-04 Plenet merge

- Merged shared globe views and reviewer-controlled true/false questions
  (server `8d0b8bd`, frontend `86f22aa`).
- Focused Plenet tests and TypeScript typecheck passed; frontend build and
  browser interaction checks passed. No deployment or remote migration was performed.

Last documentation review: 2026-12-01. This includes the latest local and
remote verification performed for the current codebase.

## Verified deployment

- Remote D1 migrations `0012_plenet_question_edits.sql` and
  `0013_game_result_id.sql` are applied.
- Worker `voedgoem-api` deployment version
  `bc06f03c-38f8-467a-a574-ee7ff2cdea2c` is deployed.
- `/api/health` returns `{"ok":true}`.
- Login and registration were tested through the deployed frontend and the
  login rate limiter returned `429` with `Retry-After: 900` when exceeded.
- A temporary remote test account created during verification was removed.

## Local implementation

- Ten game modules are in the generated registry: Blokus, Codenames, Dworf,
  Kin, Pass Time, Tetris, 31 Seconds, Werewolves, Wordle PvP and Waar ligt dat
  land.
- The shared server provides accounts, hoster and display roles, protected
  lobbies, chat, bot controls, viewer-specific snapshots and statistics.
- Authentication login and registration use the SQLite-backed `RateLimiter`
  Durable Object. Login failures are limited by IP, username and IP+username;
  registration attempts are limited by IP.
- Completed-game results use a Durable Object outbox and an idempotent
  `resultId` plus `(resultId, userId)` database unique index.
- Migrations `0001` through `0013` are present locally and the remote database
  reports no migrations left to apply.
- Server validation passed: 468 tests, TypeScript typecheck and Wrangler
  dry-run build.

## Historical verification

- Earlier deployment and browser checks are historical and are superseded by
  the 2026-12-01 production verification above.
*** End Patch

## Local implementation

- Ten game modules are in the generated registry: Blokus, Codenames, Dworf,
  Kin, Pass Time, Tetris, 31 Seconds, Werewolves, Wordle PvP and Waar ligt dat
  land? The latest game has not yet been validated by a local build/test run.
- The shared server provides accounts, hoster and display roles, protected
  lobbies, chat, bot controls, viewer-specific snapshots and statistics.
- Migrations `0001` through `0011` are present locally. Check the target
  database's actual migration state before any authorized release.
- Both repositories have tests. Server `npm test` discovers test files under
  `src/` and `scripts/`; use targeted tests when investigating a change.
- The frontend README was reorganized during this session. Its strict build
  has previously failed on an unused `showHeading` parameter; check the
  current source and build rather than assuming it is fixed.

## Historical verification

- On 2026-11-04 this session deployed the API and frontend, then verified the
  live frontend bundle and API health. A subsequent frontend-only deployment
  for player-name selectors was also verified. This is not a fresh check of
  current Worker versions or production data.
- Focused server tests and isolated browser fixtures covered recent Kin and
  Werewolves changes. Those checks do not prove every flow in a live
  multiplayer game or on a physical phone.
- Earlier full server runs had failures in existing Kin setup expectations;
  these were historical results, not a claim about the current suite. Run the
  relevant tests before relying on any test status.
- Historical production admin-account notes conflict. Verify account roles
  through authorized means before making changes.

## 2026-12-02 lobby kick and Blokus statistics

- Removed the “Fewest unplaced squares” Blokus statistic from the statistics
  registry and added a focused regression test.
- Updated lobby kick authorization so both lobby hosts and admins can remove
  seated players across all registered games.
- Added the matching frontend kick-control coverage and a Wordle PvP lobby
  roster control.
- Final validation: 47 focused server tests, 29 frontend tests, server
  typecheck, and frontend TypeScript/Vite build passed.
- Merged and pushed the feature branches and `main`; no remote migration or
  deployment was performed.

## Before a release

Inspect both worktrees and the relevant code, run targeted tests and builds,
confirm migration and deployment targets, and obtain authorization for any
remote migration or deployment. See [README.md](./README.md#deployment) and
the sibling frontend's deployment guide.

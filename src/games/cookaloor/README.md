# Cookaloor processing

Rules are generated from `prompts/cookaloor/resources/` by
`scripts/build-cookaloor-data.mjs`. Do not hand-edit `data.generated.ts`.

## Starting a game

- Starting prepares the kitchen and recipes, then sets `countdownEndsAt` to 4.5
  seconds from the server clock.
  The phase remains `playing` so every viewer sees the kitchen immediately.
- Countdown ticks align with 1.5-second number changes and broadcast the remaining
  fractional `countdownSeconds`. The persisted deadline prevents early/late
  callbacks or reloads from shortening or restarting the countdown. Snapshots
  show 3 for remaining time `(3, 4.5]`, 2 for `(1.5, 3]`, and 1 for `(0, 1.5]`.
- Movement, interactions, bots, recipe/game timers, processing and dish-return
  timers cannot advance during the countdown. Inputs are not queued.
- At zero the normal 28 Hz simulation begins, with game time still at zero.
  Aborting clears the countdown; restarting gets a fresh 4.5 seconds. Migration
  defaults missing countdowns to zero so existing matches are not interrupted.

## Finishing and returning to the lobby

- The tick that exhausts a team's lives returns `save`, not `volatile`. This
  commits the results phase and records statistics before broadcasting it.
  Hibernation or reconnecting must not restore an older running match.
- Back to lobby is host-only and sends `exit` from results. It saves the lobby
  phase, clears match timers, items, feedback and recipes, and preserves seats.
  Reloading after exit stays in the lobby; another match requires Start Cookaloor.

## Ground processing

- Placing ingredients on a cutting board starts a manual chopping interaction
  owned by that player. The item stays on the board and the player's hands empty.
- Chopping advances at the 28 Hz simulation rate for `cuttingboard1.progress + 1`
  seconds (currently six), not on the global whole-second timer.
- Actual movement stops the player's chopping immediately. Pressing against a
  blocking tile without changing position does not interrupt it. Turning away,
  another interaction, picking up/replacing the stack, or removing the player
  also stops the interaction.
- Interrupted items retain partial progress but do not continue processing.
  Picking the stack up and placing it back on the board resumes its progress.
  Adding ingredients resets progress; adding only a tool preserves it. No carried
  stack advances, including food in a pan and dirty dishes.
- Completion applies exactly one `chop` transition from the generated
  `transitions.json` rules, then stops. For example, tomato becomes
  `tomato_chopped`; another separate chopping interaction makes ketchup.
  As in the original game, unmatched chopping inputs become `poop`.
- Sinks work the same way: place the dirty dish on the sink, remain stationary
  for `tile.progress + 1` seconds (currently four), then collect the clean plate.
  Moving, another interaction or pickup interrupts washing and retains progress.
- Furnaces automatically process ingredients left on them, without an attending
  player. Every `tile.progress + 1` seconds (currently eleven), apply a `cook`
  transition and restart. Meat cooks, burns, then becomes `poop` when no transition
  matches; failed processing retains the tool and stops. Empty pans do not cook.
- Snapshots expose `processingPlayerId` for manual ownership, `processingActive`
  for active manual/automatic processing, and JSON-derived `progressMax` on both
  ground and carried stacks. Paused stacks retain a bar but no animation.

## Stacking and pickup

- Interaction priority remains drop, closest eligible pickup, dispenser, other
  tile behavior. Pickup uses the original forward point and 40/64-tile radius,
  facing-side checks, and raised counter-item position, not an exact-cell lookup.
  Target coordinates convert the current collider-top anchor to the reference
  game's collider-bottom convention without changing movement or collisions.
- Drop appends all ingredients in order. If both stacks have tools, retain the
  carried tool while placing ingredients; otherwise transfer it. Tool dispensers
  reject drops, and trash deletes ingredients while retaining the carried tool.
- Combine rules run until stable. Ordered wildcard replacements require the
  named contiguous ingredients and preserve surrounding contents and duplicates.
  A cyclic combination configuration raises an explicit error.
- Ground stacks render the tool beneath every ingredient, with separate floor
  and counter placement. Picking up transfers the complete stack and progress.

## Slipping

- In both modes, moving through a floor stack's circular footprint (one third
  of a tile in diameter, centered on its artwork) with the player's existing
  collision footprint rolls a 50% slip chance once per entry. Counter stacks
  are unaffected; leaving and re-entering can roll again.
- A slip prevents controlled movement for 28 simulation ticks (one second).
  The player slides up to a quarter tile in their travel direction, subject to
  normal collisions, then resumes any still-held movement. Snapshots expose the
  remaining ticks for all viewers, and existing players migrate without a slip.

## Dish supply and returns

- Each plate dispenser starts with one `dirty_plate`, configured in `tiles.json`.
  The editable and supplied reference tile files agree on this rule.
- Correct and incorrect plated submissions both consume their submitted ground
  stack and schedule a dirty-dish return; they do not erase a retained hand tool.
- Returns choose plate dispensers round-robin. Each dispenser queues its own
  returns, adding one available charge every ten seconds while queued. Scheduling
  a return neither consumes an existing charge nor replaces a ground stack.
- The frontend draws one dirty-plate sprite per available dispenser charge,
  stacked as in the original game. Zero charges leave the dispenser empty;
  the availability count remains accessible without a numeric badge.

## Submission feedback

- Every plated hand-in records its counter position, a unique sequence ID,
  success/failure, and a server-clock expiry 1.7 seconds later. Successful
  cooperative events include the actual time-bonus-adjusted points awarded.
  Versus keeps its existing scoring and uses `null` points (artwork only).
- Snapshots include only active `submissions`, with `remainingMs` rather than
  a client-clock-dependent deadline. Ticks prune expired events; persisted
  events retain their original deadlines after reload. Aborting, exiting, and
  starting a match clear feedback without reusing sequence IDs.
- Migration initializes missing submission fields for existing lobbies.

Validate with:

```powershell
node node_modules\tsx\dist\cli.mjs --test src\games\cookaloor\cookaloor.test.ts
npm run typecheck
```

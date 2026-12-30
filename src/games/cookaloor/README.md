# Cookaloor processing

Ingredients, tools, tiles and transitions are generated from
`prompts/cookaloor/resources/` by `scripts/build-cookaloor-data.mjs`. Do not
hand-edit `data.generated.ts`.

## Editing recipes

Edit [`recipes.ts`](./recipes.ts), the live recipe list used by cooperative,
versus and Impasta. Each recipe has a name, an ordered list of ingredient IDs,
points and a difficulty from 1 to 6. Ingredient order and repeated ingredients
matter when matching a finished dish. Use IDs from `ingredients.json` and keep
at least one recipe for each difficulty. Changes apply to newly selected recipes
after the server restarts or is rebuilt; no generation step is needed. The
recipe JSON under `prompts/cookaloor/resources/` is the original reference, not
the live source.

## Editing kitchens

Edit [`kitchen-layouts.ts`](./kitchen-layouts.ts), the live source for both
regular kitchens and the separate Impasta kitchens. Each grid row is on its own
line; each quoted value is one tile. Changes are picked up when the server
restarts or is rebuilt; no generation step is needed. The kitchen JSON under
`prompts/cookaloor/resources/` is the original reference, not the live source.

Add a regular kitchen to `COOKALOOR_KITCHEN_LAYOUTS` with a unique key and
numeric `id`, a `name`, `teamsize` and `grid`. The key is its saved map ID, so
avoid renaming existing keys. Use consistent row widths and enough accessible
starting locations. Team gates determine whether it appears in versus or
cooperative; see below. Start numbers are used in order, so in a split kitchen
they decide which half each chef gets. Set `minPlayers` when a cooperative
kitchen cannot be played with fewer chefs (Twowork needs 3). Every kitchen must
be able to make every recipe; a test checks this. Edit the keyed `IMPASTA_LAYOUT` entries separately for
Impasta. Keep existing keys stable: `hellskitchen` retains the saved ID
`impasta-small-kitchen`; other keys use `impasta-` followed by the key.

Tile codes:

- `"   "` is floor; `" 0 "` through `" 9 "` and `" a "` through `" i "`
  are floor and starting positions for teams 1 and 2, respectively, in regular
  kitchens. In Impasta, both ranges are used in order for the same team.
- `BBB` is black, walkable floor (`floorblack`); items and slipping behave as
  on regular floor.
- `XXX` is a table, `XpX` a table with a clean plate, and `111`, `222`, `333`
  are red, blue and yellow team gates.
- `fur` is a furnace with a pan, `cut` a cutting board, `sub` a submission
  counter, `trs` trash and `pld` a plate dispenser.
- `sil`, `sir`, `sit`, `sib` are sinks facing left, right, top and bottom.
- `pod`, `chd`, `cad`, `bud`, `med`, `cud`, `tod`, `sad` dispense potato,
  cheese, cabbage, bun, meat, cucumber, tomato and sausage, respectively.
- In the Impasta layout, `bnb` is the ban button, and `t01`
  through `t07` are potential serving trays. Tray markers activate in numeric
  order, one per recipe, and unused markers become tables. Keep at least seven
  uniquely numbered markers. Each registered Impasta kitchen must also have
  at least twelve distinct, accessible starting markers. The generic kitchen
  builder falls back to regular floor for ad hoc Impasta layouts without markers.
- Full tile IDs from `tiles.json` are also accepted. Unknown codes and invalid
  tray configurations cause an explicit error rather than silently becoming floor.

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

## Orders and versus teams

- Orders are drawn with secure randomness; the same dish can be open twice.
- The first cooperative orders expire after 120, 150 and 180 seconds, so one slow
  start cannot cost all lives at once. The time bonus is capped at 50%.
- In both modes the recipe level rises every 240 seconds, up to 6.
- Versus needs a chef on both teams. Switching to versus splits the seated chefs;
  joining without a team picks the smallest one. If both teams lose their last
  life in the same second, it is a draw: `winner` is `null` and nobody wins.
- `failed` counts only wrong dishes. Results also show `expired`.

## Saving and snapshots

- `move` and `stop` are volatile: they follow the normal 100 ms broadcast. A
  running round is saved every five seconds and after every other action, so a
  restart can move chefs back by at most five seconds.
- `grid` is a stable field (`stableFields`): connections opened with `stable=1`
  receive it once and again only when the kitchen changes. Keep returning the
  same `grid` object for an unchanged kitchen.
- Opposite directions cancel out. Chefs of disconnected players stop walking.
- A chef who leaves or is removed during a round drops the held stack on the
  nearest free floor or counter tile.

## Finishing and returning to the lobby

- The tick that exhausts a team's lives returns `save`, not `volatile`. This
  commits the results phase and records statistics before broadcasting it.
  Hibernation or reconnecting must not restore an older running match.
- Back to lobby is host-only and sends `exit` from results. It saves the lobby
  phase, clears match timers, items, feedback and recipes, and preserves seats.
  Reloading after exit stays in the lobby; another match requires Start Cookaloor.

## Kitchens and movement

- Cooperative kitchen choices exclude every map containing a team-gate tile;
  kitchens with team gates are reserved for versus.
- The player's 30/64-tile collision footprint is offset 10 pixels down from its
  base anchor. Movement blocking, interaction targeting, pickup, and slip checks
  use this aligned vertical geometry. Above a counter a chef always stops with 5
  pixels between the feet and its edge, so only the hands reach over it.
  Chefs whose starting tile is right above a counter start at that same distance.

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
  As in the original game, unmatched chopping inputs become `poop`. Nothing is
  chopped while a plate or pan is on the board.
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
- Drop appends all ingredients in order. If both stacks have tools, retain the
  carried tool while placing ingredients; otherwise transfer it. Tool dispensers
  reject drops, and trash deletes ingredients while retaining the carried tool;
  a clean plate becomes a dirty plate, even when empty.
- An empty held plate instead collects all ingredients from another tool, leaving
  that tool in place and resetting its processing. Completed Impasta trays remain locked.
- Combine rules run until stable. Ordered wildcard replacements require the
  named contiguous ingredients and preserve surrounding contents and duplicates.
  A cyclic combination configuration raises an explicit error.
- Ground stacks render the tool beneath every ingredient, with separate floor
  and counter placement. Picking up transfers the complete stack and progress.

## Slipping

- In all modes, moving through a floor stack's circular footprint (one third
  of a tile in diameter, centered on its artwork) with the player's existing
  collision footprint rolls a 50% slip chance once per entry. Counter stacks
  are unaffected; leaving and re-entering can roll again.
- A slip prevents controlled movement for 56 simulation ticks (two seconds).
  The player slides up to a quarter tile in their travel direction, subject to
  normal collisions, then resumes any still-held movement. Snapshots expose the
  remaining ticks for all viewers, and existing players migrate without a slip.

## Cooperative high scores

- Each cooperative kitchen has a global high score, recorded when a round ends
  normally and shown with the starting human team in the lobby Game tab.
  Bot-assisted rounds, aborted rounds and older in-progress rounds without a
  starting roster are ineligible. Ties retain the earlier record.
  Apply migration `0017_cookaloor_highscores.sql` before deploying this server.
- The record is read when the round starts, so that `newHighScore` in results can
  tell whether it was beaten. If it cannot be read, the round still starts.
- Statistics leave cooperative rounds out of the win rate and use only
  cooperative rounds for best and average score.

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

## Impasta mode

- Impasta is a separate host-selectable mode with a 3-chef minimum. Every mode
  seats up to 20 chefs. The host chooses Hell's Kitchen (default) or Cubicles, and a
  whole-number duration from 1 to 30 minutes (6 by default). These kitchens
  include a ban button and are unavailable in other modes; Cubicles has no trash.
- The map scales to exactly one serving-tray location per shared recipe. Each
  active tray starts with a clean plate, while unused tray locations become
  regular tables. Meals are stored on individual trays, so chefs can collect
  the clean plate first and return each plated order to its own tray. Ingredients
  can also be transferred directly onto an occupied tray using normal stacking
  rules, retaining the carried tool if the tray already has one. Completing the
  last required meal this way also triggers the automatic win.
- Roles are securely shuffled: 1 imposter for 3–5 chefs, 2 for 6–8, 3 for
  9–12 and 4 for 13–20. Everyone sees the same six recipes, one randomly selected at each
  difficulty from 1 to 6, regardless of chef count. Existing rounds retain
  their original orders and tray layouts.
- The round timer starts after the normal countdown. At the result, the server
  records the remaining whole seconds (rounded up), or zero on timeout; older
  results without this value report it as unavailable. All orders remain required,
  even if a chef is banned. Banning every imposter does not end the round.
- Good Chefs win automatically when the trays contain exactly one correctly
  plated meal for every shared recipe. Missing, extra, incorrectly ordered, or
  unplated meals can be corrected; if time expires first, imposters win.
- A plated meal matching an unfulfilled order claims it and locks its tray
  against pickup and further additions. Snapshots identify the claimed recipe and
  include completion status; both are shared with all viewers and completion
  persists across reloads; existing matching tray meals are claimed on migration.
  Duplicate recipes can each be claimed once.
- `act` with `banButton: true` (a click on the button) opens the selection from
  any position within reach. Test bots can ban when an admin controls them, but
  Autopilot never presses the button. Imposters and chefs without a ban left get an error.
- Good Chefs can ban one chef each. The server requires the chef to be beside
  the physical kitchen-ban button; opening or canceling the selection does not
  use the ban, which is consumed only when a ban succeeds. A banned chef can
  continue walking at 85% of normal speed but cannot pick up or use items or stations; their role is
  revealed. Their held stack is dropped on
  the nearest empty floor or ordinary counter not occupied by another chef. A ban with held items
  is rejected if no such tile is available. Imposters cannot open or submit a ban.
- Live snapshots disclose only the viewer's role, while all recipes are shared.
  Banned chefs' roles are revealed to everyone, and all roles are revealed
  after the result. Successful bans record the banning chef's name, revealed
  only in results; older rounds without this record report an unknown chef.
  The name is retained even if the banning chef leaves, and cleared between
  rounds. Older active rounds with more than seven recipes retain
  their historical tray positions; old over-capacity lobbies must reduce to 20
  chefs to start.

Validate with:

```powershell
node node_modules\tsx\dist\cli.mjs --test src\games\cookaloor\cookaloor.test.ts
npm run typecheck
```

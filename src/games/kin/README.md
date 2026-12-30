# kin server guide

Server game rules, state and validation notes. Consult the implementation and tests for current behavior; coordinate UI changes with the sibling frontend.

Kin snapshots are personalized per viewer (identity, private cards, and decisions) and must not be shared through the lobby broadcast cache.
The Barter form stays open until the server confirms the pending offer; rejected offers retain their draft, and errors remain visible across selection-step broadcasts.

## Architecture and data

`engine.ts` dispatches and validates actions; `index.ts` exposes snapshots
and game-module hooks. Setup choices are generated from the faction starting
setup tables in the frontend rulebook by `scripts/gen-cards.mjs`; do not edit
generated card data directly. See the [frontend Kin guide](../../../../voedgoem/src/games/kin/README.md)
for the setup schema and generation workflow.

`treaties.ts` validates and resolves Barter. A pending offer is sent to
viewers; only its recipient can answer. A player's Tradegoods can be offered
or requested when they have the Tradegoods card, and are converted to the
selected basic resource on acceptance.

Chapter transitions and pending decisions are server-authoritative. The
Commonwealth, Kingdom and Exploration chapters have focused tests; preserve
decision guards, scoring and cleanup when changing them. Exploration places
additional ruins before normal play and uses server-calculated court relic
totals for its end-of-Control victory check.

A simplified game (`isSimplified` in `cards.ts`) has no characters, so `state.cards` stays empty. `battleSources` decides
what can lead a Battle: activation cards there, characters in every other mode.

A short game can be played in another chapter than New Dawn: `options.chapter` and
`options.leader`. After the character draft `setupChapter` in `victory.ts` sets the
setup step `chapter` and hands out the components while `play` is still null;
`beginChapter` (leader or host) starts round 1.

## Attacks, built tiles and messages

An attack breaks treaties after it has resolved, so call `breakOnAttack` last, just before `endTurn`. A broken Vassal Treaty can leave a
`vassal-hostage` reaction for the Lord; `endTurn` then waits (`play.endsTurn`) until it is answered.

A tile building or a center building makes a tile built, and so do ruins: `isUnbuiltTile`. Walls and roads do not. A Wall is next to the 4
tiles of `wallTiles`.

`showResult` in `messages.ts` adds what pops up for everybody to `resultMessages`: the last 30, with numbers that go on across chapters.
They are not in save files. The browser remembers which ones a player closed.

## Subterfuge cards

Nothing plays a subterfuge card by itself; its holder always chooses, and nobody else may notice that there was a choice.

- Barter cards: `barter` and an accepting `barterRespond` take an optional `subterfuge`. The snapshot shows the card in a pending offer only to
  the player who made it. `barterCards` holds the conditions; `subterfuge.ts` in the frontend repeats them for an offer that is being made.
- Counterattack: `battleRespond` takes `counterattack: true`.
- Retaliation: a player who holds it gets a `retaliate` reaction when a card hits them.

**To fix later: Retaliation gives itself away.** The game only pauses when somebody holds the card. The others then see "Waiting for a possible
response" without a name, but the pause alone tells them that the card is there, and often who has it. The user does not want this; it is a
stopgap of 2026-12-30. The other cards avoid it because their choice is part of an answer that the player gives anyway. Whatever replaces it
must look the same with and without the card. The code is `askRetaliation` in `tactics.ts` and `shownReaction` in `index.ts`.

## Speed

Every action sends a new snapshot to everybody, so `views` in `index.ts` works out what is the same for all viewers once per broadcast. Only
`playFor` and the returned function run per viewer: put a field there when it depends on the viewer, and secrets nowhere else. `turnChoices` is
the expensive part (every spot for every building); it runs once and only the player on turn receives it, so the browser may read those fields
only when it is that player's turn.

`npm run kin:speed` compares the files as they are now with `main`, or with another git ref: it plays the same random games with 3, 6 and 10
players on both, checks that every player sees the same, and prints the times and sizes. It takes about a minute and a half. A change that alters
the rules or the snapshots makes it stop at the first difference.

## Bots and tests

Kin supports automated setup and game actions through `bots.ts`. Its per-bot
Force pass mode is separate from global Autopilot. Run focused tests with
`npm test -- --test-name-pattern=Exploration` or select relevant tests under
`src/games/kin/`; test state migrations and private snapshots as well as action
validation. `kin.saves.test.ts` has a table of broken saves: add a line for every new
check in `saves.ts`. `scripts/kin-generated.test.mjs` fails when the generated
`*.data.ts` files differ between the server and the frontend.

## History, saving and loading

`history.ts` writes the sentences of the History tab: `dispatch` calls `recordAction` before an action and the returned function after it. Add a
line in `describe` for every new action. Never put a hidden choice in `text`; use `secret`. `announce` texts are added by themselves.

Save files are made in the browser, which asks `GET /api/lobbies/:id/save` for `saveData` when a player saves. That holds the full state, secrets
included: the user chose fully readable and editable files that everybody in the lobby can save. It is not in the snapshots, which would make
every update larger. The server stores no saves.

`loadSave` checks an uploaded game (`POST /api/lobbies/:id/load`, then `load` of the module). Files can be edited, so nothing in them is trusted: a new
optional state field must be added to `OPTIONAL`, and the state is tried out before it replaces the game. `gameId` travels with the file, so a
game that is finished more than once is stored in the statistics only once.

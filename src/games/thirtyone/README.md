# thirtyone server guide

Server game rules, state and validation notes. Consult the implementation and tests for current behavior; coordinate UI changes with the sibling frontend.

The easy and hard word pools come from the shared
`prompts/favored-words/word-categories/*.json` library. `npm run words` runs
`scripts/build-words.mjs` to bundle entries tagged `ALL` or `31seconds`,
separated by their `difficulty`, into `words.generated.ts`; edit the JSON
sources rather than the generated file.

- The game uses six-word cards (four easy words followed by two hard words) and 31-second describing turns, with a fixed 3-second grace period and a fixed target of 31 points. The target is not a setting; `start` ignores any `pointsToWin` sent by an older client.
- The host can scramble all connected players into one captain per team and balanced player teams, or scramble only the two captains while preserving other team assignments.
- Players and spectators get a private category question for the lifetime of the lobby, visible in the lobby or draft. Answers are optional and editable until the game starts. Current-game answers and previously approved Favored Words enter the easy pool; only current answers get ten times the normal draw weight. Each card contains unique words.
- Red takes the first turn; the captain/player draft may be randomized. A describer opens the card to start the clock and may end the clock early. Only the host (or an admin) can pass an unopened card to a teammate of the describer.
- A captain from the opposing team scores the words after the timer and grace period. A connected teammate can substitute if that captain is unavailable.
- During play, the host can assign a connected spectator to either team as a player.
- The describer and judge see the open card during the timer and grace period; all players and display accounts see it during scoring. Recommendation identities remain hidden until scoring, when each recommender's avatar appears immediately left of their word's vote button. Seated players can vote on current-card recommendations during scoring; three distinct account votes approve a shared Favored Word, reusing an existing word and its category when present. Displays and spectators cannot vote, and history does not offer voting.
- The first team to the target normally wins. If the first team to reach target does not have a lead greater than the other team's remaining potential (six points), allow the opposing team its last card. A tie at or above target continues through sudden death until a full round ends with different scores.
- When a game is won, the final score, history and per-player results are recorded.
- The host can abort during the draft or the game, with confirmation. An aborted game records no results and returns everyone to the lobby.
- A stall is acceptable when the host can resolve it (see the cross-game rule in [REQUIREMENTS.md](../../../REQUIREMENTS.md#lobbies-and-transport)). For example, a disconnected describer is handled by the host passing the card, and a team emptied by kicks or departures by the host assigning a spectator to it.

## Historical implementation notes

- Six words per card (four easy, two hard), 31-second timer, fixed 3-second grace interval. The target score was once host-set; it is now always 31.
- Red plays first; captain draft can remain randomized.
- Describer opens the card; opposing captain marks guessed words after timer/grace. A connected teammate can step in when captain offline.
- Lobby tick broadcasts the transition to scoring without a player action.
- Overtime continues until a full round concludes with non-tied scores under the target rules. Abort is at the bottom with confirmation.

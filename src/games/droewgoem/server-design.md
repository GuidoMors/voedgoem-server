# Droewgoem: server and data design

Status: implemented as a server game module; see [rules.md](./rules.md) and
[implementation-plan.md](./implementation-plan.md) for rules and verification.
It reuses existing database tables and adds no migration.

## Existing integration

The `GameModule` lives in this directory. The
generated registry discovers typed game modules; do not edit
`modules.generated.ts` by hand. The shared lobby Durable Object owns
connections, persistence, actions, ticks, bot controls and result recording.
Rules, timing, scoring and authorization must remain server-authoritative.
Lobby settings actions may update individual fields or send the complete
settings object; the server validates every resulting value before saving.
Blind mode is a lobby-only boolean setting, off by default and included in
snapshots; older saved games migrate to off. The frontend hides the current
drawer’s canvas visually without changing drawing transport or access rules.
Telephone's word count is a lobby-only setting from 1–4, default 2. An older
game already selecting its three-word prompts retains that count on migration.
Returning to the lobby retains active seats, including disconnected players,
and clears their scores; removed players are not reseated.

Use the existing Favored Question catalog and admin edits via
`listFavoredQuestionCategories` in `src/favored-questions.ts`. Each category
provides a question and `preSentence` connector; the latter is editable, so
capture the relevant metadata for the active game rather than assuming it is
unchanging. Existing connectors are not guaranteed to compose grammatically in
every combination. The first selected answer is the sentence subject; each
following answer uses its category connector.

Reuse `src/favored-word-votes.ts` for approved, non-banned shared Favored
Words, normalization, unique votes, and promotion at three votes. Votes remain
specific to the submitted category and normalized answer. Promotion reuses an
existing built-in word's category and spelling, and avoids adding an already
favored word under another category. Previously banned answers do not become
eligible merely by receiving another vote. Manual admin additions can already
be approved without three votes.

Pregame answers remain game-specific until voted into the shared pool. Include
answers from spectators as well as players; preserve assigned questions across
seat changes, reconnects and match resets until the lobby is closed. Answers
are cleared when a match returns to the lobby. Track fresh answers already
offered across the game and prioritize their remaining categories and answers;
an answer is exhausted when offered, not when selected. Multi-word prompts
present all choice sets at once, each from a distinct category with its connector
above the row. Fill remaining slots from non-banned shared Favored Words, then
`ALL`-tagged library entries, then other game-tagged entries of the same
category. Fresh answers bypass bans for this game only; votes still cannot
restore a banned word. Deduplicate answers and prefer words not yet drawn.
If three eligible options cannot be supplied even after fallback, surface an
actionable error and allow the admin to return to the lobby. Conflicting
normalized words in other rows are disabled and rejected by the server.
The server stores row picks until all are chosen or the timer fills the missing
rows, and preserves legacy sequential selections already in progress. Never expose a secret choice
through a shared snapshot or public message.
During selection, snapshots include only the IDs of players still choosing,
without exposing their choices or selected words to other viewers.

## State and transitions

The state uses explicit phases: lobby and question preparation; prompt selection;
Rounds drawing and guessing or Telephone assignments; results and answer
voting. It stores the players, question answers and category metadata, generated choices,
selected prompts, deadlines, drawing data and result/vote state needed to
recover after reconnection or Durable Object restart.

For Rounds, track the round, drawer, prompt, guesses, eligible guessers, scores
and authoritative start/end times. Award each player at most once per answer
per turn; ignore or reject duplicate, late or unauthorized actions as
appropriate. Compute scores from server time, not client-reported time, and
round each guesser's award to the nearest whole point. New players admitted by
an admin can guess the current turn immediately and join the bottom of its
round's drawing order. A removed player's drawing turn ends, they no longer
participate, and their accumulated score remains eligible for podium places
and wins.

For Rounds hints, choose a per-turn random seed and persist it with the game
state. The server uses it to select letters in balanced word order and
broadcasts snapshots as the reveal schedule advances. Thirty percent of all
answer letters, rounded down, are revealed evenly over the drawing time before
the last ten seconds. Connectors and digits are excluded; individually guessed
answers remain visible only to the successful guesser.

The drawer and players who have guessed all answers can send and see the
current turn's victory messages. Route their messages to that channel on the
server, and include its history only in eligible per-viewer snapshots.
Regular guesses remain visible to everyone and retain their own history.
Clear victory messages when the next turn starts. `messages` is a log field
(`logFields`): connections opened with `logs=1` get only the added and removed
messages after their first snapshot.
Rounds drawing snapshots provide the 30 allowed emotes for the reaction picker.
The server validates reactions against that same list, limits each sender to
one every two seconds, and timestamps them so clients can animate only the
remaining portion of their four-second lifetime after reconnecting.

For Telephone, track each chain's origin and ordered immutable submissions,
the assignment number, a bijective chain-to-player assignment for each stage,
completion state and deadlines. Each stage reveals only the relevant preceding
drawing or guess to its assigned player. For an empty submission, use the
latest non-empty entry of the same type; if there is no previous drawing,
show an explicitly empty drawing. The original empty submission is kept and
the source is derived from earlier entries. Preserve the fixed rotation for
disconnected or dropped players, with empty missed submissions. Persist each
result before advancing the whole group. Make completion and timer transitions
idempotent: a concurrent finish and expiry must not skip a stage or duplicate
a submission. Finished cannot be undone, but drawing actions remain available
until the stage advances; finished guesses stay locked.
During the results reveal, snapshots identify the current chain's owner and
include only the entries revealed so far; the host advances one step at a time.

## Drawing and transport

New games send incremental strokes with integer coordinates normalized from
0 to 2000 on each axis, a color, and a brush width from 1 to 80 pixels. The
server validates ownership and input; each message contains at
most 24 points, but there is no per-drawing stroke or point limit. An optional
`tool: "fill"` marks a connected-region bucket operation with exactly one
point. The canvas starts black, and the eraser uses black.

Each drawing has its own shape, taken from the drawer's screen. Until the first
stroke the drawer can send `drawing_shape` with an `aspect`; the server limits it
to 3:4–21:9 and picks a size with about as many pixels as 1600×1000, so no shape
costs more storage, writes or traffic. The size is in the drawing's metadata
(`width`, `height`); drawings without one are 1600×1000.

The Durable Object stores the raster as 32×32 SQLite tiles and keeps
at most ten undo actions per active drawing. Continuous stroke chunks share an
undo action. Completed Telephone drawings retain their tiles but discard undo
history; unreferenced boards are removed. Strokes and tile changes are stored
transactionally as they arrive. Game metadata is saved separately and reconciled
from the tile store on restart. Telephone text edits still use the scheduled
game-state save and can be lost on abrupt termination.

Undo events carry the changed tiles, as color runs where that is smaller, and
clear events only say that the drawing is blank. Reconnects use immutable SQLite snapshots delivered in batches
of at most 16 tiles. Two snapshots per lobby may be active at once; additional
clients retry. A closed connection releases its snapshots, and others expire
after 15 seconds without a request. Incremental events carry
revisions so clients can detect gaps and recover. Stroke errors identify the
affected actor and trigger recovery of the authoritative drawing, including
for controlled bots. Existing in-progress games using the legacy stroke
format retain their original 100-stroke and 1,000-point limits until restarted.
Existing Droewgoem lobbies must be closed before switching to this canvas
geometry: previously stored tile indices and stroke coordinates are incompatible.

Rounds needs live drawing visible to guessers and a recoverable canvas for
reconnecting viewers. Telephone needs each player's private in-progress
drawing and the finished drawing delivered only to the next assigned player.
The interface provides pen, colors, brush sizes, fill, eraser, undo and clear.
Storage and compute remain finite, especially for dense Telephone histories;
there is no guarantee of unlimited drawing or Cloudflare isolate capacity.

## Privacy and permissions

Set `perViewer: true`: question answers, choice sets, Rounds prompts, guesses
and Telephone chain contents can depend on viewer and phase. Explicitly
design views for drawer, guesser, other players, spectators, display accounts,
host, admin and controlled bots. Before results, no spectator, display or
other chain participant should receive hidden prompts, answers or drawings
outside their permitted view. Correct guesses are not broadcast, but the
agreed rules explicitly allow incorrect guesses containing an answer to appear
in chat. Show Telephone chains in a host-controlled group reveal.

Use the shared `openSpots`, `kick`, `disconnect`, `botMove` and per-bot
snapshot conventions. Support manually controlled bots and clearly mark
automatic drawing and guessing as unavailable initially; do not claim a
nonfunctional autopilot works. Display accounts remain read-only, and bots
are excluded from persisted
player results and must not manufacture Favored Word votes.

## Persistence and failure handling

Reuse the shared D1 tables for question edits, Favored Words, bans and votes.
If new persistent data is necessary, add ordered migrations instead of
changing applied ones. Follow the existing `prepare`/`handle` vote pattern
and ensure eligibility is validated before any database mutation, duplicate
votes cannot add multiple counts, failures are surfaced, and retry/reconnect
does not misrepresent approval. Snapshots must distinguish vote count from
actual approved/banned status.

For completed Rounds, use the existing result outbox and idempotent result
mechanism rather than inventing a parallel one. Record games played, wins,
podium finishes, average score and correct words for Rounds. Record Telephone
participation separately: it has no winners or scores and must not skew
Rounds statistics. Verify that result fields and aggregates support these
semantics before choosing a storage representation.
Remote migrations and deployment require separate explicit authorization.

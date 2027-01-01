# Droewgoem: rules and game flow

## Status and terminology

This describes the implemented game rules. **Agreed** describes the requested
behavior; implementation details are recorded where earlier choices were open.

An **answer** is a player's response to a Favored Question or an eligible
answer from the shared Favored Words pool. An answer retains its question
category. A **prompt** is one or more answers combined into something to draw.
A **chain** in Telephone is one original prompt and its successive drawings
and guesses.

## Lobby and preparation

Agreed:

1. Use the standard Voedgoem lobby: players enter as spectators, explicitly
   join, and the host starts when the game is ready.
2. Select either Rounds or Telephone.
3. Both modes support 2–20 players. In the lobby, each player and spectator is
   asked one optional Favored Question, as in Woerdgoem and 31 Seconds. Each
   account keeps the same question throughout the lobby's lifetime, unless they
   ask for a new random one before answering, as often as they like. Answers
   from spectators are included too; the prompt is hidden during play.
4. A choice set contains three answers. For a multi-answer prompt, all sets
   appear together in sentence order, with the category connector between
   sets. Each set uses a different category. Players can select in any order
   and change choices until all sets have a selection, when the prompt is
   completed automatically. They have 30 seconds total; remaining choices
   are selected automatically on expiry.
5. Prioritize fresh answers submitted for this game, including spectator
   answers and answers previously banned from the shared pool. Across players
   and turns, choose categories with fresh answers not yet offered and show up
   to three of those answers per category. Once offered, an answer is no longer
   prioritized, even if it was not selected. Categories come in random order.
   Players are not offered their own answer while answers of others are left. If there are more fresh answers
   than available slots, show as many as fit.
6. Fill each category's remaining slots from saved, non-banned Favored Words,
   then non-banned `ALL`-tagged words, then non-banned words from the other
   game tags in that category. Choose random categories when no unused fresh
   category is available for a row. Prefer words not previously drawn, but
   allow repeats when needed. Each multi-answer prompt uses distinct categories
   and cannot select the same normalized answer twice; conflicting choices are
   disabled. If three distinct choices or enough categories are unavailable,
   stop selection with an actionable error and let the admin return to the lobby.
7. Admins configure the mode and game settings in the lobby; the host can also
   change the drawing time. Show an estimated
   maximum timed-play duration based on those settings, excluding untimed
   activities such as a host-led reveal.
8. Admins may enable Blind mode, which hides a drawing from its drawer while
   they work. Other Rounds viewers and the next Telephone guesser can see it.
   Finished Telephone drawings remain hidden from their drawer until the reveal.
9. Returning to the lobby after a completed or aborted game keeps active players
   seated and spectators unseated, and keeps the game settings. Players removed during the game stay spectators.

The three choices within a set are shuffled. A fresh answer's inclusion in the
game does not remove a ban or add it back to the shared Favored Words pool.

## Rounds

Agreed:

- One player draws at a time; the other players guess. Each player draws once
  per round, in a fixed order, and selects a prompt secretly for their drawing.
- Admins select 1–10 rounds in the lobby, default 3. Round 1 uses one answer,
  round 2 uses two, and round 3 and every later round use three.
- Round 1 uses one selected answer from a set of three. Show a preview of the
  number of letters in the word at the top, initially without revealing letters.
- Round 2 uses two selected answers from two sets of three, joined into a
  sentence. Round 3 onward uses three selected answers from three sets of
  three, joined into a sentence.
- Categories have connector text for composing sentences. For example, a
  celebrity answer and a building answer could form `Ada Lovelace on top of
  the lighthouse`, using the building category's connector. The first
  selected answer is the subject; the later answers use their category
  connectors. Use the existing connectors even if a combination sounds odd.
- Show blanks for each letter of each answer, preserving spaces and
  punctuation, and reveal connector text between answers. During the drawing
  turn, reveal randomly chosen letters evenly across the words, one at a
  time at equal intervals. By ten seconds remaining, the number revealed is
  30% of all answer letters combined, rounded down. The same hints are shown
  to every viewer; digits and connectors do not count toward the total.
  Players type and
  guess answers separately; they do not have to guess the connectors. Ignore
  capitalization, accents, spaces and punctuation when matching; all letters
  and digits must match.
- Each correct answer earns the drawer 10 points and the guesser
  `30 * (time remaining / total drawing time)`, rounded to the nearest whole
  point. For example, 10% remaining gives 3 points. Score each distinct answer
  once per guesser. A player sees their own correctly guessed answers, not
  other players' revealed answers.
- Wrong guesses are unlimited and appear in the shared right-hand chat,
  including incorrect guesses containing an answer. Correct guesses do not
  reveal the answer in chat; instead show a message that the player correctly
  guessed a word, or the sentence when they have guessed every answer.
  When a wrong guess is one letter missing, extra or substituted compared to
  one of that player's unguessed answers, only that player sees "You are on
  letter off!" in the guess chat. Comparison uses the same case and whitespace
  normalization as correct guesses.
- The drawer and players who have guessed every answer can use a private
  victory chat. Their messages are automatically sent there, while they can
  still see the regular chat. Players who finish can see earlier victory
  messages from the same drawing turn. Victory chat is cleared for the next
  turn; unfinished players and spectators cannot see it.
- The drawing time is a flat part plus a part per word in the prompt, by
  default 30 seconds plus 30 per word: 60 seconds for one word, 90 for two and
  120 for three. The host or an admin can set the flat part from 15–300 seconds
  and the part per word from 0–120 seconds; Telephone uses the same settings. End the turn early when everyone has guessed every answer;
  otherwise it ends at the deadline. Disconnected players still count as
  guessers, kicked players do not.
- After each turn, show the answer and the drawing to everyone for five
  seconds, also before the podium. Everyone but the next drawer keeps seeing
  them until the next drawing starts.
- The host or an admin can skip a turn. The player stays in the game.
- After the configured final round, show the scores on a podium. Tied players
  share their place.
- Late arrivals spectate until an admin adds them as players with zero points.
  They can immediately guess while another player is drawing, draw at the
  bottom of the current round, and take normal turns in later rounds.
  Disconnected players keep their seats and can reconnect; the timer continues.
- When an admin removes a player, remove them from future turns and gameplay
  eligibility. End their current drawing turn if applicable, and keep their
  accumulated score in the results; they remain eligible for podium places
  and wins. An admin can add them back with their score. When one player is
  left, the game ends with its results.
- Players and spectators may send rate-limited emoji reactions to the current
  drawer. Only the assigned drawer can draw.

Reactions use the 30 offered emotes, limited to one every two seconds per
viewer. They rise beside the sender's row and fade over four seconds.
Tied players are listed individually with the same place number.

## Telephone

Agreed:

1. Each player starts a separate chain by selecting and drawing a prompt.
   Admins choose 1–4 answers per prompt in the lobby; the default is 2. Each
   answer is selected from a set of three choices.
2. All players work simultaneously, each on one chain. On the next
   assignment, the next player sees the drawing, not the original prompt, and
   guesses the prompt. The next player sees that guess and draws it; later
   assignments continue alternating between seeing a drawing and guessing,
   and seeing a guess and drawing.
3. A player can mark their current work finished but cannot undo that status.
   Drawers can still edit their drawing while waiting; finished guesses remain
   locked. Everyone receives their next chain
   together when all players have finished or the stage timer ends. The
   drawing time depends on the answers per prompt, as in Rounds. Guessing
   defaults to 40 seconds; admins can configure it from 15–300 seconds.
4. Continue until every player has been assigned every chain. There are no
   points or winners in this mode. Show completed chains one at a time in a
   host-controlled, step-by-step group reveal.

With `N` players there are `N` chains and `N` assignments per chain, including
the initial drawing. A rotation must give each participant each chain exactly
once. For example, three players produce drawing -> guess -> drawing for each
chain; four players produce drawing -> guess -> drawing -> guess. The earlier
idea of requiring a separate final guess after everyone has drawn is superseded
by the alternating flow and must not add an extra assignment.

At timeout, submit the current drawing or text. If a submission is empty, the
next player receives the latest non-empty entry of the **same type** from
that chain, preserving synchronized drawing and guessing stages. A previous
prompt can supply a missing guess. If the first drawing is empty, there is no
earlier drawing: show a blank canvas marked "No drawing submitted". Retain
the empty submission in the chain history so the result is not misrepresented.

The original roster and rotation remain fixed. If a player disconnects during
an assignment, submit their existing partial work at timeout; missed later
assignments are empty. A dropped player is handled like a disconnected player.
The player may reconnect when applicable. Late arrivals can spectate but
cannot join a chain in the current game.

The host moves one entry at a time with Next and Back. Empty entries are shown as
empty, with an explanation of the same-type fallback rather than pretending
the reused content was submitted by that player.

## Favored Questions and voting

Agreed:

- After either mode, show the answers submitted to the pregame Favored
  Questions and allow thumbs-up votes.
- An answer that reaches three thumbs up becomes a Favored Answer, available
  for later Droewgoem games through the existing shared Favored Words pool.
  Existing category-based moderation and bans must remain effective.
- Seated human players may vote, including for their own answer. Votes cannot
  be withdrawn. Counts are cumulative across games and unique per player,
  normalized answer and category, matching the existing shared system. Bots
  and spectators cannot vote.
- A fresh answer can be offered even if it was banned, but votes do not restore
  banned words to the shared Favored Words pool.

## Statistics

Players without points get no win or podium finish.
Record Rounds games played, wins, podium finishes, average score and correct
words. Record Telephone games played separately; Telephone has no winners or
scores and must not affect Rounds win or score statistics.

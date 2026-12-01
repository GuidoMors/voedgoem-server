# Wordle PvP

## Style guide

- Keep the interface clean, minimal, and focused on the active puzzle. Avoid decorative effects, visual clutter, and unnecessary elements.
- Provide a day/night mode toggle that lets players switch modes at any time. Use the player's system preference as the initial mode when available.
- Day mode uses a flat white background with restrained neutral text and borders. Do not use gradients, textures, or prominent shadows.
- Night mode uses a flat, near-black background with clearly readable light text and restrained neutral borders. Maintain strong contrast without adding decorative effects.
- Keep layout, spacing, typography, and controls consistent between modes; change colors only as needed for legibility.
- Use color sparingly to distinguish the red and blue teams and to communicate Wordle feedback. Do not rely on color alone to convey feedback.
- Use simple, unobtrusive transitions when switching modes. Respect reduced-motion preferences.
- Keep the interface responsive and ensure text, puzzle tiles, and controls remain legible and usable on small screens.

## Teams and objective

- The game has two teams: red and blue.
- The lobby host can enable one-team (singleplayer) mode and choose Red or Blue. Only the selected team may join or start the game.
- Each team must have at least one player before the game can start, and may have at most 10 players.
- There is no overall match countdown or penalty for individual solved Wordles.
- Both teams receive the same 10 secret words, selected from `src/games/wordle-pvp/words.txt`. Each team has its own independent copy of each puzzle. A team scores one point for each puzzle it solves.
- When the match starts, each puzzle begins with one random valid Wordle guess prefilled in both teams' copies. The same starting guess is used for that puzzle number on Red and Blue. A starting guess is selected only if it has no green (correct letter and position) result for that puzzle.
- `words.txt` is the editable answer pool: one lowercase five-letter word per line. `guesses.txt` expands the accepted guess pool with additional inflections and valid words. Blank lines and comments are ignored in both lists.
- The team that solves the most puzzles wins.

## Wordle rules

- Each puzzle uses standard English five-letter Wordle rules and has no guess limit.
- A guess is accepted only if it appears in `src/games/wordle-pvp/guesses.txt` or `src/games/wordle-pvp/words.txt`.
- Reject guesses that are not in the list. The player stays on the same spot until submitting an accepted guess.
- After a guess, the player sees its result for 1.5 seconds.
- Each team has the same ten numbered Wordles with independent guesses and solved states.
- After an accepted guess and its 1.5-second feedback, the player moves to the next numbered unsolved spot, wrapping from Wordle 10 to Wordle 1. Solved spots are skipped.
- A player waits if their next unsolved spot is occupied by a teammate. They wait a maximum of 10 seconds; if the spot does not become free, they move on to the next unsolved spot. When an occupied spot becomes free earlier, they take it immediately.
- While waiting, the player still sees the occupied Wordle spot’s puzzle board and guess history. Guess controls stay disabled until the player takes the spot.
- During play, show all ten Wordles for each team in number order, including each letter's latest guess feedback and the avatar/name of the player currently on that spot. Also show players waiting for an occupied spot.
- If a player has no available spot because all Wordles are solved, show a waiting message with an animated three-dot indicator.

## Puzzle assignment and movement

- At game start, order the ten puzzles once, then use that same order for both teams so puzzle number N has the same answer for Red and Blue.
- For each team, evenly spread players across the ten spots in join order. For example, with three players, assign spots 1, 4, and 7.
- A player's position advances to the next unsolved spot after every accepted guess, whether or not the guess solves the current Wordle. Multiple players may not occupy the same spot simultaneously.
- Keep each team's guesses, solved state, and player positions independent from the opposing team.

## Timers and match end

- A new lobby starts in pregame. Players may join either team, but no puzzles are dealt and no countdown runs before the host starts the game.
- When the host starts the game, deal the puzzles.
- When a team solves all 10 puzzles, it is locked immediately and the opposing team receives exactly 60 seconds to finish as many puzzles as possible.
- The other team can continue guessing during that 60-second grace period. When it expires, that team is locked.
- The match also ends if the other team solves all 10 puzzles during the grace period.
- Individual solved Wordles do not create or reduce a timer.
- When the match ends, show “Wordling is over” immediately. Reveal the score and winner after five seconds.
- On the results screen, show each player's guesses and their first-time yellow-letter and green-position discoveries next to their avatar. Count each yellow letter once per puzzle, and each correctly identified green position once per puzzle; attribute a discovery to the player whose guess first reveals it.
- On the results screen, reveal all ten Wordle answers and show each team’s solved or unsolved state for every puzzle. For solved puzzles, show the avatar/name of the player who submitted the final solving guess.

## Winner and tiebreakers

1. The team that solved the most puzzles wins.
2. If tied, the team that used the fewest guesses wins.
3. If still tied, the match is a draw.

## Player statistics

- Track each player's accepted guesses and first-time discoveries for the finished match.
- A yellow discovery is counted once per distinct letter per puzzle, when it first receives yellow feedback for that puzzle.
- A green discovery is counted once per answer position per puzzle, when that position first receives green feedback.
- Game statistics report each player's average guesses, new yellow letters, and new green letters per game.

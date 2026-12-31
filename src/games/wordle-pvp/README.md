# Wordle PvP server guide

The server manages team state, puzzles, guesses, feedback, the 60-second grace period and results in
`index.ts`. The host picks English or German words in the lobby (`set_language`);
the choice stays for the next games in that lobby. The host can also scramble the
teams (`scramble_teams`): seated players and connected spectators are dealt into
two random teams that differ by one player at most.

Each language has a lowercase five-letter answer pool and a broader accepted-guess
pool: `words.txt` and `guesses.txt` for English, `words.de.txt` and
`guesses.de.txt` for German. `scripts/build-wordle-list.mjs` generates the
TypeScript exports. Edit the sources, not the generated file.

German words use ä, ö, ü and ß as letters of their own. The accepted guesses are
the five-letter words of [enz/german-wordlist](https://github.com/enz/german-wordlist)
(CC0 1.0). The answers are common base forms from that list (no plurals,
conjugations, names or vulgar words), picked by hand with the
[FrequencyWords](https://github.com/hermitdave/FrequencyWords) German subtitle
frequencies as a guide.

Migration `0011_wordle_player_stats.sql` adds result fields for player guesses,
yellow discoveries and green discoveries. Keep `takeResult`, shared result
persistence and statistics aggregates aligned when changing their meaning.
Validate timers, guesses and viewer-specific snapshots with focused tests.

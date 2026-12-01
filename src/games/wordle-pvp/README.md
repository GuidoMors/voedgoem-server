# Wordle PvP server guide

The server manages team state, puzzles, guesses, feedback, the 60-second grace period and results in
`index.ts`. `words.txt` is the lowercase five-letter answer pool and `guesses.txt`
is the broader accepted-guess pool; `scripts/build-wordle-list.mjs` generates
the TypeScript exports. Edit the sources, not the generated file.

Migration `0011_wordle_player_stats.sql` adds result fields for player guesses,
yellow discoveries and green discoveries. Keep `takeResult`, shared result
persistence and statistics aggregates aligned when changing their meaning.
Validate timers, guesses and viewer-specific snapshots with focused tests.

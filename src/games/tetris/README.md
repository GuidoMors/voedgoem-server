# tetris server guide

The server simulates every board. Coordinate protocol changes with the sibling
frontend. `core.ts` holds the piece rules and must stay identical to the
frontend copy; `team.ts` is the engine, `bot.ts` the autopilot and `index.ts`
the lobby rules and snapshots.

## Boards

- Free-for-all gives every player a one-member team; team mode has 1-8 teams.
- A team board is ten columns wide per member, with one spawn lane each.
  Teammates' falling pieces block one another. Score, lines and level are shared.
- Piece order depends on the round's seed and the position in the team, so
  position 1 of every team gets the same order, and so on.
- Rotation uses the standard (SRS) kicks, without a T-spin bonus. A landed piece
  locks after 0.5 seconds; moving it restarts that, at most 15 times.
- A team tops out when a new piece has no room or a piece locks above the top.

## Battle mode

- Needs at least two boards, in teams or free-for-all. Clearing 2, 3 or 4 lines
  attacks with 1, 2 or 4 rows; one line sends nothing.
- An attack first cancels the attacker's own incoming rows. The rest goes to the
  next board in order that is still alive.
- Incoming rows are announced for at least one second and land when the target
  next locks a piece without clearing a line. They raise the stack from below,
  with a random gap per row. Falling pieces move up only when the stack reaches
  them. Blocks pushed off the top end the team.
- The last one standing wins as soon as they have the highest score. If they top
  out first, the highest score wins. Other modes run until everybody is out.

## Connections and leaving

- `tick()` notices missing players. They have 30 seconds to return; then they are
  out and get no new pieces. Team pieces pause meanwhile, free-for-all pieces
  keep falling. The site's top Leave link only closes the page, so it counts too.
- `again` and `exit` return to the lobby: `again` keeps everyone who is still
  connected in their place and team, `exit` makes everyone a spectator. The host
  can send them after a game, and the host or an admin during one; a game stopped
  that way has no results or statistics.
- Leave in the hub, a kick or removing a bot (`kick`) puts a player out at once.
  They stay in the results but are no longer a member of the lobby.

## Protocol notes

- Free-for-all `input` messages carry `seq` and the piece's `serial`. The
  snapshot returns the last handled `seq` as `ack`; input for an earlier piece
  is ignored. Score and game over are never accepted from clients.
- Locks are broadcast immediately but saved at most every two seconds; the end of
  a game is always saved.
- Games without an opponent are stored with the role `alone`, which the win rate
  leaves out. Rounds from before this engine return to the lobby.

## Tests

`npx tsx --test src/games/tetris/tetris.test.ts`

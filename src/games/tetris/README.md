# tetris server guide

Server game rules, state and validation notes. Consult the implementation and tests for current behavior; coordinate UI changes with the sibling frontend.

- Supports solo and team play.
- Solo board simulation runs on the client; team mode is server-simulated and uses the lobby's real-time tick mechanism.
- Solo play gives each player an individual board with a shared seeded piece sequence and visible opponents.
- Team mode supports host configuration of 0-8 teams. Players can join/switch teams and the host can shuffle them.
- Battle mode is optional in team matches. The host enables it in the lobby before starting. Clearing 2, 3, or 4 lines sends 1, 2, or 4 garbage lines to the next alive team, with eliminated teams skipped. One-line clears send no garbage.
- Garbage rows enter at the bottom and contain one random gap. Battle mode has no incoming-garbage preview.
- Battle targeting is cyclic in team index order: team 0 attacks team 1, team 1 attacks team 2, and the final team attacks team 0. Dead teams are skipped.
- Garbage is represented by server board value 8 and rendered as gray blocks. The frontend palette reserves value 8 for that distinction.
- Each teammate's spawn lane occupies a ten-column segment of a shared team board. Team members' pieces can block one another; full-width rows clear together and the team shares score, lines, and level.
- A team tops out if a new piece cannot enter its assigned lane. When the last active player/team tops out, show results to everyone; the host can return to the lobby.

## Historical implementation notes

- Solo game state is client-oriented; team mode uses a server-side shared board simulation.
- Team configuration includes 0–8 teams. Players may join/switch teams; host can shuffle teams.
- Team board width scales by member lanes; a failed spawn ends the team. Score/lines/level are shared.
- Network feel and mobile control layout have historical changes but were not fully verified in live gameplay/mobile.

## Tests

Run the dedicated team-engine suite with:

`npm test -- src/games/tetris/tetris.test.ts`

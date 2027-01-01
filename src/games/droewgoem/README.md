# Droewgoem development specification

Status: implemented on the Droewgoem feature branch. See the implementation
plan for verification performed and remaining checks.

Droewgoem is a multiplayer drawing game with two modes:

- **Rounds:** players take turns drawing and guessing over 1–10 rounds, then
  receive a final score and podium.
- **Telephone:** each player starts a chain; players simultaneously alternate
  drawing and guessing as chains pass around the group. There are no points.

In the lobby, each player and spectator is asked one optional Favored Question.
Each account keeps its question for the lifetime of the lobby, but can ask for
another random one (`question_new`) as long as it has not answered. Their
answers are strongly favored as choices during that game. The existing
shared Favored Words pool can also supply answers; at the end, players can
vote on the answers to the questions.

The supplied game favicon is [droewgoem.ico](../../../prompts/favicons/droewgoem.ico).

## Documents

- [Rules and game flow](./rules.md): agreed behavior, examples and questions
  about the player experience.
- [Server and data design](./server-design.md): integration, state, privacy,
  drawing transport and reuse of the shared Favored Words system.
- [Implementation and verification plan](./implementation-plan.md): implementation
  status, verification and remaining checks.
- [Frontend guide](../../../../voedgoem/src/games/droewgoem/README.md):
  interface, drawing interactions and browser validation.

For general integration requirements, also follow the
[frontend new-game checklist](../../../../voedgoem/README.md#adding-a-game)
and the [server game contract](../types.ts). The source code and current
repository guidance take precedence over older handoff notes.

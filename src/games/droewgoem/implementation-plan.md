# Droewgoem: implementation and verification

The feature branches implement both modes, private per-viewer snapshots,
shared Favored Questions and word voting, bounded drawing, statistics, the
frontend lobby, game theme and favicon. No database migration is required.
See [rules.md](./rules.md) for game behavior and
[server-design.md](./server-design.md) for implementation details.

## Verification

- Focused server tests cover Rounds scoring and late joins, Telephone rotation
  and fallback, private views, drawing validation, deadlines, choice shortages
  and voting. Server typechecking and the Wrangler dry-run build were run.
- The frontend production build was run. Local browser checks exercised the
  lobby, manual bot seating, both modes, drawing and undo, guessing, scoring,
  Telephone reveal, statistics and a narrow viewport.
- The new tiled gameplay path has focused raster, storage, game and
  frontend/server pixel-parity tests. Local WebSocket checks exercised 110
  strokes, recovery, undo, clear, worker-restart persistence and Telephone
  source authorization; a browser check exercised drawing, reload recovery and
  undo.
- A local synthetic test used five 20-player Rounds lobbies (19 bots each),
  100 socket connections and 95 simultaneous recoveries of fully filled
  400-tile boards. All recoveries completed. The 19 additional connections
  per lobby shared one spectator account, so this is not a production or
  distinct-user stress test. A separate local Telephone test filled 100
  simultaneous boards across five 20-player lobbies with 19 bots per lobby.
  Local worker process memory was sampled at about 325 MB; that process
  measurement is not a Cloudflare isolate heap measurement.
- The existing frontend stylesheet test for Cookaloor foreground masking fails;
  it is unrelated to Droewgoem.

## Remaining checks and limitations

- Drawing requires mouse, touch or pen input; there is no keyboard drawing
  alternative. Manual bot control is available, but drawing and guessing
  autopilot is not.
- Browser verification did not exhaustively cover simultaneous independent
  clients, touch devices, reconnection during drawing, every tie and removal
  case, or realistic maximum-player load and storage behavior.
- Recent Telephone text edits can be lost on abrupt Durable Object termination
  before the scheduled save. Actual production isolate memory and worst-case
  dense Telephone history have not been verified by the local synthetic test.
- Deployment and any remote database operations require explicit authorization.

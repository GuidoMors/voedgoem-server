// Autopilot for test bots: picks a sensible landing spot and steers there one key press at a time.
import { COLS, ROWS, dropped, pieceCells, withoutFullRows, type Action, type Shape } from "./core";
import { isFree, type Team } from "./team";

function rate(board: number[], width: number, from: number, to: number, cleared: number) {
  let total = 0;
  let holes = 0;
  let bumps = 0;
  let previous: number | null = null;
  for (let x = from; x < to; x++) {
    let height = 0;
    for (let y = 0; y < ROWS; y++) {
      if (board[y * width + x] !== 0) height ||= ROWS - y;
      else if (height) holes++;
    }
    total += height;
    if (previous !== null) bumps += Math.abs(height - previous);
    previous = height;
  }
  return 0.76 * cleared - 0.51 * total - 0.36 * holes - 0.18 * bumps;
}

function bestSpot(team: Team, id: string, piece: Shape): Shape {
  const lane = team.memberIds.indexOf(id);
  // Stay in your own lane, unless a teammate is out and theirs needs filling too.
  const [from, to] = team.out.length ? [0, team.width] : [lane * COLS, (lane + 1) * COLS];
  let best: Shape = piece;
  let bestScore = -Infinity;
  for (let rotation = 0; rotation < (piece.type === 2 ? 1 : 4); rotation++) {
    for (let x = from - 2; x < to; x++) {
      const start = { type: piece.type, rotation, x, y: piece.y };
      if (pieceCells(start).some(([cx]) => cx < from || cx >= to) || !isFree(team, id, start)) continue;
      const spot = dropped(start, candidate => isFree(team, id, candidate));
      const filled = [...team.board];
      for (const [cx, cy] of pieceCells(spot)) if (cy >= 0) filled[cy * team.width + cx] = piece.type;
      const { board, full } = withoutFullRows(filled, team.width);
      const score = rate(board, team.width, from, to, full.length);
      if (score > bestScore) {
        best = spot;
        bestScore = score;
      }
    }
  }
  return best;
}

export function botAction(team: Team, id: string): Action | null {
  const piece = team.pieces[id];
  if (!piece) return null;
  const spot = bestSpot(team, id, piece);
  if (spot.rotation !== piece.rotation) return (spot.rotation - piece.rotation + 4) % 4 === 3 ? "rotateBack" : "rotate";
  if (spot.x !== piece.x) return spot.x < piece.x ? "left" : "right";
  return "hard";
}

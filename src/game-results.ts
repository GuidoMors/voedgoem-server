import type { CookaloorHighScore } from "./games/types";

export interface PendingGameResultPlayer {
  userId: string;
  role: string;
  won: boolean;
  flag?: boolean;
  score?: number;
  extra?: number;
  guesses?: number;
  yellow?: number;
  green?: number;
}

export interface PendingGameResult {
  resultId: string;
  game: string;
  players: PendingGameResultPlayer[];
  cookaloorHighScore?: CookaloorHighScore;
  attempts: number;
  nextAttemptAt: number;
}

const RETRY_DELAYS_MS = [1_000, 5_000, 30_000, 120_000, 600_000, 3_600_000];

export function nextGameResultAttemptAt(attempts: number, now = Date.now()) {
  const delay = RETRY_DELAYS_MS[Math.min(attempts, RETRY_DELAYS_MS.length - 1)];
  return now + delay;
}

export async function flushPendingGameResults(
  db: D1Database,
  pending: PendingGameResult[],
  now = Date.now()
) {
  const remaining: PendingGameResult[] = [];

  for (const result of pending) {
    if (result.nextAttemptAt > now) {
      remaining.push(result);
      continue;
    }

    const humans = result.players.filter(player => !player.userId.startsWith("bot-"));
    if (!humans.length && !result.cookaloorHighScore) continue;

    try {
      const statements = humans.map(player =>
        db.prepare(`INSERT OR IGNORE INTO "gameResults" ("resultId", "game", "userId", "role", "won", "flag", "score", "extra", "playerGuesses", "yellowDiscoveries", "greenDiscoveries") VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11)`)
          .bind(result.resultId, result.game, player.userId, player.role, player.won ? 1 : 0, player.flag ? 1 : 0, player.score ?? 0, player.extra ?? 0, player.guesses ?? 0, player.yellow ?? 0, player.green ?? 0));
      if (result.cookaloorHighScore) {
        const { kitchenId, score, players } = result.cookaloorHighScore;
        statements.push(db.prepare(`
          INSERT INTO "cookaloorHighScores" ("kitchenId", "score", "players") VALUES (?1, ?2, ?3)
          ON CONFLICT ("kitchenId") DO UPDATE SET "score" = excluded."score", "players" = excluded."players"
          WHERE excluded."score" > "cookaloorHighScores"."score"
        `).bind(kitchenId, score, JSON.stringify(players)));
      }
      await db.batch(statements);
    } catch (error) {
      const attempts = result.attempts + 1;
      remaining.push({
        ...result,
        attempts,
        nextAttemptAt: nextGameResultAttemptAt(attempts, now)
      });
      console.error("Could not store game results", error);
    }
  }

  return { pending: remaining };
}

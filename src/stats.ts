// Per-game statistics, computed from the "gameResults" table (one row per player per finished game).
// Columns: role, won, flag, score, extra, and optional per-game detail columns. Each game decides what flag/score/extra mean:
//   codenames: flag = guessed the black card
//   tetris:    score = player's (or team's) final score, extra = lines cleared
//   thirtyone: score = the player's team score
//   dworf:     nothing extra
// Every sql expression is an aggregate over the rows of one player.

export interface StatDef {
  key: string;
  label: string;
  format: "number" | "percent";
  sql: string;
}

const rate = (condition: string, of: string) =>
  `ROUND(100.0 * SUM(CASE WHEN ${condition} THEN "won" ELSE 0 END) / NULLIF(SUM(CASE WHEN ${of} THEN 1 ELSE 0 END), 0))`;

const games: StatDef = { key: "games", label: "Games played", format: "number", sql: "COUNT(*)" };
const winRate: StatDef = { key: "winRate", label: "Win rate", format: "percent", sql: rate("1", "1") };

export const GAME_STATS: Record<string, StatDef[]> = {
  droewgoem: [
    { key: "games", label: "Rounds games", format: "number", sql: `SUM(CASE WHEN "role" = 'rounds' THEN 1 ELSE 0 END)` },
    { key: "wins", label: "Rounds wins", format: "number", sql: `SUM(CASE WHEN "role" = 'rounds' THEN "won" ELSE 0 END)` },
    { key: "podiums", label: "Podium finishes", format: "number", sql: `SUM(CASE WHEN "role" = 'rounds' THEN "flag" ELSE 0 END)` },
    { key: "avgScore", label: "Average Rounds score", format: "number", sql: `ROUND(AVG(CASE WHEN "role" = 'rounds' THEN "score" END))` },
    { key: "correctWords", label: "Correct words", format: "number", sql: `SUM(CASE WHEN "role" = 'rounds' THEN "extra" ELSE 0 END)` },
    { key: "telephoneGames", label: "Telephone games", format: "number", sql: `SUM(CASE WHEN "role" = 'telephone' THEN 1 ELSE 0 END)` }
  ],
  cookaloor: [
    games,
    // Cooperative ("cook") rounds always end when the lives run out, so they do not count toward the win rate.
    { key: "winRate", label: "Win rate", format: "percent", sql: rate(`"role" <> 'cook'`, `"role" <> 'cook'`) },
    // Only cooperative rounds have points.
    { key: "bestScore", label: "Best co-op score", format: "number", sql: `MAX(CASE WHEN "role" = 'cook' THEN "score" END)` },
    { key: "completedRecipes", label: "Recipes completed", format: "number", sql: `SUM("extra")` },
    { key: "avgScore", label: "Average co-op score", format: "number", sql: `ROUND(AVG(CASE WHEN "role" = 'cook' THEN "score" END))` }
  ],
  codenames: [
    games,
    winRate,
    { key: "operativeRate", label: "Win rate as operative", format: "percent", sql: rate(`"role" = 'operative'`, `"role" = 'operative'`) },
    { key: "spymasterRate", label: "Win rate as spymaster", format: "percent", sql: rate(`"role" = 'spymaster'`, `"role" = 'spymaster'`) },
    { key: "blackCard", label: "Times guessed the black card", format: "number", sql: `SUM("flag")` }
  ],
  tetris: [
    games,
    // Games without an opponent (role "alone") have no winner, so they do not count toward the win rate.
    { key: "winRate", label: "Win rate", format: "percent", sql: rate(`"role" <> 'alone'`, `"role" <> 'alone'`) },
    { key: "bestScore", label: "Best score", format: "number", sql: `MAX("score")` },
    { key: "avgScore", label: "Average score", format: "number", sql: `ROUND(AVG("score"))` },
    { key: "lines", label: "Lines cleared", format: "number", sql: `SUM("extra")` }
  ],
  blokus: [
    games,
    winRate,
    { key: "piecesPlaced", label: "Pieces placed", format: "number", sql: `SUM("extra")` }
  ],
  thirtyone: [
    games,
    winRate,
    { key: "captainRate", label: "Win rate as captain", format: "percent", sql: rate(`"role" = 'captain'`, `"role" = 'captain'`) },
    { key: "playerRate", label: "Win rate as player", format: "percent", sql: rate(`"role" = 'player'`, `"role" = 'player'`) },
    { key: "avgPoints", label: "Average team points", format: "number", sql: `ROUND(AVG("score"))` }
  ],
  kin: [
    games,
    winRate
  ],
  dworf: [
    games,
    winRate,
    { key: "cultistRate", label: "Win rate as cultist", format: "percent", sql: rate(`"role" IN ('cultist', 'saboteur')`, `"role" IN ('cultist', 'saboteur')`) },
    { key: "explorerRate", label: "Win rate as explorer", format: "percent", sql: rate(`"role" = 'explorer'`, `"role" = 'explorer'`) },
    { key: "cultistGames", label: "Games as cultist", format: "number", sql: `SUM("role" IN ('cultist', 'saboteur'))` }
  ],
  werewolves: [
    games,
    winRate,
    { key: "werewolfRate", label: "Win rate as Werewolf", format: "percent", sql: rate(`"role" IN ('werewolf', 'big-bad-wolf', 'cloaked-wolf', 'wise-wolf', 'throatcutter', 'defiler', 'sniffer')`, `"role" IN ('werewolf', 'big-bad-wolf', 'cloaked-wolf', 'wise-wolf', 'throatcutter', 'defiler', 'sniffer')`) },
    { key: "villagerRate", label: "Win rate as Villager", format: "percent", sql: rate(`"role" IN ('villager', 'cupido', 'elder', 'hunter', 'alchemist', 'old-knight', 'judge', 'little-girl', 'guard', 'bearman', 'seer')`, `"role" IN ('villager', 'cupido', 'elder', 'hunter', 'alchemist', 'old-knight', 'judge', 'little-girl', 'guard', 'bearman', 'seer')`) },
    { key: "foolRate", label: "Win rate as Fool", format: "percent", sql: rate(`"role" = 'fool'`, `"role" = 'fool'`) }
  ],
  "pass-time": [
    games,
    winRate
  ],
  "wordle-pvp": [
    games,
    // One-team ("solo") games have no winner, so they do not count toward the win rate.
    { key: "winRate", label: "Win rate", format: "percent", sql: rate(`"role" <> 'solo'`, `"role" <> 'solo'`) },
    { key: "avgGuesses", label: "Average guesses per game", format: "number", sql: `ROUND(AVG("playerGuesses"))` },
    { key: "avgYellow", label: "Average new yellow letters per game", format: "number", sql: `ROUND(AVG("yellowDiscoveries"))` },
    { key: "avgGreen", label: "Average new green letters per game", format: "number", sql: `ROUND(AVG("greenDiscoveries"))` }
  ],
  "waar-ligt-dat-land": [
    games,
    winRate,
    { key: "avgScore", label: "Average score", format: "number", sql: `ROUND(AVG("score"))` },
    { key: "countriesFound", label: "Countries found", format: "number", sql: `SUM("extra")` },
    { key: "avgTurns", label: "Average turns per game", format: "number", sql: `ROUND(AVG("playerGuesses"))` }
  ]
};

import { FAVORED_QUESTION_CATEGORIES } from "./games/favored-questions.generated";
import { BUILTIN_WORDS } from "./games/word-catalog.generated";

export interface FavoredWord {
  category: string;
  word: string;
}

export interface FavoredWordTarget extends FavoredWord {
  wordKey: string;
}

export interface FavoredWordVoteStatus {
  voteCount: number;
  votedBy: string[];
  approved: boolean;
}

export function normalizeFavoredWord(word: string): string {
  return word.trim().replace(/\s+/g, " ").toLocaleLowerCase("en-US");
}

export function favoredWordKey(category: string, word: string): string {
  return JSON.stringify([category, normalizeFavoredWord(word)]);
}

const builtinWords = new Map<string, FavoredWord[]>();
for (const item of BUILTIN_WORDS) {
  const key = normalizeFavoredWord(item.word);
  const matches = builtinWords.get(key) ?? [];
  matches.push(item);
  builtinWords.set(key, matches);
}

function existingBuiltinWord(target: FavoredWord): FavoredWord {
  const matches = builtinWords.get(normalizeFavoredWord(target.word));
  return matches?.find(item => item.category === target.category) ?? matches?.[0] ?? target;
}

export async function listFavoredWords(db: D1Database): Promise<FavoredWord[]> {
  const { results } = await db.prepare(`
    SELECT "category", "word"
    FROM "favoredWords"
    WHERE "tag" = 'Favored Word' AND "banned" = 0
  `).all<FavoredWord>();
  return results;
}

export function validateFavoredWord(body: Record<string, unknown>):
  { value: FavoredWord } | { error: string } {
  const category = typeof body.category === "string" ? body.category : "";
  if (!FAVORED_QUESTION_CATEGORIES.some(item => item.category === category)) {
    return { error: "Select a valid word category." };
  }
  const word = typeof body.word === "string" ? body.word.trim().replace(/\s+/g, " ") : "";
  if (!word || word.length > 60) return { error: "Words must be 1-60 characters." };
  return { value: { category, word } };
}

export async function listManagedFavoredWords(db: D1Database): Promise<(FavoredWord & { banned: boolean })[]> {
  const { results } = await db.prepare(`
    SELECT "category", "word", "banned" FROM "favoredWords"
    WHERE "tag" = 'Favored Word'
    ORDER BY "word" COLLATE NOCASE, "category"
  `).all<FavoredWord & { banned: number }>();
  return results.map(item => ({ ...item, banned: item.banned === 1 }));
}

export async function addManagedFavoredWord(db: D1Database, target: FavoredWord): Promise<boolean> {
  const result = await db.prepare(`
    INSERT OR IGNORE INTO "favoredWords" ("category", "wordKey", "word", "tag")
    VALUES (?1, ?2, ?3, 'Favored Word')
  `).bind(target.category, normalizeFavoredWord(target.word), target.word).run();
  return result.meta.changes > 0;
}

export async function setFavoredWordBanned(db: D1Database, target: FavoredWord, banned: boolean): Promise<boolean> {
  const result = await db.prepare(`
    UPDATE "favoredWords" SET "banned" = ?1
    WHERE "category" = ?2 AND "wordKey" = ?3 AND "banned" = ?4
  `).bind(banned ? 1 : 0, target.category, normalizeFavoredWord(target.word), banned ? 0 : 1).run();
  return result.meta.changes > 0;
}

export async function loadFavoredWordVoteStatuses(
  db: D1Database,
  targets: FavoredWordTarget[],
  participantIds: string[]
): Promise<Map<string, FavoredWordVoteStatus>> {
  const uniqueTargets = [...new Map(targets.map(target => [
    favoredWordKey(target.category, target.wordKey),
    target
  ])).values()];
  const statuses = new Map(uniqueTargets.map(target => [
    favoredWordKey(target.category, target.wordKey),
    { voteCount: 0, votedBy: [] as string[], approved: false }
  ]));
  if (uniqueTargets.length === 0) return statuses;

  if (uniqueTargets.length > 40 || participantIds.length > 20) {
    const voterGroups = participantIds.length
      ? Array.from({ length: Math.ceil(participantIds.length / 20) }, (_, index) => participantIds.slice(index * 20, index * 20 + 20))
      : [[]];
    for (let index = 0; index < uniqueTargets.length; index += 40) {
      for (const voters of voterGroups) {
        const partial = await loadFavoredWordVoteStatuses(db, uniqueTargets.slice(index, index + 40), voters);
        for (const [key, status] of partial) {
          const current = statuses.get(key)!;
          current.voteCount = status.voteCount;
          current.approved = status.approved;
          current.votedBy = [...new Set([...current.votedBy, ...status.votedBy])];
        }
      }
    }
    return statuses;
  }

  const predicates = uniqueTargets.map((_, index) =>
    `("category" = ?${index * 2 + 1} AND "wordKey" = ?${index * 2 + 2})`
  );
  const targetValues = uniqueTargets.flatMap(target => [target.category, target.wordKey]);
  const whereTargets = predicates.join(" OR ");
  const statements = [
    db.prepare(`
      SELECT "category", "wordKey", COUNT(*) AS "voteCount"
      FROM "favoredWordVotes"
      WHERE ${whereTargets}
      GROUP BY "category", "wordKey"
    `).bind(...targetValues),
    ...(participantIds.length > 0 ? [db.prepare(`
      SELECT "category", "wordKey", "userId"
      FROM "favoredWordVotes"
      WHERE (${whereTargets}) AND "userId" IN (${participantIds.map((_, index) => `?${targetValues.length + index + 1}`).join(", ")})
    `).bind(...targetValues, ...participantIds)] : []),
    db.prepare(`
      SELECT DISTINCT "wordKey" FROM "favoredWords"
      WHERE "wordKey" IN (${uniqueTargets.map((_, index) => `?${index * 2 + 2}`).join(", ")})
        AND "banned" = 0
    `).bind(...targetValues)
  ];
  const results = await db.batch(statements);
  const counts = (results[0] as D1Result<{ category: string; wordKey: string; voteCount: number }>).results;
  for (const row of counts) {
    const status = statuses.get(favoredWordKey(row.category, row.wordKey));
    if (status) status.voteCount = row.voteCount;
  }
  if (participantIds.length > 0) {
    const voters = (results[1] as D1Result<{ category: string; wordKey: string; userId: string }>).results;
    for (const row of voters) {
      statuses.get(favoredWordKey(row.category, row.wordKey))?.votedBy.push(row.userId);
    }
  }
  const approved = results[results.length - 1] as D1Result<{ wordKey: string }>;
  const approvedKeys = new Set(approved.results.map(row => row.wordKey));
  for (const target of uniqueTargets) {
    if (approvedKeys.has(target.wordKey)) statuses.get(favoredWordKey(target.category, target.wordKey))!.approved = true;
  }
  return statuses;
}

export async function addFavoredWordVote(
  db: D1Database,
  target: FavoredWord,
  userId: string
): Promise<FavoredWordVoteStatus> {
  const word = target.word.trim().replace(/\s+/g, " ");
  const wordKey = normalizeFavoredWord(word);
  if (!wordKey) throw new Error("Cannot vote for a blank favored word.");
  const existing = existingBuiltinWord({ category: target.category, word });
  await db.batch([
    db.prepare(`
      INSERT OR IGNORE INTO "favoredWordVotes" ("category", "wordKey", "userId")
      VALUES (?1, ?2, ?3)
    `).bind(target.category, wordKey, userId),
    db.prepare(`
      INSERT OR IGNORE INTO "favoredWords" ("category", "wordKey", "word", "tag")
      SELECT ?3, ?2, ?4, 'Favored Word'
      WHERE (
        SELECT COUNT(*) FROM "favoredWordVotes"
        WHERE "category" = ?1 AND "wordKey" = ?2
      ) >= 3
      AND NOT EXISTS (SELECT 1 FROM "favoredWords" WHERE "wordKey" = ?2)
    `).bind(target.category, wordKey, existing.category, existing.word)
  ]);
  const count = await db.prepare(`
    SELECT COUNT(*) AS "voteCount",
      EXISTS (SELECT 1 FROM "favoredWords" WHERE "wordKey" = ?2 AND "banned" = 0) AS "approved"
    FROM "favoredWordVotes"
    WHERE "category" = ?1 AND "wordKey" = ?2
  `).bind(target.category, wordKey).first<{ voteCount: number; approved: number }>();
  const ownVote = await db.prepare(`
    SELECT "userId"
    FROM "favoredWordVotes"
    WHERE "category" = ?1 AND "wordKey" = ?2 AND "userId" = ?3
  `).bind(target.category, wordKey, userId).first<{ userId: string }>();
  if (!count || !ownVote) throw new Error("Could not verify the favored word vote.");
  return {
    voteCount: count.voteCount,
    votedBy: [ownVote.userId],
    approved: count.approved === 1
  };
}

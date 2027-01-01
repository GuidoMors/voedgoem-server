import { FAVORED_QUESTION_CATEGORIES, type FavoredQuestionCategory } from "./games/favored-questions.generated";

export interface FavoredQuestionEdit {
  category: string;
  preSentence: string;
  question: string;
}

export function favoredQuestionAnswers(
  questions: Record<string, FavoredQuestionCategory>,
  answers: Record<string, string | null>,
  answerNames: Record<string, string>,
  players: { id: string; username: string }[]
) {
  const names = new Map(players.map(player => [player.id, player.username]));
  for (const [id, username] of Object.entries(answerNames)) {
    if (!names.has(id)) names.set(id, username);
  }
  return [...names].flatMap(([id, username]) => {
    const question = questions[id];
    const word = answers[id];
    return question && typeof word === "string" ? [{ id, username, question, word }] : [];
  });
}

/** Gives a player another random question. Not once they have answered: the answer belongs to its question. */
export function changeFavoredQuestion(
  state: { questions: Record<string, FavoredQuestionCategory>; answers: Record<string, string | null> },
  catalog: FavoredQuestionCategory[],
  userId: string
): boolean {
  const current = state.questions[userId];
  if (!current || typeof state.answers[userId] === "string") return false;
  const others = (catalog.length ? catalog : FAVORED_QUESTION_CATEGORIES).filter(item => item.category !== current.category);
  if (!others.length) return false;
  state.questions[userId] = others[Math.floor(Math.random() * others.length)];
  return true;
}

export function validateFavoredQuestionEdit(body: Record<string, unknown>):
  { value: FavoredQuestionEdit } | { error: string } {
  const category = typeof body.category === "string" ? body.category : "";
  if (!FAVORED_QUESTION_CATEGORIES.some(item => item.category === category)) {
    return { error: "Select a valid word category." };
  }
  const preSentence = typeof body.preSentence === "string" ? body.preSentence.trim() : "";
  const question = typeof body.question === "string" ? body.question.trim() : "";
  if (!preSentence || preSentence.length > 250 || !question || question.length > 400) {
    return { error: "Pre-sentences must be 1-250 characters and questions 1-400 characters." };
  }
  return { value: { category, preSentence, question } };
}

export async function listFavoredQuestionCategories(db: D1Database): Promise<FavoredQuestionEdit[]> {
  const { results } = await db.prepare(`
    SELECT "category", "preSentence", "question"
    FROM "favoredQuestionEdits"
  `).all<FavoredQuestionEdit>();
  const edits = new Map(results.map(row => [row.category, row]));
  return FAVORED_QUESTION_CATEGORIES.map(category => ({
    ...category,
    preSentence: edits.get(category.category)?.preSentence ?? category.preSentence,
    question: edits.get(category.category)?.question ?? category.question
  }));
}

export async function saveFavoredQuestionEdit(db: D1Database, edit: FavoredQuestionEdit): Promise<void> {
  await db.prepare(`
    INSERT INTO "favoredQuestionEdits" ("category", "preSentence", "question")
    VALUES (?1, ?2, ?3)
    ON CONFLICT ("category") DO UPDATE SET
      "preSentence" = excluded."preSentence",
      "question" = excluded."question",
      "updatedAt" = CURRENT_TIMESTAMP
  `).bind(edit.category, edit.preSentence, edit.question).run();
}

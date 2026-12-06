import { FAVORED_QUESTION_CATEGORIES } from "./games/favored-questions.generated";

export interface FavoredQuestionEdit {
  category: string;
  preSentence: string;
  question: string;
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

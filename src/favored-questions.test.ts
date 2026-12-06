import assert from "node:assert/strict";
import { test } from "node:test";
import {
  listFavoredQuestionCategories,
  saveFavoredQuestionEdit,
  validateFavoredQuestionEdit,
  type FavoredQuestionEdit
} from "./favored-questions";
import { FAVORED_QUESTION_CATEGORIES } from "./games/favored-questions.generated";

function mockDb() {
  const edits = new Map<string, FavoredQuestionEdit>();
  const db = {
    prepare: (sql: string) => {
      if (sql.includes("SELECT")) {
        return { all: async () => ({ results: [...edits.values()] }) };
      }
      return {
        bind: (category: string, preSentence: string, question: string) => ({
          run: async () => {
            edits.set(category, { category, preSentence, question });
          }
        })
      };
    }
  } as unknown as D1Database;
  return { db, edits };
}

test("favored question validation checks category and trimmed length limits", () => {
  const category = FAVORED_QUESTION_CATEGORIES[0].category;
  assert.deepEqual(validateFavoredQuestionEdit({
    category,
    preSentence: "  Before  ",
    question: "  Ask this?  "
  }), {
    value: { category, preSentence: "Before", question: "Ask this?" }
  });
  assert.deepEqual(validateFavoredQuestionEdit({ category: "unknown", preSentence: "Before", question: "Ask?" }), {
    error: "Select a valid word category."
  });
  assert.deepEqual(validateFavoredQuestionEdit({ category, preSentence: " ", question: "Ask?" }), {
    error: "Pre-sentences must be 1-250 characters and questions 1-400 characters."
  });
  assert.deepEqual(validateFavoredQuestionEdit({
    category,
    preSentence: "a".repeat(251),
    question: "Ask?"
  }), {
    error: "Pre-sentences must be 1-250 characters and questions 1-400 characters."
  });
  assert.deepEqual(validateFavoredQuestionEdit({
    category,
    preSentence: "Before",
    question: "a".repeat(401)
  }), {
    error: "Pre-sentences must be 1-250 characters and questions 1-400 characters."
  });
  assert.equal("value" in validateFavoredQuestionEdit({
    category,
    preSentence: "a".repeat(250),
    question: "a".repeat(400)
  }), true);
});

test("favored question edits override generated defaults and persist", async () => {
  const { db, edits } = mockDb();
  const defaults = await listFavoredQuestionCategories(db);
  assert.deepEqual(defaults, FAVORED_QUESTION_CATEGORIES);

  const edit = {
    category: FAVORED_QUESTION_CATEGORIES[0].category,
    preSentence: "Custom lead-in",
    question: "Custom question?"
  };
  await saveFavoredQuestionEdit(db, edit);

  assert.equal(edits.get(edit.category)?.question, edit.question);
  const categories = await listFavoredQuestionCategories(db);
  assert.deepEqual(categories[0], { ...FAVORED_QUESTION_CATEGORIES[0], ...edit });
  assert.deepEqual(categories.slice(1), FAVORED_QUESTION_CATEGORIES.slice(1));
});

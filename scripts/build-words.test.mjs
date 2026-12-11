import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { WORD_CATEGORIES, WORDS } from "../src/games/codenames/words.generated.ts";
import { EASY_WORDS, HARD_WORDS } from "../src/games/thirtyone/words.generated.ts";
import { FAVORED_QUESTION_CATEGORIES } from "../src/games/favored-questions.generated.ts";
import { BUILTIN_WORDS } from "../src/games/word-catalog.generated.ts";

const categoryDir = fileURLToPath(new URL("../prompts/favored-words/word-categories/", import.meta.url));
const categories = readdirSync(categoryDir)
  .filter(name => name.toLowerCase().endsWith(".json"))
  .sort()
  .map(name => JSON.parse(readFileSync(join(categoryDir, name), "utf8").replace(/^\uFEFF/, "")));

function normalized(word) {
  return word.trim().replace(/\s+/g, " ").toLocaleLowerCase("en-US");
}

function normalizedThirtyOneOutput(word) {
  return normalized(word).replace(/^31 seconds$/, "31seconds");
}

test("the built-in word catalog preserves source words and categories for favored-word matching", () => {
  assert.deepEqual(BUILTIN_WORDS, categories.flatMap(category =>
    category.words.map(entry => ({ category: category.category, word: entry.word.trim().replace(/\s+/g, " ") }))
  ));
});

test("Woerdgoem's generated pool keeps only tagged words in their source categories", () => {
  const expectedCategories = {};
  const expectedWords = [];
  const seenWords = new Set();
  for (const category of categories) {
    const categoryWords = [];
    const seenCategoryWords = new Set();
    for (const entry of category.words) {
      if ((entry.tag !== "ALL" && entry.tag !== "woerdgoem") || entry.word.length > 30) continue;
      const key = normalized(entry.word);
      if (seenCategoryWords.has(key)) continue;
      seenCategoryWords.add(key);
      categoryWords.push(entry.word);
      if (!seenWords.has(key)) {
        seenWords.add(key);
        expectedWords.push(entry.word);
      }
    }
    if (categoryWords.length) expectedCategories[category.category] = categoryWords;
  }

  assert.deepEqual(WORD_CATEGORIES, expectedCategories);
  assert.deepEqual(WORDS, expectedWords);
});

test("31 Seconds uses shared and game-tagged words from their difficulty pools", () => {
  const eligibleWords = categories.flatMap(category => category.words)
    .filter(entry => entry.tag === "ALL" || entry.tag === "31seconds");
  const easy = [];
  const easyKeys = new Set();
  for (const entry of eligibleWords) {
    const key = normalized(entry.word);
    if (entry.difficulty !== "easy" || easyKeys.has(key)) continue;
    easyKeys.add(key);
    easy.push(key);
  }
  const hard = [];
  const hardKeys = new Set(easyKeys);
  for (const entry of eligibleWords) {
    const key = normalized(entry.word);
    if (entry.difficulty !== "hard" || hardKeys.has(key)) continue;
    hardKeys.add(key);
    hard.push(key);
  }

  assert.deepEqual(EASY_WORDS.map(normalizedThirtyOneOutput).sort(), easy.sort());
  assert.deepEqual(HARD_WORDS.map(normalizedThirtyOneOutput).sort(), hard.sort());
});

test("favored question metadata is generated from every word category", () => {
  assert.deepEqual(FAVORED_QUESTION_CATEGORIES, categories.map(category => ({
    category: category.category,
    preSentence: category.pre_sentence.trim().replace(/\s+/g, " "),
    question: category.question.trim().replace(/\s+/g, " ")
  })));
});

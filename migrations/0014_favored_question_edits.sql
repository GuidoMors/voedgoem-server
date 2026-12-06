CREATE TABLE IF NOT EXISTS "favoredQuestionEdits" (
  "category" TEXT PRIMARY KEY NOT NULL,
  "preSentence" TEXT NOT NULL,
  "question" TEXT NOT NULL,
  "updatedAt" TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

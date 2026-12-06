CREATE TABLE IF NOT EXISTS "favoredWords" (
  "category" TEXT NOT NULL,
  "wordKey" TEXT NOT NULL,
  "word" TEXT NOT NULL,
  "tag" TEXT NOT NULL CHECK ("tag" = 'Favored Word'),
  "createdAt" TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY ("category", "wordKey")
);

CREATE TABLE IF NOT EXISTS "favoredWordVotes" (
  "category" TEXT NOT NULL,
  "wordKey" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "createdAt" TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY ("category", "wordKey", "userId")
);

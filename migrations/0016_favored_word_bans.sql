ALTER TABLE "favoredWords" ADD COLUMN "banned" INTEGER NOT NULL DEFAULT 0 CHECK ("banned" IN (0, 1));

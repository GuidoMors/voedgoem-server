ALTER TABLE "gameResults" ADD COLUMN "resultId" TEXT;

CREATE UNIQUE INDEX "gameResultsResultIdUser"
ON "gameResults" ("resultId", "userId");

ALTER TABLE "Notice"
  ADD COLUMN "sourceUrl" TEXT,
  ADD COLUMN "recruitmentStartDate" TEXT,
  ADD COLUMN "recruitmentEndDate" TEXT;

CREATE UNIQUE INDEX "Notice_sourceUrl_key" ON "Notice"("sourceUrl");

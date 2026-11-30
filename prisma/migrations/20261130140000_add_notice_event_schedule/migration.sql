ALTER TABLE "Notice"
  ADD COLUMN IF NOT EXISTS "eventStartDate" TEXT,
  ADD COLUMN IF NOT EXISTS "eventEndDate" TEXT,
  ADD COLUMN IF NOT EXISTS "eventCompleted" BOOLEAN NOT NULL DEFAULT false;

-- Supplement the existing event reports with dates verified from their sources.
-- The Meetup Day article confirms completion without specifying the event date.
UPDATE "Notice" AS notice
SET "eventStartDate" = event."startDate",
    "eventEndDate" = event."endDate",
    "eventCompleted" = true
FROM (VALUES
  ('https://news.nate.com/view/20241114n12941', '2024-11-13', '2024-11-13'),
  ('https://www.joongang.co.kr/article/25301579', '2024-11-19', '2024-11-19'),
  ('https://www.dhnews.co.kr/news/view/1065572796130090', NULL, NULL),
  ('https://mobile.newsis.com/view/NISX20260904_0003775976', '2026-08-25', '2026-08-26'),
  ('https://www.sanhaknews.kr/news/articleView.html?idxno=22045', '2026-11-25', '2026-11-25')
) AS event("url", "startDate", "endDate")
WHERE notice."sourceUrl" = event."url" AND notice."category" = '뉴스'
  AND notice."eventStartDate" IS NULL AND notice."eventEndDate" IS NULL
  AND NOT notice."eventCompleted";

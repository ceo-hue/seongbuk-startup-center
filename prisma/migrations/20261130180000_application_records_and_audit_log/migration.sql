-- 프로그램 신청 기록 체계: 신청 당시 신청자·소속 기업을 남기고, 회원이 지워져도 기록은 유지한다.
ALTER TABLE "Application"
  ALTER COLUMN "userId" DROP NOT NULL,
  ADD COLUMN IF NOT EXISTS "applicantName" TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS "applicantEmail" TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS "applicantRole" TEXT NOT NULL DEFAULT 'USER',
  ADD COLUMN IF NOT EXISTS "companyId" INTEGER,
  ADD COLUMN IF NOT EXISTS "companyName" TEXT,
  ADD COLUMN IF NOT EXISTS "resultAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "resultBy" TEXT,
  ADD COLUMN IF NOT EXISTS "canceledAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "canceledBy" TEXT;

ALTER TABLE "Application" DROP CONSTRAINT IF EXISTS "Application_userId_fkey";
ALTER TABLE "Application" ADD CONSTRAINT "Application_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- 프로그램이 지워진 신청은 연결만 끊는다 (제목은 programTitle에 남아 있음)
UPDATE "Application" a SET "programId" = NULL
  WHERE "programId" IS NOT NULL AND NOT EXISTS (SELECT 1 FROM "Program" p WHERE p."id" = a."programId");
ALTER TABLE "Application" DROP CONSTRAINT IF EXISTS "Application_programId_fkey";
ALTER TABLE "Application" ADD CONSTRAINT "Application_programId_fkey"
  FOREIGN KEY ("programId") REFERENCES "Program"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "Application" DROP CONSTRAINT IF EXISTS "Application_companyId_fkey";
ALTER TABLE "Application" ADD CONSTRAINT "Application_companyId_fkey"
  FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- 이미 있는 신청에 신청자 정보 채우기
UPDATE "Application" a SET "applicantName" = u."name", "applicantEmail" = u."email", "applicantRole" = u."role",
  "companyId" = u."companyId", "companyName" = u."company"
  FROM "User" u WHERE u."id" = a."userId" AND a."applicantEmail" = '';

CREATE INDEX IF NOT EXISTS "Application_userId_idx" ON "Application"("userId");
CREATE INDEX IF NOT EXISTS "Application_programId_idx" ON "Application"("programId");
CREATE INDEX IF NOT EXISTS "Application_companyId_idx" ON "Application"("companyId");
CREATE INDEX IF NOT EXISTS "Application_status_idx" ON "Application"("status");

-- 프로그램 신청 기간
ALTER TABLE "Program"
  ADD COLUMN IF NOT EXISTS "applyStartDate" TEXT,
  ADD COLUMN IF NOT EXISTS "applyEndDate" TEXT;

-- 프로그램과 센터 일정 연결 (프로그램을 지우면 함께 올린 일정도 지움)
ALTER TABLE "CalendarEvent" ADD COLUMN IF NOT EXISTS "programId" INTEGER;
CREATE UNIQUE INDEX IF NOT EXISTS "CalendarEvent_programId_key" ON "CalendarEvent"("programId");
ALTER TABLE "CalendarEvent" DROP CONSTRAINT IF EXISTS "CalendarEvent_programId_fkey";
ALTER TABLE "CalendarEvent" ADD CONSTRAINT "CalendarEvent_programId_fkey"
  FOREIGN KEY ("programId") REFERENCES "Program"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- 관리자 작업 기록
CREATE TABLE IF NOT EXISTS "AuditLog" (
  "id" SERIAL PRIMARY KEY,
  "eventType" TEXT NOT NULL,
  "action" TEXT NOT NULL,
  "resource" TEXT,
  "resourceId" TEXT,
  "userId" INTEGER,
  "userName" TEXT,
  "details" TEXT,
  "success" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "AuditLog_createdAt_idx" ON "AuditLog"("createdAt");
CREATE INDEX IF NOT EXISTS "AuditLog_resource_resourceId_idx" ON "AuditLog"("resource", "resourceId");

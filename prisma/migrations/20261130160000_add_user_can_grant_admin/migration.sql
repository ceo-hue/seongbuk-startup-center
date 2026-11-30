-- 관리자 지정 권한: 이 권한이 있는 관리자만 다른 회원을 관리자로 만들 수 있다.
ALTER TABLE "User"
  ADD COLUMN IF NOT EXISTS "canGrantAdmin" BOOLEAN NOT NULL DEFAULT false;

-- 이 칸을 만든 시점의 관리자(2명)에게 지정 권한을 준다.
UPDATE "User" SET "canGrantAdmin" = true WHERE "role" = 'ADMIN';

/**
 * 이메일 인증 완료 — 메일의 링크(/verify-email?token=...) 화면이 이 API를 부른다.
 */
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { VERIFY_TTL_MS, hashToken } from "@/lib/email-verification";
import { logInfo } from "@/lib/core/error/error-logger";

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => ({}));
  const token = typeof body.token === "string" ? body.token.trim() : "";
  if (!token || token.length > 200) {
    return NextResponse.json({ error: "인증 링크가 올바르지 않아요.", code: "INVALID" }, { status: 400 });
  }

  const user = await prisma.user.findUnique({
    where: { emailVerifyToken: hashToken(token) },
    select: { id: true, email: true, emailVerifiedAt: true, emailVerifySentAt: true },
  });
  if (!user) {
    return NextResponse.json(
      { error: "이미 사용했거나 올바르지 않은 인증 링크예요. 로그인 화면에서 인증 메일을 다시 받을 수 있어요.", code: "INVALID" },
      { status: 400 }
    );
  }
  if (!user.emailVerifySentAt || Date.now() - user.emailVerifySentAt.getTime() > VERIFY_TTL_MS) {
    return NextResponse.json(
      { error: "인증 링크의 유효 시간(24시간)이 지났어요. 로그인 화면에서 인증 메일을 다시 받아 주세요.", code: "EXPIRED", email: user.email },
      { status: 410 }
    );
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { emailVerifiedAt: user.emailVerifiedAt ?? new Date(), emailVerifyToken: null },
  });
  await logInfo("이메일 인증 완료", { userId: user.id });
  return NextResponse.json({ message: "이메일 인증이 끝났어요. 이제 로그인할 수 있어요.", email: user.email });
}

/**
 * 인증 메일 다시 보내기 (로그인 화면에서 사용)
 * 가입 여부가 드러나지 않도록 결과와 관계없이 같은 안내를 돌려준다. 1분에 한 번까지.
 */
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { RESEND_GAP_MS, issueAndSendVerification, siteOrigin } from "@/lib/email-verification";

const GENERIC = "인증이 필요한 계정이면 인증 메일을 다시 보냈어요. 메일함(스팸함 포함)을 확인해 주세요.";

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => ({}));
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  if (!email || email.length > 200) {
    return NextResponse.json({ error: "이메일을 입력해 주세요." }, { status: 400 });
  }

  const user = await prisma.user.findFirst({
    where: { email: { equals: email, mode: "insensitive" } },
    select: { id: true, email: true, name: true, emailVerifiedAt: true, emailVerifySentAt: true },
  });

  if (user && !user.emailVerifiedAt) {
    const recent = user.emailVerifySentAt && Date.now() - user.emailVerifySentAt.getTime() < RESEND_GAP_MS;
    if (recent) {
      return NextResponse.json({ error: "방금 메일을 보냈어요. 1분 뒤에 다시 시도해 주세요." }, { status: 429 });
    }
    const result = await issueAndSendVerification(user, siteOrigin(request.url));
    if (!result.sent && process.env.NODE_ENV === "production") {
      return NextResponse.json({ error: "메일을 보내지 못했어요. 잠시 후 다시 시도하거나 센터로 연락해 주세요." }, { status: 502 });
    }
    return NextResponse.json({ message: GENERIC, ...(result.devLink ? { devLink: result.devLink } : {}) });
  }

  return NextResponse.json({ message: GENERIC });
}

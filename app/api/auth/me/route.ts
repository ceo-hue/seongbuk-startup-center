/**
 * 내 정보 + 세션 새로고침
 * DB의 최신 정보(특히 회원 등급)로 로그인 토큰을 다시 발급한다.
 * 관리자가 기업 회원으로 승격해 주면, 다시 로그인하지 않아도 다음 화면부터 새 등급이 적용된다.
 */
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserFromRequest, setSessionCookie, signSession } from "@/lib/auth";

export async function GET(request: NextRequest) {
  const session = getUserFromRequest(request);
  if (!session) return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: {
      id: true, email: true, name: true, role: true, isVerified: true,
      phone: true, company: true, position: true, businessNumber: true,
      createdAt: true, lastLoginAt: true, loginCount: true,
    },
  });

  if (!user) {
    // 계정이 지워졌으면 세션도 끝낸다
    const res = NextResponse.json({ error: "계정을 찾을 수 없습니다." }, { status: 401 });
    res.cookies.set("token", "", { path: "/", maxAge: 0 });
    return res;
  }

  const token = signSession(user);
  const res = NextResponse.json({ user, token });
  setSessionCookie(res, token);
  return res;
}

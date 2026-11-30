// API 접근 검사 — 모든 "쓰기"와 관리자 전용 API의 맨 앞에서 호출한다.
//
//   const denied = await requireAdmin(request);
//   if (denied) return denied;
//
// 토큰 안의 역할만 믿지 않고 DB에서 현재 역할을 다시 확인한다
// (관리자 권한을 회수했거나 계정을 지운 뒤에도 남아 있는 토큰을 막기 위해).
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserFromRequest, type JWTPayload } from "@/lib/auth";

function deny(status: 401 | 403, message: string) {
  return NextResponse.json({ success: false, error: message }, { status });
}

/** 로그인한 관리자만 통과. 통과하면 null, 아니면 401/403 응답을 돌려준다. */
export async function requireAdmin(request: NextRequest): Promise<NextResponse | null> {
  const token = getUserFromRequest(request);
  if (!token) return deny(401, "로그인이 필요합니다.");

  const user = await prisma.user.findUnique({ where: { id: token.userId }, select: { role: true } });
  if (!user || user.role !== "ADMIN") return deny(403, "관리자만 할 수 있는 작업입니다.");
  return null;
}

/**
 * 로그인한 회원 정보. 등급(role)과 이름은 토큰이 아니라 DB의 지금 값을 쓴다.
 * 관리자·기업 회원에서 내려간 뒤에도 남아 있는 토큰으로 예전 권한을 쓰는 일을 막는다.
 * 로그인하지 않았거나 계정이 지워졌으면 null.
 */
export async function sessionUser(request: NextRequest): Promise<JWTPayload | null> {
  const token = getUserFromRequest(request);
  if (!token) return null;
  const user = await prisma.user.findUnique({ where: { id: token.userId }, select: { role: true, name: true, email: true } });
  return user ? { ...token, role: user.role, name: user.name, email: user.email } : null;
}

/** 지금 요청한 관리자 정보 (requireAdmin 통과 뒤에 기록용으로 사용) */
export function currentUser(request: NextRequest): JWTPayload | null {
  return getUserFromRequest(request);
}

/** 개발 환경에서만 쓰는 API(시드·예제 등)를 운영에서는 없는 주소처럼 막는다. */
export function devOnly(): NextResponse | null {
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json({ success: false, error: "Not Found" }, { status: 404 });
  }
  return null;
}

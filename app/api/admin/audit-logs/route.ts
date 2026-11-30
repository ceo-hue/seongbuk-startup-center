/**
 * 관리 화면 "작업 기록" — 승인·반려·권한 변경·삭제 등 누가 언제 무엇을 했는지 (관리자 전용)
 * GET ?resource=User&q=검색어&before=<id>  최근 순 100건씩
 */
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/guards";

const PAGE = 100;

export async function GET(request: NextRequest) {
  const denied = await requireAdmin(request);
  if (denied) return denied;

  const q = new URL(request.url).searchParams;
  const resource = q.get("resource")?.slice(0, 40) || undefined;
  const text = q.get("q")?.trim().slice(0, 100) || undefined;
  const before = Number(q.get("before"));

  const logs = await prisma.auditLog.findMany({
    where: {
      ...(resource ? { resource } : {}),
      ...(Number.isInteger(before) && before > 0 ? { id: { lt: before } } : {}),
      ...(text
        ? {
            OR: [
              { userName: { contains: text, mode: "insensitive" as const } },
              { details: { contains: text, mode: "insensitive" as const } },
              { resourceId: text },
            ],
          }
        : {}),
    },
    orderBy: { id: "desc" },
    take: PAGE + 1,
  });
  return NextResponse.json({ logs: logs.slice(0, PAGE), more: logs.length > PAGE });
}

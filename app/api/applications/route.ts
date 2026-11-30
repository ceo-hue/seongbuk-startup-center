/**
 * 프로그램 신청
 * GET  : 회원은 자기 신청, 관리자는 전체. 관리자는 ?userId= ?programId= ?companyId= 로 좁혀 볼 수 있다.
 * POST : 로그인한 회원이 신청. 신청 기간·정원·중복을 확인하고, 신청 당시 신청자·소속 기업을 기록으로 남긴다.
 * PATCH: 관리자 — 여러 신청의 상태를 한 번에 바꾼다 (참석·수료 일괄 처리). { ids: number[], status }
 */
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin, sessionUser } from "@/lib/guards";
import { canAccessContent, type UserRole, type Visibility } from "@/lib/permissions";
import { logError } from "@/lib/core/error/error-logger";
import { logDataCreate } from "@/lib/core/audit/audit-logger";
import { ACTIVE_STATUSES, SEAT_STATUSES, applyWindow, isApplicationStatus } from "@/lib/application-status";
import { changeApplicationStatus } from "@/lib/applications";

const positiveInt = (v: string | null) => {
  const n = Number(v);
  return Number.isInteger(n) && n > 0 ? n : undefined;
};

export async function GET(request: NextRequest) {
  try {
    const user = await sessionUser(request);
    if (!user) return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });

    const isAdmin = user.role === "ADMIN";
    const q = new URL(request.url).searchParams;
    const where = isAdmin
      ? {
          ...(positiveInt(q.get("userId")) ? { userId: positiveInt(q.get("userId")) } : {}),
          ...(positiveInt(q.get("programId")) ? { programId: positiveInt(q.get("programId")) } : {}),
          ...(positiveInt(q.get("companyId")) ? { companyId: positiveInt(q.get("companyId")) } : {}),
        }
      : { userId: user.userId };

    const applications = await prisma.application.findMany({
      where,
      include: {
        user: { select: { id: true, email: true, name: true, role: true, company: true, phone: true } },
        program: { select: { id: true, capacity: true, startDate: true, endDate: true } },
      },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json(applications);
  } catch (error) {
    await logError(error, { route: "/api/applications", method: "GET" });
    return NextResponse.json({ error: "신청 목록을 불러오는데 실패했습니다." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await sessionUser(request);
    if (!user) return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });

    const body = await request.json().catch(() => ({}));
    const programId = Number(body.programId);
    const message = typeof body.message === "string" ? body.message.trim().slice(0, 1000) || null : null;

    // 프로그램은 DB에서 확인 (제목은 브라우저가 보낸 값을 믿지 않고 DB 값을 쓴다)
    if (!Number.isInteger(programId) || programId <= 0) {
      return NextResponse.json({ error: "신청할 프로그램을 확인해 주세요." }, { status: 400 });
    }
    const program = await prisma.program.findUnique({ where: { id: programId } });
    if (!program || !canAccessContent(user.role as UserRole, program.visibility as Visibility)) {
      return NextResponse.json({ error: "신청할 수 없는 프로그램입니다." }, { status: 404 });
    }

    // 같은 프로그램에 진행 중인 신청이 있으면 막는다 (반려·취소 뒤 재신청은 허용)
    const existing = await prisma.application.findFirst({
      where: { userId: user.userId, programId, status: { in: ACTIVE_STATUSES } },
      select: { id: true },
    });
    if (existing) {
      return NextResponse.json({ error: "이미 신청한 프로그램이에요. 마이페이지에서 상태를 확인해 주세요." }, { status: 409 });
    }

    // 신청 기간과 정원
    const seatsTaken = await prisma.application.count({ where: { programId, status: { in: SEAT_STATUSES } } });
    const window = applyWindow(program, seatsTaken);
    if (!window.open) return NextResponse.json({ error: window.message, code: window.reason }, { status: 409 });

    // 신청 당시 신청자·소속 기업 (나중에 회원 정보가 바뀌거나 지워져도 기록으로 남김)
    const me = await prisma.user.findUnique({
      where: { id: user.userId },
      select: { name: true, email: true, role: true, company: true, companyId: true, companyProfile: { select: { name: true } } },
    });
    if (!me) return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });

    const application = await prisma.application.create({
      data: {
        userId: user.userId,
        applicantName: me.name,
        applicantEmail: me.email,
        applicantRole: me.role,
        companyId: me.companyId,
        companyName: me.companyProfile?.name ?? me.company ?? null,
        programId,
        programTitle: program.title,
        message,
      },
    });

    await logDataCreate("Application", application.id, user.userId, user.name, {
      programTitle: application.programTitle,
      programId: application.programId,
      companyId: application.companyId,
    });
    return NextResponse.json(application, { status: 201 });
  } catch (error) {
    await logError(error, { route: "/api/applications", method: "POST" });
    return NextResponse.json({ error: "신청 생성에 실패했습니다." }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const denied = await requireAdmin(request);
    if (denied) return denied;
    const admin = (await sessionUser(request))!;

    const body = await request.json().catch(() => ({}));
    const ids: number[] = Array.isArray(body.ids)
      ? [...new Set<number>(body.ids.map(Number).filter((n: number) => Number.isInteger(n) && n > 0))].slice(0, 500)
      : [];
    if (ids.length === 0) return NextResponse.json({ error: "처리할 신청을 골라 주세요." }, { status: 400 });
    if (!isApplicationStatus(body.status)) return NextResponse.json({ error: "상태 값이 올바르지 않습니다." }, { status: 400 });

    const done: number[] = [];
    const failed: { id: number; error: string }[] = [];
    for (const id of ids) {
      const r = await changeApplicationStatus(id, body.status, admin);
      if ("error" in r) failed.push({ id, error: r.error });
      else done.push(id);
    }
    return NextResponse.json({ done, failed });
  } catch (error) {
    await logError(error, { route: "/api/applications", method: "PATCH" });
    return NextResponse.json({ error: "일괄 처리에 실패했습니다." }, { status: 500 });
  }
}

/**
 * 프로그램
 * GET : 공개 범위에 맞는 프로그램 목록. 관리자에게는 신청 현황(신청·승인·참석·수료 수)과 센터 일정 연결 여부를 함께 준다.
 * POST: 관리자 — 새 프로그램. onCalendar가 true면 센터 일정(입주기업 캘린더)에도 올린다.
 */
import { requireAdmin, sessionUser } from "@/lib/guards";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { canAccessContent, type Visibility, type UserRole } from "@/lib/permissions";
import { withErrorHandler } from "@/lib/core/error/error-handler";
import { logDataCreate } from "@/lib/core/audit/audit-logger";
import { checkProgramDates, cleanProgramInput, syncProgramCalendar } from "@/lib/programs";
import { programStats } from "@/lib/program-stats";

export const GET = withErrorHandler(async (request: NextRequest) => {
  const user = await sessionUser(request);
  const userRole = (user?.role ?? null) as UserRole | null;

  const programs = await prisma.program.findMany({
    orderBy: { createdAt: "desc" },
    include: userRole === "ADMIN" ? { calendarEvent: { select: { id: true } } } : undefined,
  });
  const visible = programs.filter((p) => canAccessContent(userRole, p.visibility as Visibility));
  if (userRole !== "ADMIN") return NextResponse.json(visible);

  const stats = await programStats(visible.map((p) => p.id));
  return NextResponse.json(visible.map((p) => ({ ...p, stats: stats.get(p.id) })));
});

export const POST = withErrorHandler(async (request: NextRequest) => {
  const denied = await requireAdmin(request);
  if (denied) return denied;
  const admin = (await sessionUser(request))!;

  const body = await request.json().catch(() => ({}));
  const { data, error } = cleanProgramInput(body);
  if (error) return NextResponse.json({ error }, { status: 400 });
  if (!data.title || !data.desc) return NextResponse.json({ error: "프로그램 제목과 설명을 적어 주세요." }, { status: 400 });
  const dateError = checkProgramDates(data as Record<string, string | null>);
  if (dateError) return NextResponse.json({ error: dateError }, { status: 400 });

  const program = await prisma.$transaction(async (tx) => {
    const created = await tx.program.create({
      data: { gradient: "linear-gradient(145deg, #7AB8FF40, #FF8DB240)", ...(data as object), title: String(data.title), desc: String(data.desc) },
    });
    await syncProgramCalendar(tx, created, body.onCalendar === true, admin.name);
    return created;
  });

  await logDataCreate("Program", program.id, admin.userId, admin.name, {
    title: program.title,
    onCalendar: body.onCalendar === true,
  });
  return NextResponse.json(program, { status: 201 });
});

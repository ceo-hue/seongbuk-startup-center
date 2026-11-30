/**
 * 프로그램 한 건 (관리자)
 * PATCH : 수정. onCalendar를 보내면 센터 일정 연결을 켜고 끈다. 연결돼 있으면 제목·날짜·장소가 일정에도 반영된다.
 * DELETE: 삭제. 신청 기록은 남고(프로그램 이름 보존) 함께 올린 센터 일정은 지워진다.
 */
import { requireAdmin, sessionUser } from "@/lib/guards";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { withErrorHandler } from "@/lib/core/error/error-handler";
import { ApiError } from "@/lib/core/communication/api-error";
import { logDataUpdate, logDataDelete } from "@/lib/core/audit/audit-logger";
import { checkProgramDates, cleanProgramInput, syncProgramCalendar } from "@/lib/programs";

const toId = (raw: string) => {
  const n = Number(raw);
  return Number.isInteger(n) && n > 0 ? n : null;
};

export const PATCH = withErrorHandler(async (request: NextRequest, { params }: { params: Promise<{ id: string }> }) => {
  const denied = await requireAdmin(request);
  if (denied) return denied;
  const admin = (await sessionUser(request))!;

  const id = toId((await params).id);
  if (!id) return ApiError.validation("올바른 ID 형식이 아닙니다");

  const current = await prisma.program.findUnique({ where: { id }, include: { calendarEvent: { select: { id: true } } } });
  if (!current) return NextResponse.json({ error: "프로그램을 찾을 수 없습니다." }, { status: 404 });

  const body = await request.json().catch(() => ({}));
  const { data, error } = cleanProgramInput(body);
  if (error) return NextResponse.json({ error }, { status: 400 });
  const merged = { ...current, ...(data as object) } as typeof current;
  const dateError = checkProgramDates(merged);
  if (dateError) return NextResponse.json({ error: dateError }, { status: 400 });

  const onCalendar = typeof body.onCalendar === "boolean" ? body.onCalendar : Boolean(current.calendarEvent);
  const { program, calendar } = await prisma.$transaction(async (tx) => {
    const program = await tx.program.update({ where: { id }, data });
    const calendar = await syncProgramCalendar(tx, program, onCalendar, admin.name);
    return { program, calendar };
  });

  await logDataUpdate("Program", program.id, admin.userId, admin.name, {
    updatedFields: Object.keys(data),
    calendar,
  });
  return NextResponse.json(program);
});

export const DELETE = withErrorHandler(async (request: NextRequest, { params }: { params: Promise<{ id: string }> }) => {
  const denied = await requireAdmin(request);
  if (denied) return denied;
  const admin = (await sessionUser(request))!;

  const id = toId((await params).id);
  if (!id) return ApiError.validation("올바른 ID 형식이 아닙니다");

  const program = await prisma.program.findUnique({ where: { id }, select: { title: true } });
  if (!program) return NextResponse.json({ error: "프로그램을 찾을 수 없습니다." }, { status: 404 });
  await prisma.program.delete({ where: { id } });

  await logDataDelete("Program", id, admin.userId, admin.name, { title: program.title });
  return NextResponse.json({ message: "프로그램이 삭제되었습니다." });
});

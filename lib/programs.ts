// 프로그램 입력 정리와 센터 일정(입주기업 캘린더) 연결
import type { Prisma } from "@prisma/client";
import { noticeDay } from "@/lib/notices";

const VISIBILITIES = ["PUBLIC", "MEMBER_ONLY", "ADMIN_ONLY"];

const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : undefined);
const dayOrNull = (v: unknown) => (v === null || v === "" ? null : typeof v === "string" ? noticeDay(v) : undefined);

/** 관리자가 보낸 프로그램 값 중 저장해도 되는 것만 골라 정리한다. 보내지 않은 칸은 건드리지 않는다. */
export function cleanProgramInput(body: Record<string, unknown>): { data: Prisma.ProgramUpdateInput; error?: string } {
  const data: Prisma.ProgramUpdateInput = {};
  const t = text(body.title, 200);
  if (t !== undefined) data.title = t;
  const d = text(body.desc, 5000);
  if (d !== undefined) data.desc = d;
  const g = text(body.gradient, 300);
  if (g !== undefined) data.gradient = g;
  if (body.visibility !== undefined) {
    if (!VISIBILITIES.includes(String(body.visibility))) return { data, error: "공개 범위가 올바르지 않습니다." };
    data.visibility = String(body.visibility);
  }
  for (const key of ["category", "location", "instructor"] as const) {
    if (body[key] !== undefined) data[key] = text(body[key], 200) || null;
  }
  if (body.capacity !== undefined) {
    const n = body.capacity === null || body.capacity === "" ? null : Number(body.capacity);
    if (n !== null && (!Number.isInteger(n) || n < 1 || n > 10000)) return { data, error: "정원은 1 이상의 숫자로 적어 주세요." };
    data.capacity = n;
  }
  for (const key of ["startDate", "endDate", "applyStartDate", "applyEndDate"] as const) {
    if (body[key] === undefined) continue;
    const v = dayOrNull(body[key]);
    if (v === undefined || (v === null && body[key] !== null && body[key] !== "")) return { data, error: "날짜 형식을 확인해 주세요." };
    data[key] = v;
  }
  return { data };
}

/** 날짜 순서 확인 (저장될 최종 값 기준) */
export function checkProgramDates(p: { startDate?: string | null; endDate?: string | null; applyStartDate?: string | null; applyEndDate?: string | null }): string | null {
  if (p.startDate && p.endDate && p.endDate < p.startDate) return "운영 시작일과 종료일을 순서에 맞게 입력해 주세요.";
  if (p.applyStartDate && p.applyEndDate && p.applyEndDate < p.applyStartDate) return "신청 시작일과 마감일을 순서에 맞게 입력해 주세요.";
  return null;
}

/**
 * 센터 일정 연결: onCalendar가 true면 프로그램 운영일로 일정을 만들거나 맞추고, false면 지운다.
 * 운영 시작일이 없으면 일정을 올릴 수 없다. 일정은 오전 10시~오후 6시(한국 시간) 하루 일정으로 올라간다.
 */
export async function syncProgramCalendar(
  tx: Prisma.TransactionClient,
  program: { id: number; title: string; desc: string; startDate: string | null; endDate: string | null; location: string | null; category: string | null },
  onCalendar: boolean,
  adminName: string
): Promise<"created" | "updated" | "removed" | "none"> {
  const existing = await tx.calendarEvent.findUnique({ where: { programId: program.id }, select: { id: true } });
  const start = noticeDay(program.startDate);
  if (!onCalendar || !start) {
    if (!existing) return "none";
    await tx.calendarEvent.delete({ where: { id: existing.id } });
    return "removed";
  }
  const end = noticeDay(program.endDate) ?? start;
  const data = {
    title: program.title,
    description: program.desc,
    startDate: new Date(`${start}T10:00:00+09:00`),
    endDate: new Date(`${end}T18:00:00+09:00`),
    location: program.location,
    category: program.category ?? "프로그램",
  };
  if (existing) {
    await tx.calendarEvent.update({ where: { id: existing.id }, data });
    return "updated";
  }
  await tx.calendarEvent.create({ data: { ...data, createdBy: adminName, programId: program.id } });
  return "created";
}

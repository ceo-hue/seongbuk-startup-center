/**
 * 관리 화면 "현황·누계" — 기업별·프로그램별 신청 누계 (관리자 전용)
 * GET ?from=YYYY-MM-DD&to=YYYY-MM-DD  (신청일 기준, 둘 다 비우면 전체 기간. to는 그날까지 포함)
 */
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/guards";
import { noticeDay } from "@/lib/notices";
import { companyStats, emptyTally, addToTally, programStats, type Period } from "@/lib/program-stats";

const kstDay = (day: string, plusDays = 0) => {
  const d = new Date(`${day}T00:00:00+09:00`);
  d.setDate(d.getDate() + plusDays);
  return d;
};

export async function GET(request: NextRequest) {
  const denied = await requireAdmin(request);
  if (denied) return denied;

  const q = new URL(request.url).searchParams;
  const from = noticeDay(q.get("from"));
  const to = noticeDay(q.get("to"));
  const period: Period = { ...(from ? { from: kstDay(from) } : {}), ...(to ? { to: kstDay(to, 1) } : {}) };

  const programs = await prisma.program.findMany({
    select: { id: true, title: true, capacity: true, startDate: true, endDate: true, applyEndDate: true, visibility: true },
    orderBy: { createdAt: "desc" },
  });
  const [byProgram, companies, orphan] = await Promise.all([
    programStats(programs.map((p) => p.id), period),
    companyStats(period),
    // 지워진 프로그램의 신청 (프로그램 이름만 남은 기록)
    prisma.application.groupBy({
      by: ["programTitle", "status"],
      where: { programId: null, ...(period.from || period.to ? { appliedAt: { ...(period.from ? { gte: period.from } : {}), ...(period.to ? { lt: period.to } : {}) } } : {}) },
      _count: true,
    }),
  ]);

  const programRows = programs.map((p) => ({ ...p, deleted: false, ...byProgram.get(p.id)! }));
  const orphanRows = new Map<string, ReturnType<typeof emptyTally>>();
  for (const r of orphan) {
    if (!orphanRows.has(r.programTitle)) orphanRows.set(r.programTitle, emptyTally());
    addToTally(orphanRows.get(r.programTitle)!, r.status, r._count);
  }
  for (const [title, t] of orphanRows) {
    programRows.push({ id: 0, title, capacity: null, startDate: null, endDate: null, applyEndDate: null, visibility: "", deleted: true, ...t });
  }

  const totals = emptyTally();
  for (const p of programRows) {
    for (const k of Object.keys(totals) as (keyof typeof totals)[]) totals[k] += p[k];
  }
  const [members, companyMembers] = await Promise.all([
    prisma.user.count({ where: { role: { not: "ADMIN" } } }),
    prisma.user.count({ where: { role: { in: ["RESIDENT_COMPANY", "GRADUATED_COMPANY"] } } }),
  ]);

  return NextResponse.json({
    period: { from, to },
    totals,
    members,
    companyMembers,
    programs: programRows,
    companies,
  });
}

// 신청 누계 — 프로그램별·기업별로 신청 상태를 센다.
//
// 세는 법 (관리 화면 "현황·누계"와 엑셀 파일이 같은 기준을 쓴다)
//   신청: 취소를 뺀 모든 신청
//   검토 중 / 반려 / 취소: 그 상태인 신청
//   승인: 한 번이라도 승인된 신청 (승인·참석·수료·불참)
//   참석: 참석 + 수료,  수료: 수료,  불참: 불참
import { prisma } from "@/lib/prisma";
import { addToTally, emptyTally, type Tally } from "@/lib/tally";

export { addToTally, emptyTally, type Tally };

export interface Period {
  from?: Date;
  to?: Date;
}

const appliedIn = (p: Period) =>
  p.from || p.to ? { appliedAt: { ...(p.from ? { gte: p.from } : {}), ...(p.to ? { lt: p.to } : {}) } } : {};

/** 프로그램별 누계 (프로그램 id → Tally) */
export async function programStats(programIds: number[], period: Period = {}): Promise<Map<number, Tally>> {
  const map = new Map<number, Tally>(programIds.map((id) => [id, emptyTally()]));
  if (programIds.length === 0) return map;
  const rows = await prisma.application.groupBy({
    by: ["programId", "status"],
    where: { programId: { in: programIds }, ...appliedIn(period) },
    _count: true,
  });
  for (const r of rows) if (r.programId) addToTally(map.get(r.programId)!, r.status, r._count);
  return map;
}

export interface CompanyRow extends Tally {
  key: string;
  companyId: number | null;
  name: string;
  kind: string | null; // RESIDENT / GRADUATED / null(카드 없음)
  published: boolean | null;
  members: number;
  programs: number; // 신청한 서로 다른 프로그램 수 (취소 제외)
  eventsAttending: number; // 센터 일정에 "참석" 응답 수 (소속 회원 합계)
}

/**
 * 기업별 누계. 신청 당시 소속 기업(companyId) 기준으로 묶는다.
 * 기업 카드가 없는 신청은 신청 당시 기업명으로, 그것도 없으면 "소속 없음"으로 묶는다.
 */
export async function companyStats(period: Period = {}): Promise<CompanyRow[]> {
  const [companies, apps, rsvps] = await Promise.all([
    prisma.company.findMany({ select: { id: true, name: true, kind: true, published: true, _count: { select: { members: true } } } }),
    prisma.application.findMany({
      where: appliedIn(period),
      select: { companyId: true, companyName: true, status: true, programId: true, programTitle: true },
    }),
    prisma.eventParticipation.findMany({
      where: {
        status: "ATTENDING",
        user: { companyId: { not: null } },
        ...(period.from || period.to
          ? { event: { startDate: { ...(period.from ? { gte: period.from } : {}), ...(period.to ? { lt: period.to } : {}) } } }
          : {}),
      },
      select: { user: { select: { companyId: true } } },
    }),
  ]);

  const rows = new Map<string, CompanyRow & { programSet: Set<string> }>();
  const row = (key: string, init: Partial<CompanyRow>) => {
    if (!rows.has(key)) {
      rows.set(key, {
        key,
        companyId: null,
        name: "",
        kind: null,
        published: null,
        members: 0,
        programs: 0,
        eventsAttending: 0,
        ...emptyTally(),
        ...init,
        programSet: new Set(),
      });
    }
    return rows.get(key)!;
  };

  for (const c of companies) {
    row(`c${c.id}`, { companyId: c.id, name: c.name, kind: c.kind, published: c.published, members: c._count.members });
  }
  for (const a of apps) {
    const r = a.companyId
      ? row(`c${a.companyId}`, { companyId: a.companyId, name: a.companyName ?? "(지워진 기업 카드)" })
      : row(`n:${a.companyName?.trim() || ""}`, { name: a.companyName?.trim() || "소속 없음" });
    addToTally(r, a.status);
    if (a.status !== "CANCELED") r.programSet.add(a.programId ? `p${a.programId}` : `t:${a.programTitle}`);
  }
  for (const v of rsvps) {
    const id = v.user?.companyId;
    if (id) row(`c${id}`, { companyId: id }).eventsAttending += 1;
  }

  return [...rows.values()]
    .map(({ programSet, ...r }) => ({ ...r, programs: programSet.size }))
    .sort((a, b) => b.applied - a.applied || b.attended - a.attended || a.name.localeCompare(b.name, "ko"));
}

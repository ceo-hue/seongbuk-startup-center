// 프로그램 신청 상태 바꾸기 — 관리자 한 건 처리, 일괄 처리, 신청자 취소가 모두 이 규칙을 쓴다.
import { prisma } from "@/lib/prisma";
import type { JWTPayload } from "@/lib/auth";
import { logDataUpdate } from "@/lib/core/audit/audit-logger";
import {
  APPLICATION_STATUS,
  CANCELABLE_STATUSES,
  RESULT_STATUSES,
  SEAT_STATUSES,
  nextStatuses,
  type ApplicationStatus,
} from "@/lib/application-status";

type Result = { ok: true; application: Awaited<ReturnType<typeof prisma.application.update>> } | { error: string; status: 400 | 403 | 404 | 409 };

/**
 * 관리자가 신청 상태를 바꾼다. 정해진 순서(lib/application-status.ts nextStatuses)만 허용.
 * reviewNote: 신청자에게 보일 메모. undefined면 메모는 그대로 둔다. 같은 상태로 보내면 메모만 바꾼다.
 */
export async function changeApplicationStatus(
  id: number,
  status: ApplicationStatus,
  admin: JWTPayload,
  reviewNote?: string | null
): Promise<Result> {
  const app = await prisma.application.findUnique({
    where: { id },
    include: { program: { select: { capacity: true } } },
  });
  if (!app) return { error: "신청을 찾을 수 없습니다.", status: 404 };
  if (app.status === status) {
    if (reviewNote === undefined || reviewNote === app.reviewNote) return { ok: true, application: app };
    const application = await prisma.application.update({ where: { id }, data: { reviewNote } });
    await logDataUpdate("Application", id, admin.userId, admin.name, { reviewNote: "메모 변경", applicant: app.applicantName });
    return { ok: true, application };
  }
  if (!nextStatuses(app.status).includes(status)) {
    const from = APPLICATION_STATUS[app.status as ApplicationStatus]?.label ?? app.status;
    return { error: `"${from}" 상태에서는 "${APPLICATION_STATUS[status].label}"(으)로 바꿀 수 없어요.`, status: 409 };
  }

  // 승인할 때 정원 확인 (이미 자리를 차지한 상태끼리 옮기는 것은 제외)
  const takesSeat = SEAT_STATUSES.includes(status) && !SEAT_STATUSES.includes(app.status as ApplicationStatus);
  if (takesSeat && app.programId && app.program?.capacity) {
    const taken = await prisma.application.count({ where: { programId: app.programId, status: { in: SEAT_STATUSES } } });
    if (taken >= app.program.capacity) {
      return { error: `정원(${app.program.capacity}명)이 다 찼어요. 정원을 늘리거나 다른 신청을 정리한 뒤 승인해 주세요.`, status: 409 };
    }
  }

  const now = new Date();
  const data: Record<string, unknown> = { status };
  if (status === "PENDING") {
    // 다시 검토 중으로: 검토·결과·취소 기록을 비운다
    Object.assign(data, { reviewNote: null, reviewedAt: null, reviewedBy: null, resultAt: null, resultBy: null, canceledAt: null, canceledBy: null });
  } else if (status === "APPROVED" || status === "REJECTED") {
    if (app.status === "PENDING") Object.assign(data, { reviewedAt: now, reviewedBy: admin.name });
    if (reviewNote !== undefined) data.reviewNote = reviewNote;
    // 결과를 되돌려 승인으로: 결과 기록만 비운다
    Object.assign(data, { resultAt: null, resultBy: null });
  } else if (RESULT_STATUSES.includes(status)) {
    Object.assign(data, { resultAt: now, resultBy: admin.name });
    if (reviewNote !== undefined) data.reviewNote = reviewNote;
  } else if (status === "CANCELED") {
    Object.assign(data, { canceledAt: now, canceledBy: admin.name, ...(reviewNote ? { reviewNote } : {}) });
  }

  const application = await prisma.application.update({ where: { id }, data });
  await logDataUpdate("Application", id, admin.userId, admin.name, {
    from: app.status,
    to: status,
    programTitle: app.programTitle,
    applicant: app.applicantName,
  });
  return { ok: true, application };
}

/** 신청자 본인 취소 (검토 중·승인 상태에서만) */
export async function cancelOwnApplication(id: number, user: JWTPayload): Promise<Result> {
  const app = await prisma.application.findUnique({ where: { id } });
  if (!app) return { error: "신청을 찾을 수 없습니다.", status: 404 };
  if (app.userId !== user.userId) return { error: "권한이 없습니다.", status: 403 };
  if (!CANCELABLE_STATUSES.includes(app.status as ApplicationStatus)) {
    return { error: "검토 중이거나 승인된 신청만 취소할 수 있어요.", status: 409 };
  }
  const application = await prisma.application.update({
    where: { id },
    data: { status: "CANCELED", canceledAt: new Date(), canceledBy: `${user.name} (본인)` },
  });
  await logDataUpdate("Application", id, user.userId, user.name, { from: app.status, to: "CANCELED", by: "applicant" });
  return { ok: true, application };
}

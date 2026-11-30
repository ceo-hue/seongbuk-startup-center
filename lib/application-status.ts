// 프로그램 신청 상태 — 화면과 서버가 함께 쓰는 정의 (DB를 읽지 않으므로 브라우저 코드에서도 쓸 수 있다)
//
//   검토 중 ──승인──▶ 승인 ──▶ 참석 / 수료 / 불참
//      │               │
//      ├──반려         └──취소 (신청자 본인 또는 센터)
//      └──취소
//
// 기록은 지우지 않는다. 취소·반려도 남겨 두고 누계에서만 뺀다.

export const APPLICATION_STATUSES = [
  "PENDING",
  "APPROVED",
  "REJECTED",
  "CANCELED",
  "ATTENDED",
  "COMPLETED",
  "NO_SHOW",
] as const;
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

export const isApplicationStatus = (v: unknown): v is ApplicationStatus =>
  (APPLICATION_STATUSES as readonly string[]).includes(String(v));

export const APPLICATION_STATUS: Record<ApplicationStatus, { label: string; tone: string; note: string }> = {
  PENDING: { label: "검토 중", tone: "is-warn", note: "센터에서 신청 내용을 확인하고 있어요." },
  APPROVED: { label: "승인", tone: "is-ok", note: "참여가 확정됐어요. 자세한 안내는 연락드릴게요." },
  REJECTED: { label: "반려", tone: "is-danger", note: "이번에는 함께하기 어려워요. 문의는 센터로 연락 주세요." },
  CANCELED: { label: "취소", tone: "", note: "신청이 취소됐어요. 필요하면 다시 신청할 수 있어요." },
  ATTENDED: { label: "참석", tone: "is-ok", note: "프로그램에 참석하셨어요." },
  COMPLETED: { label: "수료", tone: "is-ok", note: "프로그램을 수료하셨어요. 수고하셨어요!" },
  NO_SHOW: { label: "불참", tone: "is-danger", note: "참석 기록이 없어요. 문의는 센터로 연락 주세요." },
};

/** 자리를 차지하는 상태 (정원 계산) */
export const SEAT_STATUSES: ApplicationStatus[] = ["APPROVED", "ATTENDED", "COMPLETED", "NO_SHOW"];
/** 같은 프로그램에 다시 신청할 수 없는 상태 (반려·취소 뒤에는 다시 신청 가능) */
export const ACTIVE_STATUSES: ApplicationStatus[] = ["PENDING", "APPROVED", "ATTENDED", "COMPLETED", "NO_SHOW"];
/** 참석 결과 (승인된 신청에만 매길 수 있음) */
export const RESULT_STATUSES: ApplicationStatus[] = ["ATTENDED", "COMPLETED", "NO_SHOW"];
/** 신청자가 스스로 취소할 수 있는 상태 */
export const CANCELABLE_STATUSES: ApplicationStatus[] = ["PENDING", "APPROVED"];

/** 관리자가 현재 상태에서 바꿀 수 있는 다음 상태 */
export function nextStatuses(current: string): ApplicationStatus[] {
  switch (current) {
    case "PENDING":
      return ["APPROVED", "REJECTED", "CANCELED"];
    case "APPROVED":
      return ["ATTENDED", "COMPLETED", "NO_SHOW", "CANCELED", "PENDING"];
    case "ATTENDED":
    case "COMPLETED":
    case "NO_SHOW":
      return (["ATTENDED", "COMPLETED", "NO_SHOW", "APPROVED"] as ApplicationStatus[]).filter((s) => s !== current);
    case "REJECTED":
    case "CANCELED":
      return ["PENDING"];
    default:
      return [];
  }
}

/** 오늘 날짜 (한국 시간, YYYY-MM-DD) */
export function todayKST(now = new Date()): string {
  return new Date(now.getTime() + 9 * 3600 * 1000).toISOString().slice(0, 10);
}

const day = (v: string | null | undefined) => (v && /^\d{4}-\d{2}-\d{2}/.test(v) ? v.slice(0, 10) : null);

export interface ApplyWindowInput {
  applyStartDate?: string | null;
  applyEndDate?: string | null;
  endDate?: string | null;
  capacity?: number | null;
}

export type ApplyWindow =
  | { open: true; seatsLeft: number | null; closesOn: string | null }
  | { open: false; reason: "NOT_YET" | "CLOSED" | "FULL"; message: string; opensOn?: string | null };

/**
 * 지금 신청할 수 있는지. 마감일을 비우면 운영 종료일까지, 그것도 없으면 늘 신청 가능.
 * seatsTaken: 승인·참석·수료·불참 신청 수.
 */
export function applyWindow(p: ApplyWindowInput, seatsTaken: number, today = todayKST()): ApplyWindow {
  const opens = day(p.applyStartDate);
  const closes = day(p.applyEndDate) ?? day(p.endDate);
  if (opens && today < opens) {
    return { open: false, reason: "NOT_YET", message: `${opens.replaceAll("-", ".")}부터 신청할 수 있어요.`, opensOn: opens };
  }
  if (closes && today > closes) {
    return { open: false, reason: "CLOSED", message: "신청이 마감됐어요." };
  }
  if (p.capacity && seatsTaken >= p.capacity) {
    return { open: false, reason: "FULL", message: "정원이 다 찼어요." };
  }
  return { open: true, seatsLeft: p.capacity ? p.capacity - seatsTaken : null, closesOn: closes };
}

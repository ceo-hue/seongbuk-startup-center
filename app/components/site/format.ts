// 날짜·문구 표기 도우미 (서버·클라이언트 공용)

export function todayKo(d = new Date()) {
  return new Intl.DateTimeFormat("ko-KR", { month: "long", day: "numeric", weekday: "long", timeZone: "Asia/Seoul" }).format(d);
}

// 공지 date 필드("2025.03.10")가 있으면 그대로, 없으면 작성일
export function noticeDate(n: { date: string | null; createdAt: Date }) {
  if (n.date && n.date.trim()) return n.date.trim();
  return dotDate(n.createdAt);
}

export function dotDate(d: Date | string) {
  const date = typeof d === "string" ? new Date(d) : d;
  const p = new Intl.DateTimeFormat("ko-KR", { year: "numeric", month: "2-digit", day: "2-digit", timeZone: "Asia/Seoul" })
    .formatToParts(date)
    .reduce<Record<string, string>>((acc, x) => ((acc[x.type] = x.value), acc), {});
  return `${p.year}.${p.month}.${p.day}`;
}

export function yearsSince(isoDate: string, now = new Date()) {
  const start = new Date(isoDate);
  let y = now.getFullYear() - start.getFullYear();
  if (now.getMonth() < start.getMonth() || (now.getMonth() === start.getMonth() && now.getDate() < start.getDate())) y -= 1;
  return y;
}

export function programPeriod(p: { startDate: string | null; endDate: string | null }) {
  if (p.startDate && p.endDate) return `${p.startDate} ~ ${p.endDate}`;
  return p.startDate || p.endDate || null;
}

export const VISIBILITY_LABEL: Record<string, string> = {
  PUBLIC: "전체 공개",
  MEMBER_ONLY: "회원 전용",
  ADMIN_ONLY: "관리자 전용",
};

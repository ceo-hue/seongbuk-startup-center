export const RECRUIT_CATEGORIES = ["교육모집", "입주모집", "행사"];

const TAGS: Readonly<Record<string, string>> = {
  교육모집: "교육",
  교육안내: "교육",
  입주모집: "입주 모집",
};

export function noticeTag(category: string) {
  return Object.hasOwn(TAGS, category) ? TAGS[category] : category;
}

export function noticeDay(value: string | null | undefined) {
  const text = value?.trim().replace(/\.$/, "");
  const parts = text?.match(/^(\d{4}|\d{2})[.\/-]\s*(\d{1,2})[.\/-]\s*(\d{1,2})$/);
  if (!parts) return null;

  const year = parts[1].padStart(4, "20");
  const day = `${year}-${parts[2].padStart(2, "0")}-${parts[3].padStart(2, "0")}`;
  const date = new Date(`${day}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().startsWith(day) ? day : null;
}

export function seoulDay(date = new Date()) {
  return new Date(date.getTime() + 9 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

export function compareNoticeDates(
  a: { date: string; createdAt: Date; id: number },
  b: { date: string; createdAt: Date; id: number },
) {
  const dayA = noticeDay(a.date) ?? seoulDay(a.createdAt);
  const dayB = noticeDay(b.date) ?? seoulDay(b.createdAt);
  return dayB.localeCompare(dayA) || b.createdAt.getTime() - a.createdAt.getTime() || b.id - a.id;
}

export function recruitmentStatus(notice: {
  category: string;
  recruitmentStartDate: string | null;
  recruitmentEndDate: string | null;
}, today = seoulDay()) {
  if (!RECRUIT_CATEGORIES.includes(notice.category)) return null;
  const start = noticeDay(notice.recruitmentStartDate);
  const end = noticeDay(notice.recruitmentEndDate);
  if (!start || !end || start > end) return null;
  if (today < start) return "예정";
  return today <= end ? "모집 중" : "마감";
}

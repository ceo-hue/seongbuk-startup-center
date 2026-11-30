import { noticeDay, noticeTag, recruitmentStatus, seoulDay } from "@/lib/notices";
import type { NoticeItem, ProgramItem } from "@/lib/site-data";

type Period = { start: string; end: string };
type Activity = {
  href: string;
  title: string;
  description: string;
  category: string;
  status: "모집 중" | "진행 중" | "종료";
  date: string;
  period?: Period;
  visibility: string;
};

export function activityPeriod(startValue: string | null | undefined, endValue: string | null | undefined): Period | null {
  const start = noticeDay(startValue);
  const end = endValue ? noticeDay(endValue) : start;
  return start && end && start <= end ? { start, end } : null;
}

export function activityPeriodLabel({ start, end }: Period) {
  const first = start.replaceAll("-", ".");
  return start === end ? first : `${first} ~ ${end.replaceAll("-", ".")}`;
}

export function centerActivities(notices: NoticeItem[], programs: ProgramItem[], today = seoulDay()) {
  const current: Activity[] = [];
  const history: Activity[] = [];

  for (const notice of notices) {
    const published = noticeDay(notice.date) ?? seoulDay(notice.createdAt);
    if (published > today) continue;

    const entry = {
      href: `/news/${notice.id}`,
      title: notice.title,
      description: notice.content,
      category: noticeTag(notice.category),
      visibility: notice.visibility,
    };
    const event = activityPeriod(notice.eventStartDate, notice.eventEndDate);
    if (notice.eventCompleted || (event && event.end < today)) {
      history.push({ ...entry, status: "종료", date: event?.end ?? published, period: event ?? undefined });
    } else if (recruitmentStatus(notice, today) === "모집 중") {
      const period = activityPeriod(notice.recruitmentStartDate, notice.recruitmentEndDate);
      if (period) current.push({ ...entry, status: "모집 중", date: published, period });
    } else if (event && event.start <= today) {
      current.push({ ...entry, status: "진행 중", date: event.start, period: event });
    }
  }

  for (const program of programs) {
    const event = activityPeriod(program.startDate, program.endDate);
    if (!event || event.start > today) continue;

    const ended = event.end < today;
    const activity: Activity = {
      href: `/programs/${program.id}`,
      title: program.title,
      description: program.desc,
      category: program.category?.trim() || "프로그램",
      status: ended ? "종료" : "진행 중",
      date: ended ? event.end : event.start,
      period: event,
      visibility: program.visibility,
    };
    (ended ? history : current).push(activity);
  }

  current.sort((a, b) => Number(b.status === "모집 중") - Number(a.status === "모집 중") || b.date.localeCompare(a.date));
  history.sort((a, b) => b.date.localeCompare(a.date));
  return { current, history };
}

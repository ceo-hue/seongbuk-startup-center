import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { noticeDate } from "@/app/components/site/format";
import { excerpt, getViewer, listNotices, listPrograms } from "@/lib/site-data";
import { noticeTag, recruitmentStatus } from "@/lib/notices";
import { activityPeriodLabel, centerActivities } from "@/lib/center-activities";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "센터 소식 | 성북구 중장년 기술창업센터" };

export default async function NewsPage({ searchParams }: { searchParams: Promise<{ category?: string; tag?: string; only?: string; view?: string }> }) {
  const { category, tag, only, view } = await searchParams;
  const scheduleView = view === "current" || view === "history" ? view : null;
  const viewer = await getViewer();
  const role = viewer?.role ?? null;
  const [all, programs] = await Promise.all([listNotices(role), scheduleView ? listPrograms(role) : []]);
  const activities = scheduleView ? centerActivities(all, programs)[scheduleView] : [];
  const tags = Array.from(new Set(all.map((n) => noticeTag(n.category)))).filter(Boolean);
  const requestedTag = tag || (category ? noticeTag(category) : null);
  const active = requestedTag && tags.includes(requestedTag) ? requestedTag : null;
  const memberOnly = only === "member";
  const hasMemberNotices = all.some((n) => n.visibility !== "PUBLIC");
  const byCategory = !tag && category && all.some((n) => n.category === category)
    ? all.filter((n) => n.category === category)
    : active ? all.filter((n) => noticeTag(n.category) === active) : all;
  const notices = memberOnly ? byCategory.filter((n) => n.visibility !== "PUBLIC") : byCategory;

  return (
    <div className="sb-page">
      <header className="sb-pagehead">
        <h1>{scheduleView === "history" ? "지난 행사" : scheduleView === "current" ? "현재 일정" : "센터 소식"}</h1>
        <p className="sb-lede">센터 뉴스, 창업 교육과 입주기업 모집 소식을 확인하세요.</p>
      </header>

      <nav className="sb-filter" aria-label="센터 소식 보기">
        <Link href="/news" aria-current={!scheduleView ? "page" : undefined}>센터 소식</Link>
        <Link href="/news?view=current" aria-current={scheduleView === "current" ? "page" : undefined}>현재 일정</Link>
        <Link href="/news?view=history" aria-current={scheduleView === "history" ? "page" : undefined}>지난 행사</Link>
      </nav>

      {!scheduleView && (tags.length > 1 || hasMemberNotices) && (
        <nav className="sb-filter" aria-label="소식 분류">
          <Link href="/news" aria-current={!active && !memberOnly ? "page" : undefined}>
            전체
          </Link>
          {hasMemberNotices && (
            <Link href="/news?only=member" aria-current={memberOnly ? "page" : undefined}>
              회원 전용
            </Link>
          )}
          {tags.map((c) => (
            <Link key={c} href={`/news?tag=${encodeURIComponent(c)}`} aria-current={active === c ? "page" : undefined}>
              {c}
            </Link>
          ))}
        </nav>
      )}

      {scheduleView ? (
        activities.length > 0 ? (
          <div className="sb-list">
            {activities.map((event) => (
              <Link key={event.href} className="sb-item no-art" href={event.href}>
                <div>
                  <div className="sb-kind">
                    <span className="sb-news-tag">{event.status}</span>
                    <span>{event.category}</span>
                    {event.period ? <span>{activityPeriodLabel(event.period)}</span> : (
                      <time dateTime={event.date}>게시 {event.date.replaceAll("-", ".")}</time>
                    )}
                    {event.visibility !== "PUBLIC" && <span className="sb-lock">회원 전용</span>}
                  </div>
                  <h3>{event.title}</h3>
                  <p>{excerpt(event.description, 140)}</p>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <p className="sb-empty">
            <b>{scheduleView === "current" ? "열심히 프로그램을 기획 중입니다" : "등록된 지난 행사가 없어요"}</b>
          </p>
        )
      ) : notices.length > 0 ? (
        <div className="sb-list">
          {notices.map((n) => (
            <Link key={n.id} className="sb-item no-art" href={`/news/${n.id}`}>
              <div>
                <div className="sb-kind">
                  <span className="sb-news-tag">{noticeTag(n.category)}</span>
                  {recruitmentStatus(n) && <span>{recruitmentStatus(n)}</span>}
                  <span>{noticeDate(n)}</span>
                  <span>조회 {n.views.toLocaleString("ko-KR")}</span>
                  {n.files.length > 0 && <span>첨부 {n.files.length}</span>}
                  {n.visibility !== "PUBLIC" && <span className="sb-lock">회원 전용</span>}
                </div>
                <h3>{n.title}</h3>
                <p>{excerpt(n.content, 140)}</p>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <p className="sb-empty">
          <b>등록된 소식이 없어요</b>
        </p>
      )}
    </div>
  );
}

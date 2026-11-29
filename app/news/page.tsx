import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { noticeDate } from "@/app/components/site/format";
import { RECRUIT_CATEGORIES, excerpt, getViewer, listNotices } from "@/lib/site-data";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "소식 | 성북구 중장년 기술창업센터" };

export default async function NewsPage({ searchParams }: { searchParams: Promise<{ category?: string; only?: string }> }) {
  const { category, only } = await searchParams;
  const viewer = await getViewer();
  const all = await listNotices(viewer?.role ?? null);
  const categories = Array.from(new Set(all.map((n) => n.category))).filter(Boolean);
  const active = category && categories.includes(category) ? category : null;
  const memberOnly = only === "member";
  const hasMemberNotices = all.some((n) => n.visibility !== "PUBLIC");
  const byCategory = active ? all.filter((n) => n.category === active) : all;
  const notices = memberOnly ? byCategory.filter((n) => n.visibility !== "PUBLIC") : byCategory;

  return (
    <div className="sb-page">
      <header className="sb-pagehead">
        <p className="sb-date">공지 · 모집 · 행사</p>
        <h1>소식</h1>
        <p className="sb-lede">교육 모집, 입주 공고, 특강과 네트워크 행사까지 중장년 창업자에게 꼭 필요한 정보를 모았습니다.</p>
      </header>

      {(categories.length > 1 || hasMemberNotices) && (
        <nav className="sb-filter" aria-label="소식 분류">
          <Link href="/news" aria-current={!active && !memberOnly ? "page" : undefined}>
            전체
          </Link>
          {hasMemberNotices && (
            <Link href="/news?only=member" aria-current={memberOnly ? "page" : undefined}>
              회원 전용
            </Link>
          )}
          {categories.map((c) => (
            <Link key={c} href={`/news?category=${encodeURIComponent(c)}`} aria-current={active === c ? "page" : undefined}>
              {c}
            </Link>
          ))}
        </nav>
      )}

      {notices.length > 0 ? (
        <div className="sb-list">
          {notices.map((n) => (
            <Link key={n.id} className="sb-item no-art" href={`/news/${n.id}`}>
              <div>
                <div className="sb-kind">
                  <span className={RECRUIT_CATEGORIES.includes(n.category) ? "is-hot" : undefined}>{n.category}</span>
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

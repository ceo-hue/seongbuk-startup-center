import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { NotFoundCard } from "@/app/components/site/NotFoundCard";
import { Prose } from "@/app/components/site/Prose";
import { ShareTools } from "@/app/components/site/ShareTools";
import { noticeDate, VISIBILITY_LABEL } from "@/app/components/site/format";
import { CENTER } from "@/app/components/shell/nav-items";
import { RECRUIT_CATEGORIES, fileName, getNotice, getViewer, listNotices, toId, titleFor } from "@/lib/site-data";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const title = await titleFor("notice", toId((await params).id));
  return { title: `${title ?? "소식"} | 성북구 중장년 기술창업센터` };
}

export default async function NoticeDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const id = toId((await params).id);
  const viewer = await getViewer();
  const role = viewer?.role ?? null;
  const { notice, locked } = id ? await getNotice(id, role) : { notice: null, locked: false };
  if (!notice && !locked) notFound();
  if (!notice) return <NotFoundCard locked={locked} backHref="/news" backLabel="소식 목록으로" />;

  const all = await listNotices(role);
  const idx = all.findIndex((n) => n.id === notice.id);
  const next = idx >= 0 ? all[idx + 1] ?? null : null;
  const prev = idx > 0 ? all[idx - 1] : null;
  const sameCategory = all.filter((n) => n.category === notice.category && n.id !== notice.id).slice(0, 3);
  const isRecruit = RECRUIT_CATEGORIES.includes(notice.category);

  return (
    <div className="sb-page">
      <article className="sb-article">
        <div>
          <nav className="sb-crumbs" aria-label="경로">
            <Link href="/">홈</Link>
            <span aria-hidden="true">/</span>
            <Link href="/news">소식</Link>
            <span aria-hidden="true">/</span>
            <Link href={`/news?category=${encodeURIComponent(notice.category)}`}>{notice.category}</Link>
          </nav>
          <h1>{notice.title}</h1>
          <div className="sb-byline">
            <span className={isRecruit ? "is-hot" : undefined}>{notice.category}</span>
            <span>{notice.author}</span>
            <span>{noticeDate(notice)}</span>
            <span>조회 {notice.views.toLocaleString("ko-KR")}</span>
          </div>
          <ShareTools />

          <Prose text={notice.content} />

          {notice.images.map((src, i) => (
            <figure className="sb-figure" key={src}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt={`${notice.title} 첨부 이미지 ${i + 1}`} />
            </figure>
          ))}

          <div className="sb-source">
            {notice.files.length > 0 ? (
              <>
                <span className="sb-mono">첨부파일 {notice.files.length}개</span>
                {notice.files.map((f) => (
                  <div className="sb-file" key={f}>
                    <b>{fileName(f)}</b>
                    <a className="sb-btn" href={f} download>
                      내려받기
                    </a>
                  </div>
                ))}
              </>
            ) : (
              <>
                <span className="sb-mono">문의처</span>
                <b>{CENTER.name}</b>
                <span className="sb-muted" style={{ fontSize: ".92rem" }}>
                  전화 <a href={`tel:${CENTER.phone.replace(/-/g, "")}`}>{CENTER.phone}</a> · 메일{" "}
                  <a href={`mailto:${CENTER.email}`}>{CENTER.email}</a>
                </span>
              </>
            )}
          </div>

          {(next || prev) && (
            <section className="sb-related" aria-label="이전·다음 글">
              <div className="sb-list">
                {prev && (
                  <Link className="sb-item no-art" href={`/news/${prev.id}`}>
                    <div>
                      <div className="sb-kind">
                        <span>최신 글</span>
                        <span>{prev.category}</span>
                      </div>
                      <h3>{prev.title}</h3>
                    </div>
                  </Link>
                )}
                {next && (
                  <Link className="sb-item no-art" href={`/news/${next.id}`}>
                    <div>
                      <div className="sb-kind">
                        <span>지난 글</span>
                        <span>{next.category}</span>
                      </div>
                      <h3>{next.title}</h3>
                    </div>
                  </Link>
                )}
              </div>
            </section>
          )}
        </div>

        <aside className="sb-side" aria-label="글 정보">
          <div className="sb-panel">
            <h2>글 정보</h2>
            <dl className="sb-dl">
              <dt>분류</dt>
              <dd>{notice.category}</dd>
              <dt>작성</dt>
              <dd>{notice.author}</dd>
              <dt>날짜</dt>
              <dd>{noticeDate(notice)}</dd>
              <dt>공개</dt>
              <dd>{VISIBILITY_LABEL[notice.visibility] ?? "전체 공개"}</dd>
            </dl>
          </div>
          {isRecruit && (
            <div className="sb-panel">
              <h2>참여 문의</h2>
              <p className="sb-muted" style={{ fontSize: ".9rem" }}>
                모집 내용이 궁금하면 센터로 바로 연락 주세요.
              </p>
              <a className="sb-btn is-accent is-block" href={`tel:${CENTER.phone.replace(/-/g, "")}`}>
                전화 {CENTER.phone}
              </a>
            </div>
          )}
          {sameCategory.length > 0 && (
            <div className="sb-panel">
              <h2>같은 분류의 글</h2>
              <div className="sb-tags" style={{ display: "grid", gap: 10 }}>
                {sameCategory.map((n) => (
                  <Link key={n.id} href={`/news/${n.id}`} style={{ fontFamily: "var(--f-body)", fontSize: ".9rem", color: "var(--ink)" }}>
                    {n.title}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </aside>
      </article>
    </div>
  );
}

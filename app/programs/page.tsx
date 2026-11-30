import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { Cover } from "@/app/components/site/Art";
import { programPeriod, VISIBILITY_LABEL } from "@/app/components/site/format";
import { getViewer, listPrograms } from "@/lib/site-data";
import { RESIDENCY_NOTICES_HREF, SUPPORT_PROGRAMS } from "@/lib/support-programs";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "지원 프로그램 | 성북구 중장년 기술창업센터" };

export default async function ProgramsPage() {
  const viewer = await getViewer();
  const programs = await listPrograms(viewer?.role ?? null);

  return (
    <div className="sb-page">
      <header className="sb-pagehead">
        <h1>지원 프로그램</h1>
        <p className="sb-lede">
          기술과 경험을 가진 중장년이 아이디어를 사업으로 발전시킬 수 있도록 돕습니다. 입주 사무 공간, 창업교육, 사업화 등 지금 필요한 지원을 찾아보세요.
        </p>
      </header>

      <div className="sb-support-details">
        {SUPPORT_PROGRAMS.map(({ id, title, summary, audience, topics }) => (
          <section className="sb-card sb-support-detail" key={id} aria-labelledby={id}>
            <div className="sb-support-copy">
              <h2 id={id}>{title}</h2>
              <p className="sb-muted">{summary}</p>
              <dl className="sb-support-audience">
                <dt>지원 대상</dt>
                <dd>{audience}</dd>
              </dl>
              {id === "office-space" && (
                <Link className="sb-support-link" href={RESIDENCY_NOTICES_HREF}>
                  입주 모집 공고 보기 <span aria-hidden="true">→</span>
                </Link>
              )}
            </div>
            <ul className="sb-checks" aria-label="주요 지원 내용">
              {topics.map((topic) => <li key={topic}>{topic}</li>)}
            </ul>
          </section>
        ))}
      </div>

      <section className="sb-sec" aria-labelledby="program-apply">
        <div className="sb-card sb-cta">
          <div>
            <h2 id="program-apply">모집 일정과 참여 방법</h2>
            <p className="sb-muted">
              센터 소식에서 모집 공고와 진행 중인 일정을 확인할 수 있습니다. 신청 기간, 자격, 제출 서류는 개별 공고에 안내합니다.
            </p>
          </div>
          <div className="sb-cta-actions">
            <Link className="sb-btn is-primary" href="/news?view=current">모집 공고·현재 일정 보기 <span aria-hidden="true">→</span></Link>
            <Link className="is-line" href="/contact">프로그램 문의 <span aria-hidden="true">→</span></Link>
          </div>
        </div>
      </section>

      {programs.length > 0 && (
        <section className="sb-sec" aria-labelledby="individual-programs">
          <div className="sb-sechead"><h2 id="individual-programs">개별 프로그램</h2></div>
          <div className="sb-list">
            {programs.map((program) => {
              const period = programPeriod(program);
              return (
                <Link key={program.id} className="sb-item" href={`/programs/${program.id}`}>
                  <Cover seed={program.id} src={program.images[0]} alt="" />
                  <div>
                    <div className="sb-kind">
                      {program.category && <span>{program.category}</span>}
                      {period && <span>{period}</span>}
                      {program.visibility !== "PUBLIC" && <span className="sb-lock">{VISIBILITY_LABEL[program.visibility]}</span>}
                    </div>
                    <h3>{program.title}</h3>
                    <p>{program.desc}</p>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}

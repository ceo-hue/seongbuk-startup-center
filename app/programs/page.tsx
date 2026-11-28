import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { Cover } from "@/app/components/site/Art";
import { programPeriod } from "@/app/components/site/format";
import { getViewer, listPrograms } from "@/lib/site-data";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "지원 프로그램 | 성북구 중장년 기술창업센터" };

export default async function ProgramsPage() {
  const viewer = await getViewer();
  const programs = await listPrograms(viewer?.role ?? null);

  return (
    <div className="sb-page">
      <header className="sb-pagehead">
        <p className="sb-date">교육 · 멘토링 · 네트워크</p>
        <h1>지원 프로그램</h1>
        <p className="sb-lede">
          각 프로그램은 &ldquo;어디서부터 시작해야 할지 모르는 상태&rdquo;에서 &ldquo;나만의 사업 방향과 실행계획이 보이는 상태&rdquo;까지
          단계적으로 이동할 수 있도록 설계되어 있습니다.
        </p>
      </header>

      {programs.length > 0 ? (
        <div className="sb-list">
          {programs.map((p, i) => {
            const period = programPeriod(p);
            return (
              <Link key={p.id} className="sb-item" href={`/programs/${p.id}`}>
                <Cover seed={p.id} src={p.images[0]} alt="" />
                <div>
                  <div className="sb-kind">
                    <span className="is-hot">{String(i + 1).padStart(2, "0")} 단계</span>
                    {p.category && <span>{p.category}</span>}
                    {period && <span>{period}</span>}
                    {p.visibility !== "PUBLIC" && <span className="sb-lock">회원 전용</span>}
                  </div>
                  <h3>{p.title}</h3>
                  <p>{p.desc}</p>
                </div>
              </Link>
            );
          })}
        </div>
      ) : (
        <p className="sb-empty">
          <b>준비 중인 프로그램이에요</b>곧 새 과정을 안내해 드릴게요.
        </p>
      )}
    </div>
  );
}

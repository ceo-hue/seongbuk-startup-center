import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ApplyPanel } from "@/app/components/site/ApplyPanel";
import { GeometryArt } from "@/app/components/site/GeometryArt";
import { programArt } from "@/lib/support-programs";
import { NotFoundCard } from "@/app/components/site/NotFoundCard";
import { ShareTools } from "@/app/components/site/ShareTools";
import { programPeriod, VISIBILITY_LABEL } from "@/app/components/site/format";
import { CENTER } from "@/app/components/shell/nav-items";
import { getApplyWindow, getMyApplication, getProgram, getViewer, isLegacyProgramExample, listPrograms, toId, titleFor } from "@/lib/site-data";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const title = await titleFor("program", toId((await params).id));
  return { title: `${title ?? "지원 프로그램"} | 성북구 중장년 기술창업센터` };
}

export default async function ProgramDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const id = toId((await params).id);
  const viewer = await getViewer();
  const role = viewer?.role ?? null;
  const { program, locked } = id ? await getProgram(id, role) : { program: null, locked: false };
  if (!program && !locked) notFound();
  if (!program) return <NotFoundCard locked={locked} backHref="/programs" backLabel="프로그램 목록으로" />;

  const existing = viewer ? await getMyApplication(viewer.userId, program.id) : null;
  const applyState = await getApplyWindow(program);
  if (isLegacyProgramExample(program) && !existing) redirect("/programs");

  const all = await listPrograms(role);
  const others = all.filter((p) => p.id !== program.id).slice(0, 3);
  const period = programPeriod(program);

  const applyPeriod =
    program.applyStartDate || program.applyEndDate
      ? `${program.applyStartDate ?? "지금"} ~ ${program.applyEndDate ?? "운영 종료일"}`
      : null;
  const facts: [string, string | null][] = [
    ["기간", period],
    ["신청 기간", applyPeriod],
    ["장소", program.location],
    ["정원", program.capacity ? `${program.capacity}명` : null],
    ["담당", program.instructor],
  ];
  const shownFacts = facts.filter(([, v]) => v);

  return (
    <div className="sb-page">
      <article className="sb-article">
        <div>
          <nav className="sb-crumbs" aria-label="경로">
            <Link href="/">홈</Link>
            <span aria-hidden="true">/</span>
            <Link href="/programs">지원 프로그램</Link>
            {program.category && (
              <>
                <span aria-hidden="true">/</span>
                <span>{program.category}</span>
              </>
            )}
          </nav>
          <h1>{program.title}</h1>
          <p className="sb-dek">{program.desc}</p>
          <div className="sb-byline">
            <span className="is-hot">개별 프로그램</span>
            {shownFacts.map(([k, v]) => (
              <span key={k}>
                {k} {v}
              </span>
            ))}
            {program.visibility !== "PUBLIC" && <span>{VISIBILITY_LABEL[program.visibility]}</span>}
          </div>
          <ShareTools />

          {program.images.length > 0 ? (
            program.images.map((src, i) => (
              <figure className="sb-figure" key={src}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} alt={`${program.title} 사진 ${i + 1}`} />
              </figure>
            ))
          ) : (
            <figure className="sb-figure sb-program-figure">
              <GeometryArt kind={programArt(program)} />
            </figure>
          )}

          <div className="sb-source">
            <span className="sb-mono">문의처</span>
            <b>{CENTER.name}</b>
            <span className="sb-muted" style={{ fontSize: ".92rem" }}>
              전화 <a href={`tel:${CENTER.phone.replace(/-/g, "")}`}>{CENTER.phone}</a> · 메일{" "}
              <a href={`mailto:${CENTER.email}`}>{CENTER.email}</a>
            </span>
          </div>

          {others.length > 0 && (
            <section className="sb-related" aria-label="다른 프로그램">
              <span className="sb-mono sb-muted">다른 프로그램</span>
              <div className="sb-list" style={{ marginTop: 8 }}>
                {others.map((p) => (
                  <Link key={p.id} className="sb-item no-art" href={`/programs/${p.id}`}>
                    <div>
                      <div className="sb-kind">{p.category && <span>{p.category}</span>}</div>
                      <h3>{p.title}</h3>
                      <p>{p.desc}</p>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>

        <aside className="sb-side" aria-label="신청과 정보">
          <ApplyPanel
            programId={program.id}
            programTitle={program.title}
            loggedIn={Boolean(viewer)}
            existing={existing ? { id: existing.id, status: existing.status, reviewNote: existing.reviewNote } : null}
            applyState={applyState}
          />
          {shownFacts.length > 0 && (
            <div className="sb-panel">
              <h2>운영 정보</h2>
              <dl className="sb-dl">
                {shownFacts.map(([k, v]) => (
                  <React.Fragment key={k}>
                    <dt>{k}</dt>
                    <dd>{v}</dd>
                  </React.Fragment>
                ))}
              </dl>
            </div>
          )}
          <div className="sb-panel">
            <h2>분류</h2>
            <div className="sb-tags">
              <span>#{program.category || "창업교육"}</span>
              <span>#{VISIBILITY_LABEL[program.visibility] ?? "전체 공개"}</span>
            </div>
          </div>
        </aside>
      </article>
    </div>
  );
}

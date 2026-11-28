// 홈 — 빛줄기 배너(NoraVale·로고 색) + Plumbline "오늘" 보드 (docs/rebuild/01·02 기획)
import React from "react";
import Link from "next/link";
import { Cover } from "@/app/components/site/Art";
import { GeometryArt } from "@/app/components/site/GeometryArt";
import { noticeDate, todayKo, yearsSince } from "@/app/components/site/format";
import { CENTER } from "@/app/components/shell/nav-items";
import { CountUp } from "@/app/components/fx/CountUp";
import { HeroPhoto } from "@/app/components/site/HeroPhoto";
import { Stagger } from "@/app/components/fx/Stagger";
import {
  RECRUIT_CATEGORIES,
  excerpt,
  getViewer,
  isGraduated,
  listCompanies,
  listNotices,
  listPartners,
  listPrograms,
} from "@/lib/site-data";

export const dynamic = "force-dynamic";

const CARD_TONES = ["is-accent", "is-inverse", ""] as const;

export default async function HomePage() {
  const viewer = await getViewer();
  const role = viewer?.role ?? null;
  const [notices, programs, companies, partners] = await Promise.all([
    listNotices(role),
    listPrograms(role),
    listCompanies(),
    listPartners(),
  ]);

  const lead = notices.find((n) => RECRUIT_CATEGORIES.includes(n.category)) ?? notices[0] ?? null;
  const recent = notices.filter((n) => n.id !== lead?.id).slice(0, 5);
  const graduated = companies.filter(isGraduated).length;
  const years = yearsSince("2014-06-01");

  const stats: [string, number, string][] = [
    ["운영", years, "년째"],
    ["입주기업", companies.length - graduated, "곳"],
    ["졸업기업", graduated, "곳"],
    ["지원 프로그램", programs.length, "개 과정"],
    ["협력기관", partners.length, "곳"],
  ];

  return (
    <>
      {/* 첫 화면 — 얼음빛 바탕 + 중장년 창업가 사진을 그라데이션으로 녹임 + 아주 굵은 검정 제목 */}
      <section className="sb-hero is-ice has-photo" aria-labelledby="home-title">
        <HeroPhoto />
        <nav className="sb-rail" aria-label="센터의 네 가지 지원">
          {["교육", "멘토링", "네트워크", "투자 연계"].map((t) => (
            <React.Fragment key={t}>
              <span aria-hidden="true">+</span>
              <span aria-hidden="true">+</span>
              <b>{t}</b>
            </React.Fragment>
          ))}
          <span aria-hidden="true">+</span>
          <span aria-hidden="true">+</span>
        </nav>
        <div className="sb-hero-inner">
          <h1 id="home-title">
            <Stagger text={"다시, 도전하는\n중장년 기술창업"} step={0.035} />
          </h1>
          <p className="sb-hero-sub">{CENTER.tagline}</p>
          <p className="sb-lede">교육·멘토링·네트워크·투자 연계로 중장년이 다시 도전하고 성장하도록 돕습니다.</p>
          <div className="sb-hero-actions">
            <Link className="is-solid" href="/programs">
              지원 프로그램 보기 <span aria-hidden="true">→</span>
            </Link>
            <Link className="is-glass" href="/about">
              센터 소개
            </Link>
          </div>
        </div>
      </section>

    <div className="sb-page is-after-hero">
      <div className="sb-sechead" style={{ marginBottom: 18 }}>
        <h2>오늘의 센터</h2>
        <span className="sb-muted" style={{ fontSize: ".9rem" }}>
          {todayKo()}
        </span>
      </div>

      {/* 3열 보드: 모집 공지 + 최근 소식 + 센터 한눈에 */}
      <section className="sb-board" aria-label="오늘의 주요 소식">
        {lead ? (
          <Link className="sb-card sb-lead sb-lead-geometry" href={`/news/${lead.id}`}>
            <span className="sb-label" style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
              {RECRUIT_CATEGORIES.includes(lead.category) ? (
                <span className="sb-pop-badge">
                  <i aria-hidden="true" />
                  지금 모집 중
                </span>
              ) : (
                "[ 새 소식 ]"
              )}
              <span>{lead.category}</span>
            </span>
            <GeometryArt kind={lead.category === "입주모집" ? "residency" : "recruitment"} />
            <h3>{lead.title}</h3>
            <p>{excerpt(lead.content, 110)}</p>
            <span className="sb-meta">
              {lead.author} · {noticeDate(lead)}
            </span>
          </Link>
        ) : (
          <Link className="sb-card sb-lead sb-lead-geometry" href="/about">
            <span className="sb-label">센터 소개</span>
            <GeometryArt kind="recruitment" />
            <h3>{CENTER.tagline}</h3>
            <p>전문 경력을 보유하고 기술 창업을 준비하는 중장년의 창업을 지원합니다.</p>
          </Link>
        )}

        <section className="sb-card is-inverse sb-rank" aria-labelledby="home-recent">
          <span className="sb-label">소식 · 최근 5건</span>
          <h3 id="home-recent">센터 소식</h3>
          {recent.length > 0 ? (
            <ol>
              {recent.map((n, i) => (
                <li key={n.id}>
                  <Link href={`/news/${n.id}`}>
                    <span className="sb-n">{i + 1}</span>
                    <span className="sb-nm">{n.title}</span>
                    <span className="sb-sc">{n.category}</span>
                  </Link>
                </li>
              ))}
            </ol>
          ) : (
            <p className="sb-muted">아직 다른 소식이 없어요.</p>
          )}
          <Link className="sb-more" href="/news">
            소식 전체 보기
          </Link>
        </section>

        <section className="sb-card sb-rank" aria-labelledby="home-glance">
          <span className="sb-label">{CENTER.since}</span>
          <h3 id="home-glance">센터 한눈에</h3>
          <ol>
            {stats.map(([k, v, unit], i) => (
              <li key={k}>
                <div>
                  <span className="sb-n">{i + 1}</span>
                  <span className="sb-nm">{k}</span>
                  <span className="sb-sc">
                    <CountUp value={v} suffix={unit} />
                  </span>
                </div>
              </li>
            ))}
          </ol>
          <Link className="sb-more" href="/about">
            센터 소개 보기
          </Link>
        </section>
      </section>

      {/* 지원 프로그램 */}
      <section className="sb-sec" aria-labelledby="home-programs">
        <div className="sb-sechead">
          <h2 id="home-programs">지원 프로그램</h2>
          <Link className="sb-muted" href="/programs" style={{ fontSize: ".9rem", textDecoration: "underline", textUnderlineOffset: 4 }}>
            전체 보기
          </Link>
        </div>
        <p className="sb-sub">&ldquo;어디서부터 시작할지 모르는 상태&rdquo;에서 &ldquo;나만의 실행계획이 보이는 상태&rdquo;까지 단계별로 함께합니다.</p>
        {programs.length > 0 ? (
          <div className="sb-list">
            {programs.map((p, i) => (
              <Link key={p.id} className="sb-item" href={`/programs/${p.id}`}>
                <Cover seed={p.id} src={p.images[0]} alt="" animate />
                <div>
                  <div className="sb-kind">
                    <span className="is-hot">{String(i + 1).padStart(2, "0")} 단계</span>
                    {p.category && <span>{p.category}</span>}
                    {p.visibility !== "PUBLIC" && <span className="sb-lock">회원 전용</span>}
                  </div>
                  <h3>{p.title}</h3>
                  <p>{p.desc}</p>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <p className="sb-empty">
            <b>준비 중인 프로그램이에요</b>곧 새 과정을 안내해 드릴게요.
          </p>
        )}
      </section>

      {/* 함께 성장한 기업 */}
      <section className="sb-sec" aria-labelledby="home-companies">
        <div className="sb-sechead">
          <h2 id="home-companies">함께 성장한 기업</h2>
          <Link className="sb-muted" href="/companies" style={{ fontSize: ".9rem", textDecoration: "underline", textUnderlineOffset: 4 }}>
            전체 보기
          </Link>
        </div>
        <p className="sb-sub">이 공간에서 시작해 제품을 만들고, 고객을 만나고, 투자와 확장까지 이어간 기업들의 이야기입니다.</p>
        {companies.length > 0 ? (
          <div className="sb-grid3">
            {companies.slice(0, 3).map((c, i) => (
              <Link key={c.id} className={`sb-card ${CARD_TONES[i % 3]}`} href={`/companies/${c.id}`}>
                <span className="sb-label">
                  {isGraduated(c) ? "졸업기업" : "입주기업"} · {c.tag}
                </span>
                <Cover seed={c.id + 100} src={c.logo || c.images[0]} alt={`${c.name} 로고`} logo={Boolean(c.logo)} animate />
                <h3>{c.name}</h3>
                <p className="sb-muted" style={{ fontSize: ".92rem", lineHeight: 1.65 }}>
                  {excerpt(c.desc, 80)}
                </p>
              </Link>
            ))}
          </div>
        ) : (
          <p className="sb-empty">
            <b>기업 소개를 준비하고 있어요</b>
          </p>
        )}
      </section>

      {/* 문의 CTA (Plumbline 구독 카드 자리) */}
      <section className="sb-sec" aria-labelledby="home-contact">
        <div className="sb-card is-accent sb-cta">
          <div>
            <h2 id="home-contact">혼자 고민하지 말고 먼저 물어보세요</h2>
            <p className="sb-muted" style={{ marginTop: 10, fontSize: ".95rem" }}>
              전화 한 통, 상담 신청 한 번이 새로운 창업 여정의 시작이 될 수 있습니다. 프로그램 문의, 입주 상담, 협력 제안 모두 편하게 연락 주세요.
            </p>
          </div>
          <div className="sb-cta-actions">
            <a className="is-solid" href={`tel:${CENTER.phone.replace(/-/g, "")}`}>
              <span>전화 상담</span>
              <span>{CENTER.phone}</span>
            </a>
            <a className="is-line" href={`mailto:${CENTER.email}`}>
              <span>메일 문의</span>
              <span style={{ fontWeight: 500 }}>{CENTER.email}</span>
            </a>
            <Link className="is-line" href="/contact">
              <span>오시는 길 · 문의 안내</span>
              <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
    </>
  );
}

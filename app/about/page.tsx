// 센터 소개 — 기존 CenterInfoModal(센터 개요·추진 배경·기대효과·전략·목표)과 협력기관 섹션을 한 페이지로
import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { Art } from "@/app/components/site/Art";
import { GeometryArt } from "@/app/components/site/GeometryArt";
import { RegionalStartupProject } from "@/app/components/site/RegionalStartupProject";
import { StrategyCard } from "@/app/components/site/StrategyCard";
import { yearsSince } from "@/app/components/site/format";
import { CENTER } from "@/app/components/shell/nav-items";
import { listPartners } from "@/lib/site-data";
import { RESIDENCY_NOTICES_HREF } from "@/lib/support-programs";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "센터소개 | 성북구 중장년 기술창업센터" };

const BACKGROUND = [
  "베이비부머 세대의 조기퇴직으로 인한 경제환경 변화 대응",
  "경험을 바탕으로 한 준비된 창업자 육성 필요",
  "기업가정신 고취 및 창업 실패의 두려움 해소 필요",
];
const EFFECTS = [
  "베이비부머 세대 퇴직 및 고령화 대책",
  "시니어의 사회경험을 바탕으로 지역사회 발전 기여",
  "시니어 창업 생태계 조성",
];
const STRATEGIES = [
  {
    title: "창업자 발굴·상담",
    desc: "지역 유관기관과 함께 중장년 예비창업자를 발굴합니다. 창업 상담에서 경력과 기술을 바탕으로 아이디어를 구체화하도록 돕습니다.",
    kind: "recruitment",
    href: "/contact",
    action: "창업 상담 문의",
  },
  {
    title: "입주기업 모집·보육",
    desc: "모집 공고와 심사를 거쳐 선정된 기업에 사무 공간과 회의실을 제공합니다. 입주 후에는 상담과 간담회를 통해 기업에 필요한 지원을 살핍니다.",
    kind: "residency",
    href: RESIDENCY_NOTICES_HREF,
    action: "입주 모집 공고 보기",
  },
  {
    title: "교육·멘토링·사업화",
    desc: "생성형 AI로 사업계획을 구체화하고, 바이브 코딩으로 시제품을 만드는 과정을 지원합니다. 기업의 필요에 따라 전문가 멘토링과 사업화 지원을 연계합니다.",
    kind: "ai",
    href: "/programs",
    action: "지원 프로그램 보기",
  },
  {
    title: "졸업기업 후속 지원",
    desc: "졸업 후에도 기업 간 교류를 지원합니다. 유관기관의 보육공간과 정부 지원사업을 안내하고, 투자자와 만날 기회를 마련합니다.",
    kind: "network",
    href: "/companies?type=graduated",
    action: "졸업기업 보기",
  },
] as const;
const GOALS = ["시니어 성공창업을 위한 프로그램 구축", "창업활성화 및 일자리 창출", "시니어 창업 표준모델 수립"];

function partnerHref(link: string) {
  return /^https?:\/\//i.test(link) ? link : `https://${link}`;
}

export default async function AboutPage() {
  const partners = await listPartners();
  const years = yearsSince("2014-06-01");

  return (
    <div className="sb-page">
      <header className="sb-pagehead">
        <p className="sb-date">{CENTER.since}</p>
        <h1>센터소개</h1>
        <p className="sb-lede">
          {CENTER.name}는 중장년이 쌓아 온 기술과 경험을 사업으로 발전시킬 수 있도록 돕습니다. 창업 상담과 입주 공간부터 교육, 전문가 멘토링, 사업화, 기업 교류와 투자 연계까지 지원합니다.
        </p>
      </header>

      {/* 센터 개요 3열 보드 */}
      <section className="sb-board" aria-label="센터 개요">
        <div className="sb-card is-accent sb-lead">
          <span className="sb-label">운영 기간</span>
          <div className="sb-art">
            <Art seed={2014} kind="rings" animate />
          </div>
          <h3>{years}년째, 중장년 창업의 곁에서</h3>
          <p>2014년 6월 1일 개소 이후 중장년 창업자의 시작과 성장을 함께하고 있습니다.</p>
        </div>
        <div className="sb-card is-inverse">
          <span className="sb-label">지원 대상</span>
          <h3>중장년</h3>
          <p className="sb-muted">전문 경력을 보유한 창업자</p>
          <div className="sb-art" style={{ marginTop: "auto" }}>
            <Art seed={40} kind="arch" animate />
          </div>
        </div>
        <div className="sb-card">
          <span className="sb-label">지원 유형</span>
          <h3>통합 지원</h3>
          <p className="sb-muted">입주 사무 공간 · 교육 · 상담 · 사업화</p>
          <div className="sb-art" style={{ marginTop: "auto" }}>
            <Art seed={7} kind="bars" animate />
          </div>
        </div>
      </section>

      {/* 하이퍼스페이스 축소판: 2014 → 지금 (NoraVale, 1화면) */}
      <section className="sb-warp sb-glow" aria-label="운영 연혁">
        <span className="sb-warp-rays" aria-hidden="true" />
        <div style={{ padding: "48px 16px" }}>
          <p className="sb-date">개소부터 지금까지</p>
          <p className="sb-warp-num">
            2014 <span className="is-pop">→</span> {new Date().getFullYear()}
          </p>
          <p>
            {years}년 동안 중장년 창업자의 시작과 성장을 함께했습니다.
          </p>
        </div>
      </section>

      {/* 추진 배경 / 기대효과 */}
      <section className="sb-sec sb-grid2" aria-label="추진 배경과 기대효과">
        <div className="sb-card">
          <span className="sb-label">배경</span>
          <h3>추진 배경</h3>
          <ul className="sb-checks">
            {BACKGROUND.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </div>
        <div className="sb-card is-sand">
          <span className="sb-label">효과</span>
          <h3>기대효과</h3>
          <ul className="sb-checks">
            {EFFECTS.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </div>
      </section>

      {/* 주요 추진 전략 */}
      <section className="sb-sec" aria-labelledby="about-strategy">
        <div className="sb-sechead">
          <h2 id="about-strategy">주요 추진 전략</h2>
        </div>
        <p className="sb-sub">창업을 준비하는 단계부터 입주기업의 사업화와 졸업 후 성장까지, 필요한 지원을 연결합니다.</p>
        <ol className="sb-strategies" role="list">
          {STRATEGIES.map(({ title, desc, kind, href, action }) => (
            <li key={kind}>
              <StrategyCard>
                <GeometryArt kind={kind} />
                <div className="sb-strategy-copy">
                  <h3>{title}</h3>
                  <p className="sb-muted">{desc}</p>
                  <Link href={href}>{action} <span aria-hidden="true">→</span></Link>
                </div>
              </StrategyCard>
            </li>
          ))}
        </ol>
      </section>

      {/* 사업 목표 */}
      <section className="sb-sec" aria-labelledby="about-goal">
        <div className="sb-sechead">
          <h2 id="about-goal">사업 목표</h2>
        </div>
        <p className="sb-sub">프로그램 구축에서 시작해 시니어 창업 표준모델 수립까지 단계적으로 나아갑니다.</p>
        <ol className="sb-list" style={{ listStyle: "none", margin: 0, padding: 0 }}>
          {GOALS.map((g, i) => (
            <li key={g} className="sb-item no-art">
              <div>
                <div className="sb-kind">
                  <span className="is-hot">목표 {String(i + 1).padStart(2, "0")}</span>
                  {i < GOALS.length - 1 && <span>다음 단계로 →</span>}
                </div>
                <h3 style={{ textDecoration: "none" }}>{g}</h3>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <RegionalStartupProject />

      {/* 협력기관 */}
      <section className="sb-sec" id="partners" aria-labelledby="about-partners">
        <div className="sb-sechead">
          <h2 id="about-partners">협력기관</h2>
        </div>
        <p className="sb-sub">센터와 함께 지역 창업 생태계를 만드는 공공·민간 기관입니다.</p>
        {partners.length > 0 ? (
          <div className="sb-grid3">
            {partners.map((p) =>
              p.link ? (
                <a key={p.id} className="sb-card" href={partnerHref(p.link)} target="_blank" rel="noopener noreferrer">
                  <span className="sb-label">협력기관 ↗</span>
                  <h3 style={{ fontSize: "1.15rem" }}>{p.name}</h3>
                </a>
              ) : (
                <div key={p.id} className="sb-card">
                  <span className="sb-label">협력기관</span>
                  <h3 style={{ fontSize: "1.15rem" }}>{p.name}</h3>
                </div>
              )
            )}
          </div>
        ) : (
          <p className="sb-empty">
            <b>협력기관 정보를 준비하고 있어요</b>
          </p>
        )}
      </section>

      <section className="sb-sec">
        <div className="sb-card is-inverse sb-cta">
          <div>
            <h2>센터에 직접 와 보세요</h2>
            <p className="sb-muted" style={{ marginTop: 10 }}>
              {CENTER.address}
            </p>
          </div>
          <div className="sb-cta-actions">
            <Link className="is-line" href="/contact">
              <span>오시는 길 · 문의 안내</span>
              <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

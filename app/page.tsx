// 홈 — 창업 도시 첫 화면, 오늘의 센터 소식, 센터의 하루(활동 사진)
import Link from "next/link";
import { Cover } from "@/app/components/site/Art";
import { GeometryArt } from "@/app/components/site/GeometryArt";
import { todayKo, yearsSince } from "@/app/components/site/format";
import { CENTER } from "@/app/components/shell/nav-items";
import { CountUp } from "@/app/components/fx/CountUp";
import { HeroAlbum } from "@/app/components/site/HeroAlbum";
import { CityMap } from "@/app/components/site/CityMap";
import { RegionalStartupProject } from "@/app/components/site/RegionalStartupProject";
import { activityPeriodLabel, centerActivities } from "@/lib/center-activities";
import { SUPPORT_PROGRAMS } from "@/lib/support-programs";
import {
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

  const { current, history } = centerActivities(notices, programs);
  const lead = current[0];
  const recent = history.slice(0, 5);
  const graduated = companies.filter(isGraduated).length;
  const years = yearsSince("2014-06-01");

  const stats: [string, number, string][] = [
    ["운영", years, "년째"],
    ["입주기업", companies.length - graduated, "곳"],
    ["졸업기업", graduated, "곳"],
    ["지원 분야", SUPPORT_PROGRAMS.length, "개"],
    ["협력기관", partners.length, "곳"],
  ];

  return (
    <>
      {/* 첫 화면: 왼쪽 글(제목·소개·버튼), 오른쪽 창업 도시. 글의 왼쪽 선은 아래 섹션 제목과 같다. */}
      <section className="sb-hero is-ice sb-hero-city" aria-labelledby="home-title">
        <div className="sb-hero-inner sb-city-hero">
          <div className="sb-city-copy">
            <h1 id="home-title">
              다시, 도전하는 <span>중장년 기술창업</span>
            </h1>
            <p className="sb-lede">
              교육·멘토링·네트워크·투자 연계로 <span>중장년이 다시 도전하고 성장하도록 돕습니다.</span>
            </p>
            <div className="sb-hero-actions">
              <Link className="is-solid" href="/programs">
                지원 프로그램 보기 <span aria-hidden="true">→</span>
              </Link>
              <Link className="is-glass" href="/about">센터 소개</Link>
            </div>
          </div>
          <CityMap />
        </div>
      </section>

    <div className="sb-page is-after-hero">
      <div className="sb-sechead" style={{ marginBottom: 18 }}>
        <h2>오늘의 센터</h2>
        <span className="sb-muted" style={{ fontSize: ".9rem" }}>
          {todayKo()}
        </span>
      </div>

      {/* 3열 보드: 현재 일정, 지난 행사, 센터 한눈에 */}
      <section className="sb-board" aria-label="오늘의 주요 소식">
        {lead ? (
          <section className="sb-card sb-lead sb-lead-geometry" aria-labelledby="home-current">
            <span className="sb-label" id="home-current">센터 소식</span>
            <Link className="sb-lead-item" href={lead.href}>
              <span className="sb-meta"><span className="sb-pop-badge"><i aria-hidden="true" />{lead.status}</span> {lead.category}</span>
              <GeometryArt kind={lead.category === "입주 모집" ? "residency" : "recruitment"} />
              <h3>{lead.title}</h3>
              <p>{excerpt(lead.description, 110)}</p>
              {lead.period && <span className="sb-meta">{activityPeriodLabel(lead.period)}</span>}
            </Link>
            {current.length > 1 && (
              <Link className="sb-board-more" href="/news?view=current">현재 일정 {current.length}건 보기</Link>
            )}
          </section>
        ) : (
          <section className="sb-card sb-lead sb-lead-geometry" aria-labelledby="home-current">
            <span className="sb-label">센터 소식</span>
            <GeometryArt kind="recruitment" />
            <h3 id="home-current">열심히 프로그램을 기획 중입니다</h3>
            <p>새 교육과 행사가 확정되면 센터 소식에 안내할게요.</p>
          </section>
        )}

        <section className="sb-card is-inverse sb-rank" aria-labelledby="home-recent">
          <span className="sb-label">{recent.length ? `최근 ${recent.length}건` : "행사 기록"}</span>
          <h3 id="home-recent">지난 행사</h3>
          {recent.length > 0 ? (
            <ol>
              {recent.map((event, i) => (
                <li key={event.href}>
                  <Link href={event.href}>
                    <span className="sb-n">{i + 1}</span>
                    <span className="sb-nm line-clamp-2">{event.title}</span>
                    <time className="sb-sc" dateTime={event.date} title={event.period ? "행사 종료일" : "소식 게시일"}>
                      {event.date.replaceAll("-", ".")}
                    </time>
                  </Link>
                </li>
              ))}
            </ol>
          ) : (
            <p>등록된 지난 행사가 없어요.</p>
          )}
          <Link className="sb-more" href="/news?view=history">
            지난 행사 전체 보기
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

      {/* 센터의 하루: 실제 활동 사진 (예전 첫 화면 앨범) */}
      <section className="sb-sec sb-day-sec" aria-labelledby="home-day">
        <div className="sb-sechead">
          <h2 id="home-day">센터의 하루</h2>
        </div>
        <p className="sb-sub">교육, 멘토링, 입주 공간, 시제품 제작, 발표까지. 센터에서 실제로 일어나는 장면입니다.</p>
        <HeroAlbum />
      </section>

      {/* 지원 프로그램 */}
      <section className="sb-sec" aria-labelledby="home-programs">
        <div className="sb-sechead">
          <h2 id="home-programs">지원 프로그램</h2>
          <Link className="sb-muted" href="/programs" style={{ fontSize: ".9rem", textDecoration: "underline", textUnderlineOffset: 4 }}>
            전체 보기
          </Link>
        </div>
        <p className="sb-sub">입주 사무 공간부터 창업교육과 사업화까지, 지금 필요한 지원을 찾아보세요.</p>
        <div className="sb-support-overview">
          {SUPPORT_PROGRAMS.map(({ id, title, summary, art }, index) => (
            <Link key={id} className="sb-card" href={`/programs#${id}`}>
              {art === "residency" ? <GeometryArt kind={art} /> : <Cover seed={index} kind={art} animate />}
              <h3>{title}</h3>
              <p className="sb-muted">{summary}</p>
            </Link>
          ))}
        </div>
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

      <RegionalStartupProject />
    </div>
    </>
  );
}

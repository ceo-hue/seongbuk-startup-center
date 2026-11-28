import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Art } from "@/app/components/site/Art";
import { Prose } from "@/app/components/site/Prose";
import { ShareTools } from "@/app/components/site/ShareTools";
import { getCompany, isGraduated, listCompanies, toId, titleFor } from "@/lib/site-data";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const title = await titleFor("company", toId((await params).id));
  return { title: `${title ?? "입주·졸업기업"} | 성북구 중장년 기술창업센터` };
}

function siteHref(url: string) {
  return /^https?:\/\//i.test(url) ? url : `https://${url}`;
}

export default async function CompanyDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const id = toId((await params).id);
  const company = id ? await getCompany(id) : null;
  if (!company) notFound();

  const others = (await listCompanies()).filter((c) => c.id !== company.id).slice(0, 3);
  const kind = isGraduated(company) ? "졸업기업" : "입주기업";

  return (
    <div className="sb-page">
      <article className="sb-article">
        <div>
          <nav className="sb-crumbs" aria-label="경로">
            <Link href="/">홈</Link>
            <span aria-hidden="true">/</span>
            <Link href="/companies">입주·졸업기업</Link>
            <span aria-hidden="true">/</span>
            <span>{company.tag}</span>
          </nav>
          <h1>{company.name}</h1>
          <p className="sb-dek">{company.desc}</p>
          <div className="sb-byline">
            <span className="is-hot">{kind}</span>
            <span>{company.tag}</span>
            {company.year && <span>{company.year}</span>}
          </div>
          <ShareTools />

          {company.images.length > 0 ? (
            company.images.map((src, i) => (
              <figure className="sb-figure" key={src}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} alt={`${company.name} 사진 ${i + 1}`} />
              </figure>
            ))
          ) : (
            <figure className="sb-figure">
              <div className="sb-art" style={{ aspectRatio: "16 / 7" }}>
                <Art seed={company.id + 100} />
              </div>
            </figure>
          )}

          {company.detailedDesc && <Prose text={company.detailedDesc} />}

          {company.website && (
            <div className="sb-source">
              <span className="sb-mono">홈페이지</span>
              <div className="sb-file">
                <b>{company.website}</b>
                <a className="sb-btn" href={siteHref(company.website)} target="_blank" rel="noopener noreferrer">
                  바로가기 ↗
                </a>
              </div>
            </div>
          )}

          {others.length > 0 && (
            <section className="sb-related" aria-label="다른 기업">
              <span className="sb-mono sb-muted">다른 기업</span>
              <div className="sb-list" style={{ marginTop: 8 }}>
                {others.map((c) => (
                  <Link key={c.id} className="sb-item no-art" href={`/companies/${c.id}`}>
                    <div>
                      <div className="sb-kind">
                        <span>{isGraduated(c) ? "졸업기업" : "입주기업"}</span>
                        <span>{c.tag}</span>
                      </div>
                      <h3>{c.name}</h3>
                      <p>{c.desc}</p>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>

        <aside className="sb-side" aria-label="기업 정보">
          {company.logo && (
            <div className="sb-panel">
              <div className="sb-art is-logo">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={company.logo} alt={`${company.name} 로고`} />
              </div>
            </div>
          )}
          {company.achievements.length > 0 && (
            <div className="sb-panel">
              <h2>주요 성과</h2>
              <ul className="sb-checks">
                {company.achievements.map((a) => (
                  <li key={a}>{a}</li>
                ))}
              </ul>
            </div>
          )}
          <div className="sb-panel">
            <h2>분야</h2>
            <div className="sb-tags">
              <Link href={isGraduated(company) ? "/companies?type=graduated" : "/companies?type=resident"}>#{kind}</Link>
              <span>#{company.tag}</span>
            </div>
          </div>
        </aside>
      </article>
    </div>
  );
}

import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { Cover } from "@/app/components/site/Art";
import { excerpt, isGraduated, listCompanies } from "@/lib/site-data";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "입주·졸업기업 | 성북구 중장년 기술창업센터" };

const FILTERS = [
  { key: "all", label: "전체" },
  { key: "resident", label: "입주기업" },
  { key: "graduated", label: "졸업기업" },
];
const TONES = ["is-accent", "is-inverse", ""] as const;

export default async function CompaniesPage({ searchParams }: { searchParams: Promise<{ type?: string }> }) {
  const type = (await searchParams).type;
  const all = await listCompanies();
  const companies = all.filter((c) =>
    type === "graduated" ? isGraduated(c) : type === "resident" ? !isGraduated(c) : true
  );
  const active = FILTERS.some((f) => f.key === type) ? type : "all";

  return (
    <div className="sb-page">
      <header className="sb-pagehead">
        <p className="sb-date">함께 성장한 기업</p>
        <h1>입주·졸업기업</h1>
        <p className="sb-lede">
          이 공간에서 시작해 제품을 만들고, 고객을 만나고, 투자와 확장까지 이어간 기업들의 이야기는 앞으로 도전할 중장년 창업자에게 가장 든든한
          참고가 됩니다.
        </p>
      </header>

      <nav className="sb-filter" aria-label="기업 구분">
        {FILTERS.map((f) => (
          <Link key={f.key} href={f.key === "all" ? "/companies" : `/companies?type=${f.key}`} aria-current={active === f.key ? "page" : undefined}>
            {f.label}
          </Link>
        ))}
      </nav>

      {companies.length > 0 ? (
        <div className="sb-grid3">
          {companies.map((c, i) => (
            <Link key={c.id} className={`sb-card ${TONES[i % 3]}`} href={`/companies/${c.id}`}>
              <span className="sb-label">
                {isGraduated(c) ? "졸업기업" : "입주기업"} · {c.tag}
              </span>
              <Cover seed={c.id + 100} src={c.logo || c.images[0]} alt={`${c.name} 로고`} logo={Boolean(c.logo)} />
              <h3>{c.name}</h3>
              <p className="sb-muted" style={{ fontSize: ".92rem", lineHeight: 1.65 }}>
                {excerpt(c.desc, 90)}
              </p>
              {c.year && <span className="sb-meta">{c.year}</span>}
            </Link>
          ))}
        </div>
      ) : (
        <p className="sb-empty">
          <b>해당하는 기업이 아직 없어요</b>
        </p>
      )}
    </div>
  );
}

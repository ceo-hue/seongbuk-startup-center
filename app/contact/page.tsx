// 문의·오시는 길 — 1차는 전화·이메일 안내 (문의 폼은 2차, docs/rebuild/01-구성기획.md 7장 ⑥)
import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { Art } from "@/app/components/site/Art";
import { CENTER } from "@/app/components/shell/nav-items";

export const metadata: Metadata = { title: "문의 · 오시는 길 | 성북구 중장년 기술창업센터" };

export default function ContactPage() {
  const tel = `tel:${CENTER.phone.replace(/-/g, "")}`;
  return (
    <div className="sb-page">
      <header className="sb-pagehead">
        <p className="sb-date">상담 · 입주 · 협력 제안</p>
        <h1>문의 · 오시는 길</h1>
        <p className="sb-lede">
          전화 한 통, 상담 신청 한 번이 새로운 창업 여정의 시작이 될 수 있습니다. 프로그램 문의, 입주 관련 질문, 협력 제안 등 어떤 내용이든 편하게
          연락 주세요.
        </p>
      </header>

      <section className="sb-board" aria-label="연락처">
        <a className="sb-card is-accent sb-lead" href={tel}>
          <span className="sb-label">전화 상담</span>
          <div className="sb-art">
            <Art seed={7257} kind="rings" />
          </div>
          <h3>{CENTER.phone}</h3>
          <p>누르면 바로 전화를 걸 수 있어요.</p>
        </a>
        <a className="sb-card is-inverse" href={`mailto:${CENTER.email}`}>
          <span className="sb-label">메일 문의</span>
          <h3 style={{ overflowWrap: "anywhere" }}>{CENTER.email}</h3>
          <p className="sb-muted">문의 내용과 연락받을 전화번호를 함께 적어 보내 주세요.</p>
          <div className="sb-art" style={{ marginTop: "auto" }}>
            <Art seed={88} kind="dots" />
          </div>
        </a>
        <div className="sb-card">
          <span className="sb-label">주소</span>
          <h3>{CENTER.addressShort}</h3>
          <p className="sb-muted">{CENTER.room}</p>
          <a className="sb-btn is-primary" href={CENTER.mapUrl} target="_blank" rel="noopener noreferrer" style={{ marginTop: "auto" }}>
            네이버 지도에서 보기 ↗
          </a>
        </div>
      </section>

      <section className="sb-sec sb-grid2" aria-label="교통 안내">
        <div className="sb-card">
          <span className="sb-label">지하철</span>
          <h3>6호선</h3>
          <ul className="sb-checks">
            {CENTER.transit.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </div>
        <div className="sb-card is-sand">
          <span className="sb-label">버스</span>
          <h3>{CENTER.bus[0]}</h3>
          <ul className="sb-checks">
            {CENTER.bus.slice(1).map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </div>
      </section>

      <section className="sb-sec">
        <div className="sb-sechead">
          <h2>먼저 둘러보기</h2>
        </div>
        <p className="sb-sub">문의 전에 프로그램과 최근 소식을 확인해 보세요.</p>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Link className="sb-btn" href="/programs">
            지원 프로그램
          </Link>
          <Link className="sb-btn" href="/news">
            모집·공지 소식
          </Link>
          <Link className="sb-btn" href="/about">
            센터소개
          </Link>
        </div>
      </section>
    </div>
  );
}

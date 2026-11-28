// 로그인·회원가입 화면 틀: 왼쪽 안내 카드(청록) + 오른쪽 입력 카드
import React from "react";
import { Art } from "./Art";

export function AuthShell({
  kicker,
  title,
  lede,
  points,
  children,
}: {
  kicker: string;
  title: string;
  lede: string;
  points: string[];
  children: React.ReactNode;
}) {
  return (
    <div className="sb-page">
      <header className="sb-pagehead">
        <p className="sb-date">{kicker}</p>
        <h1>{title}</h1>
      </header>
      <div className="sb-grid2" style={{ alignItems: "start" }}>
        <div className="sb-card">{children}</div>
        <aside className="sb-card is-accent" aria-label="안내">
          <span className="sb-label">회원 안내</span>
          <div className="sb-art">
            <Art seed={50} kind="arch" />
          </div>
          <p style={{ fontSize: ".98rem", lineHeight: 1.7 }}>{lede}</p>
          <ul className="sb-checks" style={{ fontSize: ".92rem" }}>
            {points.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </aside>
      </div>
    </div>
  );
}

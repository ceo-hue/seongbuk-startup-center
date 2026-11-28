import React from "react";
import Link from "next/link";

export default function NotFound() {
  return (
    <div className="sb-page">
      <header className="sb-pagehead">
        <p className="sb-date">404</p>
        <h1>찾는 페이지가 없어요</h1>
        <p className="sb-lede">주소가 바뀌었거나 삭제된 페이지일 수 있어요. 아래에서 원하는 곳으로 이동해 주세요.</p>
      </header>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <Link className="sb-btn is-primary" href="/">
          홈으로
        </Link>
        <Link className="sb-btn" href="/programs">
          지원 프로그램
        </Link>
        <Link className="sb-btn" href="/news">
          소식
        </Link>
        <Link className="sb-btn" href="/contact">
          문의
        </Link>
      </div>
    </div>
  );
}

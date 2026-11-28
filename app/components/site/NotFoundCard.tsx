// 상세 화면에서 글이 없거나(삭제) 볼 권한이 없을 때 보여 주는 안내
import React from "react";
import Link from "next/link";

export function NotFoundCard({ locked, backHref, backLabel }: { locked: boolean; backHref: string; backLabel: string }) {
  return (
    <div className="sb-page">
      <div className="sb-empty" style={{ marginTop: 24 }}>
        <b>{locked ? "회원만 볼 수 있는 글이에요" : "찾는 글이 없어요"}</b>
        <p>{locked ? "입주·졸업기업 회원으로 로그인하면 볼 수 있어요." : "주소가 바뀌었거나 삭제된 글일 수 있어요."}</p>
        <div style={{ display: "flex", gap: 8, justifyContent: "center", marginTop: 16, flexWrap: "wrap" }}>
          {locked && (
            <Link className="sb-btn is-primary" href="/login">
              로그인
            </Link>
          )}
          <Link className="sb-btn" href={backHref}>
            {backLabel}
          </Link>
        </div>
      </div>
    </div>
  );
}

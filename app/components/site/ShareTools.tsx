"use client";

// 상세 화면 도구: 링크 복사, 인쇄하기 (Plumbline의 "마크다운으로 보기" 자리를 인쇄로 대체)
import React, { useState } from "react";

export function ShareTools() {
  const [copied, setCopied] = useState<"idle" | "done" | "fail">("idle");

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied("done");
    } catch {
      setCopied("fail");
    }
    setTimeout(() => setCopied("idle"), 1800);
  };

  return (
    <div className="sb-tools">
      <button type="button" className="sb-btn" onClick={copy} aria-live="polite">
        {copied === "done" ? "주소를 복사했어요" : copied === "fail" ? "복사하지 못했어요" : "링크 복사"}
      </button>
      <button type="button" className="sb-btn" onClick={() => window.print()}>
        인쇄하기
      </button>
    </div>
  );
}

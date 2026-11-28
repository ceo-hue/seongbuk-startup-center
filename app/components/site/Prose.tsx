// 관리자 화면에서 입력한 일반 텍스트 본문을 문단으로 나눠 보여 준다 (HTML은 해석하지 않음).
import React from "react";

export function Prose({ text }: { text: string }) {
  const paras = text
    .replace(/\r\n/g, "\n")
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);
  return (
    <div className="sb-body">
      {paras.map((p, i) => (
        <p key={i}>{p}</p>
      ))}
    </div>
  );
}

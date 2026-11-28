// 센터 로고 — 밝은 화면용(원본 색)과 어두운 화면용(남색→연남보라, 회색→밝은 회색) 두 장을
// 화면 테마에 맞춰 바꿔 보여 준다. variant="dark"는 항상 어두운 바탕(푸터 등)에 놓을 때.
/* eslint-disable @next/next/no-img-element */
import React from "react";

export function Logo({ variant = "auto", height }: { variant?: "auto" | "dark"; height?: number }) {
  const style = height ? { height } : undefined;
  if (variant === "dark") {
    return <img className="sb-logo-img" src="/brand/logo-dark.png" alt="성북구 중장년 기술창업센터" width={513} height={174} style={style} />;
  }
  // 테마에 따라 둘 중 하나만 보이므로 이름은 감싸는 링크의 aria-label이 맡고 그림은 장식으로 둔다
  return (
    <>
      <img className="sb-logo-img is-light" src="/brand/logo.png" alt="" width={513} height={174} style={style} />
      <img className="sb-logo-img is-dark" src="/brand/logo-dark.png" alt="" width={513} height={174} style={style} />
    </>
  );
}

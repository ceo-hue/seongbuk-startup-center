import type { ReactNode } from "react";

// 센터소개 "주요 추진 전략" 카드. 그림의 불 켜짐 효과는 geometry.css 의 :hover 로 처리한다.
export function StrategyCard({ children }: { children: ReactNode }) {
  return <article className="sb-card sb-strategy">{children}</article>;
}

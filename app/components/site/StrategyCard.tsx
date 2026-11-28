"use client";

import type { PointerEvent, ReactNode } from "react";

function replayGeometry({ currentTarget, pointerType }: PointerEvent<HTMLElement>) {
  if (pointerType !== "mouse") return;
  if (document.documentElement.dataset.motion === "reduced" || matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  currentTarget.dataset.geometryMotion = "idle";
  // 브라우저가 기존 애니메이션을 해제한 뒤 다시 시작하도록 한다.
  void currentTarget.offsetWidth;
  currentTarget.dataset.geometryMotion = "play";
}

function stopGeometry({ currentTarget, pointerType }: PointerEvent<HTMLElement>) {
  if (pointerType === "mouse" && currentTarget.dataset.geometryMotion === "play") {
    currentTarget.dataset.geometryMotion = "idle";
  }
}

export function StrategyCard({ children }: { children: ReactNode }) {
  return (
    <article className="sb-card sb-strategy" onPointerEnter={replayGeometry} onPointerLeave={stopGeometry}>
      {children}
    </article>
  );
}

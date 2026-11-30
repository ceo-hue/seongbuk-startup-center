"use client";

// 3D 장면 카드의 마우스 반응 — 마우스 위치를 그림에 알려 준다 (그리는 일은 geometry.css).
//   --mx, --my : 그림 안에서 마우스 위치 (0%~100%)  → 밝은 화면: 불빛이 마우스를 따라 번진다
//   --tx, --ty : 가운데에서 벗어난 정도 (-1~1)      → 그림이 마우스 쪽으로 살짝 기운다
// 마우스가 없는 기기와 "움직임 줄이기" 설정에서는 아무것도 하지 않는다(그림은 가운데 기준으로 동작).
import { useEffect } from "react";

const HOSTS = "a.sb-card, .sb-strategy, .sb-support-detail, a.sb-item, .sb-program-figure";

export function GeometryFx() {
  useEffect(() => {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let frame = 0;
    let last: PointerEvent | null = null;

    const update = () => {
      frame = 0;
      if (!last || document.documentElement.getAttribute("data-motion") === "reduced") return;
      const host = (last.target as Element | null)?.closest?.(HOSTS);
      const art = host?.querySelector<HTMLElement>(".sb-geometry");
      if (!art) return;
      const r = art.getBoundingClientRect();
      const x = Math.min(1, Math.max(0, (last.clientX - r.left) / r.width));
      const y = Math.min(1, Math.max(0, (last.clientY - r.top) / r.height));
      art.style.setProperty("--mx", `${(x * 100).toFixed(1)}%`);
      art.style.setProperty("--my", `${(y * 100).toFixed(1)}%`);
      art.style.setProperty("--tx", (x * 2 - 1).toFixed(3));
      art.style.setProperty("--ty", (y * 2 - 1).toFixed(3));
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      last = e;
      if (!frame) frame = requestAnimationFrame(update);
    };

    // 카드를 떠나면 기울기를 가운데로 되돌린다
    const onLeave = (e: PointerEvent) => {
      const host = (e.target as Element | null)?.closest?.(HOSTS);
      if (!host || host.contains(e.relatedTarget as Node | null)) return;
      const art = host.querySelector<HTMLElement>(".sb-geometry");
      art?.style.setProperty("--tx", "0");
      art?.style.setProperty("--ty", "0");
    };

    document.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerout", onLeave, { passive: true });
    return () => {
      document.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerout", onLeave);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  return null;
}

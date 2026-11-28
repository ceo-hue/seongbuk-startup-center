// 빛줄기 배경 위를 천천히 떠다니는 유리 도형 (NoraVale 유리 오브젝트의 CSS 버전).
// 주황 고리는 로고의 열쇠 고리 모양에서 가져왔다. 장식이라 화면 읽기에서 제외.
import React from "react";

type Orb = { kind: "ring" | "pill" | "ball"; top: string; left: string; w: number; h?: number; r0?: number; r1?: number; dx?: number; dy?: number; delay?: number };

const PRESETS: Record<"hero" | "card" | "footer", Orb[]> = {
  hero: [
    { kind: "ring", top: "14%", left: "72%", w: 220, r0: -8, r1: 10, dy: -22, delay: 0 },
    { kind: "pill", top: "58%", left: "62%", w: 260, h: 92, r0: -18, r1: -10, dx: 16, dy: -12, delay: -3 },
    { kind: "ball", top: "8%", left: "56%", w: 84, dy: 20, delay: -6 },
    { kind: "ball", top: "70%", left: "88%", w: 120, dx: -10, dy: -24, delay: -1.5 },
  ],
  card: [
    { kind: "ring", top: "-18%", left: "62%", w: 150, r0: 0, r1: 14, dy: 14 },
    { kind: "ball", top: "60%", left: "78%", w: 70, dy: -16, delay: -4 },
  ],
  // 푸터는 글자가 많아 가장자리에만, 반쯤 잘리게
  footer: [
    { kind: "ring", top: "-38%", left: "90%", w: 220, r0: 10, r1: -6, dy: 18 },
    { kind: "ball", top: "78%", left: "-3%", w: 110, dy: -14, delay: -5 },
  ],
};

export function GlassOrbs({ preset = "hero" }: { preset?: keyof typeof PRESETS }) {
  return (
    <div className="sb-orbs" aria-hidden="true">
      {PRESETS[preset].map((o, i) => (
        <span
          key={i}
          className={`sb-orb is-${o.kind}`}
          style={
            {
              top: o.top,
              left: o.left,
              width: o.w,
              height: o.h ?? o.w,
              "--r0": `${o.r0 ?? 0}deg`,
              "--r1": `${o.r1 ?? 6}deg`,
              "--dx": `${o.dx ?? 0}px`,
              "--dy": `${o.dy ?? -18}px`,
              animationDelay: `${o.delay ?? 0}s`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}

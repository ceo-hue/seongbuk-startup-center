// 표지 그림 — 파일 없이 SVG로 그리는 기하 도형 (Plumbline 초안 방식, 시드 고정).
// 같은 seed는 항상 같은 그림이 나온다. 색은 currentColor(카드에 따라 남색/흰색)에 로고 주황 한 점.
import React from "react";

export type ArtKind = "rings" | "arch" | "bars" | "dots" | "steps";
const KINDS: ArtKind[] = ["rings", "arch", "bars", "dots", "steps"];

function rand(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

function artMotion(className: string, delay: number, strength: number) {
  return {
    className,
    style: { "--art-delay": `${delay}ms`, "--art-strength": strength } as React.CSSProperties,
  };
}

export function artKindFor(seed: number): ArtKind {
  return KINDS[Math.abs(seed) % KINDS.length];
}

export function Art({ seed, kind, label, animate }: { seed: number; kind?: ArtKind; label?: string; animate?: boolean }) {
  const k = kind ?? artKindFor(seed);
  const r = rand(seed * 7919 + 13);
  const W = 320;
  const H = 200;
  let body: React.ReactNode;

  if (k === "rings") {
    const cx = 110 + r() * 100;
    const n = 6 + Math.floor(r() * 4);
    body = (
      <>
        {Array.from({ length: n }, (_, i) => {
          const opacity = 0.25 + (i % 3) * 0.2;
          return (
            <circle
              key={i}
              cx={cx}
              cy={H / 2}
              r={12 + i * 13}
              fill="none"
              stroke="currentColor"
              strokeOpacity={opacity}
              strokeWidth={1.4}
              {...(animate && artMotion("sb-art-ring", 24 + i * 47, opacity))}
            />
          );
        })}
        <circle className={animate ? "sb-art-ring-core" : undefined} cx={cx} cy={H / 2} r={8} style={{ fill: "var(--brand-orange)" }} />
      </>
    );
  } else if (k === "arch") {
    const n = 4 + Math.floor(r() * 3);
    body = (
      <>
        {Array.from({ length: n }, (_, i) => {
          const w = 190 - i * 28;
          const x = (W - w) / 2;
          const top = 30 + i * 18;
          const opacity = 0.18 + i * 0.16;
          return (
            <path
              key={i}
              d={`M${x} ${H} V${top + w / 2} a${w / 2} ${w / 2} 0 0 1 ${w} 0 V${H} Z`}
              fill="currentColor"
              fillOpacity={opacity}
              {...(animate && artMotion("sb-art-arch", (n - i - 1) * 70, opacity))}
            />
          );
        })}
      </>
    );
  } else if (k === "bars") {
    const n = 14 + Math.floor(r() * 8);
    const bw = W / n;
    body = (
      <>
        {Array.from({ length: n }, (_, i) => {
          const opacity = 0.12 + r() * 0.55;
          return (
            <rect
              key={i}
              x={i * bw + bw * 0.2}
              y={0}
              width={bw * 0.6}
              height={H}
              fill="currentColor"
              fillOpacity={opacity}
              {...(animate && artMotion("sb-art-bar", i * 26, opacity))}
            />
          );
        })}
      </>
    );
  } else if (k === "dots") {
    const cols = 12;
    const rows = 7;
    const hot = Math.floor(r() * cols * rows);
    body = (
      <>
        {Array.from({ length: cols * rows }, (_, i) => {
          const col = i % cols;
          const row = Math.floor(i / cols);
          const highlight = i === hot;
          const opacity = highlight ? 1 : 0.2 + r() * 0.5;
          const motion = animate ? artMotion("sb-art-dot", (col + row) * 23, opacity) : undefined;
          return (
            <circle
              key={i}
              cx={24 + col * 25}
              cy={25 + row * 25}
              r={highlight ? 7 : 2.6}
              fill={highlight ? undefined : "currentColor"}
              fillOpacity={highlight ? undefined : opacity}
              className={motion?.className}
              style={highlight ? { ...motion?.style, fill: "var(--brand-orange)" } : motion?.style}
            />
          );
        })}
      </>
    );
  } else {
    const n = 5 + Math.floor(r() * 3);
    const sw = W / n;
    body = (
      <>
        {Array.from({ length: n }, (_, i) => {
          const h = 30 + ((i + 1) / n) * 140;
          const highlight = i === n - 1;
          const opacity = highlight ? 1 : 0.2 + (i / n) * 0.7;
          const motion = animate ? artMotion("sb-art-step", i * 64, opacity) : undefined;
          return (
            <rect
              key={i}
              x={i * sw + 6}
              y={H - h}
              width={sw - 12}
              height={h}
              rx={6}
              fill={highlight ? undefined : "currentColor"}
              fillOpacity={highlight ? undefined : opacity}
              className={motion?.className}
              style={highlight ? { ...motion?.style, fill: "var(--brand-orange)" } : motion?.style}
            />
          );
        })}
      </>
    );
  }

  return (
    <svg className={animate ? "sb-art-motion" : undefined} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      {body}
    </svg>
  );
}

// 이미지가 있으면 이미지를, 없으면 도형을 보여 주는 표지 상자
export function Cover({ seed, src, alt, logo, kind, animate }: {
  seed: number;
  src?: string | null;
  alt?: string;
  logo?: boolean;
  kind?: ArtKind;
  animate?: boolean;
}) {
  return (
    <div className={`sb-art${src && logo ? " is-logo" : ""}${animate ? " sb-cover-motion" : ""}`}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={alt ?? ""} loading="lazy" />
      ) : (
        <Art seed={seed} kind={kind} animate={animate} />
      )}
    </div>
  );
}

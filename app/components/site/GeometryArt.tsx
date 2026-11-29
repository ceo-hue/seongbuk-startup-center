// 카드 그림 — 3D 장면 이미지 (낮 · 불 켜짐 · 밤). 원본 장면은 art3d/render.html, 다시 찍는 법은 art3d/README.md
type GeometryKind = "recruitment" | "residency" | "education" | "ai" | "network";

export function GeometryArt({ kind }: { kind: GeometryKind }) {
  const src = (mode: "day" | "lit" | "night") => `/art/${kind}-${mode}.webp`;
  return (
    <div className={`sb-geometry sb-geometry-${kind}`} aria-hidden="true">
      {/* eslint-disable @next/next/no-img-element -- 이미 크기를 맞춘 정적 이미지라 최적화 변환이 필요 없다 */}
      <img className="sb-scene-day" src={src("day")} alt="" width={900} height={650} loading="lazy" decoding="async" />
      <img className="sb-scene-lit" src={src("lit")} alt="" width={900} height={650} loading="lazy" decoding="async" />
      <img className="sb-scene-night" src={src("night")} alt="" width={900} height={650} loading="lazy" decoding="async" />
      {/* eslint-enable @next/next/no-img-element */}
    </div>
  );
}

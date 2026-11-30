// 카드 그림 — 3D 장면 이미지 (낮 · 불 켜짐 · 밤). 원본 장면은 art3d/render.html, 다시 찍는 법은 art3d/README.md
// 마우스 반응: 마우스가 가는 자리 둘레만 밝은 화면은 불 켜진 장면, 어두운 화면은 아침 장면으로 비친다 (geometry.css, fx/GeometryFx.tsx)
export type GeometryKind = "recruitment" | "residency" | "education" | "ai" | "network" | "commercialization" | "mentoring";

export function GeometryArt({ kind }: { kind: GeometryKind }) {
  const src = (mode: "day" | "lit" | "night") => `/art/${kind}-${mode}.webp`;
  return (
    <div className={`sb-geometry sb-geometry-${kind}`} aria-hidden="true">
      {/* 반응 효과용 층 (geometry.css): 하늘 → 장면 → 마우스를 따라오는 빛 */}
      <i className="sb-geo-sky" />
      {/* eslint-disable @next/next/no-img-element -- 이미 크기를 맞춘 정적 이미지라 최적화 변환이 필요 없다 */}
      <img className="sb-scene-day" src={src("day")} alt="" width={900} height={650} loading="lazy" decoding="async" />
      <img className="sb-scene-lit" src={src("lit")} alt="" width={900} height={650} loading="lazy" decoding="async" />
      <img className="sb-scene-night" src={src("night")} alt="" width={900} height={650} loading="lazy" decoding="async" />
      {/* eslint-enable @next/next/no-img-element */}
      <i className="sb-geo-glow" />
    </div>
  );
}

import type { CSSProperties } from "react";
import { ResidencyArt } from "./ResidencyArt";
import { EducationArt, GenerativeAIArt, NetworkArt } from "./StrategyArt";

type GeometryKind = "recruitment" | "residency" | "education" | "ai" | "network";

const RAY_LENGTHS = [17, 11, 19, 14, 22, 15, 18, 12, 22, 16, 19, 13];
const RAY_OPACITIES = [.76, .56, .69, .84, .65, .74];

function Recruitment() {
  return Array.from({ length: 24 }, (_, index) => {
    const warm = index === 4 || index === 16;
    const style = {
      "--geometry-delay": `${(index % 12) * 31}ms`,
      "--geometry-rest": warm ? .92 : RAY_OPACITIES[index % RAY_OPACITIES.length],
    } as CSSProperties;

    return (
      <g key={index} transform={`rotate(${index * 15} 56 56)`}>
        <line
          className={`sb-geometry-mark sb-geometry-ray${warm ? " sb-geometry-warm" : ""}`}
          x1={56}
          x2={56}
          y1={35}
          y2={35 - RAY_LENGTHS[index % RAY_LENGTHS.length]}
          strokeWidth={2.1}
          style={style}
        />
      </g>
    );
  });
}

const ICONS = {
  recruitment: Recruitment,
  residency: ResidencyArt,
  education: EducationArt,
  ai: GenerativeAIArt,
  network: NetworkArt,
};

export function GeometryArt({ kind }: { kind: GeometryKind }) {
  const Icon = ICONS[kind];
  const isModel = kind !== "recruitment";

  return (
    <div className={`sb-geometry sb-geometry-${kind}${isModel ? " sb-geometry-model" : ""}`} aria-hidden="true">
      <svg
        viewBox={isModel ? "0 0 176 128" : "0 0 112 112"}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        focusable="false"
      >
        <Icon />
      </svg>
    </div>
  );
}

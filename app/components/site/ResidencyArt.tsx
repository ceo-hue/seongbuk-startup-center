import type { CSSProperties } from "react";
import { face, line, ModelBox, ModelPlatform, project } from "./IsometricArt";

function frontOpening(left: number, right: number, bottom: number, top: number) {
  return face([left, 43, bottom], [left, 43, top], [right, 43, top], [right, 43, bottom]);
}

function sideOpening(near: number, far: number, bottom: number, top: number) {
  return face([69, near, bottom], [69, near, top], [69, far, top], [69, far, bottom]);
}

const upperFrontWindows = [[16, 28], [32, 44], [48, 63]];
const upperSideWindows = [[15, 24], [28, 37]];

export function ResidencyArt() {
  const approach = line([44, 57, 4], [56, 55, 4], [56, 43, 6]);
  const [handleX, handleY] = project([60, 43, 12]);
  const [lampX, lampY] = project([57, 43, 26]);

  return (
    <>
      <g className="sb-geometry-mark sb-residency-floor">
        <ModelPlatform />
        <polygon className="sb-residency-walkway" points={face([49, 43, 4], [65, 43, 4], [65, 58, 4], [49, 58, 4])} />
        <path d={line([49, 49, 4], [65, 49, 4])} opacity={.28} />
        <path d={line([49, 53, 4], [65, 53, 4])} opacity={.28} />
        <path d={approach} strokeDasharray="1.4 2.8" opacity={.48} />
      </g>

      <g className="sb-geometry-mark sb-residency-walls">
        <polygon className="sb-model-front" points={frontOpening(11, 69, 4, 49)} />
        <polygon className="sb-model-side" points={sideOpening(10, 43, 4, 49)} />
        <path d={line([11, 43, 28], [69, 43, 28], [69, 10, 28])} opacity={.65} />

        {upperFrontWindows.map(([left, right]) => (
          <g key={left}>
            <polygon className="sb-residency-window" points={frontOpening(left, right, 34, 44)} />
            <path d={line([(left + right) / 2, 43, 34], [(left + right) / 2, 43, 44])} opacity={.56} />
          </g>
        ))}
        {upperSideWindows.map(([near, far]) => (
          <polygon key={near} className="sb-residency-window" points={sideOpening(near, far, 34, 44)} />
        ))}
        <polygon className="sb-residency-window" points={frontOpening(16, 29, 11, 22)} />
        <polygon className="sb-residency-window sb-geometry-mark sb-residency-light" points={frontOpening(33, 46, 11, 22)} />
        <path d={line([39.5, 43, 11], [39.5, 43, 22])} opacity={.56} />
        <polygon className="sb-residency-window sb-geometry-mark sb-residency-light" points={sideOpening(15, 27, 11, 22)} />

        <polygon className="sb-residency-entry-frame" points={frontOpening(49, 65, 4, 25)} />
        <g className="sb-geometry-mark sb-residency-door">
          <polygon className="sb-residency-door-panel" points={frontOpening(51, 63, 4, 22)} />
          <circle className="sb-geometry-node" cx={handleX} cy={handleY} r={.8} />
        </g>
        <circle className="sb-residency-lamp sb-geometry-mark sb-residency-light" cx={lampX} cy={lampY} r={1.35} />
      </g>

      <g className="sb-geometry-mark sb-residency-roof">
        <ModelBox origin={[8, 7, 49]} size={[64, 39, 5]} />
        <polygon className="sb-residency-roof-inset" points={face([15, 13, 54], [65, 13, 54], [65, 40, 54], [15, 40, 54])} />
      </g>

      <circle
        className="sb-geometry-node sb-geometry-mark sb-story-traveler sb-residency-entry"
        r={2.45}
        style={{ "--geometry-route": `path("${approach}")` } as CSSProperties}
      />
    </>
  );
}

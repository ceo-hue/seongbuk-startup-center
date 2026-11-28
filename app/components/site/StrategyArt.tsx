import type { CSSProperties } from "react";
import { face, line, ModelBox, ModelPlatform, project } from "./IsometricArt";

function ClassroomDesk({ x }: { x: number }) {
  return (
    <g className="sb-education-desk">
      <ModelBox origin={[x + 1, 31, 4]} size={[2, 2, 10]} />
      <ModelBox origin={[x + 19, 31, 4]} size={[2, 2, 10]} />
      <ModelBox origin={[x + 1, 41, 4]} size={[2, 2, 10]} />
      <ModelBox origin={[x + 19, 41, 4]} size={[2, 2, 10]} />
      <ModelBox origin={[x, 30, 14]} size={[22, 14, 2]} />
      <polygon className="sb-model-paper" points={face([x + 5, 33, 16], [x + 14, 33, 16], [x + 14, 39, 16], [x + 5, 39, 16])} />
      <path d={line([x + 16, 34, 16], [x + 16, 38, 16])} />
      <ModelBox origin={[x + 8, 49, 4]} size={[8, 7, 5]} />
      <ModelBox origin={[x + 8, 54, 9]} size={[8, 2, 7]} />
    </g>
  );
}

export function EducationArt() {
  const notes = [
    line([20, 13, 45], [29, 13, 45]),
    line([20, 13, 40], [27, 13, 40]),
    line([20, 13, 35], [30, 13, 35]),
  ].join(" ");
  const steps = line([34, 13, 35], [40, 13, 35], [40, 13, 39], [47, 13, 39], [47, 13, 43], [54, 13, 43]);
  const check = line([56, 13, 43], [58, 13, 41], [62, 13, 47]);

  return (
    <>
      <ModelPlatform />
      <ModelBox origin={[18, 11, 4]} size={[3, 3, 24]} />
      <ModelBox origin={[59, 11, 4]} size={[3, 3, 24]} />
      <ModelBox origin={[13, 9, 27]} size={[54, 4, 27]} />
      <polygon className="sb-model-paper" points={face([16, 13, 30], [16, 13, 51], [64, 13, 51], [64, 13, 30])} />
      <path d={notes} opacity={.24} />
      <path d={steps} opacity={.32} />
      <path className="sb-geometry-mark sb-story-trace sb-education-notes" d={notes} pathLength={1} />
      <path className="sb-geometry-mark sb-story-trace sb-education-stairs" d={steps} pathLength={1} />
      <circle
        className="sb-geometry-node sb-geometry-mark sb-story-traveler sb-education-ascent"
        r={1.65}
        style={{ "--geometry-route": `path("${steps}")` } as CSSProperties}
      />
      <path className="sb-geometry-warm sb-geometry-mark sb-story-trace sb-education-arrival" d={check} pathLength={1} />
      <ClassroomDesk x={14} />
      <ClassroomDesk x={47} />
    </>
  );
}

function screen(x: number, z: number) {
  return [x, 19 - ((z - 7) * 6 / 51), z] as const;
}

export function GenerativeAIArt() {
  const prompt = [
    line(screen(20, 34), screen(24, 31), screen(20, 28)),
    line(screen(27, 28), screen(34, 28)),
  ].join(" ");
  const transfer = line(screen(34, 28), screen(44, 28), screen(48, 34));
  const preview = face(screen(47, 21), screen(47, 45), screen(68, 45), screen(68, 21));
  const previewLines = [
    line(screen(50, 40), screen(65, 40)),
    line(screen(51, 35), screen(63, 35)),
    line(screen(51, 30), screen(59, 30)),
  ].join(" ");
  const check = line(screen(59, 26), screen(61, 24), screen(65, 28));
  const [cameraX, cameraY] = project(screen(43, 56));

  return (
    <>
      <ModelPlatform />
      <ModelBox origin={[13, 19, 4]} size={[61, 34, 3]} />
      <polygon className="sb-model-side" points={face(screen(13, 7), screen(13, 58), screen(74, 58), screen(74, 7))} />
      <polygon className="sb-model-paper" points={face(screen(17, 12), screen(17, 53), screen(70, 53), screen(70, 12))} />
      <circle className="sb-model-glass" cx={cameraX} cy={cameraY} r={.85} />
      <path d={line(screen(41, 50), screen(41, 15))} opacity={.23} strokeDasharray="1.3 2" />
      <path d={prompt} opacity={.52} />
      <polygon className="sb-ai-preview" points={preview} />
      <path d={previewLines} opacity={.35} />
      <path className="sb-geometry-mark sb-story-trace sb-ai-prompt" d={prompt} pathLength={1} />
      <circle
        className="sb-geometry-node sb-geometry-mark sb-story-traveler sb-ai-transfer"
        r={1.75}
        style={{ "--geometry-route": `path("${transfer}")` } as CSSProperties}
      />
      <polygon className="sb-geometry-mark sb-story-trace sb-ai-window" points={preview} pathLength={1} />
      <path className="sb-geometry-mark sb-story-trace sb-ai-content" d={previewLines} pathLength={1} />
      <path className="sb-geometry-warm sb-geometry-mark sb-story-trace sb-ai-check" d={check} pathLength={1} />

      {[24, 29, 34].map((y) => (
        <g key={y} className="sb-ai-keys">
          {[20, 27, 34, 41, 48, 55, 62].map((x) => (
            <polygon key={x} points={face([x, y, 7], [x + 4.5, y, 7], [x + 4.5, y + 2.3, 7], [x, y + 2.3, 7])} />
          ))}
        </g>
      ))}
      <polygon className="sb-ai-preview" points={face([33, 42, 7], [55, 42, 7], [55, 50, 7], [33, 50, 7])} />
    </>
  );
}

function Participant({ x, y, back }: { x: number; y: number; back?: boolean }) {
  const [center, shoulder] = project([x, y, 15]);

  return (
    <g className="sb-network-participant">
      <ModelBox origin={[x - 4, y - 4, 4]} size={[8, 8, 5]} />
      <ModelBox origin={[x - 4, y + (back ? -5 : 3), 9]} size={[8, 2, 8]} />
      <path
        className="sb-model-glass"
        d={`M${center - 5.2} ${shoulder + 2}v-2a5.2 4.6 0 0 1 10.4 0v2Z`}
      />
      <circle className="sb-model-paper" cx={center} cy={shoulder - 8.2} r={3.45} />
    </g>
  );
}

export function NetworkArt() {
  const [hubX, hubY] = project([44, 29, 19]);
  const positions = [
    project([33, 17, 19]),
    project([55, 18, 19]),
    project([56, 38, 19]),
    project([34, 39, 19]),
  ];
  const perimeter = `M${positions.map((position) => position.join(",")).join("L")}Z`;

  return (
    <>
      <ModelPlatform />
      <Participant x={16} y={19} back />
      <Participant x={55} y={8} back />
      <ModelBox origin={[39, 25, 4]} size={[10, 8, 13]} />
      <ellipse className="sb-model-side" cx={hubX} cy={hubY + 3} rx={30} ry={13.3} />
      <ellipse className="sb-model-top" cx={hubX} cy={hubY} rx={30} ry={13.3} />

      {positions.map(([x, y], index) => {
        const spoke = `M${x},${y}L${hubX},${hubY}`;
        return (
          <g key={x}>
            <path d={spoke} opacity={.18} />
            <path
              className="sb-geometry-mark sb-story-trace sb-network-spoke"
              d={spoke}
              pathLength={1}
              style={{ "--geometry-delay": `${index * 78}ms` } as CSSProperties}
            />
            <circle
              className="sb-geometry-mark sb-network-node"
              cx={x}
              cy={y}
              r={1.65}
              fill="currentColor"
              stroke="none"
              style={{ "--geometry-delay": `${index * 92}ms` } as CSSProperties}
            />
          </g>
        );
      })}
      <path className="sb-geometry-mark sb-story-trace sb-network-perimeter" d={perimeter} pathLength={1} />
      <circle className="sb-geometry-node" cx={hubX} cy={hubY} r={1.9} />
      <ellipse className="sb-geometry-warm sb-geometry-mark sb-story-halo sb-network-hub" cx={hubX} cy={hubY} rx={7.5} ry={4.2} />
      <Participant x={22} y={49} />
      <Participant x={73} y={43} />
    </>
  );
}

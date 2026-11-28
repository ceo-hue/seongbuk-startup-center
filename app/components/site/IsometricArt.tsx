type Point = readonly [x: number, y: number, z: number];

export function project([x, y, z]: Point) {
  return [
    Math.round((77 + (x - y) * .92) * 100) / 100,
    Math.round((57 + (x + y) * .43 - z) * 100) / 100,
  ];
}

export function face(...vertices: Point[]) {
  return vertices.map((vertex) => project(vertex).join(",")).join(" ");
}

export function line(...vertices: Point[]) {
  return `M${vertices.map((vertex) => project(vertex).join(",")).join("L")}`;
}

export function ModelBox({ origin, size }: { origin: Point; size: Point }) {
  const [x, y, z] = origin;
  const [width, depth, height] = size;
  const right = x + width;
  const front = y + depth;
  const top = z + height;

  return (
    <g>
      <polygon className="sb-model-front" points={face([x, front, z], [x, front, top], [right, front, top], [right, front, z])} />
      <polygon className="sb-model-side" points={face([right, y, z], [right, y, top], [right, front, top], [right, front, z])} />
      <polygon className="sb-model-top" points={face([x, y, top], [right, y, top], [right, front, top], [x, front, top])} />
    </g>
  );
}

export function ModelPlatform() {
  return <ModelBox origin={[0, 0, 0]} size={[84, 58, 4]} />;
}

/**
 * The shared card silhouette every flair frame is drawn on: a 200×320 view box traced from the tier frame art
 * (public/assets/ranks/*_frame.png, 200×321): crown-notched top, straight sides, a soft point at the bottom.
 */
export const VIEW_W = 200;
export const VIEW_H = 320;
export const CARD_ASPECT = VIEW_H / VIEW_W;

type Pt = readonly [number, number];
type Seg = { kind: "L"; to: Pt } | { kind: "Q"; c: Pt; to: Pt } | { kind: "C"; c1: Pt; c2: Pt; to: Pt };

const START: Pt = [4, 48];
const SEGMENTS: Seg[] = [
  { kind: "C", c1: [14, 30], c2: [40, 12], to: [66, 4] },
  { kind: "L", to: [84, 10] },
  { kind: "Q", c: [93, 12], to: [100, 2] },
  { kind: "Q", c: [107, 12], to: [116, 10] },
  { kind: "L", to: [134, 4] },
  { kind: "C", c1: [160, 12], c2: [186, 30], to: [196, 48] },
  { kind: "L", to: [196, 262] },
  { kind: "C", c1: [196, 280], c2: [150, 292], to: [100, 312] },
  { kind: "C", c1: [50, 292], c2: [4, 280], to: [4, 262] },
  { kind: "L", to: START },
];

export const CARD_PATH =
  `M${START.join(" ")} ` +
  SEGMENTS.map((s) =>
    s.kind === "L" ? `L${s.to.join(" ")}` : s.kind === "Q" ? `Q${s.c.join(" ")} ${s.to.join(" ")}` : `C${s.c1.join(" ")} ${s.c2.join(" ")} ${s.to.join(" ")}`,
  ).join(" ") +
  " Z";

function at(from: Pt, s: Seg, t: number): Pt {
  const u = 1 - t;
  if (s.kind === "L") return [from[0] + (s.to[0] - from[0]) * t, from[1] + (s.to[1] - from[1]) * t];
  if (s.kind === "Q") {
    return [u * u * from[0] + 2 * u * t * s.c[0] + t * t * s.to[0], u * u * from[1] + 2 * u * t * s.c[1] + t * t * s.to[1]];
  }
  const a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t;
  return [a * from[0] + b * s.c1[0] + c * s.c2[0] + d * s.to[0], a * from[1] + b * s.c1[1] + c * s.c2[1] + d * s.to[1]];
}

/** Points along the outline, densely sampled (for pixel snapping and edge ornaments). */
export function outlinePoints(perSegment = 40): Pt[] {
  const pts: Pt[] = [];
  let from = START;
  for (const s of SEGMENTS) {
    const n = s.kind === "L" ? Math.max(2, Math.round(Math.hypot(s.to[0] - from[0], s.to[1] - from[1]) / 4)) : perSegment;
    for (let i = 0; i < n; i++) pts.push(at(from, s, i / n));
    from = s.to;
  }
  return pts;
}

/**
 * The outline snapped to a `cell` grid: the cells a pixel-art border occupies, in outline order, de-duplicated.
 * `inset` shrinks the outline towards the card centre first (for an inner ring).
 */
export function pixelOutline(cell: number, inset = 0): Pt[] {
  const seen = new Set<string>();
  const cells: Pt[] = [];
  const sx = (VIEW_W / 2 - inset) / (VIEW_W / 2);
  const sy = (VIEW_H / 2 - inset) / (VIEW_H / 2);
  for (const [ox, oy] of outlinePoints(80)) {
    const x = VIEW_W / 2 + (ox - VIEW_W / 2) * sx;
    const y = VIEW_H / 2 + (oy - VIEW_H / 2) * sy;
    const cx = Math.min(VIEW_W - cell, Math.floor(x / cell) * cell);
    const cy = Math.min(VIEW_H - cell, Math.floor(y / cell) * cell);
    const key = `${cx},${cy}`;
    if (!seen.has(key)) {
      seen.add(key);
      cells.push([cx, cy]);
    }
  }
  return cells;
}

/** The card shape as a CSS mask, for HTML layers that must stay inside the silhouette (shine sweeps, beams). */
export const CARD_MASK_URL = `url("data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${VIEW_W} ${VIEW_H}' preserveAspectRatio='none'><path d='${CARD_PATH}'/></svg>`,
)}")`;

export const cardMaskStyle = {
  WebkitMaskImage: CARD_MASK_URL,
  maskImage: CARD_MASK_URL,
  WebkitMaskSize: "100% 100%",
  maskSize: "100% 100%",
  WebkitMaskRepeat: "no-repeat",
  maskRepeat: "no-repeat",
} as const;

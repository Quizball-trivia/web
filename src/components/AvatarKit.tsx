/** Colour helpers for the code-coloured kit (AvatarFigure, KitItemArt). */
export function shade(hex: string, k: number) {
  const n = parseInt(hex.slice(1), 16);
  return `#${[n >> 16, (n >> 8) & 255, n & 255]
    .map((v) => Math.max(0, Math.min(255, Math.round(v * k))).toString(16).padStart(2, "0"))
    .join("")}`;
}

export function mix(hex: string, to: string, k: number) {
  const parse = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [a, b] = [parse(hex), parse(to)];
  return `#${a.map((v, i) => Math.round(v + (b[i] - v) * k).toString(16).padStart(2, "0")).join("")}`;
}

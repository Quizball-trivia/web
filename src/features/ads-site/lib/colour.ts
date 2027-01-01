/** Colour arithmetic for the board colour: hex in and out, hue/saturation/brightness for the picker, readable lettering. */

export type Hsv = { /** 0–360 */ h: number; /** 0–1 */ s: number; /** 0–1 */ v: number };

/** "1645ff", "#1645FF" or "#14f" as "#1645FF"; null when it is not a colour (yet). */
export function parseHex(text: string): string | null {
  const digits = text.trim().replace(/^#/, "");
  if (/^[0-9a-f]{6}$/i.test(digits)) return `#${digits.toUpperCase()}`;
  if (/^[0-9a-f]{3}$/i.test(digits)) return `#${[...digits].map((c) => c + c).join("").toUpperCase()}`;
  return null;
}

const channels = (hex: string) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255) as [number, number, number];
const toHex = (rgb: readonly number[]) => `#${rgb.map((c) => Math.round(Math.max(0, Math.min(1, c)) * 255).toString(16).padStart(2, "0")).join("").toUpperCase()}`;

export function hexToHsv(hex: string): Hsv {
  const [r, g, b] = channels(hex);
  const [max, min] = [Math.max(r, g, b), Math.min(r, g, b)];
  const d = max - min;
  const h = d === 0 ? 0 : max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: h * 60, s: max === 0 ? 0 : d / max, v: max };
}

export function hsvToHex({ h, s, v }: Hsv): string {
  const channel = (n: number) => { const k = (n + h / 60) % 6; return v - v * s * Math.max(0, Math.min(k, 4 - k, 1)); };
  return toHex([channel(5), channel(3), channel(1)]);
}

/** Contrast between two colours as WCAG measures it, 1 to 21. */
export function contrast(a: string, b: string): number {
  const light = (hex: string) => {
    const [r, g, bl] = channels(hex).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [hi, lo] = [light(a), light(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

export const LIGHT_INK = "#FFFFFF";
export const DARK_INK = "#0B1430";
/** Large, bold lettering reads from 3 to 1 up. */
export const READABLE = 3;
/** The lettering for a board: white where white reads well, dark otherwise. */
export const inkFor = (bg: string) => (contrast(LIGHT_INK, bg) >= READABLE ? LIGHT_INK : DARK_INK);

/** A starting point for whoever has no brand colour at hand. */
export const PALETTE: readonly { name: string; hex: string }[] = [
  { name: "White", hex: "#FFFFFF" }, { name: "Grey", hex: "#5B6675" }, { name: "Black", hex: "#101828" }, { name: "Navy", hex: "#12285A" },
  { name: "Blue", hex: "#1645FF" }, { name: "Sky", hex: "#0E8AD6" }, { name: "Teal", hex: "#0B7F86" }, { name: "Green", hex: "#0A7D4F" },
  { name: "Yellow", hex: "#FFE500" }, { name: "Orange", hex: "#FF6C0A" }, { name: "Red", hex: "#E4002B" }, { name: "Burgundy", hex: "#7A1230" },
  { name: "Purple", hex: "#7A2BF5" }, { name: "Pink", hex: "#E5378B" },
];

/** The colours a picture is mostly made of, the most used first: near shades count as one, see-through pixels not at all. */
export function mainColours(rgba: ArrayLike<number>, max = 5): string[] {
  const bins = new Map<number, { n: number; sum: [number, number, number] }>();
  let seen = 0;
  for (let i = 0; i + 3 < rgba.length; i += 4) {
    if (rgba[i + 3] < 200) continue;
    seen += 1;
    const [r, g, b] = [rgba[i], rgba[i + 1], rgba[i + 2]];
    const key = ((r >> 5) << 6) | ((g >> 5) << 3) | (b >> 5);
    const bin = bins.get(key) ?? { n: 0, sum: [0, 0, 0] };
    bin.n += 1;
    bin.sum[0] += r; bin.sum[1] += g; bin.sum[2] += b;
    bins.set(key, bin);
  }
  const picked: number[][] = [];
  for (const { n, sum } of [...bins.values()].sort((a, b) => b.n - a.n)) {
    if (picked.length >= max || n < seen * 0.02) break;
    const colour = sum.map((c) => c / n);
    if (picked.every((other) => Math.hypot(...other.map((c, i) => c - colour[i])) > 56)) picked.push(colour);
  }
  return picked.map((rgb) => toHex(rgb.map((c) => c / 255)));
}

import { SHIELD_LETTERS } from "@/lib/clubShieldLetters";

export type ShieldPattern = "plain" | "stripes" | "hoops" | "halves" | "sash" | "band";

export interface ShieldLook {
  first: string;
  second: string;
  pattern?: ShieldPattern;
  /** One to three Latin letters or digits. */
  letters?: string;
}

const OUTLINE = "M50 5 93 13V52C93 74 74 88 50 96 26 88 7 74 7 52V13Z";
const DARK = "#101820";

function markings(pattern: ShieldPattern, second: string): string {
  switch (pattern) {
    case "stripes":
      return `<path fill="${second}" d="M19 0h13v100H19zM43.5 0h13v100h-13zM68 0h13v100H68z"/>`;
    case "hoops":
      return `<path fill="${second}" d="M0 14h100v9H0zM0 72h100v8H0z"/>`;
    case "halves":
      return `<path fill="${second}" d="M50 0h50v100H50z"/>`;
    case "sash":
      return `<path fill="${second}" d="M0 0H24L100 76V100H76L0 24Z"/>`;
    case "band":
      return `<path fill="${second}" d="M0 0h100v24H0zM0 71h100v30H0z"/>`;
    default:
      return `<path fill="none" stroke="${second}" stroke-width="15" d="${OUTLINE}"/>`;
  }
}

function light(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((at) => {
    const part = parseInt(hex.slice(at, at + 2), 16) / 255;
    return part <= 0.03928 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** 1 (the same) to 21 (black on white). */
export function contrast(a: string, b: string): number {
  const [low, high] = [light(a), light(b)].sort((x, y) => x - y);
  return (high + 0.05) / (low + 0.05);
}

/** The club's second colour, or white or black when it is hard to read on the first (black on red or green too). */
export function letterColour(first: string, second: string): string {
  const dull = light(second) < 0.05 && light(first) < 0.25;
  if (contrast(first, second) >= 3 && !dull) return second;
  return contrast(first, "#FFFFFF") >= contrast(first, DARK) ? "#FFFFFF" : DARK;
}

function lettering(letters: string, first: string, second: string, plain: boolean): string {
  const shapes = [...letters].map((letter) => SHIELD_LETTERS[letter]).filter(Boolean);
  if (!shapes.length) return "";
  const width = shapes.reduce((sum, [w]) => sum + w, 0);
  const across = Math.min(0.46, (plain ? 68 : 80) / width);
  const up = Math.max(across, 0.4);
  let x = 50 - (width * across) / 2;
  const drawn = shapes.map(([w, outline]) => {
    const letter = `<path transform="translate(${x.toFixed(1)} ${(48 - up * 50).toFixed(1)}) scale(${across.toFixed(3)} ${up.toFixed(3)})" d="${outline}"/>`;
    x += w * across;
    return letter;
  });
  // On stripes and hoops the letters stand on a clear field of the first colour.
  const field = plain ? "" : `<path fill="${first}" d="M0 ${(48 - up * 50 - 6).toFixed(1)}h100v${(up * 100 + 12).toFixed(1)}H0z"/>`;
  return `${field}<g fill="${letterColour(first, second)}">${drawn.join("")}</g>`;
}

/** Our own drawing in a club's two colours with its letters, for clubs whose crest we have no right to show. An image address. */
export function clubShield({ first, second, pattern = "plain", letters = "" }: ShieldLook): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><clipPath id="s"><path d="${OUTLINE}"/></clipPath><g clip-path="url(#s)"><path fill="${first}" d="M0 0h100v100H0z"/>${markings(pattern, second)}${lettering(letters, first, second, pattern === "plain")}</g><path fill="none" stroke="#fff" stroke-width="9" stroke-linejoin="round" d="${OUTLINE}"/><path fill="none" stroke="${DARK}" stroke-width="4" stroke-linejoin="round" d="${OUTLINE}"/></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

const FILLERS = new Set(["FC", "CF", "SC", "AC", "AFC", "SK", "FK", "CA", "CD", "AS", "SV", "CLUB", "DE", "DEL", "DA", "DO", "LA", "EL", "AL", "THE"]);
const FOLDED: Record<string, string> = { ø: "o", ł: "l", ı: "i", đ: "d", ß: "ss", æ: "ae", œ: "oe" };

/** Letters for a club nobody has given any: the first letters of a long name, else the start of its first word. */
export function lettersFromName(name: string): string {
  const words = name
    .toLowerCase()
    .replace(/[øłıđßæœ]/g, (letter) => FOLDED[letter])
    .normalize("NFD")
    .replace(/[\p{M}.'’]/gu, "")
    .toUpperCase()
    .split(/[^A-Z0-9]+/)
    .filter(Boolean);
  const own = words.filter((word) => !FILLERS.has(word) && !/^\d+$/.test(word));
  const used = own.length ? own : words;
  return used.length > 2 ? used.slice(0, 3).map((word) => word[0]).join("") : (used[0] ?? "").slice(0, 3);
}

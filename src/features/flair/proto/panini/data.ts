/**
 * Panini sticker data for /dev/flair. Real moments are content and stay out of the public repo: they load at runtime
 * from the gitignored public/dev-data/flair-panini/panini.json (built from the private store). Without it the section
 * runs on the invented pages below.
 */

import { useEffect, useState } from "react";

export const PANINI_BASE = "/dev-data/flair-panini";
export const PANINI_URL = `${PANINI_BASE}/panini.json`;

export type StyleKey = "a" | "d";
export type Rarity = "base" | "shiny";
export type Finish = Rarity | "extra";
export type StickerFamily = "moment" | "stadium" | "qb";

export interface PaniniSticker {
  num: string;
  slot: number;
  title: string;
  fact: string;
  caption: string;
  family: StickerFamily;
  rarity: Rarity;
  /** The art style the album uses for this sticker, when art exists. */
  style?: StyleKey | null;
  /** Art file names per style, under art/ (600×800) and thumb/ (300×400). */
  art?: Partial<Record<StyleKey, string>> | null;
}

export interface PaniniPage {
  code: string;
  name: string;
  title: string;
  intro?: string | null;
  accent: string;
  stickers: PaniniSticker[];
}

export interface PaniniData {
  album: { name: string; total: number };
  crest: PaniniSticker;
  styles: { key: StyleKey; name: string; note: string }[];
  compare: PaniniSticker[];
  compareNote?: string;
  pages: PaniniPage[];
  demo: { home: string; owned: string[]; points: number; featured: string };
}

export type PaniniSource = "loading" | "local" | "fallback";

export function artUrl(s: PaniniSticker, size: "art" | "thumb", style?: StyleKey): string | null {
  const key = style ?? s.style ?? "a";
  const file = s.art?.[key] ?? s.art?.a ?? s.art?.d;
  return file ? `${PANINI_BASE}/${size}/${file}` : null;
}

function isPaniniData(v: unknown): v is PaniniData {
  const d = v as PaniniData | null;
  return !!d && Array.isArray(d.pages) && d.pages.length > 0 && !!d.crest && !!d.demo && Array.isArray(d.compare);
}

const NATIVE = process.env.NEXT_PUBLIC_NATIVE_APP === "1";
/** The website's build never has the local file, so it does not ask players' browsers to look for it. */
const NO_LOCAL_FILE = process.env.NODE_ENV === "production" && !NATIVE;

export function usePaniniData(): { source: PaniniSource; data: PaniniData } {
  const [state, setState] = useState<{ source: PaniniSource; data: PaniniData }>({ source: NO_LOCAL_FILE ? "fallback" : "loading", data: FALLBACK });
  useEffect(() => {
    if (NATIVE || NO_LOCAL_FILE) return;
    let live = true;
    fetch(PANINI_URL)
      .then((r) => (r.ok ? r.json() : null))
      .then(
        (json: unknown) => live && setState(isPaniniData(json) ? { source: "local", data: json } : { source: "fallback", data: FALLBACK }),
        () => live && setState({ source: "fallback", data: FALLBACK }),
      );
    return () => {
      live = false;
    };
  }, []);
  return state;
}

/* ───────────── Invented fallback (no real clubs, players, places or matches) ───────────── */

const REGIONS: [string, string, string][] = [
  ["AUR", "Aurora Coast", "#D7263D"],
  ["ALL", "Everywhere", "#2F80ED"],
  ["BRI", "Brisa Valley", "#E07A1F"],
  ["NUB", "Nube Highlands", "#0D5EAF"],
  ["MAR", "Mareva Isles", "#0E9F8E"],
  ["SOL", "Solano Plains", "#C9A227"],
  ["LUN", "Luneta Bay", "#6CACE4"],
  ["VER", "Verdance", "#1F8A4C"],
  ["ROC", "Rocamar", "#B3261E"],
  ["CIE", "Cierzo North", "#5B5FC7"],
  ["OLA", "Olaria", "#DDB200"],
  ["PIC", "Picoalto", "#1F4FB6"],
];

const MOMENTS: [string, string][] = [
  ["Founders' Day Derby", "Spring 2041 · Lantern Shield · 2–2"],
  ["The Fog Match", "Week 12, 2043 · Coastal League · 1–0"],
  ["Keeper Scores Twice", "Autumn 2044 · Valley Trophy · 3–3"],
  ["Lights Out, Game On", "Week 30, 2045 · Coastal League · 2–1"],
  ["The Lantern Shield Parade", "Summer 2046 · Lantern Shield final · 4–0"],
  ["Nine Corners, One Goal", "Week 7, 2047 · Coastal League · 1–1"],
  ["The Mud Bowl", "Winter 2048 · Valley Trophy · 0–0"],
  ["Back From Five Down", "Week 19, 2049 · Coastal League · 6–5"],
  ["The Longest Throw-in", "Spring 2050 · Lantern Shield · 2–0"],
];

function inventedSticker(code: string, name: string, i: number): PaniniSticker {
  const [title, fact] = MOMENTS[i];
  return {
    num: `${code} ${String(i + 1).padStart(2, "0")}`,
    slot: i + 1,
    title,
    fact,
    caption: `An invented ${name} moment for the prototype: real stickers load from the local dev data.`,
    family: "moment",
    rarity: i === 4 ? "shiny" : "base",
    style: null,
    art: null,
  };
}

export const FALLBACK: PaniniData = {
  album: { name: "Season 3 Album", total: REGIONS.length * 9 },
  crest: {
    num: "QB 00",
    slot: 0,
    title: "Season 3 Crest",
    fact: "Quizball · Season 3 · cover sticker",
    caption: "Sticker 00, outside the count. Everyone gets it on first open.",
    family: "qb",
    rarity: "shiny",
    art: null,
  },
  styles: [
    { key: "a", name: "Cinematic photoreal", note: "Documentary-poster realism, dramatic light" },
    { key: "d", name: "Painterly", note: "Hand-painted editorial, visible brushwork" },
  ],
  compare: [0, 2, 3].map((r, i) => inventedSticker(REGIONS[r][0], REGIONS[r][1], i === 0 ? 4 : i)),
  pages: REGIONS.map(([code, name, accent]) => ({
    code,
    name,
    accent,
    title: `${name}: Moments to Remember`,
    intro: null,
    stickers: MOMENTS.map((_, i) => inventedSticker(code, name, i)),
  })),
  demo: { home: "AUR", owned: ["AUR 04", "AUR 05", "AUR 08", "BRI 05", "ALL 02", "ALL 07", "MAR 03", "LUN 02", "OLA 06"], points: 3, featured: "AUR 05" },
};

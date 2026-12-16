/**
 * The shared locker items as each game reads them: one identity per item (its name, colours, motif, beat), expressed
 * differently by every game. The ids are the store's (play-redesign/helplines/locker.ts); this file only adds the
 * "signature" a game needs to draw an item its own way without a stadium.
 */

import type { LucideIcon } from "lucide-react";
import { ArrowUp, Baby, Bot, Ear, Flag, Flower2, Hand, Heart, Music, Phone, Plane, RotateCw, Sparkles, Target, Zap } from "lucide-react";

import { BALL_ITEMS, CELEBRATION_ITEMS, TIFO_ITEMS, type CosmeticItem } from "@/features/play-redesign/helplines/locker";
import { findScene, recolorScene, type CrowdScene } from "@/features/stadium/crowd/scenes";
import type { MosaicSprite } from "@/features/stadium/crowd/sprites";
import { ballImage, type BallStyle } from "@/features/zone-match/zoneMatch.ballSkin";
import { CELEBRATION_LIST, CLASSIC_CELEBRATION, type Celebration } from "@/features/zone-match/zoneMatch.celebrations";
import { findTifo, MATCHDAY_MIX } from "@/features/zone-match/zoneMatch.tifos";
import { roadTifoScene } from "@/features/season-road/art/roadTifoScenes";

export const CELEBRATIONS: CosmeticItem[] = CELEBRATION_ITEMS;
export const BALLS: CosmeticItem[] = BALL_ITEMS;
/** Matchday Mix is a random pick per match: the prototype shows a real tifo instead. */
export const ENTRANCES: CosmeticItem[] = TIFO_ITEMS.filter((t) => t.id !== MATCHDAY_MIX);

export const celebrationOf = (id: string): Celebration => CELEBRATION_LIST.find((c) => c.id === id) ?? CLASSIC_CELEBRATION;
export const itemName = (list: CosmeticItem[], id: string) => list.find((i) => i.id === id)?.name ?? id;
export const ballSrc = (id: string) => ballImage(id as BallStyle);

/* ── celebration: the move's beat ───────────────────────────────────────────────────────────────────────────── */

/**
 * A celebration outside a figure: the move's rhythm applied to the game's own object (a gavel, a row of cards).
 * `beat(u)` for u in 0–1 gives the object's offset (px at 100 % size), turn (deg) and scale.
 */
export interface Beat {
  y: number;
  x: number;
  rot: number;
  scale: number;
}

export interface CelebrationSignature {
  icon: LucideIcon;
  accent: string;
  /** What the move does, in two words (store copy, the same in every game). */
  verb: string;
  beat: (u: number) => Beat;
}

const still: Beat = { x: 0, y: 0, rot: 0, scale: 1 };
const clamp01 = (u: number) => Math.min(1, Math.max(0, u));
const hop = (u: number, n: number) => Math.abs(Math.sin(Math.PI * n * clamp01(u)));
const fade = (u: number) => Math.min(1, clamp01(u) * 5, clamp01(1 - u) * 5);

export const CELEBRATION_SIGNATURE: Record<string, CelebrationSignature> = {
  classic: { icon: ArrowUp, accent: "#FFE500", verb: "three hops", beat: (u) => ({ ...still, y: -14 * hop(u, 3) * fade(u) }) },
  heart: { icon: Heart, accent: "#FF5C8A", verb: "heart pulse", beat: (u) => ({ ...still, scale: 1 + 0.16 * hop(u, 2) * fade(u) }) },
  aeroplane: { icon: Plane, accent: "#5CC8FF", verb: "banked glide", beat: (u) => ({ ...still, x: 18 * Math.sin(Math.PI * 2 * u) * fade(u), rot: -14 * Math.cos(Math.PI * 2 * u) * fade(u) }) },
  shaka: { icon: Hand, accent: "#2FD27A", verb: "loose shake", beat: (u) => ({ ...still, rot: 9 * Math.sin(Math.PI * 10 * u) * fade(u) }) },
  samba: { icon: Music, accent: "#FFC93C", verb: "side sway", beat: (u) => ({ ...still, x: 10 * Math.sin(Math.PI * 4 * u) * fade(u), rot: 6 * Math.sin(Math.PI * 4 * u) * fade(u) }) },
  dab: { icon: Zap, accent: "#C084FC", verb: "two snaps", beat: (u) => ({ ...still, rot: -24 * Math.max(bell(u, 0.1, 0.4), bell(u, 0.5, 0.8)) }) },
  zen: { icon: Flower2, accent: "#9EE6C9", verb: "slow settle", beat: (u) => ({ ...still, y: 8 * Math.sin((Math.PI / 2) * clamp01(u * 1.6)) * fade(u), scale: 1 - 0.06 * fade(u) }) },
  sky: { icon: Sparkles, accent: "#8FB8FF", verb: "rise and point", beat: (u) => ({ ...still, y: -20 * Math.sin((Math.PI / 2) * clamp01(u * 1.4)) * fade(u) }) },
  siu: { icon: RotateCw, accent: "#FFFFFF", verb: "leap, spin, land", beat: (u) => ({ ...still, y: -22 * bell(u, 0.05, 0.55), rot: 360 * smooth(clamp01((u - 0.08) / 0.45)), scale: 1 + 0.18 * bell(u, 0.55, 0.75) }) },
  phone: { icon: Phone, accent: "#7CE0C3", verb: "call me", beat: (u) => ({ ...still, rot: 8 * Math.sin(Math.PI * 8 * u) * fade(u) }) },
  robot: { icon: Bot, accent: "#B8C4D6", verb: "stiff snaps", beat: (u) => ({ ...still, x: 8 * Math.sign(Math.sin(Math.PI * 6 * u)) * fade(u) }) },
  cradle: { icon: Baby, accent: "#FFB3C7", verb: "rock the baby", beat: (u) => ({ ...still, rot: 14 * Math.sin(Math.PI * 4 * u) * fade(u) }) },
  ear: { icon: Ear, accent: "#FFD27A", verb: "louder!", beat: (u) => ({ ...still, scale: 1 + 0.12 * hop(u, 3) * fade(u) }) },
  archer: { icon: Target, accent: "#FF8A5C", verb: "draw and loose", beat: (u) => ({ ...still, x: -10 * bell(u, 0.1, 0.55) + 22 * bell(u, 0.55, 0.8) }) },
  cornerflag: { icon: Flag, accent: "#FFD400", verb: "flag waved", beat: (u) => ({ ...still, rot: 18 * Math.sin(Math.PI * 6 * u) * fade(u), y: -8 * fade(u) }) },
};

function bell(u: number, a: number, b: number) {
  return Math.sin(Math.PI * clamp01((u - a) / (b - a))) ** 2;
}
function smooth(u: number) {
  return u * u * (3 - 2 * u);
}

export const celebrationSignature = (id: string) => CELEBRATION_SIGNATURE[id] ?? CELEBRATION_SIGNATURE.classic;

/* ── entrance (tifo): colours, motif, crops ─────────────────────────────────────────────────────────────────── */

/**
 * How a tifo folds down when there is no stand: its motif decides the silks pattern (Horserace), the pennant (Tic Tac
 * Toe), the paddle face (Auction), the fan boards (Darts) and the card stunt (Tenable).
 */
export type TifoMotif = "flags" | "paper" | "scarf" | "clap" | "hoops" | "stripes" | "torches" | "picture";

const MOTIF: Record<string, TifoMotif> = {
  "flag-wave": "flags",
  "paper-rain": "paper",
  "scarf-twirl": "scarf",
  "big-clap": "clap",
  hoops: "hoops",
  "scarf-wall": "stripes",
  "torch-wave": "torches",
};

export interface TifoSignature {
  id: string;
  name: string;
  motif: TifoMotif;
  /** [background, main, second, accent…]: the scene's own palette (a team tifo in the owner's colours). */
  palette: string[];
  /** The mosaic picture, when the tifo is one (sampled from the crowd scene's sprite). */
  sprite: MosaicSprite | null;
}

export function tifoSignature(id: string, team: [string, string]): TifoSignature {
  const def = findTifo(id);
  const name = def?.name ?? id;
  // Season Road tifos are earned, not in the shop's list: their own card mosaics.
  const base = roadTifoScene(id) ?? (def?.scene ? findScene(def.scene) : findScene("copenhagen-lion"));
  const scene: CrowdScene = def?.team ? recolorScene(base, team, team.join("")) : base;
  const raw = scene.sprite;
  const sprite = typeof raw === "function" ? raw(scene.text ?? "") : (raw ?? null);
  const motif = MOTIF[id] ?? (sprite ? "picture" : "flags");
  // Team scenes are recoloured to [main, second]; others keep their art palette.
  const palette = def?.team ? ["#0B1630", team[0], team[1]] : scene.palette.length === 1 ? ["#0B1630", scene.palette[0], "#FF9B3D"] : scene.palette;
  return { id, name, motif, palette, sprite: motif === "picture" ? sprite : null };
}

/** The two colours that say "this is that tifo" on a small object (a pennant, a rail, a paddle rim). */
export function tifoColors(sig: TifoSignature): [string, string] {
  const [bg, a, b] = sig.palette;
  if (sig.motif === "picture") return [a ?? "#FFE500", b ?? bg ?? "#FFFFFF"];
  return [a ?? "#1645FF", b ?? "#FFFFFF"];
}

/**
 * The picture's final tableau as a grid of palette indices: the stand's wall (cols × rows) sampled at `t` seconds,
 * cropped to the middle `crop` columns. A centred sprite sits in the middle of the wall, as on the real stand.
 */
export function sampleMosaic(sprite: MosaicSprite, crop = 44, t = 6, wallCols = 64, wallRows = 13): number[][] {
  const cols = sprite.full ? wallCols : sprite.cols;
  const rows = sprite.full ? wallRows : sprite.rows;
  const offC = Math.floor((wallCols - cols) / 2);
  const offR = Math.floor((wallRows - rows) / 2);
  const c0 = Math.floor((wallCols - crop) / 2);
  const out: number[][] = [];
  for (let r = 0; r < wallRows; r++) {
    const line: number[] = [];
    for (let c = c0; c < c0 + crop; c++) {
      const sc = c - offC;
      const sr = r - offR;
      line.push(sc >= 0 && sc < cols && sr >= 0 && sr < rows ? sprite.cell(sc, sr, t, cols, rows) : 0);
    }
    out.push(line);
  }
  return out;
}

/** A two-colour stand of the motif when the tifo is not a picture (stripes of the team colours, a flag field…). */
export function motifGrid(sig: TifoSignature, cols: number, rows: number): number[][] {
  const out: number[][] = [];
  for (let r = 0; r < rows; r++) {
    const line: number[] = [];
    for (let c = 0; c < cols; c++) {
      let v: number;
      switch (sig.motif) {
        case "hoops":
          v = Math.floor(r / 2) % 2 === 0 ? 1 : 2;
          break;
        case "stripes":
          v = Math.floor(c / 3) % 2 === 0 ? 1 : 2;
          break;
        case "scarf":
          v = (Math.floor((c + r) / 3) % 2 === 0 ? 1 : 2);
          break;
        case "clap":
          v = Math.abs(((c % 8) - 3.5)) + r / 2 < 4 ? 1 : 2;
          break;
        case "torches":
          v = (c * 7 + r * 3) % 11 === 0 ? 1 : 0;
          break;
        case "paper":
          // Streamers on the main colour: short diagonal flecks of the second.
          v = (c * 3 + r * 5) % 11 === 0 || (c * 3 + r * 5) % 11 === 1 ? 2 : (c * 7 + r * 2) % 13 === 0 ? 2 : 1;
          break;
        default:
          v = c < cols / 2 === r < rows / 2 ? 1 : 2;
      }
      line.push(v);
    }
    out.push(line);
  }
  return out;
}

export function tifoGrid(sig: TifoSignature, cols = 44, rows = 13): number[][] {
  return sig.sprite ? sampleMosaic(sig.sprite, cols, 6, Math.max(64, cols + 8), rows) : motifGrid(sig, cols, rows);
}

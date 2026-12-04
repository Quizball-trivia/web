import { mosaic, type Mechanic } from "@/features/stadium/crowd/mechanics";
import { textToGrid } from "@/features/stadium/crowd/pixel-font";
import type { CrowdScene } from "@/features/stadium/crowd/scenes";
import type { MosaicSprite } from "@/features/stadium/crowd/sprites";

/*
 * The Road's two tifos: card mosaics on the far stand, played by the same crowd engine as the store's tifos (the
 * card-by-card reveal, then the picture's own story). Drawn the way TifoPreview draws a store tifo.
 */

const clamp01 = (n: number) => Math.max(0, Math.min(1, n));
const progress = (t: number, start: number, length: number) => clamp01((t - start) / length);
const wall = (cell: MosaicSprite["cell"]): MosaicSprite => ({ cols: 0, rows: 0, full: true, animated: true, cell });
const story: Mechanic = { ...mosaic, stillAt: 5, duration: 6.5, loops: false };

/** Distance to a five-point star (negative inside), centred, point up. */
function star5(x: number, y: number, r: number): number {
  const k1x = 0.809016994375;
  const k1y = -0.587785252292;
  let px = Math.abs(x);
  let py = -y;
  let d = 2 * Math.max(k1x * px + k1y * py, 0);
  px -= d * k1x;
  py -= d * k1y;
  d = 2 * Math.max(-k1x * px + k1y * py, 0);
  px -= d * -k1x;
  py -= d * k1y;
  px = Math.abs(px);
  py -= r;
  const rf = 0.45;
  const bax = rf * -k1y - 0;
  const bay = rf * k1x - 1;
  const h = Math.max(0, Math.min(r, (px * bax + py * bay) / (bax * bax + bay * bay)));
  const dx = px - bax * h;
  const dy = py - bay * h;
  return Math.hypot(dx, dy) * Math.sign(py * bax - px * bay);
}


/** Rising Star (L4): a gold star climbs the stand trailing gold, bursts in a ring of light, then shines with rays. */
const risingStar = wall((c, r, t, cols, rows) => {
  const x = (c - (cols - 1) / 2) * 0.82;
  const cy = (rows - 1) / 2;
  const rise = (1 - progress(t, 0.5, 1.8)) * rows * 1.2;
  const y = r - cy - rise;
  const d = star5(x, y, 5.4);
  if (d < -0.55) return 2;
  if (d < 0.35) return 3;
  if (t < 2.3 && Math.abs(x) < 1.2 && y > 5 && y < 5 + rise * 0.8) return 2;
  const burst = progress(t, 2.3, 0.9);
  if (burst > 0 && burst < 1) {
    const ring = burst * 26;
    if (Math.abs(Math.hypot(x, (r - cy) * 1.6) - ring) < 1.6) return 3;
  }
  if (t > 3.2) {
    const a = Math.atan2(r - cy, x);
    const rr = Math.hypot(x, (r - cy) * 1.4);
    const spin = t * 0.6;
    if (rr > 8 && rr < 30 && Math.abs(Math.sin((a + spin) * 4)) < 0.16) return 1;
  }
  return 0;
});

/** Floodlights On (L35): a dark stand; four lamps switch on one by one with their light cones, SEASON 3 lights up, the
 * whole stand flashes. */
const SEASON = textToGrid("SEASON 3");
const floodlightsOn = wall((c, r, t, cols, rows) => {
  const x = c - Math.floor(cols / 2);
  const textTop = Math.max(3, Math.floor((rows - 7) / 2) + 1);
  const on = SEASON.on(x + Math.floor(SEASON.cols / 2), r - textTop);
  if (on && t > 2.4) return t > 4.2 && t < 4.5 ? 3 : 2;
  for (let i = 0; i < 2; i++) {
    const side = i === 0 ? -1 : 1;
    const lampX = side * 29;
    const lit = t > 0.8 + i * 0.5;
    if (r <= 1 && Math.abs(x - lampX) <= 2) return lit ? 3 : 1;
    if (r > 1 && x === lampX) return 1;
    if (lit && r > 1 && r < textTop + 9) {
      const fade = progress(t, 0.8 + i * 0.5, 0.4) * (1 - progress(t, 3.2, 0.6));
      const edge = lampX - side * (r - 1) * 2.6;
      if (fade > 0.2 && (side < 0 ? x > lampX && x < edge : x < lampX && x > edge) && (r + c) % 2 === 0) return 4;
    }
  }
  if (t > 4.2 && t < 4.5 && Math.abs(x) < 26) return 4;
  return 0;
});

export type RoadTifoId = "rising-star" | "floodlights-on";

export const ROAD_TIFO_SCENES: Record<RoadTifoId, CrowdScene> = {
  "rising-star": { id: "road-rising-star", label: "Rising Star", team: "Season Road", blurb: "", mechanic: story, palette: ["#0B1633", "#1D3A7A", "#FFC83A", "#FFFFFF"], sprite: risingStar },
  "floodlights-on": { id: "road-floodlights-on", label: "Floodlights On", team: "Season Road", blurb: "", mechanic: story, palette: ["#060D1F", "#3A4560", "#FFD23F", "#FFFFFF", "#FFE9A6"], sprite: floodlightsOn },
};

/** The tifo a Road item id plays (the id the server equips), for the match crowd; null: not a Road tifo. */
const BY_ITEM_ID: Readonly<Record<string, RoadTifoId>> = { "road-tifo": "rising-star", "road-tifo-live": "floodlights-on" };
export const roadTifoScene = (itemId: string | null | undefined): CrowdScene | null => (itemId && BY_ITEM_ID[itemId] ? ROAD_TIFO_SCENES[BY_ITEM_ID[itemId]] : null);


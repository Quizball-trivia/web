/**
 * The player inside a small card (leaderboard rows, the /me strip, header, friends, lobby and game seats): the whole
 * figure, hair to boots, centred in the frame's opening and clipped to it, the boots standing just above the frame's
 * own decorations at the foot (pennant, ball, plate). Lives in a box that is exactly the card (200:320).
 */

import { AvatarFlag } from "@/components/AvatarDisplay";
import { CardRig } from "@/features/card-animations/CardFigure";
import { PORTRAIT_POSE, POSTER } from "@/features/card-animations/moves";
import { FIGURE_RATIO } from "@/components/AvatarFigure";
import { normalizeCountryCode } from "@/lib/geo/countryCode";
import { cn } from "@/lib/utils";
import type { AvatarCustomization } from "@/types/game";
import { insetTransform } from "./art/band";
import { ROW_BAND } from "./art/flatFrames";
import { CARD_PATH, VIEW_H, VIEW_W, outlinePoints } from "./cardShape";
import type { StoreFrameId } from "./catalog";
import type { FrameRef } from "./FlairFrame";

/**
 * Where the figure may stand, in card units (200 × 320): `inset` is the band (the opening is the card outline scaled
 * in by it), `feet` the lowest line the boots may reach (the top of what the frame draws at its foot).
 */
export interface FrameWindow {
  inset: number;
  feet: number;
}

/**
 * The top of each store frame's foot decoration in its row image (art/flatFrames, measured on the art), less a small
 * gap. Frames with nothing at the foot (Chalk Lines, Floodlit Terraces) stand on the opening's own curve.
 */
const STORE_FEET: Partial<Record<StoreFrameId, number>> = {
  frame_kickabout: 277,
  frame_georgia: 269,
  frame_turkey: 262,
  // The ship's mast (236) is a thin line between the boots: stand on the sail's shoulders instead.
  frame_greece: 262,
  frame_brazil: 288,
  frame_argentina: 251,
  frame_mexico: 268,
  frame_spain: 253,
  frame_france: 263,
  frame_world: 260,
  frame_kit_georgia: 253,
  frame_kit_argentina: 253,
  frame_kit_brazil: 253,
  frame_kit_spain: 253,
  frame_kit_peru: 253,
  frame_kit_uruguay: 253,
  frame_kit_italy: 253,
  frame_kit_portugal: 253,
  frame_kit_mexico: 253,
  frame_kit_turkey: 253,
  frame_kit_colombia: 253,
  frame_kit_chile: 253,
  frame_club_stripes: 276,
  frame_club_hoops: 276,
  frame_club_halves: 276,
};

const WL_FEET = 258;
const SEASON_FEET = 262;
const ROAD_BAND = 22;
const ROAD_FEET = 273;

export function frameWindow(frame: FrameRef | null): FrameWindow {
  switch (frame?.kind) {
    case undefined:
    case "tier":
      // No band, only a thin rim.
      return { inset: 5, feet: VIEW_H };
    case "store":
      return { inset: ROW_BAND, feet: STORE_FEET[frame.id] ?? VIEW_H };
    // Earned frames: rows draw no stamp plate, only the medallion at the tip (top 262.6 Weekend League, 266.5 season).
    case "wl":
      return { inset: ROW_BAND, feet: WL_FEET };
    case "season":
      return { inset: ROW_BAND, feet: SEASON_FEET };
    // The Road frames' band (season-road/art/RoadArt BAND) and the top of their plate / banner.
    case "road":
      return { inset: ROAD_BAND, feet: ROAD_FEET };
    // The row drawing omits the unused name plate, retaining the medal at y=284.
    case "award":
      return { inset: ROW_BAND, feet: 263 };
  }
}

// On the 744 × 1520 figure canvas (components/AvatarFigure), as fractions of its height and width.
/** The default hair's top: taller hair reaches into the headroom above it. */
const HEAD = 175 / 1520;
/** The soles. */
const BOOTS = 1480 / 1520;
/** The widest point, elbow to elbow. */
const SPAN = 680 / 744;
/** The boots' reach either side of the centre line. */
const BOOTS_HALF = 255 / 744;
/** Card units between the opening's top (at the crown's notches) and the default hair (tall hair fits in it). */
const HEADROOM = 15;
/** Card units kept clear between the figure and the band. */
const SIDE = 4;

/** The card outline's half-width at height y, below the straight sides (the soft point at the bottom). */
const LOWER = outlinePoints(120)
  .filter(([x, y]) => x >= VIEW_W / 2 && y >= VIEW_H / 2)
  .sort((a, b) => a[1] - b[1]);
function outlineHalfWidth(y: number) {
  if (y <= LOWER[0][1]) return LOWER[0][0] - VIEW_W / 2;
  for (let i = 1; i < LOWER.length; i++) {
    const [x1, y1] = LOWER[i];
    if (y1 >= y) {
      const [x0, y0] = LOWER[i - 1];
      return x0 + ((x1 - x0) * (y - y0)) / (y1 - y0 || 1) - VIEW_W / 2;
    }
  }
  return 0;
}

/** The tallest figure (card units) whose hair, elbows and boots fit the window, and the head line it hangs from. */
function largestFit(win: FrameWindow) {
  const sx = (VIEW_W - 2 * win.inset) / VIEW_W;
  const sy = (VIEW_H - 2 * win.inset) / VIEW_H;
  // The crown's notches (y 11) are the opening's lowest points over the head.
  const head = VIEW_H / 2 - (VIEW_H / 2 - 11) * sy + HEADROOM;
  const openingHalf = (y: number) => outlineHalfWidth(VIEW_H / 2 + (y - VIEW_H / 2) / sy) * sx;
  const fits = (h: number) => {
    const w = h * FIGURE_RATIO;
    const soles = head + (BOOTS - HEAD) * h;
    return w * SPAN <= VIEW_W - 2 * win.inset - 2 * SIDE && soles <= win.feet && BOOTS_HALF * w + SIDE <= openingHalf(soles);
  };
  let lo = 0;
  let hi = VIEW_H;
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    if (fits(mid)) lo = mid;
    else hi = mid;
  }
  return { height: lo, head };
}

/**
 * One figure size for every frame, so a player looks the same size whatever they wear: the largest that fits the
 * tightest banded frame. Roomier openings (the tier card) centre it between the head line and the lowest boots line.
 */
const SHARED_HEIGHT = Math.min(...[...Object.values(STORE_FEET), VIEW_H, WL_FEET, SEASON_FEET].map((feet) => largestFit({ inset: ROW_BAND, feet }).height));

/** Figure box (card units) for a window: height, top and left. */
export function figureBox(win: FrameWindow) {
  const { height: fit, head } = largestFit(win);
  const height = Math.min(fit, SHARED_HEIGHT);
  const top = head - HEAD * height + ((BOOTS - HEAD) * (fit - height)) / 2;
  return { height, top, left: VIEW_W / 2 - (height * FIGURE_RATIO) / 2 };
}

const masks = new Map<number, string>();
function openingMask(inset: number) {
  let v = masks.get(inset);
  if (!v) {
    const svg =
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${VIEW_W} ${VIEW_H}" width="${VIEW_W}" height="${VIEW_H}" preserveAspectRatio="none">` +
      `<path d="${CARD_PATH}" transform="${insetTransform(inset)}" fill="#fff"/></svg>`;
    v = `url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}")`;
    masks.set(inset, v);
  }
  return v;
}

/** The flag badge's centre: inside the card's top-right corner, clear of the rounded edge and the player's head. */
const FLAG_AT = [158, 58] as const;

const pct = (n: number, of: number) => `${((n / of) * 100).toFixed(3)}%`;

/** Draws over a card box (`absolute inset-0` of it); `cardWidth` in px. `frame` null: the tier card. */
export function FrameWindowFigure({ frame, customization, ballId, cardWidth, featured = cardWidth >= 100, mirror = false, countryCode, flagSize }: {
  frame: FrameRef | null;
  customization: AvatarCustomization;
  cardWidth: number;
  /** Podiums keep the featured stance even in their compact layout. */
  featured?: boolean;
  ballId?: string | null;
  mirror?: boolean;
  /** A flag badge at the card's lower right corner, on the band beside the boots. */
  countryCode?: string | null;
  flagSize?: number;
}) {
  const win = frameWindow(frame);
  const box = figureBox(win);
  const mask = openingMask(win.inset);
  const flag = normalizeCountryCode(countryCode);
  const figureW = Math.round(((box.height * FIGURE_RATIO) / VIEW_W) * cardWidth);
  return (
    <>
      <div
        className="pointer-events-none absolute inset-0 z-10"
        style={{ WebkitMaskImage: mask, maskImage: mask, WebkitMaskSize: "100% 100%", maskSize: "100% 100%", WebkitMaskRepeat: "no-repeat", maskRepeat: "no-repeat" }}
        data-frame-figure={frame?.kind ?? "tier"}
      >
        <div className="absolute" style={{ left: pct(box.left, VIEW_W), top: pct(box.top, VIEW_H) }}>
          <CardRig customization={customization} frame={featured ? PORTRAIT_POSE : POSTER} ballId={ballId ?? null} style={{ width: figureW }} className={cn(mirror && "-scale-x-100")} />
        </div>
      </div>
      {flag && flagSize ? (
        <AvatarFlag
          countryCode={flag}
          className="border-[1.5px]"
          style={{ width: flagSize, height: flagSize, left: `calc(${pct(FLAG_AT[0], VIEW_W)} - ${flagSize / 2}px)`, top: `calc(${pct(FLAG_AT[1], VIEW_H)} - ${flagSize / 2}px)` }}
        />
      ) : null}
    </>
  );
}

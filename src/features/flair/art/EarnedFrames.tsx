/**
 * Earned frames: the Weekend League podium frames and the season-end frames. Both carry the honours grammar no store
 * frame has: a flat metal border, a swallowtail stamp plate across the lower card and a medallion at the tip.
 * Weekend League climbs with laurels; season-end stands on fluted columns under three stars, with the tier's own card
 * showing through the arch. Flat vector art (art/flatFrames), the same drawing in gold, silver and bronze.
 */

import { getTierFrameSrc } from "@/utils/tierVisuals";
import { seasonMetal, type Metal, type Tier } from "../catalog";
import { seasonFrameUri, seasonOpeningMask, wlFrameUri } from "./flatFrames";

export interface StampText {
  /** Small line: where it was won ("S3 · Quiz Match", "Weekend League"). */
  top: string;
  /** Big line: what it was ("Starting 11", "Champion · 15 Nov"). */
  bottom: string;
}

/** Plate face and medallion centre, in fractions of the card, measured on the art. */
type Geometry = { plate: { top: number; height: number; inset: number }; medal: { cx: number; cy: number; d: number } };
const GEOMETRY: Record<"wl" | "season", Geometry> = {
  wl: { plate: { top: 0.708, height: 0.071, inset: 0.15 }, medal: { cx: 0.5, cy: 0.877, d: 0.15 } },
  season: { plate: { top: 0.699, height: 0.085, inset: 0.13 }, medal: { cx: 0.5, cy: 0.889, d: 0.15 } },
};

export const METAL_INK: Record<Metal, { light: string; mid: string }> = {
  gold: { light: "#FFF4C2", mid: "#F1CB70" },
  silver: { light: "#FFFFFF", mid: "#D9DEE6" },
  bronze: { light: "#F8D9B6", mid: "#D99B64" },
};

const PLACE_METAL: Record<1 | 2 | 3, Metal> = { 1: "gold", 2: "silver", 3: "bronze" };
export const wlMetal = (place: 1 | 2 | 3): Metal => PLACE_METAL[place];

type Size = "card" | "row";

function Art({ src }: { src: string }) {
  // eslint-disable-next-line @next/next/no-img-element -- fixed-size local art, drawn at many sizes
  return <img src={src} alt="" draggable={false} decoding="async" className="absolute inset-0 size-full object-fill" />;
}

/** The medallion's engraving ("1", "S3"), in container units; card sizes only. */
function MedalText({ kind, text, metal }: { kind: "wl" | "season"; text: string; metal: Metal }) {
  const { medal } = GEOMETRY[kind];
  return (
    <div
      className="absolute flex items-center justify-center font-poppins font-black leading-none"
      style={{ left: `${(medal.cx - medal.d / 2) * 100}%`, width: `${medal.d * 100}%`, top: `calc(${medal.cy * 100}% - ${medal.d * 50}cqw)`, height: `${medal.d * 100}cqw`, color: METAL_INK[metal].mid, fontSize: text.length > 1 ? "6.5cqw" : "8.5cqw", textShadow: "0 1px 0 rgba(0,0,0,0.6)" }}
      data-flair-medal
    >
      {text}
    </div>
  );
}

/**
 * A plate line's size in container units: at most `max`, smaller for a long line so it fits the plate's face (an
 * uppercase Poppins letter is about 0.68 em wide).
 */
const fitCqw = (text: string, inset: number, max: number) => `${Math.min(max, ((1 - 2 * inset) * 100 - 6) / (Math.max(1, text.length) * 0.68)).toFixed(2)}cqw`;

/** The engraved words on the plate, in container units so they scale with the card. Card sizes only. */
export function StampWords({ kind, stamp, metal }: { kind: "wl" | "season"; stamp: StampText; metal: Metal }) {
  const { plate } = GEOMETRY[kind];
  const c = METAL_INK[metal];
  return (
    <div
      className="absolute flex flex-col items-center justify-center overflow-hidden text-center font-poppins uppercase leading-none"
      style={{ top: `${plate.top * 100}%`, height: `${plate.height * 100}%`, left: `${plate.inset * 100}%`, right: `${plate.inset * 100}%`, color: c.mid, textShadow: "0 1px 0 rgba(0,0,0,0.55)" }}
      data-flair-stamp
    >
      <span className="max-w-full truncate font-bold leading-[1.1] tracking-[0.02em]" style={{ fontSize: fitCqw(stamp.top, plate.inset, 3.6), color: c.light, opacity: 0.85 }}>{stamp.top}</span>
      <span className="max-w-full truncate font-black leading-[1.1] tracking-[0.02em]" style={{ fontSize: fitCqw(stamp.bottom, plate.inset, 5) }}>{stamp.bottom}</span>
    </div>
  );
}

export function WlEarnedArt({ place, size, stamp }: { place: 1 | 2 | 3; size: Size; stamp?: StampText }) {
  return (
    <>
      <Art src={wlFrameUri(wlMetal(place), size)} />
      {stamp && size === "card" && (
        <>
          <StampWords kind="wl" stamp={stamp} metal={wlMetal(place)} />
          <MedalText kind="wl" text={String(place)} metal={wlMetal(place)} />
        </>
      )}
    </>
  );
}

/** Season-end frame: the tier's own card seen through the arch, the metal by tier band (bronze, silver, gold). */
export function SeasonEarnedArt({ tier, season, size, stamp }: { tier: Tier; season: number; size: Size; stamp?: StampText }) {
  const metal = seasonMetal(tier);
  const mask = seasonOpeningMask(size === "row");
  return (
    <>
      <div className="absolute inset-0" style={{ WebkitMaskImage: mask, maskImage: mask, WebkitMaskSize: "100% 100%", maskSize: "100% 100%" }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- fixed-size local art, drawn at many sizes */}
        <img src={getTierFrameSrc(tier)} alt="" draggable={false} className="absolute object-fill" style={{ left: "-2%", top: "-2%", width: "104%", height: "104%" }} />
      </div>
      <Art src={seasonFrameUri(metal, size)} />
      {stamp && size === "card" && (
        <>
          <StampWords kind="season" stamp={stamp} metal={metal} />
          <MedalText kind="season" text={`S${season}`} metal={metal} />
        </>
      )}
    </>
  );
}

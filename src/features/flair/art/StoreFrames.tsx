/**
 * The store frames: flat vector art (art/flatFrames), one data-URI image per frame and size, with a calm field inside
 * the opening so the figure and rank always read. No plate, no stamp, no medallion, so a bought frame never passes
 * for an earned one.
 *
 * Epic frames add light motion at card size: HTML layers that move by transform/opacity only (compositor work),
 * paused off screen and dropped under reduced motion. The still image leaves out what the motion layer draws.
 */

import type { CSSProperties } from "react";

import { cn } from "@/lib/utils";
import type { StoreFrameId } from "../catalog";
import m from "../flairMotion.module.css";
import { AR_SUN, BR_STARS, GE_GRAPES, RING_MASK, flatFrameUri, kitPennantUri, mexicoFlagsUri, sunRays, type FlatFrameKey } from "./flatFrames";

const KEY: Record<StoreFrameId, FlatFrameKey> = {
  frame_chalk: "chalk",
  frame_kickabout: "kickabout",
  frame_georgia: "ge",
  frame_turkey: "tr",
  frame_greece: "gr",
  frame_brazil: "br",
  frame_argentina: "ar",
  frame_mexico: "mx",
  frame_spain: "es",
  frame_england: "en",
  frame_france: "fr",
  frame_world: "world",
  frame_kit_georgia: "kit_ge",
  frame_kit_argentina: "kit_ar",
  frame_kit_brazil: "kit_br",
  frame_kit_spain: "kit_es",
  frame_kit_peru: "kit_pe",
  frame_kit_uruguay: "kit_uy",
  frame_kit_italy: "kit_it",
  frame_kit_portugal: "kit_pt",
  frame_kit_mexico: "kit_mx",
  frame_kit_turkey: "kit_tr",
  frame_kit_colombia: "kit_co",
  frame_kit_chile: "kit_cl",
  frame_club_stripes: "club_stripes",
  frame_club_hoops: "club_hoops",
  frame_club_halves: "club_halves",
};

export const frameSrc = (id: StoreFrameId, size: "card" | "row", moving = false) => flatFrameUri(KEY[id], size, moving);

const svgUri = (w: number, h: number, body: string) =>
  `url("data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${body}</svg>`)}")`;

const RAYS_IMG = svgUri(64, 64, `<g transform="translate(32 32)">${sunRays(AR_SUN.r + 1, AR_SUN.rays)}</g>`);
const STAR_IMG = svgUri(24, 24, `<path d="M12 1.5 L14.6 8.6 L22.2 8.9 L16.2 13.6 L18.3 20.9 L12 16.7 L5.7 20.9 L7.8 13.6 L1.8 8.9 L9.4 8.6Z" fill="#FFDF00"/>`);
const GLINT_IMG = svgUri(24, 24, `<path d="M12 0 L14.2 9.8 L24 12 L14.2 14.2 L12 24 L9.8 14.2 L0 12 L9.8 9.8 Z" fill="#FFF6D6"/>`);

const ringMask: CSSProperties = { WebkitMaskImage: RING_MASK, maskImage: RING_MASK, WebkitMaskSize: "100% 100%", maskSize: "100% 100%" };

/** A layer box centred on a card point (view-box units), sized in card-width percent. */
const at = (x: number, y: number, w: number): CSSProperties => ({
  left: `${((x - w / 2) / 200) * 100}%`,
  top: `calc(${(y / 320) * 100}% - ${(w / 200) * 50}cqw)`,
  width: `${(w / 200) * 100}%`,
  aspectRatio: "1",
});

function Effects({ id }: { id: StoreFrameId }) {
  switch (id) {
    case "frame_argentina":
      return (
        <span className={cn(m.anim, m.spin, "pointer-events-none absolute")} style={{ ...at(AR_SUN.x, AR_SUN.y, 64), backgroundImage: RAYS_IMG, backgroundSize: "100% 100%" }} />
      );
    case "frame_brazil":
      return (
        <>
          {BR_STARS.map(([x, y, r], i) => (
            <span key={i} className={cn(m.anim, m.twinkle, "pointer-events-none absolute")} style={{ ...at(x, y, r * 2.3), backgroundImage: STAR_IMG, backgroundSize: "100% 100%", animationDelay: `${i * 0.36}s` }} />
          ))}
        </>
      );
    case "frame_mexico":
      return (
        <>
          {([0, 1] as const).map((half) => (
            <div
              key={half}
              className={cn(m.layer, m.anim, half ? m.flutterB : m.flutterA)}
              style={{ backgroundImage: `url("${mexicoFlagsUri(half)}")`, backgroundSize: "100% 100%" }}
            />
          ))}
        </>
      );
    case "frame_georgia":
      return (
        <>
          <div className={cn(m.layer, m.motionOnly, "overflow-hidden")} style={ringMask}>
            <div className={cn(m.layer, m.anim, m.sweep)} style={{ background: "linear-gradient(105deg, transparent 32%, rgba(255,226,150,0.55) 48%, rgba(255,246,214,0.8) 50%, rgba(255,226,150,0.55) 52%, transparent 68%)" }} />
          </div>
          {[...GE_GRAPES, [100, 270] as [number, number]].map(([x, y], i) => (
            <span key={i} className={cn(m.anim, m.motionOnly, m.glint, "pointer-events-none absolute")} style={{ ...at(x + (i < 2 ? (i ? -8 : 8) : 16), y - 10, 12), backgroundImage: GLINT_IMG, backgroundSize: "100% 100%", animationDelay: `${i * 1.3}s` }} />
          ))}
        </>
      );
    case "frame_kit_georgia":
    case "frame_kit_argentina":
      // The pennant sways on its rod (the still image leaves it out).
      return <div className={cn(m.layer, m.anim, m.sway)} style={{ backgroundImage: `url("${kitPennantUri(id === "frame_kit_georgia" ? "kit_ge" : "kit_ar")}")`, backgroundSize: "100% 100%" }} />;
    default:
      return null;
  }
}

/** Frames whose still image leaves out parts the motion layer draws (they must always get their layer). */
const SPLIT = new Set<StoreFrameId>(["frame_argentina", "frame_brazil", "frame_mexico", "frame_kit_georgia", "frame_kit_argentina"]);

export function StoreFrameArt({ id, animate, size = "card" }: { id: StoreFrameId; animate: boolean; size?: "card" | "row" }) {
  const moving = animate && size === "card";
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element -- generated vector art, drawn at many sizes */}
      <img src={frameSrc(id, size, moving && SPLIT.has(id))} alt="" draggable={false} decoding="async" className="absolute inset-0 size-full object-fill" />
      {moving && <Effects id={id} />}
    </>
  );
}

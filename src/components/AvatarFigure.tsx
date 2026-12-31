/* eslint-disable @next/next/no-img-element -- Figure layers share one absolute canvas. */
"use client";

import { useId, type CSSProperties } from "react";
import { AvatarLayers } from "./AvatarLayers";
import { shade } from "./AvatarKit";
import { BootArt, laceColor, laceless, SocksArt } from "./KitItemArt";
import { FIGURE_PATHS } from "@/lib/avatars/figurePaths";
import { getSkinPart } from "@/lib/avatars/parts";
import { avatarAssetUrl } from "@/lib/avatars/assetUrl";
import { kitColors, type BootDesign, type KitColors, type KitSlot } from "@/lib/avatars/kit";
import type { AvatarCustomization } from "@/types/game";

/**
 * Full-body avatar: the usual waist-up avatar (body, jersey, head items) on top of legs cut from a
 * GPT-drawn master figure, with shorts, socks and boots traced to vector shapes we colour per item.
 */
const DIR = "/assets/store/avatars/figure";
const W = 744;
const H = 1520;
export const FIGURE_ASPECT = `${W} / ${H}`;
/** Width over height of the full-body figure. */
export const FIGURE_RATIO = W / H;
// The waist-up avatar's canvas on the figure: same head size as the master's, lowered so its jersey hem
// meets the shorts' waistband.
const UPPER: CSSProperties = { left: "6.729%", width: "87.943%", aspectRatio: "495.25 / 543.03" };
const LEGS_CLIP = "inset(64% 0 0 0)";
// The waist-up jerseys end in a V where that crop cut them off; a straight, slightly curved hem makes
// them read as a whole shirt over the shorts. In figure px: 903 at the sides, 914 in the middle.
const HEM: [number, number][] = [[100, 903], [75, 903], [65, 909], [55, 913], [50, 914], [45, 913], [35, 909], [25, 903], [0, 903]];
// Jerseys whose V starts higher sit lower on the figure, so the hem still clears the V.
const HEM_LIFT: Record<string, number> = { jersey_wl_retro_away: 34, jersey_wl_retro_home: 34, jersey_wl_retro_training: 44 };
const UPPER_TOP = 250;
const UPPER_H = 717;

function upperStyle(jersey: string | null | undefined) {
  const lift = (jersey && HEM_LIFT[jersey]) || 0;
  const hem = HEM.map(([x, y]) => `${x}% ${(((y - UPPER_TOP - lift) / UPPER_H) * 100).toFixed(2)}%`).join(", ");
  const top = `${(((UPPER_TOP + lift) / H) * 100).toFixed(3)}%`;
  const edge = `${(((HEM[0][1] - UPPER_TOP - lift) / UPPER_H) * 100).toFixed(2)}%`;
  return {
    // Open well past the box on the other sides: hair and headwear reach above and beside it.
    upper: { ...UPPER, top, clipPath: `polygon(-50% -60%, 150% -60%, 150% ${edge}, ${hem}, -50% ${edge})` },
    // The hem's outline: the jersey's own silhouette in the line colour, peeking out just below the cut.
    line: { ...UPPER, top, clipPath: `polygon(0 84%, 100% 84%, ${hem})`, transform: "translateY(0.5%)", filter: "brightness(0)", opacity: 0.85 },
  };
}

const SHORTS_CROP = "194 856 336 268";
const LINE = "#231d1f";
// The store boot's side design, placed on the figure's two front-facing boots (left toe points left).
const BOOT_DESIGNS: Record<BootDesign, string> = {
  flash: "M304 1390 C250 1402 190 1410 112 1424 L114 1436 C190 1424 250 1416 304 1404 Z M394 1388 C450 1400 520 1408 608 1420 L606 1432 C520 1422 450 1414 394 1402 Z",
  slashes: "M224 1386 L236 1386 L262 1436 L250 1436 Z M246 1384 L258 1384 L284 1434 L272 1434 Z M486 1384 L474 1384 L448 1434 L460 1434 Z M464 1382 L452 1382 L426 1432 L438 1432 Z",
  toe: "M0 1300 L178 1300 C166 1360 168 1400 182 1470 L0 1470 Z M720 1300 L542 1300 C554 1360 552 1400 538 1470 L720 1470 Z",
  wide: "M304 1380 C250 1394 190 1402 110 1416 L114 1442 C190 1430 250 1422 304 1412 Z M394 1378 C450 1392 520 1400 610 1412 L606 1438 C520 1428 450 1420 394 1410 Z",
  lower: "M0 1420 C120 1424 220 1412 320 1402 L320 1520 L0 1520 Z M380 1400 C480 1410 600 1422 744 1418 L744 1520 L380 1520 Z",
};
const BOOT_HEELS = "M304 1330 L304 1440 L270 1440 C266 1400 268 1366 280 1334 Z M394 1330 L394 1440 L428 1440 C432 1400 430 1366 418 1334 Z";
// A fold-over tongue, under the laces and inside the boot's own outline.
const BOOT_TONGUES = "M272 1318 C250 1316 226 1330 206 1352 C204 1366 216 1376 234 1376 C246 1364 258 1358 272 1356 Z M426 1318 C448 1316 472 1330 492 1352 C494 1366 482 1376 464 1376 C452 1364 440 1358 426 1356 Z";
// Fades run from the heels (inner edges) out to both toes.
const FADE_STOPS = [0, 0.37, 0.58, 1];
// Knit ankle collars: the sock above each boot, from this line down.
const COLLAR_TOP = 1300;
const COLLAR_EDGES = "M200 1302 Q254 1314 304 1302 M396 1302 Q448 1314 500 1302";

interface Kit { shorts: KitColors; socks: KitColors; boots: KitColors }

/** One traced garment piece, filled, with GPT's thin dark outline. */
function Piece({ d, fill, line = true }: { d: keyof typeof FIGURE_PATHS; fill: string; line?: boolean }) {
  return <path d={FIGURE_PATHS[d]} fill={fill} fillRule="evenodd" stroke={line ? LINE : undefined} strokeWidth={line ? 5 : undefined} strokeLinejoin="round" />;
}

/** Shorts, socks and boots as vector shapes, back to front. */
function KitLayers({ kit, only }: { kit: Kit; only?: KitSlot }) {
  const clip = useId().replaceAll(":", "");
  const show = (g: KitSlot) => !only || only === g;
  const { shorts, socks, boots } = kit;
  return <>
    {show("socks") && <>
      <defs><clipPath id={`${clip}-socks`}><path d={FIGURE_PATHS.socks} transform="scale(0.5)" /></clipPath></defs>
      <g transform="scale(0.5)">
        <Piece d="socks" fill={socks.main} />
        <Piece d="socks-band" fill={socks.trim} line={false} />
      </g>
      {socks.pattern === "hoops" && (
        <g clipPath={`url(#${clip}-socks)`} fill={socks.detail ?? socks.trim}>
          <rect x={0} y={1236} width={W} height={18} />
          <rect x={0} y={1276} width={W} height={18} />
        </g>
      )}
    </>}
    {show("boots") && <>
      <defs>
        <clipPath id={`${clip}-boots`}><path d={FIGURE_PATHS.boots} transform="scale(0.5)" /></clipPath>
        {[["u", boots.main, boots.fadeTo], ["t", boots.trim, boots.trimTo]].map(([k, heel, toe]) => toe && (
          <linearGradient key={k} id={`${clip}-${k}`} gradientUnits="userSpaceOnUse" x1={112} x2={608} y1={0} y2={0} gradientTransform={k === "u" ? "scale(2)" : undefined}>
            {FADE_STOPS.map((o, i) => <stop key={o} offset={o} stopColor={i === 0 || i === 3 ? toe : heel} />)}
          </linearGradient>
        ))}
      </defs>
      {boots.collar && (
        <g clipPath={`url(#${clip}-socks)`}>
          <rect y={COLLAR_TOP} width={W} height={H - COLLAR_TOP} fill={boots.collar} />
          <path d={COLLAR_EDGES} fill="none" stroke={LINE} strokeWidth={5} strokeLinecap="round" />
          <path d={FIGURE_PATHS.socks} transform="scale(0.5)" fill="none" stroke={LINE} strokeWidth={10} />
        </g>
      )}
      {/* Its own units are twice the figure's: so are its fade's. */}
      <path d={FIGURE_PATHS.boots} transform="scale(0.5)" fill={boots.fadeTo ? `url(#${clip}-u)` : boots.main} />
      <g clipPath={`url(#${clip}-boots)`}>
        {boots.heel && <path d={BOOT_HEELS} fill={boots.heel} />}
        {boots.tongue && <path d={BOOT_TONGUES} fill={boots.tongue} />}
        {boots.design && <path d={BOOT_DESIGNS[boots.design]} fill={boots.trimTo ? `url(#${clip}-t)` : boots.trim} />}
      </g>
      <g transform="scale(0.5)">
        <path d={FIGURE_PATHS.boots} fill="none" stroke={LINE} strokeWidth={5} strokeLinejoin="round" />
        <Piece d="sole" fill={boots.detail ?? shade(boots.main, 0.62)} />
        {!laceless(boots) && <Piece d="laces" fill={laceColor(boots)} line={false} />}
      </g>
    </>}
    {show("shorts") && <g transform="scale(0.5)">
      <Piece d="shorts" fill={shorts.main} />
      <Piece d="shorts-stripe" fill={shorts.trim} line={false} />
      <path d={FIGURE_PATHS.shorts} fill="none" stroke={LINE} strokeWidth={5} strokeLinejoin="round" />
    </g>}
  </>;
}

function kitFor(customization: AvatarCustomization): Kit {
  return {
    shorts: kitColors("shorts", customization.shorts, customization.jersey),
    socks: kitColors("socks", customization.socks, customization.jersey),
    boots: kitColors("boots", customization.boots),
  };
}

export function AvatarFigure({ customization, width, className = "" }: { customization: AvatarCustomization; width?: number | string; className?: string }) {
  // An unknown stored id falls back to the default skin for both halves.
  const skinPart = getSkinPart(customization.skin);
  const skin = skinPart.id;
  const { upper, line } = upperStyle(customization.jersey);
  // The waist-up layers fill 88% of the figure's width: lets them pick a small thumbnail at small sizes.
  const imageSizes = typeof width === "number" ? `${Math.ceil(width * 0.88)}px` : undefined;
  return (
    <div className={`relative shrink-0 ${className}`} style={{ width, aspectRatio: FIGURE_ASPECT }}>
      <img src={avatarAssetUrl(`${DIR}/body-${skin}.webp`)} alt="" loading="lazy" decoding="async" className="pointer-events-none absolute inset-0 size-full" style={{ clipPath: LEGS_CLIP }} />
      <svg viewBox={`0 0 ${W} ${H}`} className="pointer-events-none absolute inset-0 size-full" aria-hidden>
        <KitLayers kit={kitFor(customization)} />
      </svg>
      {customization.jersey && (
        <div className="absolute" style={line}>
          <AvatarLayers customization={{ jersey: customization.jersey }} imageSizes={imageSizes} />
        </div>
      )}
      <div className="absolute" style={upper}>
        <AvatarLayers customization={customization} placement="back" imageSizes={imageSizes} />
        <img src={skinPart.asset} alt="" loading="lazy" decoding="async" className="pointer-events-none absolute inset-0 size-full object-contain" />
        <AvatarLayers customization={customization} imageSizes={imageSizes} />
      </div>
    </div>
  );
}

/** Item card picture: shorts are cut from the figure, boots and socks have their own drawings, famous boots a picture. */
export function FigureItemIcon({ garment, colors, art, className = "" }: { garment: KitSlot; colors: KitColors; art?: string; className?: string }) {
  if (art) return <img src={art} alt="" className={`object-contain ${className}`} />;
  if (garment === "boots") return <BootArt boots={colors} className={className} />;
  if (garment === "socks") return <SocksArt socks={colors} className={className} />;
  const kit = { ...kitFor({}), shorts: colors };
  return (
    <svg viewBox={SHORTS_CROP} className={className} aria-hidden>
      <KitLayers kit={kit} only="shorts" />
    </svg>
  );
}

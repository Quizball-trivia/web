import { useId } from "react";
import { ITEM_PATHS } from "@/lib/avatars/itemPaths";
import type { BootDesign, KitColors } from "@/lib/avatars/kit";
import { mix, shade } from "./AvatarKit";

/**
 * Store and editor pictures of boots and socks: a side-view boot and a sock pair, traced from GPT
 * masters drawn in the store reference's style and coloured per item.
 */
const LINE = "#231d1f";
// Both boots share coordinates; the collar boot's ankle rises above the plain one's box.
const BOOT_BOX = "0 85 1422 780";
const COLLAR_BOOT_BOX = "0 0 1422 865";
const SOCKS_BOX = "0 0 905 686";

// In the plain boot's own frame, which starts 85px down.
const DESIGNS: Record<BootDesign, string> = {
  slashes: "M520 690 L592 690 L800 300 L728 300 Z M650 690 L722 690 L930 300 L858 300 Z",
  flash: "M120 300 C420 430 820 300 1400 470 L1400 540 C820 380 430 520 120 390 Z",
  wide: "M120 250 C430 400 820 280 1330 410 L1370 490 C820 410 430 560 120 440 Z",
  toe: "M1060 0 C1000 230 1010 460 1080 780 L1500 780 L1500 0 Z",
  lower: "M0 430 C400 470 900 480 1500 420 L1500 800 L0 800 Z",
};

/** The big fold-over tongue, under the laces. */
const TONGUE = "M425 172 C470 60 566 84 628 120 C706 164 770 226 806 288 C776 336 712 352 662 338 C604 292 528 256 425 246 Z";

const lum = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
};
export const laceColor = (boots: KitColors) =>
  boots.laces ?? (lum(boots.main) < 0.35 ? mix(boots.main, "#ffffff", 0.22) : shade(boots.main, 0.55));
export const laceless = (boots: KitColors) => boots.laces === "none";

const outline = { stroke: LINE, strokeLinejoin: "round" as const };

/** Heel-to-toe fill: plain, or a fade towards the toe. */
function Fade({ id, from, to, x1, x2 }: { id: string; from: string; to?: string; x1: number; x2: number }) {
  if (!to) return null;
  return (
    <linearGradient id={id} gradientUnits="userSpaceOnUse" x1={x1} x2={x2} y1={0} y2={0}>
      <stop offset="0.15" stopColor={from} />
      <stop offset="1" stopColor={to} />
    </linearGradient>
  );
}

export function BootArt({ boots, className = "" }: { boots: KitColors; className?: string }) {
  const id = useId().replaceAll(":", "");
  const laces = laceColor(boots);
  const p = boots.collar ? "collar" : "boot";
  const d = (piece: string) => ITEM_PATHS[`${p}-${piece}` as keyof typeof ITEM_PATHS];
  const upper = boots.fadeTo ? `url(#${id}-u)` : boots.main;
  const trim = boots.trimTo ? `url(#${id}-t)` : boots.trim;
  return (
    <svg viewBox={boots.collar ? COLLAR_BOOT_BOX : BOOT_BOX} className={className} aria-hidden>
      <defs>
        <clipPath id={id}><path d={d("boot")} /></clipPath>
        <Fade id={`${id}-u`} from={boots.main} to={boots.fadeTo} x1={0} x2={1422} />
        <Fade id={`${id}-t`} from={boots.trim} to={boots.trimTo} x1={0} x2={1422} />
      </defs>
      <path d={d("boot")} fill={upper} />
      {boots.design && <g clipPath={`url(#${id})`}><path d={DESIGNS[boots.design]} transform="translate(0 85)" fill={trim} /></g>}
      {boots.tongue && <g clipPath={`url(#${id})`}><path d={TONGUE} fill={boots.tongue} /></g>}
      <path d={d("heel")} fill={boots.heel ?? upper} {...outline} strokeWidth={9} />
      {boots.collar && <path d={d("collar")} fill={boots.collar} {...outline} strokeWidth={9} />}
      <path d={d("boot")} fill="none" {...outline} strokeWidth={10} />
      {!boots.collar && <path d={d("lining")} fill={lum(boots.main) < 0.2 ? "#4a4a55" : "#3a3a44"} {...outline} strokeWidth={9} />}
      {!laceless(boots) && <path d={d("line")} fill={LINE} />}
      <path d={d("sole")} fill={boots.detail ?? shade(boots.main, 0.62)} {...outline} strokeWidth={9} />
      {!laceless(boots) && <path d={d("laces")} fill={laces} stroke={lum(laces) < 0.35 ? "#000" : LINE} strokeWidth={7} strokeLinejoin="round" />}
    </svg>
  );
}

export function SocksArt({ socks, className = "" }: { socks: KitColors; className?: string }) {
  const clip = useId().replaceAll(":", "");
  return (
    <svg viewBox={SOCKS_BOX} className={className} aria-hidden>
      <defs>
        <clipPath id={`${clip}-s`}><path d={ITEM_PATHS["socks-socks"]} /></clipPath>
        <clipPath id={`${clip}-c`}><path d={ITEM_PATHS["socks-cuff"]} /></clipPath>
      </defs>
      <path d={ITEM_PATHS["socks-socks"]} fill={socks.main} />
      {socks.pattern === "hoops" && (
        <g clipPath={`url(#${clip}-s)`} fill={socks.detail ?? socks.trim}>
          <rect y={200} width={905} height={40} />
          <rect y={290} width={905} height={40} />
        </g>
      )}
      <path d={ITEM_PATHS["socks-cuff"]} fill={socks.trim} />
      {/* A thin stripe of the sock colour across the cuff, like a real turned-over top. */}
      <rect y={70} width={905} height={18} fill={socks.main} clipPath={`url(#${clip}-c)`} />
      <path d={ITEM_PATHS["socks-cuff"]} fill="none" {...outline} strokeWidth={8} />
      <path d={ITEM_PATHS["socks-socks"]} fill="none" {...outline} strokeWidth={8} />
      <path d={ITEM_PATHS["socks-line"]} fill={LINE} />
    </svg>
  );
}

import type { CSSProperties, ReactNode } from "react";

import { ballImage, type BallStyle } from "@/features/zone-match/zoneMatch.ballSkin";
import { TIER_COLOR } from "./ChestContents";
import { ROOM, ballOf, shirtOf } from "./openings/shared";
import type { ChestLine, ChestTier } from "./realMoney";

/** Gold on brown reads cheap in foil: the Season Set's is gold on navy. */
export const FOIL: Record<ChestTier, { main: string; deep: string }> = { starter_kit: TIER_COLOR.starter_kit, season_set: { main: TIER_COLOR.season_set.main, deep: "#16214A" } };

/** The ripped edge under the top seal: x, y in percent of the pack. */
const TORN = [0, 10.6, 6, 9.2, 13, 11.4, 21, 9, 29, 11, 37, 9.4, 45, 11.6, 53, 9.1, 61, 11.2, 69, 9.3, 77, 11.5, 85, 9.4, 93, 11.1, 100, 9.6];
const edge = Array.from({ length: TORN.length / 2 }, (_, i) => [TORN[i * 2]!, TORN[i * 2 + 1]!] as const);
export const PACK_BODY = `polygon(${edge.map(([x, y]) => `${x}% ${y}%`).join(",")},100% 100%,0 100%)`;
/** The same, whole until the store card's --on switch is 1. */
export const PACK_BODY_ON = `polygon(${edge.map(([x, y]) => `${x}% calc(var(--on) * ${y}%)`).join(",")},100% 100%,0 100%)`;
export const PACK_SEAL = `polygon(0 0,100% 0,${[...edge].reverse().map(([x, y]) => `${x}% ${y + 3}%`).join(",")})`;

/** A bundle's foil pack: the same one on the store's card and in the opening. Fills its box (1 : 1.45). */
export function PackFront({ tier, name, lines, style, children }: { tier: ChestTier; name: string; lines: readonly ChestLine[]; style?: CSSProperties; children?: ReactNode }) {
  const { main, deep } = FOIL[tier];
  const shirt = shirtOf(lines);
  const ball = ballOf(lines);
  const seal = { backgroundImage: `repeating-linear-gradient(90deg, ${deep} 0 2.1cqw, ${main} 2.1cqw 4.2cqw)` };
  return (
    <span className="absolute inset-0 block overflow-hidden rounded-[2.5%] [container-type:inline-size]" style={{ backgroundColor: main, ...style }}>
      <span className="absolute inset-y-0 left-[-14%] w-[52%] -skew-x-12" style={{ backgroundColor: deep }} />
      <span className="absolute inset-y-0 left-[44%] w-[7%] -skew-x-12 bg-white" />
      <span className="absolute inset-x-0 top-0 h-[6%]" style={seal} />
      <span className="absolute inset-x-0 bottom-0 h-[6%]" style={seal} />
      {/* eslint-disable-next-line @next/next/no-img-element -- flat jersey art, as the store shows it. */}
      {shirt && <img src={shirt.asset} alt="" draggable={false} className="absolute left-[9%] top-[15%] h-[50%] w-[82%] object-contain" />}
      {/* eslint-disable-next-line @next/next/no-img-element -- a small static ball picture. */}
      {ball && <img src={ballImage(ball.itemId as BallStyle)} alt="" draggable={false} data-pack-ball className="absolute right-[7%] top-[51%] w-[35%]" />}
      <span className="absolute inset-x-0 bottom-[6%] grid h-[20%] place-items-center px-[5%] text-center text-[10.5cqw] font-extrabold uppercase leading-[1.1] text-white" style={{ backgroundColor: ROOM }}>{name}</span>
      {children}
    </span>
  );
}

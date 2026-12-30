import type { CSSProperties, ReactNode } from "react";

import { cn } from "@/lib/utils";
import { ballImage, type BallStyle } from "@/features/zone-match/zoneMatch.ballSkin";
import { TIER_COLOR } from "./ChestContents";
import { CountryFlag } from "@/components/CountryFlag";
import { EmoteBubble } from "@/features/emotes/EmoteBubble";
import { TOXIC_ART, clipOf } from "@/features/store/toxic/catalog";
import { ROOM, ballOf, shirtOf } from "./openings/shared";
import { usePackLook } from "./packLook";
import type { ChestLine, ChestTier } from "./realMoney";

/** Gold on brown reads cheap in foil: the Season Set's is gold on navy. */
export const FOIL: Record<ChestTier, { main: string; deep: string }> = { starter_kit: TIER_COLOR.starter_kit, season_set: { main: TIER_COLOR.season_set.main, deep: "#16214A" }, fan_kit: TIER_COLOR.fan_kit, toxic_cards: { main: TOXIC_ART.main, deep: TOXIC_ART.deep } };

/** The ripped edge under the top seal: x, y in percent of the pack. */
const TORN = [0, 10.6, 6, 9.2, 13, 11.4, 21, 9, 29, 11, 37, 9.4, 45, 11.6, 53, 9.1, 61, 11.2, 69, 9.3, 77, 11.5, 85, 9.4, 93, 11.1, 100, 9.6];
const edge = Array.from({ length: TORN.length / 2 }, (_, i) => [TORN[i * 2]!, TORN[i * 2 + 1]!] as const);
export const PACK_BODY = `polygon(${edge.map(([x, y]) => `${x}% ${y}%`).join(",")},100% 100%,0 100%)`;
export const PACK_SEAL = `polygon(0 0,100% 0,${[...edge].reverse().map(([x, y]) => `${x}% ${y + 3}%`).join(",")})`;

/** A bundle's foil pack: the same one on the store's card and in the opening. Fills its box (1 : 1.45). */
export function PackFront({ tier, name, lines, style, children }: { tier: ChestTier; name: string; lines: readonly ChestLine[]; style?: CSSProperties; children?: ReactNode }) {
  const look = usePackLook(tier);
  const { main, deep } = look ?? FOIL[tier];
  const shirt = shirtOf(lines);
  const ball = ballOf(lines);
  const seal = { backgroundImage: `repeating-linear-gradient(90deg, ${deep} 0 2.1cqw, ${main} 2.1cqw 4.2cqw)` };
  return (
    <span className="absolute inset-0 block overflow-hidden rounded-[2.5%] [container-type:inline-size]" style={{ backgroundColor: look ? deep : main, ...style }}>
      {/* A club's shirt is its bright colour: on the Fan Kit it lies on the dark one. */}
      <span className={cn("absolute inset-y-0 left-[-14%] -skew-x-12", look ? "w-[34%]" : "w-[52%]")} style={{ backgroundColor: look ? main : deep }} />
      <span className={cn("absolute inset-y-0 -skew-x-12 bg-white", look ? "left-[20%] w-[4%]" : "left-[44%] w-[7%]")} />
      <span className="absolute inset-x-0 top-0 h-[6%]" style={seal} />
      <span className="absolute inset-x-0 bottom-0 h-[6%]" style={seal} />
      {/* eslint-disable-next-line @next/next/no-img-element -- flat jersey art, as the store shows it. */}
      {shirt && <img src={shirt.asset} alt="" draggable={false} className="absolute left-[9%] top-[15%] h-[50%] w-[82%] object-contain" />}
      {/* eslint-disable-next-line @next/next/no-img-element -- a small static ball picture. */}
      {ball && <img src={ballImage(ball.itemId as BallStyle)} alt="" draggable={false} data-pack-ball className="absolute right-[7%] top-[51%] w-[35%]" />}
      {tier === "toxic_cards" && (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element -- a still of the game. */}
          <img src={clipOf("clown").still} alt="" draggable={false} className="absolute left-[8%] top-[24%] h-[46%] w-[84%] -rotate-3 rounded-[4cqw] border-[1.6cqw] border-white object-cover" />
          <span className="absolute left-[12%] top-[10%] rotate-[-5deg]"><EmoteBubble kind="too_easy" size={92} compact /></span>
        </>
      )}
      {look?.flag && <CountryFlag code={look.flag} className="absolute left-[8%] top-[56%] -rotate-6 rounded-[1.5cqw] text-[21cqw] shadow-md" style={{ position: "absolute", backgroundSize: "cover" }} />}
      {/* eslint-disable-next-line @next/next/no-img-element -- a small static crest. */}
      {look?.crest && <img src={look.crest} alt="" draggable={false} className="absolute right-[7%] top-[49%] h-[23%] rotate-6 object-contain" />}
      <span className="absolute inset-x-0 bottom-[6%] grid h-[20%] place-items-center px-[5%] text-center text-[10.5cqw] font-extrabold leading-[1.1] text-white" style={{ backgroundColor: ROOM }}>{name}</span>
      {children}
    </span>
  );
}

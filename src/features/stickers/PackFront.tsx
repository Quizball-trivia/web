"use client";

import type { CSSProperties, ReactNode } from "react";

import { useLocale } from "@/contexts/LocaleContext";
import { AvatarFullBody } from "@/features/zone-match/AvatarFullBody";
import { STAND, celebratePose, divePose, runPose, type FullBodyPose } from "@/features/zone-match/zoneMatch.fullBody";
import type { AvatarCustomization } from "@/types/game";
import type { GrantSource } from "./stickers.api";

export type PackKind = "matchday" | "road" | "rank" | "legends";
export const PACK_KINDS: PackKind[] = ["matchday", "road", "rank", "legends"];

/** Which wrapper a pack comes in: store packs are Matchday, Road levels give Road packs, rank tiers give Rank packs. */
export function packKindOf(source: GrantSource | undefined): PackKind {
  if (source === "road") return "road";
  if (source === "tier") return "rank";
  return "matchday";
}

/** Crimped seals top and bottom, as a clip-path: 20 teeth each, 3% deep. */
const CRIMP = (() => {
  const n = 20;
  const top = Array.from({ length: n * 2 + 1 }, (_, i) => `${(i / (n * 2)) * 100}% ${i % 2 ? 0 : 3}%`);
  const bottom = Array.from({ length: n * 2 + 1 }, (_, i) => `${100 - (i / (n * 2)) * 100}% ${i % 2 ? 100 : 97}%`);
  return `polygon(${[...top, ...bottom].join(",")})`;
})();

type Look = { body: string; pattern: string; seal: string; band: string; accent: string; ink: string };

const LOOKS: Record<PackKind, Look> = {
  matchday: {
    body: "linear-gradient(165deg,#FFE766 0%,#FFC61A 52%,#F29D00 100%)",
    pattern: "repeating-linear-gradient(135deg,rgba(255,255,255,0.16) 0 6cqw,transparent 6cqw 12cqw),repeating-linear-gradient(45deg,rgba(255,255,255,0.10) 0 6cqw,transparent 6cqw 12cqw)",
    seal: "repeating-linear-gradient(90deg,#F7C21C 0 2cqw,#E0A400 2cqw 3.4cqw)",
    band: "#0B1220", accent: "#FFE500", ink: "#0B1220",
  },
  road: {
    body: "linear-gradient(165deg,#3D8BFF 0%,#1645FF 55%,#0A26A0 100%)",
    pattern: "repeating-linear-gradient(-12deg,rgba(255,255,255,0.0) 0 7cqw,rgba(140,220,255,0.18) 7cqw 8cqw)",
    seal: "repeating-linear-gradient(90deg,#9DB6FF 0 2cqw,#6F8EF0 2cqw 3.4cqw)",
    band: "#071238", accent: "#5CE1FF", ink: "#FFFFFF",
  },
  rank: {
    body: "linear-gradient(165deg,#9B6BFF 0%,#5B21B6 58%,#2A0F63 100%)",
    pattern: "radial-gradient(circle at 20% 30%,rgba(255,255,255,0.22) 0 0.9cqw,transparent 1.1cqw),radial-gradient(circle at 70% 60%,rgba(255,255,255,0.16) 0 0.7cqw,transparent 0.9cqw)",
    seal: "repeating-linear-gradient(90deg,#E3E7EC 0 2cqw,#AEB7C1 2cqw 3.4cqw)",
    band: "#170735", accent: "#D9DEE4", ink: "#FFFFFF",
  },
  legends: {
    body: "linear-gradient(165deg,#2B2B2E 0%,#111113 60%,#050506 100%)",
    pattern: "radial-gradient(circle at 15% 25%,rgba(242,208,106,0.55) 0 0.8cqw,transparent 1cqw),radial-gradient(circle at 80% 40%,rgba(242,208,106,0.4) 0 0.6cqw,transparent 0.8cqw),radial-gradient(circle at 45% 12%,rgba(242,208,106,0.45) 0 0.7cqw,transparent 0.9cqw)",
    seal: "repeating-linear-gradient(90deg,#F2D06A 0 2cqw,#B8861A 2cqw 3.4cqw)",
    band: "#000000", accent: "#F2D06A", ink: "#F2D06A",
  },
};

const kit = (jersey: string, skin: string, hair: string): AvatarCustomization => ({ jersey, skin, hair });

function Player({ c, pose = STAND, seed, style, gloves }: { c: AvatarCustomization; pose?: FullBodyPose; seed: number; style: CSSProperties; gloves?: boolean }) {
  return (
    <div className="absolute" style={style}>
      <AvatarFullBody customization={c} seed={seed} pose={pose} gloves={gloves} style={{ width: "100%" }} />
    </div>
  );
}

const Ball = ({ style }: { style: CSSProperties }) => (
  <svg viewBox="0 0 40 40" className="absolute" style={style} aria-hidden>
    <circle cx="20" cy="20" r="18" fill="#F7F7F2" stroke="#0B1220" strokeWidth="2.5" />
    <path d="M20 11 L27 16 L24.5 24.5 H15.5 L13 16 Z" fill="#0B1220" />
    <path d="M20 11 V3 M27 16 L35 13 M24.5 24.5 L30 32 M15.5 24.5 L10 32 M13 16 L5 13" stroke="#0B1220" strokeWidth="2" />
  </svg>
);

const Trophy = ({ style }: { style: CSSProperties }) => (
  <svg viewBox="0 0 60 70" className="absolute" style={style} aria-hidden>
    <path d="M14 6 H46 V22 C46 34 38 42 30 42 C22 42 14 34 14 22 Z" fill="#F2D06A" stroke="#7A5A08" strokeWidth="2.5" />
    <path d="M14 10 H5 C5 22 10 27 16 28 M46 10 H55 C55 22 50 27 44 28" fill="none" stroke="#F2D06A" strokeWidth="4" strokeLinecap="round" />
    <path d="M26 42 H34 V52 H26 Z" fill="#D9AE3C" />
    <path d="M17 52 H43 V60 H17 Z" fill="#B8861A" stroke="#7A5A08" strokeWidth="2" />
    <path d="M21 10 V24" stroke="#FFF4C8" strokeWidth="3" strokeLinecap="round" opacity="0.8" />
  </svg>
);

const Shield = ({ style, fill }: { style: CSSProperties; fill: string }) => (
  <svg viewBox="0 0 60 70" className="absolute" style={style} aria-hidden>
    <path d="M30 3 L56 12 V34 C56 50 44 62 30 67 C16 62 4 50 4 34 V12 Z" fill={fill} />
  </svg>
);

/** The scene on each wrapper: our own flat cartoon footballers (the app's avatars, full body), invented kits only. */
function Scene({ kind }: { kind: PackKind }): ReactNode {
  switch (kind) {
    case "matchday":
      return (
        <>
          <Player c={kit("jersey_red", "skin_male_dark", "hair_short_twists")} seed={1} style={{ left: "-2%", bottom: "21%", width: "40%", transform: "rotate(-5deg)" }} />
          <Player c={kit("jersey_blue", "skin_male_white_alt", "hair_spiky")} seed={2} style={{ right: "-2%", bottom: "21%", width: "40%", transform: "rotate(5deg)" }} />
          <Player c={kit("jersey_green", "skin_male_white", "hair_boy_basic")} seed={0} pose={celebratePose(0.5)} style={{ left: "28%", bottom: "25%", width: "44%", zIndex: 2 }} />
          <Ball style={{ left: "40%", bottom: "20%", width: "16%", zIndex: 3 }} />
        </>
      );
    case "road":
      return (
        <>
          <div className="absolute inset-x-0 bottom-[20%] h-[22%]" style={{ background: "linear-gradient(180deg,transparent,rgba(92,225,255,0.35))", clipPath: "polygon(38% 0,62% 0,100% 100%,0 100%)" }} />
          <Player c={kit("jersey_red", "skin_male_dark_alt", "hair_cornrows")} seed={3} pose={runPose(0.35, 1)} style={{ left: "20%", bottom: "23%", width: "50%", transform: "rotate(8deg)", zIndex: 2 }} />
          <Ball style={{ left: "60%", bottom: "22%", width: "14%", zIndex: 3 }} />
          {[0, 1, 2].map((i) => (
            <div key={i} className="absolute h-[1.4cqw] rounded-full bg-white/60" style={{ left: "4%", width: `${18 - i * 4}%`, bottom: `${48 + i * 7}%` }} />
          ))}
        </>
      );
    case "rank":
      return (
        <>
          <Shield fill="rgba(255,255,255,0.13)" style={{ left: "20%", top: "18%", width: "60%" }} />
          <Player c={kit("jersey_retro_keeper", "skin_male_white", "hair_side_part")} seed={4} pose={divePose(0.9)} gloves
            style={{ left: "16%", bottom: "24%", width: "46%", transform: "rotate(-38deg)", transformOrigin: "50% 60%", zIndex: 2 }} />
          <Ball style={{ right: "10%", top: "30%", width: "14%", zIndex: 3 }} />
        </>
      );
    case "legends":
      return (
        <>
          <Player c={kit("jersey_violet", "skin_male_dark", "hair_buzz")} seed={5} style={{ left: "-6%", bottom: "22%", width: "38%", filter: "brightness(0)", opacity: 0.5 }} />
          <Player c={kit("jersey_violet", "skin_male_white", "hair_wave")} seed={6} style={{ right: "-6%", bottom: "22%", width: "38%", filter: "brightness(0)", opacity: 0.5 }} />
          <Player c={kit("jersey_gold_champion", "skin_male_white_alt", "hair_curly_crop")} seed={7} style={{ left: "27%", bottom: "21%", width: "46%", zIndex: 2 }} />
          <Trophy style={{ left: "39%", top: "11%", width: "22%", zIndex: 3 }} />
        </>
      );
  }
}

/**
 * A closed Panini pack, drawn: a crinkled foil wrapper with crimped seals, the pack's colours and pattern, a cartoon
 * scene, a "5 cards" badge and the title band. Fills its box; give the box a 5:7 aspect.
 */
export function PackFront({ kind = "matchday", count = 5, className, style }: { kind?: PackKind; count?: number; className?: string; style?: CSSProperties }) {
  const { t } = useLocale();
  const look = LOOKS[kind];
  return (
    <div className={className} style={{ containerType: "inline-size", ...style }} aria-hidden data-pack-kind={kind}>
      <div className="relative size-full overflow-hidden" style={{ clipPath: CRIMP, background: look.body }}>
        <div className="absolute inset-0" style={{ background: look.pattern }} />
        <div className="absolute inset-0" style={{ background: "radial-gradient(ellipse 45% 25% at 8% 6%,rgba(255,255,255,0.45),transparent 70%),radial-gradient(ellipse 45% 25% at 92% 6%,rgba(255,255,255,0.45),transparent 70%)" }} />
        <Scene kind={kind} />

        <div className="absolute inset-x-0 bottom-[6%] [@container(max-width:55px)]:[&>div:not(:first-child)]:hidden z-10 flex h-[17%] flex-col items-center justify-center" style={{ background: look.band }}>
          <div className="absolute inset-x-0 top-0 h-[1.6cqw]" style={{ background: look.accent }} />
          <div className="font-poppins text-[10cqw] font-black leading-none tracking-[0.04em]" style={{ color: look.accent }}>SHMANINI</div>
          <div className="mt-[1.2cqw] font-poppins text-[5.4cqw] font-extrabold uppercase leading-none tracking-[0.22em] text-white/85">{t(`stickers.packs.${kind}` as never)}</div>
        </div>

        <div className="absolute right-[5%] top-[9.5%] [@container(max-width:55px)]:hidden z-10 flex size-[22cqw] flex-col items-center justify-center rounded-full border-[1.4cqw]" style={{ background: look.band, borderColor: look.accent }}>
          <span className="font-poppins text-[10cqw] font-black leading-none" style={{ color: look.accent }}>{count}</span>
          <span className="font-poppins text-[3.6cqw] font-extrabold uppercase leading-none tracking-[0.08em] text-white">{t("stickers.packCardsWord")}</span>
        </div>
        <div className="absolute left-[5%] top-[10%] [@container(max-width:55px)]:hidden z-10 rounded-[2cqw] px-[2.4cqw] py-[1cqw] font-poppins text-[6cqw] font-black leading-none" style={{ background: look.accent, color: look.band }}>S3</div>

        <div className="absolute inset-x-0 top-0 z-20 h-[7%]" style={{ background: look.seal }} />
        <div className="absolute inset-x-0 bottom-0 z-20 h-[6%]" style={{ background: look.seal }} />
        <div className="pointer-events-none absolute inset-0 z-30" style={{ background: "linear-gradient(90deg,rgba(0,0,0,0.28) 0%,transparent 9%,transparent 91%,rgba(0,0,0,0.28) 100%)" }} />
        <div className="pointer-events-none absolute inset-0 z-30 mix-blend-screen" style={{ background: "linear-gradient(115deg,transparent 22%,rgba(255,255,255,0.32) 34%,transparent 44%,transparent 62%,rgba(255,255,255,0.18) 70%,transparent 78%)" }} />
        <div className="pointer-events-none absolute inset-0 z-30 opacity-60" style={{ background: "repeating-linear-gradient(100deg,transparent 0 9cqw,rgba(255,255,255,0.07) 9cqw 9.6cqw,transparent 9.6cqw 17cqw),repeating-linear-gradient(80deg,transparent 0 13cqw,rgba(0,0,0,0.06) 13cqw 13.5cqw)" }} />
      </div>
    </div>
  );
}

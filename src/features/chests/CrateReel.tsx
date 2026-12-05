"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { motion, useReducedMotion, type Transition } from "motion/react";

import { ItemThumb } from "@/features/profile/season3/collection/ItemThumb";
import { TICKET_STRIPES } from "@/features/season-road/SeasonRoadBanners";
import type { AvatarCustomization } from "@/types/game";
import { cn } from "@/lib/utils";
import { useShowingMoment } from "@/stores/moment.store";
import { useLocale } from "@/contexts/LocaleContext";
import type { MessageKey } from "@/lib/i18n/messages";
import { CRATE_BAND, RARITY_COLOR } from "./chests";
import type { Crate, CrateItem } from "./crates.api";

/** The draw's night backdrop (#070D1F), as RGB channels so it takes an alpha. */
const NIGHT = "7 13 31";

type Phase = "stir" | "reach" | "grab" | "lift" | "present" | "open" | "slip";
const ORDER: readonly Phase[] = ["stir", "reach", "grab", "lift", "present", "open", "slip"];
/** How long each phase lasts before the next one starts (ms); `slip` holds before the unlock moment takes over. */
const LENGTH: Record<Phase, number> = { stir: 650, reach: 700, grab: 250, lift: 750, present: 500, open: 500, slip: 1300 };

const BOWL = { cx: 180, rim: 196, r: 128 };
const BALL_R = 18;
/** The balls in the bowl, back row first; `PICK` is the one the hand takes. */
const BALLS: ReadonlyArray<readonly [number, number]> = [
  [92, 232], [134, 236], [176, 238], [218, 236], [260, 232],
  [106, 268], [146, 272], [188, 274], [228, 270], [262, 264],
  [134, 302], [174, 306], [214, 302],
];
const PICK = 2;
const HELD = { x: 180, y: 78 };

const after = (p: Phase, q: Phase) => ORDER.indexOf(p) >= ORDER.indexOf(q);

/**
 * The cup draw (owner 12-05, "like the Champions League draw"): balls stir in a glass bowl, a hand takes one, lifts
 * it, the ball twists open and the slip inside shows the prize. The server already drew the prize; the ball the hand
 * takes is only the picture of it. Same props as the old reel, so the store's opening flow is unchanged.
 */
export function CrateReel({ crate, title, prize, nameOf, owner, skipLabel, onDone }: {
  crate: Crate;
  title: string;
  prize: CrateItem;
  nameOf: (item: CrateItem) => string;
  owner: AvatarCustomization | null;
  skipLabel: string;
  specialLabel?: string;
  onDone: () => void;
}) {
  useShowingMoment("moment");
  const { t } = useLocale();
  const reduce = useReducedMotion() ?? false;
  const [phase, setPhase] = useState<Phase>(reduce ? "slip" : "stir");
  const shell = CRATE_BAND[crate.id] ?? "#AEB7C2";
  const inside = RARITY_COLOR[prize.rarity];

  useEffect(() => {
    const next = ORDER[ORDER.indexOf(phase) + 1];
    const t = setTimeout(next ? () => setPhase(next) : onDone, reduce && !next ? 900 : LENGTH[phase]);
    return () => clearTimeout(t);
  }, [phase, onDone, reduce]);

  // Each ball rolls a little while the bowl is stirred, each on its own beat.
  const wobble = useMemo(() => BALLS.map((_, i) => ({ x: [0, (i % 2 ? 1 : -1) * 6, (i % 3) - 1, 0], y: [0, -8 - (i % 4) * 2, 2, 0], delay: (i % 5) * 0.05 })), []);
  const stirring = phase === "stir" || phase === "reach";

  const ease: Transition = { duration: 0.6, ease: [0.3, 0.7, 0.2, 1] };
  const [px, py] = BALLS[PICK]!;
  const hand = phase === "stir" ? { x: 330, y: -170, opacity: 1 }
    : phase === "reach" || phase === "grab" ? { x: px, y: py, opacity: 1 }
    : phase === "lift" ? { ...HELD, opacity: 1 }
    : { x: 360, y: -190, opacity: 0 };
  const ball = after(phase, "present") ? { x: HELD.x, y: HELD.y + 10, scale: 1.9 } : after(phase, "lift") ? { ...HELD, scale: 1 } : { x: px, y: py, scale: 1 };
  const opened = after(phase, "open");

  if (typeof document === "undefined") return null;
  return createPortal(
    <div className="fixed inset-0 z-[110] flex flex-col items-center justify-center font-poppins text-white" style={{ backgroundColor: `rgb(${NIGHT} / 0.96)`, backgroundImage: TICKET_STRIPES }}
      role="dialog" aria-modal="true" aria-label={title} data-crate-reel data-draw-phase={phase}>
      <div className="mb-2 text-[12px] font-bold uppercase tracking-[0.24em] text-white/60">{title}</div>
      <div className="relative w-[min(380px,92vw)]" style={{ aspectRatio: "360 / 400" }}>
        <svg viewBox="0 0 360 400" className={cn("absolute inset-0 size-full overflow-visible transition-opacity duration-500", phase === "slip" && "opacity-30")} aria-hidden>
          {/* Stand */}
          <rect x="166" y="322" width="28" height="30" fill={shell} opacity="0.85" />
          <rect x="116" y="350" width="128" height="12" rx="6" fill="#FFFFFF" opacity="0.18" />
          {/* Glass, back half */}
          <path d={`M${BOWL.cx - BOWL.r} ${BOWL.rim} A${BOWL.r} ${BOWL.r} 0 0 0 ${BOWL.cx + BOWL.r} ${BOWL.rim} Z`} fill="#FFFFFF" fillOpacity="0.05" />
          <ellipse cx={BOWL.cx} cy={BOWL.rim} rx={BOWL.r} ry="15" fill="none" stroke="#FFFFFF" strokeOpacity="0.18" strokeWidth="2" />
          {/* Balls */}
          {BALLS.map(([x, y], i) => i === PICK ? null : (
            <motion.g key={i} initial={false} animate={stirring && !reduce ? { x: wobble[i]!.x, y: wobble[i]!.y } : { x: 0, y: 0 }}
              transition={stirring ? { duration: 0.55, repeat: 1, delay: wobble[i]!.delay, ease: "easeInOut" } : { duration: 0.3 }}>
              <DrawBall x={x} y={y} shell={shell} />
            </motion.g>
          ))}
          {/* Glass, front: outline and one flat highlight */}
          <path d={`M${BOWL.cx - BOWL.r} ${BOWL.rim} A${BOWL.r} ${BOWL.r} 0 0 0 ${BOWL.cx + BOWL.r} ${BOWL.rim}`} fill="none" stroke="#FFFFFF" strokeOpacity="0.35" strokeWidth="2.5" />
          <path d={`M${BOWL.cx - BOWL.r + 22} ${BOWL.rim + 30} A${BOWL.r - 24} ${BOWL.r - 24} 0 0 0 ${BOWL.cx - 40} ${BOWL.rim + BOWL.r - 16}`} fill="none" stroke="#FFFFFF" strokeOpacity="0.22" strokeWidth="5" strokeLinecap="round" />
          <path d={`M${BOWL.cx - BOWL.r} ${BOWL.rim} A${BOWL.r} 15 0 0 0 ${BOWL.cx + BOWL.r} ${BOWL.rim}`} fill="none" stroke={shell} strokeWidth="7" strokeLinecap="round" />

          {/* The drawn ball: taken by the hand, lifted, then it twists open */}
          {phase !== "slip" && (
            <motion.g initial={false} animate={{ x: ball.x, y: ball.y, scale: ball.scale }} transition={phase === "lift" ? { duration: 0.7, ease: [0.4, 0, 0.2, 1] } : ease}>
              <circle r={BALL_R - 3} fill={inside} opacity={opened ? 1 : 0} />
              <motion.path d={`M${-BALL_R} 0 A${BALL_R} ${BALL_R} 0 0 1 ${BALL_R} 0 Z`} fill={shell} initial={false}
                animate={opened ? { rotate: -35, y: -18, x: -6, opacity: 0 } : { rotate: 0, y: 0, x: 0, opacity: 1 }} transition={{ duration: 0.45 }} />
              <motion.path d={`M${-BALL_R} 0 A${BALL_R} ${BALL_R} 0 0 0 ${BALL_R} 0 Z`} fill={shell} initial={false}
                animate={opened ? { rotate: 20, y: 16, x: 4, opacity: 0 } : { rotate: 0, y: 0, x: 0, opacity: 1 }} transition={{ duration: 0.45 }} style={{ filter: "brightness(0.82)" }} />
              {!opened && <line x1={-BALL_R} y1="0" x2={BALL_R} y2="0" stroke="#000" strokeOpacity="0.25" strokeWidth="1.5" />}
              {!opened && <ellipse cx="-6" cy="-8" rx="5" ry="3" fill="#FFFFFF" opacity="0.45" />}
            </motion.g>
          )}

          {/* The hand: a suit sleeve, a cuff and a hand reaching in from the top right */}
          <motion.g initial={false} animate={hand} transition={phase === "lift" ? { duration: 0.7, ease: [0.4, 0, 0.2, 1] } : { duration: 0.65, ease: [0.3, 0.7, 0.2, 1] }}>
            <Hand closed={phase !== "stir" && phase !== "reach"} />
          </motion.g>
        </svg>

        {/* The slip from inside the ball: the prize */}
        {phase === "slip" && (
          <motion.div className="absolute left-1/2 top-[6%] w-[220px] -translate-x-1/2 overflow-hidden rounded-[14px] bg-white text-[#0B1430]"
            initial={reduce ? false : { scaleY: 0.08, opacity: 0, y: 40 }} animate={{ scaleY: 1, opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: [0.2, 0.8, 0.2, 1] }}
            style={{ originY: 0.5 }} data-reel-tile="prize">
            <div className="h-[6px]" style={{ backgroundColor: inside }} />
            <div className="mx-auto mt-3 h-[120px] w-[150px]"><ItemThumb entry={prize} owner={owner} still /></div>
            <div className="px-4 pb-4 pt-2 text-center">
              <div className="text-[18px] font-black uppercase leading-tight">{nameOf(prize)}</div>
              <div className="mt-1 text-[11px] font-bold uppercase tracking-[0.18em]" style={{ color: inside === RARITY_COLOR.common ? "#5B6573" : inside }}>{t(`store.rarity.${prize.rarity}` as MessageKey)}</div>
            </div>
          </motion.div>
        )}
      </div>
      {phase !== "slip" && (
        <button type="button" onClick={() => setPhase("slip")} autoFocus
          className="mt-4 h-10 rounded-full bg-white/10 px-5 text-[12px] font-bold uppercase tracking-wide text-white/80 hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60" data-crate-skip>
          {skipLabel}
        </button>
      )}
    </div>,
    document.body,
  );
}

/** A closed draw ball: two halves in the draw's colour with a seam and one flat highlight. */
function DrawBall({ x, y, shell }: { x: number; y: number; shell: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r={BALL_R} fill={shell} />
      <path d={`M${-BALL_R} 0 A${BALL_R} ${BALL_R} 0 0 0 ${BALL_R} 0 Z`} fill="#000" opacity="0.16" />
      <line x1={-BALL_R} y1="0" x2={BALL_R} y2="0" stroke="#000" strokeOpacity="0.25" strokeWidth="1.5" />
      <ellipse cx="-6" cy="-8" rx="5" ry="3" fill="#FFFFFF" opacity="0.45" />
    </g>
  );
}

/** Drawn around the grip point (0, 0): the ball sits between thumb and fingers. */
function Hand({ closed }: { closed: boolean }) {
  return (
    <g>
      <path d="M26 -46 L250 -300 L330 -240 L64 -14 Z" fill="#1B2540" />
      <path d="M18 -40 L40 -62 L70 -30 L48 -8 Z" fill="#F4F6FA" />
      <g fill="#E2A982">
        <ellipse cx="20" cy="-22" rx="22" ry="17" transform="rotate(-38 20 -22)" />
        <rect x={closed ? -10 : -16} y="-10" width="30" height="9" rx="4.5" transform={`rotate(${closed ? 20 : 35} 4 -6)`} />
        <rect x={closed ? -6 : -12} y="-1" width="28" height="9" rx="4.5" transform={`rotate(${closed ? 28 : 45} 8 3)`} />
        <rect x="-4" y="-30" width="24" height="10" rx="5" transform={`rotate(${closed ? -70 : -50} 8 -25)`} />
      </g>
    </g>
  );
}

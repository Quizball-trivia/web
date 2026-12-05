"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { motion, useReducedMotion } from "motion/react";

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

type Phase = "enter" | "shuffle" | "reach" | "grab" | "lift" | "present" | "open" | "slip";
const ORDER: readonly Phase[] = ["enter", "shuffle", "reach", "grab", "lift", "present", "open", "slip"];
/** How long each phase lasts before the next one starts (ms); `slip` holds before the unlock moment takes over. */
const LENGTH: Record<Phase, number> = { enter: 550, shuffle: 2600, reach: 450, grab: 300, lift: 750, present: 500, open: 500, slip: 1300 };
const SHUFFLE_S = LENGTH.shuffle / 1000;

const BOWL = { cx: 180, rim: 196, r: 128 };
const BALL_R = 18;
/** The balls in the bowl, back row first. */
const BALLS: ReadonlyArray<readonly [number, number]> = [
  [92, 232], [134, 236], [176, 238], [218, 236], [260, 232],
  [106, 268], [146, 272], [188, 274], [228, 270], [262, 264],
  [134, 302], [174, 306], [214, 302],
];
/** The hand may take any ball it can reach: the back two rows. */
const REACHABLE = 10;
const HELD = { x: 180, y: 78 };
/** Where the hand stirs: a flat circle just under the rim. */
const STIR = { x: 180, y: 236, rx: 58, ry: 14 };
const STEPS = 12;
/** Laps in one shuffle: the balls roll round twice, the hand stirs three times. */
const BALL_LAPS = 2;
const STIR_LAPS = 3;

const after = (p: Phase, q: Phase) => ORDER.indexOf(p) >= ORDER.indexOf(q);
const halfWidth = (y: number) => Math.sqrt(Math.max(0, BOWL.r ** 2 - (y - BOWL.rim) ** 2)) - BALL_R - 2;

/**
 * The shuffle: every ball rolls along its row inside the glass (rows turn opposite ways, as a stirring hand pushes
 * them), bouncing a little, and is back on its spot at the end. Offsets from the ball's own spot.
 */
function shuffleOf(x: number, y: number, i: number): { x: number[]; y: number[] } {
  const span = halfWidth(y);
  const start = Math.asin(Math.max(-1, Math.min(1, (x - BOWL.cx) / span)));
  const way = Math.round((y - 232) / 36) % 2 === 0 ? 1 : -1;
  const xs: number[] = [];
  const ys: number[] = [];
  const last = STEPS * BALL_LAPS;
  for (let k = 0; k <= last; k++) {
    const t = (k / STEPS) * Math.PI * 2;
    xs.push(BOWL.cx + span * Math.sin(start + way * t) - x);
    ys.push(k === 0 || k === last ? 0 : -Math.abs(Math.sin(t * 2 + i)) * 12);
  }
  return { x: xs, y: ys };
}

/**
 * The cup draw (owner 12-05, "like the Champions League draw"): a hand comes in, stirs the balls in a glass bowl,
 * takes one, lifts it, the ball twists open and the slip inside shows the prize. The server already drew the prize;
 * the ball the hand takes is only the picture of it. Same props as the old reel, so the store's opening flow is unchanged.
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
  const [phase, setPhase] = useState<Phase>(reduce ? "slip" : "enter");
  const shell = CRATE_BAND[crate.id] ?? "#AEB7C2";
  const inside = RARITY_COLOR[prize.rarity];
  // A different ball each draw (only the picture: the server already drew the prize).
  const [pick] = useState(() => Math.floor(Math.random() * REACHABLE));

  useEffect(() => {
    const next = ORDER[ORDER.indexOf(phase) + 1];
    const timer = setTimeout(next ? () => setPhase(next) : onDone, reduce && !next ? 900 : LENGTH[phase]);
    return () => clearTimeout(timer);
  }, [phase, onDone, reduce]);

  const shuffles = useMemo(() => BALLS.map(([x, y], i) => shuffleOf(x, y, i)), []);
  const stirPath = useMemo(() => {
    const xs: number[] = [];
    const ys: number[] = [];
    for (let k = 0; k <= STEPS * STIR_LAPS; k++) {
      const a = (k / STEPS) * Math.PI * 2;
      xs.push(STIR.x + STIR.rx * Math.cos(a));
      ys.push(STIR.y + STIR.ry * Math.sin(a));
    }
    return { x: xs, y: ys };
  }, []);
  const shuffling = phase === "shuffle";

  const [px, py] = BALLS[pick]!;
  const hand = phase === "enter" ? { x: STIR.x + STIR.rx, y: STIR.y, opacity: 1 }
    : phase === "shuffle" ? { x: stirPath.x, y: stirPath.y, opacity: 1 }
    : phase === "reach" || phase === "grab" ? { x: px, y: py, opacity: 1 }
    : phase === "lift" ? { ...HELD, opacity: 1 }
    : { x: 380, y: -200, opacity: 0 };
  const handMove = phase === "shuffle" ? { duration: SHUFFLE_S, ease: "linear" as const }
    : phase === "lift" ? { duration: 0.7, ease: [0.4, 0, 0.2, 1] as const }
    : { duration: 0.5, ease: [0.3, 0.7, 0.2, 1] as const };
  const ball = after(phase, "present") ? { x: HELD.x, y: HELD.y + 10, scale: 1.9 } : after(phase, "lift") ? { ...HELD, scale: 1 } : { x: px, y: py, scale: 1 };
  const opened = after(phase, "open");
  const grip = phase === "grab" || phase === "lift";

  if (typeof document === "undefined") return null;
  return createPortal(
    <div className="fixed inset-0 z-[110] flex flex-col items-center justify-center font-poppins text-white" style={{ backgroundColor: `rgb(${NIGHT} / 0.96)`, backgroundImage: TICKET_STRIPES }}
      role="dialog" aria-modal="true" aria-label={title} data-crate-reel data-draw-phase={phase}>
      <div className="mb-2 text-[12px] font-bold uppercase tracking-[0.24em] text-white/60">{title}</div>
      <div className="relative w-[min(380px,92vw)]" style={{ aspectRatio: "360 / 400" }}>
        <svg viewBox="0 0 360 400" className={cn("absolute inset-0 size-full overflow-visible transition-opacity duration-500", phase === "slip" && "opacity-30")} aria-hidden>
          <defs>
            <clipPath id="draw-bowl-inside">
              <path d={`M${BOWL.cx - BOWL.r} ${BOWL.rim - 40} H${BOWL.cx + BOWL.r} V${BOWL.rim} A${BOWL.r} ${BOWL.r} 0 0 1 ${BOWL.cx - BOWL.r} ${BOWL.rim} Z`} />
            </clipPath>
          </defs>
          {/* Stand */}
          <path d="M168 322 L192 322 L198 350 L162 350 Z" fill={shell} opacity="0.9" />
          <rect x="112" y="348" width="136" height="12" rx="6" fill={shell} opacity="0.55" />
          {/* The bowl rocks a little while it is stirred */}
          <motion.g initial={false} animate={shuffling ? { rotate: [0, -1.5, 1.5, -1, 1, 0] } : { rotate: 0 }} transition={{ duration: SHUFFLE_S }} style={{ originX: "180px", originY: "350px" }}>
            <path d={`M${BOWL.cx - BOWL.r} ${BOWL.rim} A${BOWL.r} ${BOWL.r} 0 0 0 ${BOWL.cx + BOWL.r} ${BOWL.rim} Z`} fill="#FFFFFF" fillOpacity="0.05" />
            <ellipse cx={BOWL.cx} cy={BOWL.rim} rx={BOWL.r} ry="15" fill="none" stroke="#FFFFFF" strokeOpacity="0.18" strokeWidth="2" />
            {/* Balls: they roll round the bowl while it is stirred */}
            <g clipPath="url(#draw-bowl-inside)">
              {BALLS.map(([x, y], i) => (
                <motion.g key={i} initial={false} animate={shuffling ? shuffles[i]! : { x: 0, y: 0 }}
                  transition={shuffling ? { duration: SHUFFLE_S, ease: "easeInOut" } : { duration: 0.25 }}>
                  {(i !== pick || phase === "enter" || phase === "shuffle") && <DrawBall x={x} y={y} shell={shell} />}
                </motion.g>
              ))}
            </g>
            {/* Glass, front: outline, one flat highlight, the coloured rim */}
            <path d={`M${BOWL.cx - BOWL.r} ${BOWL.rim} A${BOWL.r} ${BOWL.r} 0 0 0 ${BOWL.cx + BOWL.r} ${BOWL.rim}`} fill="none" stroke="#FFFFFF" strokeOpacity="0.35" strokeWidth="2.5" />
            <path d={`M${BOWL.cx - BOWL.r + 22} ${BOWL.rim + 30} A${BOWL.r - 24} ${BOWL.r - 24} 0 0 0 ${BOWL.cx - 40} ${BOWL.rim + BOWL.r - 16}`} fill="none" stroke="#FFFFFF" strokeOpacity="0.2" strokeWidth="5" strokeLinecap="round" />
            <path d={`M${BOWL.cx - BOWL.r} ${BOWL.rim} A${BOWL.r} 15 0 0 0 ${BOWL.cx + BOWL.r} ${BOWL.rim}`} fill="none" stroke={shell} strokeWidth="7" strokeLinecap="round" />
          </motion.g>

          {/* The drawn ball: taken by the hand, lifted, then it twists open */}
          {after(phase, "reach") && phase !== "slip" && (
            <motion.g initial={false} animate={{ x: ball.x, y: ball.y, scale: ball.scale }} transition={phase === "lift" ? { duration: 0.7, ease: [0.4, 0, 0.2, 1] } : { duration: 0.5, ease: [0.3, 0.7, 0.2, 1] }}>
              <circle r={BALL_R - 3} fill={inside} opacity={opened ? 1 : 0} />
              <motion.path d={`M${-BALL_R} 0 A${BALL_R} ${BALL_R} 0 0 1 ${BALL_R} 0 Z`} fill={shell} initial={false}
                animate={opened ? { rotate: -35, y: -18, x: -6, opacity: 0 } : { rotate: 0, y: 0, x: 0, opacity: 1 }} transition={{ duration: 0.45 }} />
              <motion.path d={`M${-BALL_R} 0 A${BALL_R} ${BALL_R} 0 0 0 ${BALL_R} 0 Z`} fill={shell} initial={false}
                animate={opened ? { rotate: 20, y: 16, x: 4, opacity: 0 } : { rotate: 0, y: 0, x: 0, opacity: 1 }} transition={{ duration: 0.45 }} style={{ filter: "brightness(0.84)" }} />
              {!opened && <line x1={-BALL_R} y1="0" x2={BALL_R} y2="0" stroke="#000" strokeOpacity="0.25" strokeWidth="1.5" />}
              {!opened && <ellipse cx="-6" cy="-8" rx="5" ry="3" fill="#FFFFFF" opacity="0.45" />}
            </motion.g>
          )}

          {/* The hand: comes in from the top right, stirs, picks */}
          <motion.g initial={{ x: 400, y: -220, opacity: 1 }} animate={hand} transition={handMove}>
            <Hand grip={grip} />
          </motion.g>
          {/* While the hand is inside the bowl, the front of the glass and the rim pass in front of its wrist */}
          {(phase === "shuffle" || phase === "reach" || phase === "grab") && (
            <motion.g initial={false} animate={shuffling ? { rotate: [0, -1.5, 1.5, -1, 1, 0] } : { rotate: 0 }} transition={{ duration: SHUFFLE_S }} style={{ originX: "180px", originY: "350px" }} pointerEvents="none">
              <path d={`M${BOWL.cx - BOWL.r} ${BOWL.rim} A${BOWL.r} 15 0 0 0 ${BOWL.cx + BOWL.r} ${BOWL.rim}`} fill="none" stroke={shell} strokeWidth="7" strokeLinecap="round" />
            </motion.g>
          )}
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

const SKIN = "#E9B48E";
const SKIN_SHADE = "#D29A74";
const SLEEVE = "#22305A";
const SLEEVE_SHADE = "#1A2648";
const CUFF = "#F2F4F8";

/** One finger hanging from the knuckles at (x, -24): straight when open, curled round the ball when gripping. */
function Finger({ x, length, spread, grip }: { x: number; length: number; spread: number; grip: boolean }) {
  const bend = grip ? -x * 1.1 : spread;
  const reach = grip ? length - 6 : length;
  return (
    <g transform={`rotate(${bend} ${x} -24)`}>
      <rect x={x - 4.5} y={-26} width="9" height={reach} rx="4.5" fill={SKIN} />
      <rect x={x - 4.5} y={-26 + reach - 7} width="9" height="7" rx="3.5" fill={SKIN_SHADE} />
    </g>
  );
}

/**
 * A hand drawn pointing down with the grip point (0, 0) at the ball's centre, turned so the arm comes in from the top
 * right: suit sleeve with its shaded side, a shirt cuff with a link, the back of the hand, four fingers and a thumb.
 */
function Hand({ grip }: { grip: boolean }) {
  return (
    <g transform="rotate(32)">
      <path d="M-27 -330 L33 -330 L25 -64 L-23 -64 Z" fill={SLEEVE} />
      <path d="M13 -330 L33 -330 L25 -64 L11 -64 Z" fill={SLEEVE_SHADE} />
      <rect x="-22" y="-70" width="44" height="18" rx="3" fill={CUFF} />
      <rect x="10" y="-64" width="6" height="6" rx="1.5" fill="#C9A44C" />
      <g transform={`rotate(${grip ? 32 : 8} -18 -38)`}>
        <rect x="-24" y="-40" width="11" height="28" rx="5.5" fill={SKIN_SHADE} />
      </g>
      <path d="M-18 -54 C-24 -46 -25 -34 -23 -24 L23 -24 C25 -34 24 -46 18 -54 Z" fill={SKIN} />
      <path d="M8 -54 L18 -54 C24 -46 25 -34 23 -24 L12 -24 Z" fill={SKIN_SHADE} opacity="0.55" />
      <Finger x={-16} length={26} spread={-10} grip={grip} />
      <Finger x={-5.5} length={31} spread={-3} grip={grip} />
      <Finger x={5.5} length={31} spread={3} grip={grip} />
      <Finger x={16} length={25} spread={10} grip={grip} />
    </g>
  );
}

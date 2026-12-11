"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

import { useFlairCopy } from "@/features/flair/copy";
import { fill, useRoadCopy } from "./copy";
import { ItemBeat } from "./ItemBeat";
import { usePassCopy } from "./passCopy";
import { RewardFit, rewardName } from "./RoadRewardArt";
import { useRoad } from "./useRoad";
import { setPassMoments, usePassMoments } from "./usePass";
import s from "./passUnlock.module.css";
import { useShowingMoment } from "@/stores/moment.store";

const HEAD = { fontFamily: "'Poppins', sans-serif", fontWeight: 800, letterSpacing: "0", lineHeight: 1 } as const;
const OUT = [0.16, 1, 0.3, 1] as const;

/** Seconds: the stand raises its cards, then the cosmetics leave their seats for their slots in three waves, then the words. */
const T = { items: 0.85, wave: 0.28, stagger: 0.04, flight: 0.55, words: 2.05 };
const WAVE = (i: number) => (i < 5 ? 0 : i < 9 ? 1 : 2);
const IN_WAVE = (i: number) => (i < 5 ? i : i < 9 ? i - 5 : i - 9);

/* ── the signature: a stand raises the Premium tifo ───────────────────── */

const COLS = 37;
const ROWS = 11;
const CW = 14;
const CH = 18;
const NAVY = ["#14275E", "#18306F"] as const;
const GOLD = "#FFD23F";
const WHITE = "#F7F9F8";
const SKIN = ["#F2C9A0", "#D9A47A", "#B97E56", "#8C5A3C"] as const;

/** "S3" drawn for the stand, 7 rows: an S with a stepped diagonal, so it never reads as a 5. */
const GLYPHS = {
  S: [".###.", "#...#", "#....", ".###.", "....#", "#...#", ".###."],
  "3": ["####.", "....#", "....#", ".###.", "....#", "....#", "####."],
} as const;
const TEXT = ["S", "3"] as const;

type Seat = { c: number; r: number; fill: string; skin: string; delay: number };

const STAR_PTS = Array.from({ length: 10 }, (_, i) => {
  const a = ((-90 + i * 36) * Math.PI) / 180;
  const rr = i % 2 ? 1.9 : 4.4;
  return [rr * Math.cos(a), rr * Math.sin(a)] as const;
});
function inStar(x: number, y: number): boolean {
  let inside = false;
  for (let i = 0, j = STAR_PTS.length - 1; i < STAR_PTS.length; j = i++) {
    const [xi, yi] = STAR_PTS[i]!;
    const [xj, yj] = STAR_PTS[j]!;
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/**
 * Every seat: a fan (head) holding a card. The stand goes up in three sections (left, middle, right, a beat apart),
 * each from its front row to its back row, the seats of a row a moment apart, like people.
 */
function seats(): Seat[] {
  const textW = TEXT.length * 6 - 1;
  const left = Math.floor((COLS - textW) / 2);
  const top = Math.floor((ROWS - 7) / 2);
  const starsAt = [left - 6, left + textW + 5];
  const out: Seat[] = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const g = Math.floor((c - left) / 6);
      const gc = (c - left) % 6;
      const glyph = c >= left && g >= 0 && g < TEXT.length && gc < 5 ? GLYPHS[TEXT[g]!] : null;
      const inText = glyph !== null && r >= top && r < top + 7 && glyph[r - top]![gc] === "#";
      const star = starsAt.some((cx) => inStar(c - cx, r - (ROWS - 1) / 2));
      const section = c < COLS / 3 ? 0 : c < (2 * COLS) / 3 ? 1 : 2;
      out.push({
        c,
        r,
        fill: inText ? GOLD : star ? WHITE : NAVY[(c + r) % 2]!,
        skin: SKIN[(c * 7 + r * 3) % SKIN.length]!,
        // Heads first (120 ms), then the three sections, front row to back.
        delay: 120 + section * 120 + (ROWS - 1 - r) * 26 + ((c * 37) % 5) * 10,
      });
    }
  }
  return out;
}

const SEATS = seats();

function Stand({ className }: { className?: string }) {
  return (
    <svg viewBox={`0 0 ${COLS * CW} ${ROWS * CH}`} className={className} aria-hidden data-pass-tifo>
      <rect width={COLS * CW} height={ROWS * CH} rx={6} fill="#0B1533" />
      {SEATS.map(({ c, r, fill: f, skin, delay }) => (
        <g key={`${c}-${r}`}>
          <circle cx={c * CW + CW / 2} cy={r * CH + CH * 0.4} r={CW * 0.27} fill={skin} opacity={0.9} />
          <g className={s.card} style={{ "--d": `${delay}ms` } as CSSProperties}>
            <rect x={c * CW + 1} y={r * CH + 1} width={CW - 2} height={CH - 4} rx={1.6} fill={f} />
            {/* The hands holding it up. */}
            <rect x={c * CW + 2} y={r * CH + CH - 4.4} width={3.4} height={3} rx={1.2} fill={skin} />
            <rect x={c * CW + CW - 5.4} y={r * CH + CH - 4.4} width={3.4} height={3} rx={1.2} fill={skin} />
          </g>
        </g>
      ))}
    </svg>
  );
}

/* ── the overlay ───────────────────────────────────────────────────────── */

/**
 * The purchase moment (about 2.5 s): a stand raises the Premium tifo, every cosmetic leaves it for its own level slot
 * and arrives the way that kind of item does (ItemBeat), then the words. Skip (button, Esc) at any point; reduced motion
 * shows the finished sheet. Closing runs the same beats on the Road's own tiles (`cascade`).
 */
export function PassUnlock() {
  const { unlock } = usePassMoments();
  const reduce = useReducedMotion() ?? false;
  const finish = useCallback(() => setPassMoments({ unlock: null, cascade: Date.now() }), []);
  const onTop = useShowingMoment("moment", unlock !== null);
  useEffect(() => {
    if (unlock === null) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onTop() && finish();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [unlock, finish, onTop]);
  if (typeof document === "undefined") return null;
  return createPortal(
    <AnimatePresence>{unlock !== null && <UnlockStage key={unlock} at={unlock} reduce={reduce} onDone={finish} />}</AnimatePresence>,
    document.body,
  );
}

function UnlockStage({ at, reduce, onDone }: { at: number; reduce: boolean; onDone: () => void }) {
  const { copy } = usePassCopy();
  const { copy: roadCopy, locale } = useRoadCopy();
  const { copy: flair } = useFlairCopy();
  const passItems = useRoad().road?.passItems ?? [];
  const stand = useRef<HTMLDivElement>(null);
  const slots = useRef<(HTMLLIElement | null)[]>([]);
  const [from, setFrom] = useState<{ x: number; y: number }[] | null>(null);

  // Where each cosmetic starts: a seat in the stand's front rows, spread along it in level order.
  useLayoutEffect(() => {
    const box = stand.current?.getBoundingClientRect();
    if (!box) return;
    const n = slots.current.length;
    setFrom(slots.current.map((el, i) => {
      const r = el?.getBoundingClientRect();
      const sx = box.left + box.width * ((i + 0.5) / n);
      const sy = box.top + box.height * (0.62 + 0.25 * ((i * 5) % 3) / 2);
      return r ? { x: sx - (r.left + r.width / 2), y: sy - (r.top + r.height / 2) } : { x: 0, y: 0 };
    }));
  }, []);

  const delayOf = (i: number) => (reduce ? 0 : T.items + WAVE(i) * T.wave + IN_WAVE(i) * T.stagger);
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.2 } }}
      transition={{ duration: 0.15 }}
      className="fixed inset-0 z-[95] flex flex-col items-center justify-center overflow-y-auto overflow-x-hidden bg-road-deep/[0.97] px-4 py-10"
      role="dialog"
      aria-modal="true"
      aria-label={copy.unlocked}
      data-pass-unlock
    >
      <button
        type="button"
        onClick={onDone}
        className="absolute right-2 top-2 flex h-11 min-w-11 items-center justify-center rounded-full px-4 font-poppins text-[12px] font-semibold uppercase tracking-[0.08em] text-white/55 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white sm:right-6 sm:top-6"
        data-pass-skip
      >
        {copy.skip}
      </button>

      <div ref={stand} className="w-full max-w-[560px]">
        <Stand className="block w-full" />
      </div>

      <ol className="mt-8 grid w-full max-w-[1180px] grid-cols-5 gap-x-2 gap-y-3 sm:mt-12 sm:grid-cols-[repeat(13,minmax(0,1fr))] sm:gap-x-3" data-pass-rail>
        {passItems.map(({ level, entry }, i) => {
          const reward = entry.reward;
          const slot = reward.kind === "item" ? reward.item.slot : reward.kind === "unknown" ? reward.slot : null;
          const late = slot === "frame" ? 0.22 : slot === "stadium" ? 0.32 : 0;
          const start = from?.[i];
          return (
            <li key={`${level}-${entry.server.key}`} ref={(el) => void (slots.current[i] = el)} className="flex flex-col items-center gap-1.5">
              <motion.div
                className="relative aspect-square w-full max-w-[88px]"
                initial={reduce || !start ? false : { x: start.x, y: start.y, scale: 0.35, opacity: 0 }}
                animate={{ x: 0, y: 0, scale: 1, opacity: 1 }}
                transition={{ delay: delayOf(i), duration: T.flight, ease: OUT, opacity: { delay: delayOf(i), duration: 0.12 } }}
              >
                <ItemBeat reward={reward} at={reduce ? null : at} delay={delayOf(i) + late} className="absolute inset-0">
                  <RewardFit reward={reward} hero={false} className="size-full" />
                </ItemBeat>
              </motion.div>
              <motion.span
                className="font-poppins text-[12px] font-semibold tabular-nums text-white/50"
                initial={reduce ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: delayOf(i) + T.flight, duration: 0.2 }}
                title={rewardName(reward, roadCopy, flair, locale)}
              >
                {fill(copy.level, { n: level })}
              </motion.span>
            </li>
          );
        })}
      </ol>

      <motion.div
        className="mt-7 text-center"
        initial={reduce ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: reduce ? 0 : T.words, duration: 0.3, ease: OUT }}
      >
        <p className="font-poppins text-[11px] font-bold uppercase tracking-[0.2em] text-brand-yellow">{copy.name} · {copy.premium}</p>
        <h2 className="mt-3 text-[28px] uppercase text-white sm:text-[40px]" style={HEAD}>{copy.unlocked}</h2>
        <p className="mt-2 font-poppins text-[13px] font-medium text-white/55">{fill(copy.rewardsUnlocked, { n: passItems.length })}</p>
        <button
          type="button"
          onClick={onDone}
          className="mt-6 h-11 rounded-full bg-brand-yellow px-8 font-poppins text-[13px] font-bold uppercase tracking-[0.08em] text-road-ink transition-[filter] hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-road-deep"
          data-pass-go
        >
          {copy.go}
        </button>
      </motion.div>
    </motion.div>
  );
}

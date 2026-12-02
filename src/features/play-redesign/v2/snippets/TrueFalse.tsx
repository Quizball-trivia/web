"use client";

import { motion } from "motion/react";
import { ArrowLeft, CheckCircle2, XCircle } from "lucide-react";

import { Presence } from "../snippetFrame";
import { useLoop } from "./kit";

/** The Play-page snapshot: loop step 1 (True locked in, the CORRECT! splash over the card). */
export const SNAPSHOT_AT = 1;

/** The daily screens' bg-pattern.webp, drawn as a few dark shapes (the image itself is too heavy for ~30 cards). */
function Backdrop() {
  return (
    <svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full" aria-hidden>
      <rect width="320" height="200" fill="#0F1420" />
      <g fill="#111111">
        <path d="M-10 26 L64 -8 L148 18 L122 52 L60 38 L6 72Z" />
        <path d="M184 -10 L262 8 L332 58 L302 92 L232 52 L192 42Z" />
        <path d="M24 124 L108 92 L170 132 L140 172 L80 152 L14 188Z" />
        <path d="M214 128 L300 110 L332 172 L284 212 L240 172Z" />
      </g>
    </svg>
  );
}

const CARDS = [
  { text: "Brannick once played in goal for Valdora.", truth: true, pick: true },
  { text: "Port Arlen have never been relegated from the top flight.", truth: false, pick: true },
  { text: "Vidal scored in three straight cup finals for Kestrel.", truth: true, pick: true },
];

/** DailyChallengeHeader: back circle, the blue counter pill and the blue timer pill. */
function Header({ label, time }: { label: string; time: number }) {
  return (
    <div className="flex h-[30px] items-stretch gap-2 pr-[36px]">
      <span className="flex size-[30px] shrink-0 items-center justify-center rounded-full bg-white/[0.06] text-white/75"><ArrowLeft className="size-4" /></span>
      <span className="flex flex-1 items-center justify-center rounded-[12px] bg-brand-blue text-[13px] font-semibold leading-none text-white">{label}</span>
      <span className="flex w-[44px] items-center justify-center rounded-[12px] bg-brand-blue text-[13px] font-semibold tabular-nums leading-none text-white">{String(time).padStart(2, "0")}</span>
    </div>
  );
}

export function TrueFalse() {
  const s = useLoop(9, 650);
  const i = Math.floor(s / 3) % CARDS.length;
  const phase = s % 3;
  const card = CARDS[i];
  const answered = phase >= 1;
  const right = card.pick === card.truth;
  const correct = [3, 4, 4][i] + (answered && right ? 1 : 0);
  return (
    <div className="relative h-full overflow-hidden text-white">
      <Backdrop />
      <div className="relative flex h-full flex-col px-3 pt-2.5">
        <Header label={`Question ${i + 4}/10`} time={12 - phase * 3} />
        <div className="relative mt-2">
          <Presence mode="popLayout">
            <motion.div key={i} initial={{ x: 30, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: -30, opacity: 0 }}
              className="flex h-[70px] items-center justify-center rounded-[18px] border border-white/10 bg-white/5 px-5 text-center text-[13px] font-bold leading-snug">
              {card.text}
            </motion.div>
          </Presence>
        </div>
        <div className="mt-2 grid h-[44px] grid-cols-2 gap-2">
          {[true, false].map((v) => {
            const ok = answered && v === card.truth;
            const bad = answered && v === card.pick && v !== card.truth;
            return (
              <span key={String(v)} className="flex items-center justify-center gap-2 rounded-[12px] text-[13px] font-semibold uppercase"
                style={{
                  color: bad ? "#FB3101" : "#FFFFFF",
                  backgroundColor: ok ? "#38B60E" : "transparent",
                  border: ok ? "none" : bad ? "2px solid #FB3101" : "2px solid #FFE500",
                  boxShadow: ok ? "0 1.76px 6.334px 1.32px rgba(56,182,14,0.25)" : bad ? "0 1.76px 6.334px 1.32px rgba(251,49,1,0.25)" : "0 0 6.334px 1.32px rgba(255,229,0,0.25)",
                }}>
                {v ? "True" : "False"}
                {ok && <CheckCircle2 className="size-4" />}
                {bad && <XCircle className="size-4" />}
              </span>
            );
          })}
        </div>
        <div className="mt-2.5 flex items-center justify-between text-[11px] font-semibold">
          <span className="text-white/55">Correct answers</span>
          <span>{correct}</span>
        </div>
      </div>
      {/* ResultSplash: the verdict pops over the card, tilted from the side that was tapped. */}
      <Presence>
        {phase === 1 && (
          <motion.div key={`splash-${i}`} initial={{ opacity: 0, scale: 0.4, rotate: 12 }} animate={{ opacity: 1, scale: 1, rotate: 6.8 }} exit={{ opacity: 0, transition: { duration: 0.15 } }}
            transition={{ type: "spring", stiffness: 420, damping: 18 }}
            className="pointer-events-none absolute left-1/2 top-[94px] -ml-[90px] w-[180px] select-none text-center text-[34px] font-black uppercase leading-none"
            style={{ color: right ? "#58CC02" : "#FB3101", WebkitTextStroke: "2px #000000", paintOrder: "stroke fill" }}>
            {right ? "Correct!" : "Wrong!"}
          </motion.div>
        )}
      </Presence>
    </div>
  );
}

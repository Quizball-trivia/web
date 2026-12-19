"use client";

import dynamic from "next/dynamic";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp } from "lucide-react";
import { cn } from "@/lib/utils";
import { canAct } from "../board.rules";
import { poppins, TONE_BUBBLE } from "../board.style";
import { describeEvent } from "../board.text";
import { MomentLayer } from "../fx/MomentLayer";
import { Brand } from "./Brand";
import { SquareSheet } from "./SquareSheet";
import type { RingProps } from "./types";

// three.js only runs in the browser.
const DiceStage = dynamic(() => import("../fx/DiceStage"), { ssr: false });

/** The board's middle: the pitch, the 3D die, the throw hint or the last event, moment cards and the square sheet. */
export function BoardCenter({ state, idx, mySeat, copy, locale, fx, held, skip, onAction, info, onInfo }: RingProps & { info: number | null; onInfo: (square: number | null) => void }) {
  const dir = locale === "ar" ? "rtl" : "ltr";
  const last = state.events[state.events.length - 1];
  const said = last ? describeEvent(last, state, idx, mySeat, copy, locale) : null;
  const canThrow = state.phase.k === "roll" && canAct(state, mySeat) && !held;
  return (
    <div className="relative overflow-hidden rounded-xl [container-type:inline-size]" style={{ gridRow: "2 / span 4", gridColumn: "2 / span 4" }}>
      {/* The ranked stadium, a touch calmer so the die, tokens and cards lead (a filter on the image, not an overlay). */}
      <div aria-hidden className="absolute inset-0 bg-cover bg-center saturate-[0.75] brightness-[0.85]" style={{ backgroundImage: "url(/assets/stadium-green.webp)" }} />
      {/* Play goes clockwise: one arrow on each edge of the pitch. */}
      <span aria-hidden className="pointer-events-none absolute inset-0 text-white/70">
        <ChevronRight data-physical-direction="" className="absolute left-[18%] top-0.5 size-4 lg:size-6" />
        <ChevronDown className="absolute right-0.5 top-[18%] size-4 lg:size-6" />
        <ChevronLeft data-physical-direction="" className="absolute bottom-0.5 right-[18%] size-4 lg:size-6" />
        <ChevronUp className="absolute bottom-[18%] left-0.5 size-4 lg:size-6" />
      </span>
      <DiceStage className="absolute inset-0" value={state.dice ?? 5} rollKey={fx?.dice?.key ?? null} canThrow={canThrow} onThrow={() => onAction({ k: "roll" })} />
      <Brand copy={copy} dir={dir} className="pointer-events-none absolute left-1/2 top-2 hidden -translate-x-1/2 whitespace-nowrap rounded-xl bg-surface-page px-3 py-1 text-xl [@container(min-width:420px)]:block" />
      <div dir={dir} className="pointer-events-none absolute inset-x-0 bottom-2 flex justify-center px-2">
        <AnimatePresence mode="wait">
          {canThrow ? (
            <motion.p key="hint" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
              className="rounded-full bg-surface-page px-3 py-1 text-[11px] font-black uppercase text-brand-yellow lg:text-sm" style={poppins}>{copy.throwHint}</motion.p>
          ) : said && !held ? (
            <motion.p key={last!.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
              className={cn("hidden max-w-[15rem] rounded-xl px-2 py-1 text-center text-[11px] font-bold leading-snug lg:block lg:max-w-xs lg:text-sm", TONE_BUBBLE[said.tone])}>
              {said.text}
            </motion.p>
          ) : null}
        </AnimatePresence>
      </div>
      <div dir={dir} className="contents">
        <MomentLayer moments={fx?.moments ?? []} onSkip={held ? skip : undefined} skipLabel={copy.tapToSkip} />
        <AnimatePresence>{info !== null && <SquareSheet key={info} square={info} state={state} idx={idx} copy={copy} locale={locale} onClose={() => onInfo(null)} />}</AnimatePresence>
      </div>
    </div>
  );
}

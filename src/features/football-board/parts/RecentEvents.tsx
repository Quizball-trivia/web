"use client";

import { useState } from "react";
import { motion } from "motion/react";
import { cn } from "@/lib/utils";
import type { BoardCopy } from "../board.copy";
import type { BoardState, PackIndex } from "../board.rules";
import { TONE_TEXT } from "../board.style";
import { describeEvent } from "../board.text";

/** What just happened, always in view on a phone: the latest line, "More" for the two before it. */
export function RecentEvents({ state, idx, mySeat, copy, locale, hideFrom }: { state: BoardState; idx: PackIndex; mySeat: number; copy: BoardCopy; locale: string; hideFrom: number | null }) {
  const [more, setMore] = useState(false);
  // While the die is still rolling, what it rolled stays out of the list.
  const recent = [...state.events].filter((e) => hideFrom === null || e.id < hideFrom).reverse().slice(0, more ? 4 : 1);
  if (!recent.length) return null;
  return (
    <div className="mt-2 flex items-start gap-2 rounded-xl bg-surface-page-alt px-3 py-2">
      <ol aria-label={copy.recent} className="grid min-w-0 flex-1 gap-1">
        {recent.map((e, i) => {
          const d = describeEvent(e, state, idx, mySeat, copy, locale);
          return (
            <motion.li key={e.id} initial={i === 0 ? { opacity: 0, x: -8 } : false} animate={{ opacity: 1, x: 0 }}
              className={cn("text-xs font-semibold leading-snug", i > 0 && "opacity-60", TONE_TEXT[d.tone])}>
              {d.text}
            </motion.li>
          );
        })}
      </ol>
      <button type="button" onClick={() => setMore(!more)} aria-expanded={more} className="shrink-0 rounded-md px-1.5 py-0.5 text-[11px] font-bold text-white/60 hover:bg-white/5">{more ? copy.less : copy.more}</button>
    </div>
  );
}

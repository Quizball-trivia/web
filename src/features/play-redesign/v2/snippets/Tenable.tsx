"use client";

import { motion } from "motion/react";
import { Check } from "lucide-react";

import { cn } from "@/lib/utils";
import { Presence } from "../snippetFrame";
import { useLoop } from "./kit";

/** The Play-page snapshot: #6 has just climbed into the tower. */
export const SNAPSHOT_AT = 3;

const LIST: Record<number, [string, number]> = { 1: ["Okafor", 412], 3: ["Lindqvist", 377], 6: ["Haddad", 301], 9: ["Petrescu", 264], 4: ["Vidal", 352] };
/** Per step: slots found, lives, the last answer ([rank or 0 for a miss, text]), the misses so far, what is being typed. */
const STEPS: { found: number[]; lives: number; last: [number, string] | null; misses: string[]; typing: string }[] = [
  { found: [1, 3], lives: 3, last: [3, "Lindqvist"], misses: [], typing: "" },
  { found: [1, 3], lives: 3, last: null, misses: [], typing: "Had" },
  { found: [1, 3], lives: 3, last: null, misses: [], typing: "Haddad" },
  { found: [1, 3, 6], lives: 3, last: [6, "Haddad"], misses: [], typing: "" },
  { found: [1, 3, 6], lives: 3, last: null, misses: [], typing: "Morr" },
  { found: [1, 3, 6], lives: 2, last: [0, "Morrow"], misses: ["Morrow"], typing: "" },
  { found: [1, 3, 6], lives: 2, last: null, misses: ["Morrow"], typing: "Petres" },
  { found: [1, 3, 6, 9], lives: 2, last: [9, "Petrescu"], misses: ["Morrow"], typing: "" },
  { found: [1, 3, 6, 9], lives: 2, last: null, misses: ["Morrow"], typing: "Vid" },
  { found: [1, 3, 4, 6, 9], lives: 2, last: [4, "Vidal"], misses: ["Morrow"], typing: "" },
];

function Heart({ on }: { on: boolean }) {
  return <svg viewBox="0 0 24 24" className={cn("size-[13px]", on ? "fill-brand-yellow" : "fill-white/15")} aria-hidden><path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3.1 4.5 6.9 4.5c2.1 0 3.6 1.1 5.1 2.9 1.5-1.8 3-2.9 5.1-2.9 3.8 0 6 3.9 4.5 7.3C19.5 16.4 12 21 12 21z" /></svg>;
}

/** Football Tenable's daily: the hidden top-10 tower (yours in green), yellow hearts, the blue answer box. */
export function Tenable() {
  const s = useLoop(10, 560);
  const st = STEPS[s];
  const fresh = st.last && st.last[0] > 0 ? st.last[0] : null;
  return (
    <div className="flex h-full gap-2.5 p-2.5">
      <section className="flex w-[186px] shrink-0 flex-col rounded-[14px] border border-white/10 bg-black/20 px-1.5 pb-1.5 pt-1">
        <p className="text-center text-[6.5px] font-black uppercase tracking-[0.18em] text-brand-green-light">Hidden list</p>
        <p className="mb-1 text-center text-[9.5px] font-black leading-tight text-white">Most caps for Brennow</p>
        <ol className="flex flex-1 flex-col justify-between">
          {Array.from({ length: 10 }, (_, i) => {
            const rank = i + 1;
            const mine = st.found.includes(rank);
            return (
              <li key={rank} className={cn("relative flex h-[13px] items-center gap-1.5 rounded-[6px] pl-[2px] pr-1.5", mine ? "bg-brand-green/20 ring-1 ring-brand-green" : "bg-white/[0.05]")}>
                <span className={cn("flex h-[10px] w-[13px] shrink-0 items-center justify-center rounded-[3px] text-[6.5px] font-black tabular-nums", mine ? "bg-brand-green text-black" : "bg-white/10 text-white/60")}>{rank}</span>
                {mine ? (
                  <motion.span key={rank} initial={fresh === rank ? { y: (11 - rank) * 15, scale: 1.08, opacity: 0.4 } : false} animate={{ y: 0, scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 210, damping: 24 }}
                    className="flex min-w-0 flex-1 items-center gap-1">
                    <span className="flex-1 truncate text-[8px] font-bold text-white">{LIST[rank][0]}</span>
                    <span className="text-[6.5px] font-semibold tabular-nums text-white/70">{LIST[rank][1]} caps</span>
                  </motion.span>
                ) : (
                  <span className="text-[7px] tracking-[0.3em] text-white/25">• • •</span>
                )}
                {fresh === rank && <span className="pointer-events-none absolute inset-0 rounded-[6px] ring-[1.5px] ring-brand-yellow" />}
              </li>
            );
          })}
        </ol>
      </section>
      <div className="flex min-w-0 flex-1 flex-col pt-1">
        <div className="flex gap-0.5">{[0, 1, 2].map((i) => <Heart key={i} on={i < st.lives} />)}</div>
        <span className="mt-1.5 w-fit rounded-full bg-white/10 px-2 py-0.5 text-[11px] font-black tabular-nums text-white">{st.found.length}/10</span>
        <div className="mt-2 min-h-[24px]">
          <Presence mode="wait" initial={false}>
            {st.last && (
              <motion.p key={st.last[1]} initial={{ opacity: 0, y: -3 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                className={cn("flex items-center gap-1 text-[9px] font-bold leading-tight", st.last[0] ? "text-white" : "text-brand-red-light")}>
                {st.last[0] > 0 && <span className="flex size-3 shrink-0 items-center justify-center rounded-full bg-brand-green"><Check className="size-2 text-black" strokeWidth={3.5} /></span>}
                {st.last[0] > 0 ? `#${st.last[0]} ${st.last[1]}` : `${st.last[1]} is not on the list`}
              </motion.p>
            )}
          </Presence>
        </div>
        {st.misses.length > 0 && <span className="mt-0.5 w-fit rounded-full bg-white/[0.07] px-1.5 py-px text-[7.5px] font-medium text-white/60 line-through decoration-white/40">{st.misses[0]}</span>}
        <div className="mt-auto flex h-[28px] items-center justify-center rounded-[11px] bg-brand-blue px-1 text-center text-[8px] font-semibold uppercase tracking-[0.06em] shadow-[0_1px_4px_1px_rgba(22,69,255,0.25)]">
          {st.typing ? <span className="truncate text-white">{st.typing}<span className="ml-px inline-block h-2.5 w-px animate-pulse bg-white align-middle" /></span> : <span className="text-white/55">Who is on the list?</span>}
        </div>
        <div className={cn("mt-1 flex h-[24px] items-center justify-center rounded-[11px] bg-brand-green text-[8.5px] font-semibold uppercase tracking-[0.06em] text-white", !st.typing && "opacity-40")}>Send</div>
      </div>
    </div>
  );
}

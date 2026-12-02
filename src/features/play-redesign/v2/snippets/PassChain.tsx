"use client";

import { motion } from "motion/react";
import { ArrowDown, ArrowLeft, Check, Shield } from "lucide-react";

import { cn } from "@/lib/utils";
import { Presence } from "../snippetFrame";
import { P, CLUBS, useLoop, typed } from "./kit";

/** The Play-page snapshot: loop step 2 (the rule card, the start player, the open "?" link, the target, a name being typed). */
export const SNAPSHOT_AT = 2;

type Tone = "start" | "mid" | "end" | "end-done";

const TONES: Record<Tone, string> = {
  start: "border-brand-yellow bg-brand-yellow/10 text-brand-yellow",
  mid: "border-brand-cyan bg-brand-cyan/10 text-brand-cyan",
  end: "border-white/15 bg-white/[0.03] text-white/35",
  "end-done": "border-brand-green bg-brand-green/10 text-brand-green",
};

function Node({ name, clubs, tone, caption }: { name: string; clubs: string[]; tone: Tone; caption?: string }) {
  return (
    <div className={cn("flex h-[27px] w-full items-center gap-2 rounded-[10px] border-2 px-1.5", TONES[tone])}>
      <span className="flex size-[20px] shrink-0 items-center justify-center rounded-full bg-black/30 text-[8px] font-black">{name.slice(0, 2).toUpperCase()}</span>
      <span className="min-w-0 flex-1 leading-none">
        <span className="block truncate text-[11px] font-black text-white">{name}</span>
        <span className="block truncate text-[7.5px] font-semibold text-white/40">{caption && <span className="text-white/60">{caption} · </span>}{clubs.join(" · ")}</span>
      </span>
    </div>
  );
}

function Link({ club, pending }: { club?: string; pending?: boolean }) {
  return (
    <div className="flex h-[13px] items-center justify-center gap-1">
      <span className="h-full w-0.5 bg-white/15" />
      {club
        ? <span className="flex items-center gap-0.5 rounded-full bg-white/[0.08] px-1.5 py-px text-[7.5px] font-black uppercase leading-none tracking-wide text-white/70"><Shield className="size-2" />{club}</span>
        : <span className={cn("flex items-center gap-0.5 rounded-full px-1.5 py-px text-[7.5px] font-black", pending ? "bg-white/[0.04] text-white/30" : "bg-white/[0.08] text-white/70")}><ArrowDown className="size-2" />?</span>}
      <span className="h-full w-0.5 bg-white/15" />
    </div>
  );
}

export function PassChain() {
  const s = useLoop(10, 560);
  const mid = s >= 4;
  const done = s >= 7;
  const draft = (mid ? typed(P[9], s, 5, 4) : typed(P[10], s, 0, 3)).toUpperCase();
  return (
    <div className="flex h-full flex-col overflow-hidden bg-surface-page-alt px-3 pt-2.5 font-poppins text-white">
      <div className="relative z-10 flex h-[26px] shrink-0 items-stretch gap-1.5">
        <span className="flex size-[26px] items-center justify-center rounded-full bg-white/[0.06] text-white/75"><ArrowLeft className="size-3.5" /></span>
        <span className="flex flex-1 items-center justify-center rounded-[10px] bg-brand-blue text-[11px] font-semibold">Chain 1/3</span>
        <span className="flex w-[40px] items-center justify-center rounded-[10px] bg-brand-blue text-[11px] font-semibold tabular-nums">{118 - s}</span>
      </div>
      {/* The real screen scrolls as the chain grows: the column slides up once a link is added. */}
      <div className="relative mt-1.5 min-h-0 flex-1 overflow-hidden">
        <motion.div animate={{ y: mid ? -41 : 0 }} transition={{ type: "spring", stiffness: 260, damping: 30 }} className="mx-auto flex w-[250px] flex-col">
          <div className="rounded-[12px] border border-white/10 bg-white/5 px-2 py-1 text-center leading-snug">
            <p className="text-[8.5px] font-semibold">Connect {P[0]} and {P[9]} through team-mates.</p>
            <p className="text-[8px] font-bold text-brand-cyan">One player is enough: someone who played with both.</p>
          </div>
          <div className="mt-1.5 flex flex-col">
            <Node name={P[0]} clubs={[CLUBS[0].name, CLUBS[1].name, CLUBS[2].name]} tone="start" caption="From" />
            <Presence initial={false}>
              {mid && (
                <motion.div key="mid" initial={{ opacity: 0, y: -8, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }}>
                  <Link club={CLUBS[1].name} />
                  <Node name={P[10]} clubs={[CLUBS[1].name, CLUBS[4].name]} tone="mid" />
                </motion.div>
              )}
            </Presence>
            <Link club={done ? CLUBS[4].name : undefined} pending={!done} />
            <Node name={P[9]} clubs={[CLUBS[4].name, CLUBS[3].name, CLUBS[5].name]} tone={done ? "end-done" : "end"} caption="To" />
          </div>
          <div className="mt-1.5">
            {done ? (
              <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex h-[30px] items-center justify-center gap-2 rounded-[12px] border-2 border-brand-green/40 bg-brand-green/10">
                <span className="flex items-center gap-1 text-[12px] font-black uppercase text-brand-green"><Check className="size-3.5" strokeWidth={3} />Linked!</span>
                <span className="text-[9px] font-bold text-white/60">2 links</span>
                <span className="rounded-full bg-brand-yellow/15 px-1.5 py-0.5 text-[9px] font-bold text-brand-yellow">Perfect</span>
              </motion.div>
            ) : (
              <div className="flex h-[30px] items-center justify-center rounded-[13px] bg-brand-blue px-3 text-[11px] font-semibold uppercase tracking-[0.08em]" style={{ boxShadow: "0 1px 4px 1px rgba(22,69,255,0.25)" }}>
                {draft ? <span>{draft}<span className="ml-px inline-block h-3 w-px animate-pulse bg-white align-middle" /></span> : <span className="text-white/55">Who links to {mid ? P[10] : P[0]}?</span>}
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </div>
  );
}

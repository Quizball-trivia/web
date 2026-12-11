"use client";

/**
 * The profile's honours, season by season (owner 10 Dec): one block per season — the current one in progress, then each
 * finished season with everything won in it (results, medals, event places) — each block collapsible, each honour with
 * how it is earned. The newest finished season opens by default.
 */

import { useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { ChevronDown, Hourglass } from "lucide-react";
import { cn } from "@/lib/utils";
import { useSeasonText } from "@/features/awards/season2/copy";

export interface SeasonHonour {
  key: string;
  art: ReactNode;
  name: string;
  /** How it is earned, in one line ("No. 1 of ranked Quiz Match at the close"). */
  how: string;
  /** What this player did ("58,240 RP · 978 wins"). */
  stat?: string;
  /** When ("20 Jul 2026"). */
  date?: string;
  /** The big ones (trophies) stand out. */
  major?: boolean;
  /** Opens a page about it (the Team of the Season). */
  href?: string;
}

export interface SeasonBlock {
  season: number;
  /** "In progress" for the current season. */
  status: "current" | "finished";
  /** "20 Jul – 10 Dec 2026"; for the current season, when it ends. */
  span: string;
  honours: SeasonHonour[];
  /** How many honours the header says (default: the rows; event places shown in `extra` count too). */
  count?: number;
  /** Shown above the list (the current season: what is still to win). */
  note?: string;
  /** Rendered first inside the block (the season's Wrapped, to watch again). */
  lead?: ReactNode;
  /** Rendered after the honours (the game's own event cards, as they look today). */
  extra?: ReactNode;
}

const CREST_GOLD = "#D4AF37";
const CREST_GOLD_DARK = "#A8862A";
const CREST_GOLD_LIGHT = "#F1D77A";
const CREST_NAVY = "#0B1530";

/** The season's crest: a gold shield with its number once the season is over; an outline while it is still being played. */
function SeasonCrest({ season, current }: { season: number; current: boolean }) {
  const shield = (inset: number) => {
    const t = 3 + inset, b = 69 - inset, l = 6 + inset, r = 58 - inset;
    return `M32 ${t} L${r} ${11 + inset * 0.6} V34 C${r} ${51 - inset * 0.4} ${46 - inset * 0.3} ${62 - inset} 32 ${b} C${18 + inset * 0.3} ${62 - inset} ${l} ${51 - inset * 0.4} ${l} 34 V${11 + inset * 0.6} Z`;
  };
  return (
    <svg viewBox="0 0 64 72" className="h-[46px] w-[41px] shrink-0" aria-hidden data-season-crest={current ? "current" : "finished"}>
      {current ? (
        <>
          <path d={shield(0)} fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.35)" strokeWidth="3" strokeDasharray="6 4" />
          <text x="32" y="45" textAnchor="middle" fontFamily="Poppins, sans-serif" fontWeight="900" fontSize="28" fill="rgba(255,255,255,0.85)">{season}</text>
        </>
      ) : (
        <>
          <path d={shield(0)} fill={CREST_GOLD_DARK} />
          <path d={shield(3)} fill={CREST_GOLD} />
          <path d={shield(7)} fill={CREST_NAVY} />
          <path d="M32 15.5 l1.6 3.3 3.6.5-2.6 2.5.6 3.6-3.2-1.7-3.2 1.7.6-3.6-2.6-2.5 3.6-.5z" fill={CREST_GOLD_LIGHT} />
          <text x="32" y="53" textAnchor="middle" fontFamily="Poppins, sans-serif" fontWeight="900" fontSize="26" fill={CREST_GOLD_LIGHT}>{season}</text>
        </>
      )}
    </svg>
  );
}

export function SeasonHonours({ seasons, title, className }: { seasons: SeasonBlock[]; title: string; className?: string }) {
  const T = useSeasonText();
  const firstFinished = seasons.find((s) => s.status === "finished")?.season ?? null;
  const [open, setOpen] = useState<Set<number>>(() => new Set(firstFinished === null ? [] : [firstFinished]));
  const toggle = (n: number) => setOpen((o) => {
    const next = new Set(o);
    if (next.has(n)) next.delete(n);
    else next.add(n);
    return next;
  });
  return (
    <section className={className} data-profile-season-honours>
      <h2 className="mb-3 font-poppins text-[13px] font-black uppercase tracking-[0.08em] text-white/85">{title}</h2>
      <div className="space-y-2.5">
        {seasons.map((s) => {
          const isOpen = open.has(s.season);
          const count = s.count ?? s.honours.length;
          return (
            <div key={s.season} className={cn("overflow-hidden rounded-2xl border", s.status === "current" ? "border-white/10 bg-white/[0.03]" : "border-brand-yellow/25 bg-white/[0.04]")} data-season-block={s.season}>
              <button type="button" onClick={() => toggle(s.season)} aria-expanded={isOpen} className="flex w-full items-center gap-3 px-4 py-3 text-left" data-season-toggle={s.season}>
                <SeasonCrest season={s.season} current={s.status === "current"} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2 font-poppins text-[15px] font-extrabold text-white">
                    {T.f(T.c.honours.season, { season: s.season })}
                    {s.status === "current" && (
                      <span className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-white/55">
                        <span className="size-1.5 animate-pulse rounded-full bg-brand-green" /> {T.c.honours.now}
                      </span>
                    )}
                  </span>
                  <span className="block truncate text-[12px] text-white/50">
                    {s.span}
                    {s.status === "finished" && ` · ${count === 1 ? T.c.honours.honoursOne : T.f(T.c.honours.honoursMany, { n: T.num(count) })}`}
                  </span>
                </span>
                {s.status === "finished" && count > 0 && (
                  <span className="hidden items-center -space-x-2 sm:flex" aria-hidden>
                    {s.honours.slice(0, 4).map((h) => (
                      <span key={h.key} className="flex size-8 items-center justify-center overflow-hidden rounded-full border-2 [&>*]:max-h-[80%] [&>*]:max-w-[80%]" style={{ borderColor: "#0B1530", background: "#16285A" }}>{h.art}</span>
                    ))}
                  </span>
                )}
                <ChevronDown className={cn("size-5 shrink-0 text-white/50 transition-transform", isOpen && "rotate-180")} />
              </button>
              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.25 }}>
                    <div className="space-y-2 px-3 pb-3">
                      {s.lead}
                      {s.note && (
                        <p className="flex items-center gap-2 rounded-xl bg-white/[0.04] px-3 py-2.5 text-[12.5px] text-white/65">
                          <Hourglass className="size-4 shrink-0 text-white/45" /> {s.note}
                        </p>
                      )}
                      {s.honours.map((h) => {
                        const Row = h.href ? Link : "div";
                        return (
                        <Row key={h.key} href={h.href ?? ""} className={cn("flex items-center gap-3 rounded-xl px-3 py-2.5", h.major ? "bg-brand-yellow/[0.08] ring-1 ring-brand-yellow/30" : "bg-white/[0.04]", h.href && "hover:brightness-125")} data-season-honour={h.key}>
                          <span className="flex h-14 w-12 shrink-0 items-end justify-center [&>*]:max-h-full [&>*]:max-w-full">{h.art}</span>
                          <span className="min-w-0 flex-1">
                            <span className={cn("block font-poppins text-[14px] font-extrabold leading-tight", h.major ? "text-brand-yellow" : "text-white")}>{h.name}</span>
                            <span className="mt-0.5 block text-[12px] leading-snug text-white/55">{h.how}</span>
                            {h.stat && <span className="mt-0.5 block text-[12px] font-bold leading-snug text-white/85">{h.stat}</span>}
                          </span>
                          {h.date && <span className="hidden shrink-0 text-[11px] font-semibold text-white/40 sm:block">{h.date}</span>}
                        </Row>
                        );
                      })}
                      {s.extra}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </section>
  );
}

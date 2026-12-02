"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Image from "next/image";
import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import { ArrowRight, Check, Dices, Lock, X } from "lucide-react";

import { CoinIcon } from "@/features/store/components/CoinIcon";
import { cn } from "@/lib/utils";
import { HELPLINES, HELPLINE_BY_ID, HEX, PICKS, helplineArt, type HelplineDef, type HelplineId } from "./helplineDefs";

const poppins = { fontFamily: "'Poppins', sans-serif", fontWeight: 700 } as const;
const FLY = { type: "spring", stiffness: 260, damping: 24 } as const;
const HEX_POINTS = "25,4 75,4 100,50 75,96 25,96 0,50";

/** A helpline's illustrated icon, with a soft glow in its colour; greyed out when spent or not owned. */
export function HelplineBadge({ id, size, used }: { id: HelplineId; size: number; used?: boolean }) {
  const h = HELPLINE_BY_ID[id];
  return (
    <span className="relative block shrink-0 transition-[filter]" style={{ width: size, height: size, filter: used ? "grayscale(1) brightness(0.55)" : `drop-shadow(0 4px 10px ${h.color}55)` }}>
      <Image src={helplineArt(id)} alt={h.name} width={size} height={size} className="size-full object-contain" draggable={false} />
    </span>
  );
}

function HexOutline({ dashed }: { dashed?: boolean }) {
  return (
    <svg viewBox="0 0 100 100" className="absolute inset-0 size-full" aria-hidden>
      <polygon points={HEX_POINTS} fill="rgba(255,255,255,0.03)" stroke="rgba(255,255,255,0.28)" strokeWidth="2.5" strokeDasharray={dashed ? "7 6" : undefined} />
    </svg>
  );
}

function Slot({ id, index, onClear }: { id: HelplineId | undefined; index: number; onClear: () => void }) {
  const h = id ? HELPLINE_BY_ID[id] : null;
  return (
    <button type="button" disabled={!id} onClick={onClear} className="group flex w-[92px] flex-col items-center gap-1.5 md:w-[120px]" data-helpline-slot={index}>
      <span className="relative flex size-[64px] items-center justify-center md:size-[80px]">
        <HexOutline dashed />
        {!h && <span className="font-poppins text-[18px] font-black text-white/25">{index + 1}</span>}
        {h && (
          <>
            <motion.span key={`burst-${h.id}`} className="pointer-events-none absolute inset-0" style={{ clipPath: HEX, background: h.color }}
              initial={{ scale: 0.7, opacity: 0 }} animate={{ scale: [0.7, 1.7], opacity: [0, 0.7, 0] }} transition={{ duration: 0.7, delay: 0.3, times: [0, 0.3, 1] }} aria-hidden />
            <motion.div layoutId={`hl-${h.id}`} transition={FLY} className="relative">
              <HelplineBadge id={h.id} size={64} />
            </motion.div>
            <span className="absolute -right-1 -top-1 flex size-5 items-center justify-center rounded-full bg-black/80 text-white/80 opacity-0 ring-1 ring-white/20 transition-opacity group-hover:opacity-100 max-md:opacity-100">
              <X className="size-3" strokeWidth={3} />
            </span>
          </>
        )}
      </span>
      <span className={cn("max-w-full truncate font-poppins text-[10px] font-black uppercase tracking-wide md:text-[11px]", h ? "text-white" : "text-white/30")}>
        {h ? h.name : "Empty"}
      </span>
    </button>
  );
}

function HelplineCard({ h, slot, muted, index, have, price, onClick, onGet }: {
  h: HelplineDef; slot: number; muted: boolean; index: number; have: number | null; price: number; onClick: () => void; onGet: () => void;
}) {
  const picked = slot !== -1;
  // null: the bag couldn't be read — neither "none" (with a Get) nor a count.
  const locked = have === 0;
  return (
    <motion.div role="button" tabIndex={0} onClick={onClick} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && onClick()} data-helpline-card={h.id} aria-pressed={picked}
      initial={{ opacity: 0, y: 18 }} animate={{ opacity: muted ? 0.45 : 1, y: 0 }} transition={{ delay: 0.06 * index, duration: 0.35 }} whileTap={{ scale: 0.97 }}
      className={cn("relative flex items-center gap-3 rounded-[18px] border-2 p-3 text-left transition-colors md:flex-col md:items-start md:gap-4 md:p-4", locked ? "cursor-default" : "cursor-pointer")}
      style={{ borderColor: picked ? h.color : "rgba(255,255,255,0.06)", background: picked ? `${h.color}1f` : "rgba(255,255,255,0.04)" }}>
      <span className="relative size-[56px] shrink-0 md:size-[64px]">
        {picked ? (
          <span className="absolute inset-0 opacity-60"><HexOutline /></span>
        ) : (
          <motion.div layoutId={`hl-${h.id}`} transition={FLY} className="relative">
            <HelplineBadge id={h.id} size={56} used={locked} />
          </motion.div>
        )}
        {locked && <Lock className="absolute left-1/2 top-1/2 size-5 -translate-x-1/2 -translate-y-1/2 text-white/80" />}
        {have !== null && !locked && (
          <motion.span key={have} initial={{ scale: 1.8 }} animate={{ scale: 1 }} className="absolute -bottom-1 -right-1 z-10 min-w-5 rounded-full bg-white px-1 text-center font-poppins text-[10px] font-black leading-5 text-black">
            {have}
          </motion.span>
        )}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[14px] uppercase leading-tight text-white md:text-[15px]" style={poppins}>{h.name}</span>
        <span className="mt-1 block font-poppins text-[12px] leading-snug text-white/65">{h.what}</span>
        <span className="mt-2 flex flex-wrap items-center gap-1.5">
          <span className={cn("rounded-full px-2 py-0.5 font-poppins text-[10px] font-black uppercase tracking-wide", h.targets === "you" ? "bg-sky-400/15 text-sky-200" : h.targets === "both" ? "bg-teal-400/15 text-teal-200" : "bg-brand-red-soft/15 text-brand-red-pale")}>
            {h.targets === "you" ? "Helps you" : h.targets === "both" ? "Both players" : "Hits opponent"}
          </span>
          <span className="font-poppins text-[11px] font-bold text-white/45">{have === null ? "…" : locked ? "None in your bag" : `${have} in your bag`}</span>
        </span>
        {locked && (
          <button type="button" onClick={(e) => { e.stopPropagation(); onGet(); }} data-helpline-get={h.id}
            className="mt-2 inline-flex h-8 items-center gap-1 rounded-[10px] bg-brand-yellow px-3 text-[12px] uppercase text-black hover:brightness-105" style={poppins}>
            Get · <CoinIcon size={13} />{price}
          </button>
        )}
      </span>
      <AnimatePresence>
        {picked && (
          <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} transition={{ type: "spring", stiffness: 500, damping: 22 }}
            className="absolute right-3 top-3 flex size-6 items-center justify-center rounded-full text-black" style={{ background: h.color }}>
            <Check className="size-4" strokeWidth={3.5} />
          </motion.span>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

/** Before the search: take up to 3 helplines from your bag. One is used up only if you play it in the match. */
export function HelplinePicker({ picked, owned, prices, onChange, onGet, onFindMatch, findDisabled = false, extra, unknown = false }: {
  findDisabled?: boolean;
  /** The bag couldn't be read: no counts, no Get, no Auto (Play without helplines still works). */
  unknown?: boolean;
  /** Under the title (the ball + celebration you play with). */
  extra?: ReactNode;
  picked: HelplineId[];
  owned: Record<HelplineId, number>;
  prices: Record<HelplineId, number>;
  onChange: (next: HelplineId[]) => void;
  onGet: (id: HelplineId) => void;
  onFindMatch: () => void;
}) {
  const [nudge, setNudge] = useState(0);
  const full = picked.length === PICKS;
  const autoPick = () => {
    const keep = full ? [] : picked;
    const rest = HELPLINES.map((h) => h.id).filter((id) => owned[id] > 0 && !keep.includes(id)).sort(() => Math.random() - 0.5);
    onChange([...keep, ...rest].slice(0, PICKS));
  };

  const toggle = (id: HelplineId) => {
    if (owned[id] < 1) return;
    if (picked.includes(id)) {
      setNudge(0);
      onChange(picked.filter((x) => x !== id));
    } else if (full) setNudge((n) => n + 1);
    else onChange([...picked, id]);
  };

  return (
    <LayoutGroup>
      <div className="mx-auto flex max-w-5xl flex-col gap-5 pb-28">
        <header className="text-center">
          <span className="font-poppins text-[11px] font-black uppercase tracking-[0.18em] text-brand-yellow">Quiz Match · before kick-off</span>
          <h1 className="mt-1 text-[28px] uppercase leading-none text-white md:text-[40px]" style={poppins}>Take up to {PICKS} helplines</h1>
          <p className="mx-auto mt-2 max-w-md font-poppins text-[13px] text-white/60">From your bag. One is used up only if you play it — each once per match. Your opponent sees your picks at kick-off.</p>
          {extra && <div className="mt-3">{extra}</div>}
        </header>

        <div className="sticky top-0 z-20 -mx-4 bg-surface-page/90 px-4 py-3 backdrop-blur md:static md:mx-0 md:bg-transparent md:p-0 md:backdrop-blur-none">
          <motion.div key={nudge} animate={nudge ? { x: [0, -10, 10, -7, 7, 0] } : undefined} transition={{ duration: 0.4 }} className="flex justify-center gap-2 md:gap-5">
            {Array.from({ length: PICKS }, (_, i) => (
              <Slot key={i} index={i} id={picked[i]} onClear={() => picked[i] && toggle(picked[i])} />
            ))}
          </motion.div>
          <AnimatePresence>
            {full && nudge > 0 && (
              <motion.p initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-2 text-center font-poppins text-[12px] font-semibold text-brand-yellow">
                All {PICKS} slots are full — tap one to swap it out
              </motion.p>
            )}
          </AnimatePresence>
        </div>

        <div className="grid grid-cols-1 gap-2.5 md:grid-cols-4 md:gap-3">
          {HELPLINES.map((h, i) => (
            <HelplineCard key={h.id} h={h} index={i} slot={picked.indexOf(h.id)} have={unknown ? null : owned[h.id]} price={prices[h.id]} muted={full && !picked.includes(h.id) && owned[h.id] > 0}
              onClick={() => toggle(h.id)} onGet={() => onGet(h.id)} />
          ))}
        </div>

        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-white/10 bg-surface-page/95 px-4 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] pt-3 backdrop-blur">
          <div className="mx-auto flex max-w-xl gap-2">
            {!unknown && (
              <button type="button" onClick={autoPick}
                className="inline-flex h-14 shrink-0 items-center gap-2 rounded-[14px] bg-white/[0.08] px-4 text-[13px] uppercase text-white hover:bg-white/[0.14]" style={poppins}>
                <Dices className="size-5" />{full ? "Reroll" : "Auto"}
              </button>
            )}
            <motion.button type="button" onClick={onFindMatch} disabled={findDisabled} data-helpline-find
              animate={full ? { scale: [1, 1.03, 1] } : { scale: 1 }} transition={full ? { duration: 1.4, repeat: Infinity } : undefined}
              className="flex h-14 flex-1 items-center justify-center gap-2 rounded-[14px] bg-brand-yellow text-[15px] uppercase text-black transition-colors disabled:bg-white/10 disabled:text-white/40" style={poppins}>
              {picked.length ? "Find match" : "Play without helplines"} <ArrowRight className="size-5" strokeWidth={3} />
            </motion.button>
          </div>
        </div>
      </div>
    </LayoutGroup>
  );
}

function Side({ name, tag, helplines, delay, align }: { name: string; tag: string; helplines: HelplineId[]; delay: number; align: "left" | "right" }) {
  return (
    <motion.div initial={{ opacity: 0, x: align === "left" ? -80 : 80 }} animate={{ opacity: 1, x: 0 }} transition={{ type: "spring", stiffness: 160, damping: 20 }}
      className={cn("flex flex-col items-center gap-3", align === "left" ? "md:items-start" : "md:items-end")}>
      <div className={cn("flex items-center gap-3", align === "right" && "md:flex-row-reverse")}>
        <span className={cn("flex size-14 items-center justify-center rounded-full text-[22px] ring-4 md:size-16", align === "left" ? "bg-brand-blue text-white ring-brand-yellow" : "text-white ring-brand-red-soft")} style={align === "left" ? poppins : { ...poppins, backgroundColor: "#3a1418" }}>
          {name[0]}
        </span>
        <span className={cn("text-center md:text-left", align === "right" && "md:text-right")}>
          <span className="block text-[20px] uppercase leading-none text-white md:text-[26px]" style={poppins}>{name}</span>
          <span className="font-poppins text-[11px] font-bold uppercase tracking-wide text-white/50">{tag}</span>
        </span>
      </div>
      <div className={cn("flex gap-2.5", align === "right" && "md:flex-row-reverse")} style={{ perspective: 600 }}>
        {helplines.map((id, i) => (
          <motion.div key={id} className="flex w-[70px] flex-col items-center gap-1" initial={{ rotateY: 90, opacity: 0, y: -16 }} animate={{ rotateY: 0, opacity: 1, y: 0 }}
            transition={{ delay: delay + i * 0.16, type: "spring", stiffness: 220, damping: 16 }}>
            <HelplineBadge id={id} size={52} />
            <span className="w-full text-center font-poppins text-[9px] font-black uppercase leading-tight text-white/70">{HELPLINE_BY_ID[id].name}</span>
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
}

/** Kick-off showdown: both players slide in, then each one's helplines flip over, then kick-off. */
export function KickoffIntro({ mine, theirs, onDone }: { mine: HelplineId[]; theirs: HelplineId[]; onDone: () => void }) {
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  });
  useEffect(() => {
    const id = window.setTimeout(() => done.current(), 3900);
    return () => window.clearTimeout(id);
  }, []);

  return (
    <div className="relative mx-auto max-w-4xl overflow-hidden rounded-[26px] px-5 py-8 ring-1 ring-white/10 md:px-12 md:py-14" style={{ backgroundImage: "linear-gradient(to bottom, #0b1a52, hsl(var(--surface-deep)))" }} data-kickoff-intro>
      <svg viewBox="0 0 400 200" className="pointer-events-none absolute inset-0 size-full opacity-[0.07]" preserveAspectRatio="xMidYMid slice" aria-hidden>
        <line x1="200" y1="0" x2="200" y2="200" stroke="white" strokeWidth="1.5" />
        <circle cx="200" cy="100" r="42" fill="none" stroke="white" strokeWidth="1.5" />
        <rect x="2" y="50" width="50" height="100" fill="none" stroke="white" strokeWidth="1.5" />
        <rect x="348" y="50" width="50" height="100" fill="none" stroke="white" strokeWidth="1.5" />
      </svg>
      <div className="relative flex flex-col items-center gap-6 md:grid md:grid-cols-[1fr_auto_1fr] md:gap-8">
        <Side name="You" tag="Gold II · 1,240 RP" helplines={mine} delay={0.8} align="left" />
        <motion.span initial={{ scale: 3, opacity: 0, rotate: -12 }} animate={{ scale: 1, opacity: 1, rotate: -6 }} transition={{ delay: 0.4, type: "spring", stiffness: 260, damping: 14 }}
          className="text-[44px] italic leading-none text-brand-yellow md:text-[72px]" style={{ ...poppins, fontWeight: 900 }}>
          VS
        </motion.span>
        <Side name="Rival One" tag="Gold I · 1,180 RP" helplines={theirs} delay={1.4} align="right" />
      </div>
      <motion.div initial={{ scaleX: 0, opacity: 0 }} animate={{ scaleX: 1, opacity: 1 }} transition={{ delay: 2.6, duration: 0.35, ease: "easeOut" }}
        className="relative mx-auto mt-8 w-fit origin-center rounded-[12px] bg-brand-yellow px-6 py-2 text-[20px] uppercase text-black md:text-[26px]" style={{ ...poppins, fontWeight: 900 }}>
        Kick-off!
      </motion.div>
      <button type="button" onClick={() => done.current()} className="absolute bottom-3 right-4 font-poppins text-[11px] font-bold uppercase text-white/40 hover:text-white">Skip</button>
    </div>
  );
}

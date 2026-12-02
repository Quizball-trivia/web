"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, RotateCcw, Snowflake, X } from "lucide-react";

import Link from "next/link";

import { CoinIcon } from "@/features/store/components/CoinIcon";
import { cn } from "@/lib/utils";
import { HELPLINE_BY_ID, HEX, randomPicks, type HelplineId } from "./helplineDefs";
import { SINGLE_PRICE, bag, useHelplineBag } from "./helplineBag";
import { HelplineBadge, HelplinePicker, KickoffIntro } from "./HelplinePicker";

/* Prototype: try the Quiz Match helplines. Invented question and invented fan numbers — no real content. */

const poppins = { fontFamily: "'Poppins', sans-serif", fontWeight: 700 } as const;
/** Invented questions (Swap Question moves to the next one). Fans' numbers are a sample: the real feature would use how
    players actually answered. */
const QUESTIONS = [
  { prompt: "Which club did Okafor join in the summer of 2019?", answers: ["Valdora FC", "Port Arlen", "Kestrel United", "Brennow"], right: 1, fans: [14, 58, 21, 7] },
  { prompt: "Who won the Brennow Cup final in 2016?", answers: ["Kestrel United", "Valdora FC", "Port Arlen", "Marrow Town"], right: 3, fans: [22, 17, 9, 52] },
];
export const LAB_QUESTIONS = QUESTIONS;
const ROUND_S = 15;

export type Who = "you" | "opponent";
type Step = "pick" | "intro" | "match";

function useCountdown(running: boolean) {
  const [left, setLeft] = useState(ROUND_S);
  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setLeft((s) => Math.max(0, +(s - 0.1).toFixed(1))), 100);
    return () => window.clearInterval(id);
  }, [running]);
  return left;
}

function Timer({ left, frozen }: { left: number; frozen: boolean }) {
  const pct = (left / ROUND_S) * 100;
  return (
    <div className="relative h-2 overflow-hidden rounded-full bg-white/10">
      <motion.div className="h-full rounded-full" animate={{ width: `${pct}%`, backgroundColor: frozen ? "#7dd3fc" : left < 4 ? "#E04242" : "#1645FF" }} transition={{ duration: 0.1, ease: "linear" }} />
    </div>
  );
}

interface ScreenState {
  picked: number | null;
  wrongOnce: number | null;
  fans: boolean;
  frozen: boolean;
  secondBall: boolean;
  noise: boolean;
  order: number[];
  q: number;
  hidden: number[];
  fog: boolean;
}

const FRESH: ScreenState = { picked: null, wrongOnce: null, fans: false, frozen: false, secondBall: false, noise: false, order: [0, 1, 2, 3], q: 0, hidden: [], fog: false };

/** Fog over the answers: drag across it to wipe it away. */
function FogCover({ onClear }: { onClear: () => void }) {
  const travelled = useRef(0);
  const last = useRef<{ x: number; y: number } | null>(null);
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, scale: 1.05 }} transition={{ duration: 0.4 }}
      className="absolute inset-0 z-[5] flex cursor-grab touch-none items-center justify-center rounded-[12px] bg-slate-300/80 backdrop-blur-md"
      onPointerDown={(e) => { last.current = { x: e.clientX, y: e.clientY }; }}
      onPointerUp={() => { last.current = null; }}
      onPointerMove={(e) => {
        if (!last.current) return;
        travelled.current += Math.hypot(e.clientX - last.current.x, e.clientY - last.current.y);
        last.current = { x: e.clientX, y: e.clientY };
        if (travelled.current > 260) onClear();
      }} data-fog>
      <span className="rounded-full bg-black/60 px-3 py-1 font-poppins text-[11px] font-black uppercase text-white">Swipe to clear the fog</span>
    </motion.div>
  );
}

interface Banner {
  id: HelplineId;
  text: string;
  key: number;
}

/** A helpline going off: its medal pops and spins in with a burst, its name under it. */
function HelplineBanner({ banner }: { banner: Banner | null }) {
  const h = banner ? HELPLINE_BY_ID[banner.id] : null;
  return (
    <AnimatePresence>
      {banner && h && (
        <motion.div key={banner.key} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, scale: 0.9 }}
          className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-black/45 backdrop-blur-[2px]">
          <span className="relative">
            <motion.span className="absolute inset-0" style={{ clipPath: HEX, background: h.color }} initial={{ scale: 0.8, opacity: 0.8 }} animate={{ scale: 2.4, opacity: 0 }} transition={{ duration: 0.8, delay: 0.15 }} />
            <motion.div initial={{ scale: 0, rotate: -200 }} animate={{ scale: [0, 1.25, 1], rotate: 0 }} transition={{ duration: 0.55, ease: "easeOut" }}>
              <HelplineBadge id={h.id} size={84} />
            </motion.div>
          </span>
          <motion.span initial={{ y: 12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.25 }}
            className="rounded-[10px] bg-black/80 px-4 py-1.5 text-center text-[16px] uppercase shadow-2xl" style={{ ...poppins, color: h.color, boxShadow: `0 0 0 1px ${h.color}66` }}>
            {banner.text}
          </motion.span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function Screen({ who, name, state, onPick, onClearFog, banner }: { who: Who; name: string; state: ScreenState; onPick: (i: number) => void; onClearFog: () => void; banner: Banner | null }) {
  const done = state.picked !== null;
  const Q = QUESTIONS[state.q];
  const left = useCountdown(!done && !state.frozen);
  return (
    <div className="relative flex w-full flex-col overflow-hidden rounded-[22px] bg-surface-deep p-4 ring-1 ring-white/10" data-screen={who}>
      <div className="mb-2 flex items-center justify-between font-poppins text-[10px] font-black uppercase tracking-[0.14em]">
        <span className={who === "you" ? "text-brand-yellow" : "text-brand-red-pale"}>{name}</span>
        <span className="tabular-nums text-white/60">{Math.ceil(left)}s</span>
      </div>
      <Timer left={left} frozen={state.frozen} />
      <div className="relative mt-3 rounded-[14px] bg-white/[0.06] px-4 py-4 text-center text-[15px] leading-snug text-white" style={{ ...poppins, fontWeight: 600 }}>
        {Q.prompt}
        <AnimatePresence>
          {state.frozen && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="pointer-events-none absolute inset-0 flex items-center justify-center rounded-[14px] bg-sky-300/25 ring-2 ring-sky-300/70 backdrop-blur-[1px]">
              <span className="rounded-full bg-sky-300 px-3 py-1 font-poppins text-[11px] font-black uppercase text-black"><Snowflake className="mr-1 inline size-3.5" />Frozen</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <motion.div layout className="relative mt-3 grid grid-cols-1 gap-2">
        <AnimatePresence>{state.fog && !done && <FogCover onClear={onClearFog} />}</AnimatePresence>
        {state.order.map((i, slot) => {
          const isRight = i === Q.right;
          const gone = state.hidden.includes(i) && !done;
          const chosen = state.picked === i;
          const crossed = state.wrongOnce === i;
          const tone = done ? (isRight ? "bg-brand-green border-transparent" : chosen ? "bg-brand-red border-transparent" : "border-brand-yellow/30 opacity-60")
            : crossed ? "border-white/10 bg-white/[0.04] opacity-40 line-through" : "border-brand-yellow/80 bg-white/[0.03] hover:bg-white/[0.08]";
          return (
            <motion.button key={i} layout type="button" disabled={done || crossed || gone} onClick={() => onPick(i)}
              animate={gone ? { opacity: 0.08, scale: 0.94, x: 0, rotate: 0 } : state.noise ? { x: [0, -7, 6, -5, 7, -3, 0], rotate: [0, -1.5, 1.2, -1, 1.5, 0] } : { x: 0, rotate: 0, opacity: 1, scale: 1 }}
              transition={state.noise ? { duration: 0.45, repeat: 5, delay: slot * 0.05 } : { type: "spring", stiffness: 380, damping: 26 }}
              className={cn("relative flex h-12 items-center justify-center overflow-hidden rounded-[12px] border-[1.5px] px-3 text-[14px] uppercase text-white", tone)} style={poppins}>
              {state.fans && !done && (
                <motion.span initial={{ width: 0 }} animate={{ width: `${Q.fans[i]}%` }} transition={{ duration: 0.9, delay: 0.15 + i * 0.08, ease: "easeOut" }}
                  className="absolute inset-y-0 left-0 bg-brand-blue/45" aria-hidden />
              )}
              <span className="relative">{Q.answers[i]}</span>
              {state.fans && !done && (
                <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.9 }} className="absolute right-3 font-poppins text-[12px] font-black text-white">{Q.fans[i]}%</motion.span>
              )}
              {done && isRight && <Check className="absolute right-3 size-5" strokeWidth={3} />}
              {done && chosen && !isRight && <X className="absolute right-3 size-5" strokeWidth={3} />}
            </motion.button>
          );
        })}
      </motion.div>
      <HelplineBanner banner={banner} />
      {state.noise && <div className="pointer-events-none absolute inset-0 animate-pulse rounded-[22px] ring-4 ring-brand-red-soft/50" aria-hidden />}
    </div>
  );
}

/** The 3 helplines a player took, under their screen: tap one to use it. */
export function Tray({ ids, used, off, onUse, label, left }: { ids: HelplineId[]; used: HelplineId[]; off: boolean; onUse: (id: HelplineId) => void; label: string; left?: Record<HelplineId, number> }) {
  return (
    <div className="mt-3">
      <div className="mb-1.5 font-poppins text-[10px] font-black uppercase tracking-[0.14em] text-white/40">{label}</div>
      <div className="grid grid-cols-3 gap-2">
        {ids.map((id) => {
          const h = HELPLINE_BY_ID[id];
          const spent = used.includes(id);
          return (
            <motion.button key={id} type="button" disabled={spent || off} onClick={() => onUse(id)} data-helpline-use={id} whileTap={{ scale: 0.94 }}
              className="relative flex flex-col items-center gap-1 rounded-[14px] bg-white/[0.04] px-1 py-2 ring-1 ring-white/10 transition-colors hover:bg-white/[0.08] disabled:hover:bg-white/[0.04]">
              <HelplineBadge id={id} size={44} used={spent} />
              <span className={cn("w-full truncate text-center font-poppins text-[10px] font-black uppercase", spent ? "text-white/35" : "text-white")}>{h.name}</span>
              <span className="inline-flex items-center gap-0.5 font-poppins text-[10px] font-bold">
                {spent ? <span className="text-white/40">Used{left ? ` · ${left[id]} left` : ""}</span> : left ? <span className="text-white/60">{left[id]} in bag</span> : <span className="text-white/60">Ready</span>}
              </span>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}

const STEPS: { id: Step; label: string }[] = [
  { id: "pick", label: "1 · Pick" },
  { id: "intro", label: "2 · Kick-off" },
  { id: "match", label: "3 · Match" },
];

/** Both screens of a lab duel and what a helpline or an answer does to them (also driven by the Quiz Match storyboard). */
export function useHelplineDuel() {
  const [round, setRound] = useState(0);
  const [you, setYou] = useState<ScreenState>(FRESH);
  const [opp, setOpp] = useState<ScreenState>(FRESH);
  const [youBanner, setYouBanner] = useState<Banner | null>(null);
  const [oppBanner, setOppBanner] = useState<Banner | null>(null);
  const timers = useRef<number[]>([]);
  const bannerKey = useRef(0);
  const later = (ms: number, fn: () => void) => { timers.current.push(window.setTimeout(fn, ms)); };
  useEffect(() => () => timers.current.forEach(window.clearTimeout), []);

  const sides = {
    you: { set: setYou, banner: setYouBanner, state: you },
    opponent: { set: setOpp, banner: setOppBanner, state: opp },
  };
  const other = (who: Who): Who => (who === "you" ? "opponent" : "you");

  const flash = (who: Who, id: HelplineId, text: string) => {
    const key = ++bannerKey.current;
    sides[who].banner({ id, text, key });
    later(1500, () => sides[who].banner((b) => (b?.key === key ? null : b)));
  };

  const reset = () => {
    timers.current.forEach(window.clearTimeout); timers.current = [];
    setYou(FRESH); setOpp(FRESH); setYouBanner(null); setOppBanner(null); setRound((r) => r + 1);
  };

  /** `who` plays helpline `id`: its effect on their own screen or the other one. */
  const fire = (who: Who, id: HelplineId) => {
    const self = sides[who];
    const target = other(who);
    if (id === "fifty") {
      self.set((s) => {
        const Q = QUESTIONS[s.q];
        const wrong = [0, 1, 2, 3].filter((i) => i !== Q.right && i !== s.wrongOnce);
        return { ...s, hidden: wrong.slice(0, 2) };
      });
      flash(who, id, "50/50");
    }
    if (id === "swap") {
      flash(target, id, "Swap Question");
      flash(who, id, "Swap Question");
      later(600, () => {
        setYou((s) => ({ ...FRESH, q: (s.q + 1) % QUESTIONS.length }));
        setOpp((s) => ({ ...FRESH, q: (s.q + 1) % QUESTIONS.length }));
        setRound((r) => r + 1);
      });
    }
    if (id === "fog") {
      flash(target, id, "Fog!");
      later(500, () => sides[target].set((s) => ({ ...s, fog: true })));
    }
    if (id === "fans") { self.set((s) => ({ ...s, fans: true })); flash(who, id, "Ask the Fans"); }
    if (id === "freeze") { self.set((s) => ({ ...s, frozen: true })); flash(who, id, "Freeze Frame"); later(5000, () => self.set((s) => ({ ...s, frozen: false }))); }
    if (id === "second") { self.set((s) => ({ ...s, secondBall: true })); flash(who, id, "Second Ball ready"); }
    if (id === "noise") {
      flash(target, id, "Crowd Noise!");
      later(500, () => sides[target].set((s) => ({ ...s, noise: true })));
      later(3500, () => sides[target].set((s) => ({ ...s, noise: false })));
    }
    if (id === "shuffle") {
      flash(target, id, "Shuffle Press!");
      later(700, () => sides[target].set((s) => ({ ...s, order: [2, 3, 0, 1] })));
      later(1250, () => sides[target].set((s) => ({ ...s, order: [3, 0, 1, 2] })));
    }
  };

  const pick = (who: Who, i: number) => {
    const side = sides[who];
    if (i !== QUESTIONS[side.state.q].right && side.state.secondBall && side.state.wrongOnce === null) {
      side.set((s) => ({ ...s, wrongOnce: i, secondBall: false }));
      flash(who, "second", "Second ball! Try again");
      return;
    }
    side.set((s) => ({ ...s, picked: i }));
  };

  const clearFog = (who: Who) => sides[who].set((s) => ({ ...s, fog: false }));

  return { round, you, opp, youBanner, oppBanner, fire, pick, reset, clearFog };
}

export function HelplineLab() {
  const [step, setStep] = useState<Step>("pick");
  const [mine, setMine] = useState<HelplineId[]>([]);
  const [theirs, setTheirs] = useState<HelplineId[]>(["fog", "fans", "noise"]);
  const [usedMine, setUsedMine] = useState<HelplineId[]>([]);
  const [usedTheirs, setUsedTheirs] = useState<HelplineId[]>([]);
  const { coins, owned } = useHelplineBag();
  const duel = useHelplineDuel();
  const { you, opp } = duel;
  const newQuestion = duel.reset;

  const startMatch = () => {
    newQuestion();
    setUsedMine([]); setUsedTheirs([]);
    setTheirs(randomPicks());
    setStep("intro");
  };

  const use = (who: Who, id: HelplineId) => {
    if (who === "you") {
      if (usedMine.includes(id) || !bag.useOne(id)) return;
      setUsedMine((u) => [...u, id]);
    } else {
      if (usedTheirs.includes(id)) return;
      setUsedTheirs((u) => [...u, id]);
    }
    duel.fire(who, id);
  };

  const pick = duel.pick;

  const backToPick = () => {
    setMine((m) => m.filter((id) => owned[id] > 0));
    setStep("pick");
  };
  const goTo = (target: Step) => {
    if (target === "pick") backToPick();
    else if (target === "intro") startMatch();
    else setStep("match");
  };

  return (
    <div className="mx-auto max-w-5xl">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-1 rounded-full bg-white/[0.06] p-1">
          {STEPS.map((s) => (
            <button key={s.id} type="button" onClick={() => goTo(s.id)} data-lab-step={s.id}
              className={cn("rounded-full px-3 py-1.5 font-poppins text-[11px] font-black uppercase tracking-wide transition-colors", step === s.id ? "bg-white text-black" : "text-white/55 hover:text-white")}>
              {s.label}
            </button>
          ))}
        </div>
        <span className="font-poppins text-[11px] text-white/40">Prototype · invented question · sample fan numbers</span>
      </div>

      {step === "pick" && (
        <>
          <div className="mb-3 flex justify-center">
            <Link href="/dev/store-new" className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white/[0.08] px-3 font-poppins text-[12px] font-bold uppercase text-white hover:bg-white/[0.14]">
              <CoinIcon size={16} />{coins.toLocaleString()} · Store →
            </Link>
          </div>
          <HelplinePicker picked={mine} owned={owned} prices={SINGLE_PRICE} onChange={setMine} onGet={(id) => bag.buySingle(id)} onFindMatch={startMatch} />
        </>
      )}

      {step === "intro" && <KickoffIntro mine={mine} theirs={theirs} onDone={() => setStep("match")} />}

      {step === "match" && (
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
          <div className="flex flex-wrap items-center justify-end gap-2">
                        <button type="button" onClick={newQuestion} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white/[0.08] px-3 font-poppins text-[12px] font-bold uppercase text-white hover:bg-white/[0.14]">
              <RotateCcw className="size-4" />New question
            </button>
            <button type="button" onClick={backToPick} className="inline-flex h-9 items-center rounded-full bg-white/[0.08] px-3 font-poppins text-[12px] font-bold uppercase text-white hover:bg-white/[0.14]">
              Change helplines
            </button>
          </div>
          <div className="mt-4 grid gap-6 md:grid-cols-2 md:gap-4">
            <div>
              <Screen key={`you-${duel.round}`} who="you" name="You" state={you} onPick={(i) => pick("you", i)} onClearFog={() => duel.clearFog("you")} banner={duel.youBanner} />
              {mine.length ? (
                <Tray ids={mine} used={usedMine} off={you.picked !== null} onUse={(id) => use("you", id)} label="Your helplines · used up only when you play one" left={owned} />
              ) : (
                <p className="mt-3 text-center font-poppins text-[12px] text-white/45">No helplines this match.</p>
              )}
            </div>
            <div>
              <Screen key={`opp-${duel.round}`} who="opponent" name="Rival One" state={opp} onPick={(i) => pick("opponent", i)} onClearFog={() => duel.clearFog("opponent")} banner={duel.oppBanner} />
              <Tray ids={theirs} used={usedTheirs} off={opp.picked !== null} onUse={(id) => use("opponent", id)} label="Rival's helplines · tap to use one on you" />
            </div>
          </div>
          <p className="mt-4 text-center font-poppins text-[11px] text-white/40">Each helpline works once per match. Blue ones help the player who uses them; red ones hit the other screen. The rival&apos;s are free in this lab.</p>
        </motion.div>
      )}
    </div>
  );
}

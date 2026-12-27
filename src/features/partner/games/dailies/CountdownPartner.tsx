"use client";

import { useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowRight } from "lucide-react";
import { footballText } from "@/components/game/FootballText";
import { playSfx } from "@/lib/sounds/gameSounds";
import { cn } from "@/lib/utils";
import { AnswerBar } from "../../game-kit/play/AnswerBar";
import { playCopy } from "../../game-kit/play/playCopy";
import type { PartnerGameScreenProps } from "../../game-kit/types";
import { PartnerDailyShell, type PartnerDailyBoardContext } from "./PartnerDailyShell";
import type { CountdownFeedback, CountdownItem } from "./dailyPlay.types";

/** Name as many answers as you can per round; every guess is checked on the server. */
export function CountdownPartner(props: PartnerGameScreenProps) {
  return (
    <PartnerDailyShell<CountdownItem>
      {...props}
      gameId="countdown"
      ownClock
      renderBoard={(ctx) => <Board key={`${ctx.play.playId}:${ctx.play.index}:${ctx.controller.epoch}`} {...ctx} />}
    />
  );
}

/** Empty places shown for the next answers, each worth this much (the rules line on the start screen says it too). */
const EMPTY_PLACES = 6;
const ANSWER_POINTS = 25;
const TILES = ["bg-[var(--sun)]", "bg-[var(--cream)]", "bg-[var(--sky)]", "bg-[var(--lilac)]"];

/** Sand runs out while the found names pile up as paper tiles. */
function Board({ play, item, controller, settle }: PartnerDailyBoardContext<CountdownItem>) {
  const texts = playCopy(controller.lang);
  const [input, setInput] = useState("");
  const [missed, setMissed] = useState<{ n: number; word: string } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const combo = useRef(0);
  const skipped = useRef(false);
  const left = play.resolved ? 0 : controller.timeLeft;
  const open = !play.resolved && controller.timeLeft > 0;
  const found = item.found;

  useEffect(() => { inputRef.current?.focus(); }, []);
  useEffect(() => {
    if (!missed?.word) return;
    const id = window.setTimeout(() => setMissed((m) => (m === missed ? { ...m, word: "" } : m)), 1300);
    return () => window.clearTimeout(id);
  }, [missed]);
  useEffect(() => {
    if (play.resolved) settle({ right: found.length > 0, late: !skipped.current, text: found.length > 0 || skipped.current ? texts.found(found.length) : undefined });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [play.resolved]);

  const submit = async () => {
    const guess = input.trim();
    if (!guess || !open) return;
    setInput("");
    const result = await controller.answer<CountdownFeedback>({ guess });
    if (!inputRef.current) return;
    if (result?.feedback?.accepted) {
      combo.current += 1;
      playSfx("playFound", { rate: Math.min(1.7, 1 + (combo.current - 1) * 0.06) });
    } else if (result) {
      playSfx("playWrong");
      setMissed((m) => ({ n: (m?.n ?? 0) + 1, word: guess }));
    }
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:grid-rows-[auto_1fr] lg:gap-x-10">
      <div className="flex shrink-0 flex-col gap-4">
        <div className="flex items-center gap-4">
          <Hourglass left={left} total={play.secondsPerItem} running={open} />
          <motion.span key={left <= 5 ? `clock-${left}` : "clock"} initial={{ scale: left <= 5 ? 1.2 : 1 }} animate={{ scale: 1 }} data-testid="play-clock" className={cn("origin-left text-[64px] font-black leading-none tabular-nums", left <= 5 ? "text-[var(--coral)]" : "text-[var(--cream)]")}>{left}</motion.span>
          <motion.span key={`found-${found.length}`} initial={{ scale: found.length ? 1.2 : 1 }} animate={{ scale: 1 }} className="ml-auto origin-right text-right text-lg font-black text-[var(--sun)]">{texts.found(found.length)}</motion.span>
        </div>
        <div>
          {item.category && item.category !== item.prompt && <p className="mb-1 text-sm font-bold text-[var(--sun)] lg:text-base">{item.category}</p>}
          <p className={cn("text-balance font-black leading-tight", item.prompt.length > 80 ? "text-xl" : "text-2xl lg:text-3xl")}>{footballText(item.prompt)}</p>
        </div>
        <div>
          <AnswerBar inputRef={inputRef} value={input} onChange={setInput} onSubmit={() => void submit()} placeholder={texts.typeAnswer} submitLabel={texts.send} miss={missed?.n ?? 0} />
          <p className="mt-2 h-5 text-sm font-bold text-[var(--coral)]" role="status">{missed?.word ? <><s>{missed.word}</s> · {texts.notCounted}</> : null}</p>
        </div>
      </div>

      <ul className="-mx-1 flex min-h-0 flex-[1_1_100px] flex-wrap content-start gap-2 overflow-y-auto px-1 py-0.5 lg:row-span-2">
        <AnimatePresence initial={false}>
          {[...found].reverse().map((name, i) => (
            <motion.li key={name} layout initial={{ scale: 0, rotate: -12 }} animate={{ scale: 1, rotate: ((found.length - i) % 3) - 1 }} transition={{ type: "spring", stiffness: 420, damping: 20 }} className={cn("rounded-[14px] px-3.5 py-2.5 text-base font-extrabold leading-tight text-[var(--navy)]", TILES[(found.length - 1 - i) % TILES.length])}>
              {name}
            </motion.li>
          ))}
        </AnimatePresence>
        {open && Array.from({ length: Math.max(0, EMPTY_PLACES - found.length) }, (_, i) => (
          <li key={`empty-${i}`} aria-hidden className="flex h-[42px] items-center rounded-[14px] border-2 border-dashed border-white/20 text-base font-extrabold text-white/35" style={{ paddingInline: [26, 40, 32][(found.length + i) % 3] }}>+{ANSWER_POINTS}</li>
        ))}
      </ul>

      <button type="button" onClick={() => { skipped.current = true; void controller.next(); }} data-testid="daily-countdown-skip" className="flex h-14 w-full shrink-0 items-center justify-center gap-2 rounded-[20px] bg-white/10 text-base font-bold text-white transition-colors hover:bg-white/20 lg:self-end">
        {play.index >= play.itemCount - 1 ? texts.finishRound : texts.nextRound}
        <ArrowRight className="size-5" aria-hidden />
      </button>
    </div>
  );
}

const GLASS_TOP = "M22 16h56c0 20-10 26-22 38H44C32 42 22 36 22 16Z";
const GLASS_BOTTOM = "M44 58h12c12 12 22 18 22 38H22c0-20 10-26 22-38Z";

function Hourglass({ left, total, running }: { left: number; total: number; running: boolean }) {
  const still = useReducedMotion() ?? false;
  const id = useId();
  const share = Math.min(1, left / total);
  return (
    <motion.svg viewBox="0 0 100 112" aria-hidden className="h-24 w-[86px] shrink-0" initial={still ? false : { rotate: -180 }} animate={{ rotate: running && left <= 5 && !still && left % 2 ? 2 : 8 }} transition={{ type: "spring", stiffness: 160, damping: 14 }}>
      <clipPath id={`${id}t`}><path d={GLASS_TOP} /></clipPath>
      <clipPath id={`${id}b`}><path d={GLASS_BOTTOM} /></clipPath>
      <path d={GLASS_TOP} fill="#0c2c50" /><path d={GLASS_BOTTOM} fill="#0c2c50" />
      <g clipPath={`url(#${id}t)`}><rect x="16" y="16" width="68" height="42" fill="var(--coral)" style={{ transform: `translateY(${(1 - share) * 40}px)`, transition: "transform 1s linear" }} /></g>
      <g clipPath={`url(#${id}b)`}><rect x="16" y="56" width="68" height="42" fill="var(--coral)" style={{ transform: `translateY(${share * 40}px)`, transition: "transform 1s linear" }} /></g>
      {running && <path d="M50 52v44" stroke="var(--coral)" strokeWidth="3" />}
      <path d="M22 16c0 20 10 28 22 40-12 12-22 20-22 40M78 16c0 20-10 28-22 40 12 12 22 20 22 40" fill="none" stroke="var(--cream)" strokeWidth="5" />
      <rect x="12" y="4" width="76" height="13" rx="3" fill="var(--coral)" /><rect x="12" y="95" width="76" height="13" rx="3" fill="var(--coral)" />
    </motion.svg>
  );
}

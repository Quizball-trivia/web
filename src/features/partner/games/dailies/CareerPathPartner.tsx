"use client";

import { useCallback, useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { motion, useReducedMotion } from "motion/react";
import { indexedClubCrest, findClubByName } from "@/lib/clubs";
import { getDailyChallengeCopy } from "@/lib/i18n/dailyChallenge";
import { playSfx } from "@/lib/sounds/gameSounds";
import { cn } from "@/lib/utils";
import { AnswerBar } from "../../game-kit/play/AnswerBar";
import { playCopy } from "../../game-kit/play/playCopy";
import { PaperPin } from "../../game-kit/play/shapes";
import type { PartnerGameScreenProps } from "../../game-kit/types";
import { careerRoute } from "./careerRoute";
import { PartnerDailyShell, type PartnerDailyBoardContext } from "./PartnerDailyShell";
import type { CareerPathItem, CareerPathReveal } from "./dailyPlay.types";

/** One guess per player, judged on the server with the shared fuzzy matcher. */
export function CareerPathPartner(props: PartnerGameScreenProps) {
  return (
    <PartnerDailyShell<CareerPathItem>
      {...props}
      gameId="career-path"
      revealMs={2_400}
      renderBoard={(ctx) => <Board key={`${ctx.play.playId}:${ctx.play.index}:${ctx.controller.epoch}`} {...ctx} />}
    />
  );
}

const STOP_MS = 110;

/** The career as a route over the pitch, club after club, to a last pin nobody has named yet. */
function Board({ play, item, controller, settle }: PartnerDailyBoardContext<CareerPathItem>) {
  const texts = playCopy(controller.lang);
  const reveal = play.reveal as CareerPathReveal | null;
  const still = useReducedMotion() ?? false;
  const [answer, setAnswer] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const given = useRef(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { inputRef.current?.focus(); }, []);

  useEffect(() => {
    if (still || play.resolved) return;
    const timers = item.clubs.map((_, i) => window.setTimeout(() => playSfx("playStation", { rate: 0.9 + i * 0.07 }), 160 + i * STOP_MS));
    return () => timers.forEach((id) => window.clearTimeout(id));
    // Once per player: the board remounts for the next one.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!reveal) return;
    playSfx("openingCardFlip");
    const id = window.setTimeout(() => settle({ right: reveal.correct, late: !given.current }), still ? 0 : 240);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reveal !== null]);

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      <p className="shrink-0 text-center text-2xl font-black lg:text-3xl">{texts.whoIsIt}</p>
      <Route clubs={item.clubs} matchNames={item.clubMatchNames} outcome={reveal ? (reveal.correct ? "right" : "wrong") : null} />
      <div className="relative w-full shrink-0 lg:mx-auto lg:max-w-[560px]">
        {reveal ? (
          <motion.p
            initial={still ? false : { rotateX: 90, opacity: 0 }}
            animate={{ rotateX: 0, opacity: 1 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
            className={cn("flex min-h-16 items-center justify-center rounded-[20px] px-5 py-2 text-center text-2xl font-black leading-tight text-[var(--navy)]", reveal.correct ? "bg-[var(--leaf)]" : "bg-[var(--cream)]")}
          >
            {reveal.displayAnswer}
          </motion.p>
        ) : (
          <AnswerBar
            inputRef={inputRef}
            value={answer}
            onChange={setAnswer}
            onSubmit={() => {
              if (submitted || play.resolved || !answer.trim()) return;
              setSubmitted(true);
              given.current = true;
              playSfx("playSwipe");
              void controller.answer({ guess: answer.trim() });
            }}
            placeholder={getDailyChallengeCopy().typePlayerName}
            submitLabel={texts.send}
            disabled={submitted || play.resolved}
          />
        )}
      </div>
    </div>
  );
}

function Route({ clubs, matchNames, outcome }: { clubs: string[]; matchNames: string[]; outcome: "right" | "wrong" | null }) {
  const still = useReducedMotion() ?? false;
  const mask = useId();
  const [box, setBox] = useState<{ w: number; h: number } | null>(null);
  const observer = useRef<ResizeObserver | null>(null);
  const measure = useCallback((el: HTMLDivElement | null) => {
    observer.current?.disconnect();
    observer.current = null;
    if (!el) return;
    const read = () => setBox((prev) => (prev?.w === el.clientWidth && prev.h === el.clientHeight ? prev : { w: el.clientWidth, h: el.clientHeight }));
    read();
    if (typeof ResizeObserver === "undefined") return;
    observer.current = new ResizeObserver(read);
    observer.current.observe(el);
  }, []);

  const route = box && box.w > 0 ? careerRoute(clubs.length + 1, box.w, box.h) : null;
  const travel = 0.2 + clubs.length * (STOP_MS / 1000);
  const small = (route?.rowHeight ?? 120) < 132;
  return (
    <div ref={measure} style={{ "--route": `${Math.ceil((clubs.length + 1) / (clubs.length < 9 ? 3 : 4)) * 124}px` } as CSSProperties} className="relative min-h-[190px] max-lg:min-h-[max(190px,var(--route))] w-full flex-1 overflow-hidden rounded-[28px] bg-[var(--navy-soft)] max-lg:max-h-[460px]">
      {route && (
        <svg aria-hidden className="absolute inset-0 size-full" fill="none">
          <g stroke="#fff" strokeOpacity="0.09" strokeWidth="3">
            <rect x="12" y="12" width={box!.w - 24} height={box!.h - 24} rx="18" />
            <path d={`M12 ${box!.h / 2}H${box!.w - 12}`} /><circle cx={box!.w / 2} cy={box!.h / 2} r={Math.min(box!.h, box!.w) * 0.17} />
          </g>
          <mask id={mask}><motion.path d={route.path} stroke="#fff" strokeWidth="12" initial={still ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: travel, ease: "linear" }} /></mask>
          <path d={route.path} mask={`url(#${mask})`} stroke="var(--coral)" strokeWidth="5" strokeLinecap="round" strokeDasharray="3 13" />
        </svg>
      )}
      <ol>
        {route?.stops.map((stop, i) => {
          const last = i === clubs.length;
          return (
            <motion.li
              key={i}
              className="absolute flex w-0 flex-col items-center"
              style={{ left: stop.x, top: stop.y }}
              initial={still ? false : { scale: 0, y: -24 }}
              animate={{ scale: 1, y: 0 }}
              transition={{ type: "spring", stiffness: 420, damping: 18, delay: 0.12 + i * (STOP_MS / 1000) }}
            >
              {last ? (
                <motion.span animate={still ? undefined : outcome ? { y: [0, -10, 0] } : { y: [0, -5, 0] }} transition={{ duration: outcome ? 0.35 : 1.4, repeat: outcome ? 0 : Infinity, ease: "easeInOut" }} className={cn("-mt-11 shrink-0", outcome === "right" ? "text-[var(--leaf)]" : outcome === "wrong" ? "text-[var(--coral)]" : "text-[var(--sun)]")}>
                  <PaperPin className="h-[72px] w-[57px]"><span className="text-3xl font-black leading-none text-[var(--navy)]">?</span></PaperPin>
                </motion.span>
              ) : (
                <>
                  <Crest name={matchNames[i] ?? clubs[i]} label={clubs[i]} small={small} />
                  <span className={cn("mt-1 text-center font-bold leading-[1.1] text-white [overflow-wrap:anywhere]", small ? "text-[10px]" : "text-[11.5px] lg:text-[13px]")} style={{ width: route.columnWidth - 8 }}>{clubs[i]}</span>
                </>
              )}
            </motion.li>
          );
        })}
      </ol>
    </div>
  );
}

function Crest({ name, label, small }: { name: string; label: string; small: boolean }) {
  // A crest that fails to load drops to the next source and then to the club's first letters.
  const [failed, setFailed] = useState(0);
  const src = [indexedClubCrest(name), findClubByName(name)?.logo].filter((s): s is string => Boolean(s))[failed];
  return (
    <span className={cn("flex shrink-0 items-center justify-center rounded-full bg-[var(--cream)]", small ? "-mt-5 size-10 p-1.5" : "-mt-7 size-14 p-2")}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" className="size-full object-contain" onError={() => setFailed((n) => n + 1)} />
      ) : (
        <span className="text-base font-black text-[var(--navy)]">{label.trim().slice(0, 2)}</span>
      )}
    </span>
  );
}

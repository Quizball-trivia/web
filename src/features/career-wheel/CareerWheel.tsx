"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { RotateCcw, Share2 } from "lucide-react";

import { AvatarFigure } from "@/components/AvatarFigure";
import { avatarPainter } from "@/features/browser-toys/drawAvatar";
import { useToyEvents } from "@/features/browser-toys/toyEvents";
import { useShareCard, type ShareCopy } from "@/features/browser-toys/useShareCard";
import { usePrefersReducedMotion } from "@/features/card-animations/CardFigure";
import { getAvatarPart } from "@/lib/avatars/parts";
import { playSfx } from "@/lib/sounds/gameSounds";
import { rankOf, ratingOf, shirtOf, stopAt, type WheelSet } from "./wheelRules";
import { Wheel } from "./Wheel";
import s from "./careerWheel.module.css";

/** Every text on screen; from the messages once the game is on its page. */
export interface CareerWheelCopy {
  title: string; intro: string; spin: string; of: (n: number, all: number) => string; overall: string; share: string; sheet: ShareCopy; again: string; shareText: (rating: number, rank: string) => string;
}
const LOOK = { skin: "skin_male_medium", hair: "hair_side_part", jersey: "jersey_green" };
const CONFETTI = Array.from({ length: 40 }, (_, i) => ({ x: (i * 61) % 100, delay: ((i * 37) % 100) / 80, turn: (i * 83) % 360, size: 7 + ((i * 13) % 8) }));
const PLAIN = ["#0d2a4a", "#1d3d62"] as const;

export function CareerWheel({ set, copy, next, random = Math.random }: { set: WheelSet; copy: CareerWheelCopy; next: ReactNode; random?: () => number }) {
  const reduce = usePrefersReducedMotion();
  const onEvent = useToyEvents();
  const [picks, setPicks] = useState<number[]>([]);
  /** The spin on the wheel now; `landed` while its result is being shown. */
  const [turn, setTurn] = useState<{ from: number; to: number } | null>(null);
  const [landed, setLanded] = useState<number | null>(null);
  const [done, setDone] = useState(false);
  const pick = useRef(0);
  const beat = useRef<number | undefined>(undefined);
  const roll = useRef<number | undefined>(undefined);
  useEffect(() => () => { window.clearTimeout(beat.current); window.clearTimeout(roll.current); }, []);

  const at = Math.min(landed === null ? picks.length : picks.length - 1, set.steps.length - 1);
  const step = set.steps[at]!;
  const spinning = turn !== null && landed === null;

  const spin = () => {
    if (turn || done) return;
    if (picks.length === 0) onEvent({ type: "start" });
    pick.current = Math.floor(random() * step.options.length);
    setTurn({ from: 0, to: stopAt(0, step.options.length, pick.current, random(), reduce ? 0 : 5) });
    navigator.vibrate?.(12);
  };
  const stopped = useCallback(() => {
    const option = step.options[pick.current]!;
    const last = at === set.steps.length - 1;
    setLanded(pick.current);
    setPicks((before) => [...before, pick.current]);
    playSfx(option.worth >= 9 ? "draftSignStar" : option.worth <= 2 ? "crowdGroan" : option.shirt ? "draftSign" : "draftLand");
    navigator.vibrate?.(option.worth >= 9 ? [30, 40, 60] : 25);
    if (last) roll.current = window.setTimeout(() => playSfx("openingDrumroll"), 700);
    beat.current = window.setTimeout(() => {
      if (last) { onEvent({ type: "over", score: ratingOf(set, [...picks, pick.current]) }); setDone(true); return; }
      setTurn(null);
      setLanded(null);
    }, last ? 2300 : 1500);
  }, [at, set, step.options, picks, onEvent]);

  const restart = () => { setPicks([]); setTurn(null); setLanded(null); setDone(false); };
  const { shirt, colors } = shirtOf(set, picks);
  const [a, b] = colors ?? PLAIN;
  const paint = { "--a": a, "--b": b } as CSSProperties;
  // A shirt the site does not know leaves nobody bare-chested.
  const figure = { ...LOOK, jersey: getAvatarPart(shirt) ? shirt! : LOOK.jersey };

  if (done) return <Result set={set} copy={copy} picks={picks} colors={[a, b]} paint={paint} figure={figure} reduce={reduce} onAgain={restart} next={next} />;

  const news = landed === null ? null : step.options[landed]!;
  return (
    <section className={s.game} data-career-wheel={picks.length}>
      <div className={s.stage} style={paint}>
        <ol className={s.dots} aria-hidden>{set.steps.map((one, i) => <li key={one.id} data-on={i < picks.length || undefined} />)}</ol>
        <motion.div key={shirt ?? "none"} className={s.figure} initial={reduce ? false : { scale: 0.7, y: 24 }} animate={{ scale: 1, y: 0 }} transition={{ type: "spring", stiffness: 320, damping: 15 }}>
          <AvatarFigure customization={figure} width={132} />
        </motion.div>
        <div className={s.story}>
          {picks.length === 0 && <><h1>{copy.title}</h1><p>{copy.intro}</p></>}
          <ul>
            <AnimatePresence initial={false}>
              {picks.map((one, i) => ({ i, title: set.steps[i]!.title, label: set.steps[i]!.options[one]!.label })).slice(-3).map(({ i, title, label }) => (
                <motion.li key={i} layout initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.22 }}><small>{title}</small><b>{label}</b></motion.li>
              ))}
            </AnimatePresence>
          </ul>
        </div>
      </div>

      <div className={s.ask} aria-live="polite">
        <small>{copy.of(at + 1, set.steps.length)}</small>
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.h2 key={news ? `n${at}` : `q${at}`} data-news={news ? (news.worth >= 9 ? "great" : "yes") : undefined} initial={reduce ? false : { scale: news ? 1.7 : 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ opacity: 0 }} transition={{ type: "spring", stiffness: 330, damping: 17 }}>{news ? news.label : step.title}</motion.h2>
        </AnimatePresence>
      </div>

      <button type="button" className={s.bay} onClick={spin} disabled={turn !== null} aria-label={`${copy.spin}: ${step.title}`}>
        <motion.div key={step.id} className={s.lift} initial={reduce ? false : { y: "55%", opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 130, damping: 17 }}>
          <Wheel step={step} turn={turn} landed={landed} ms={reduce ? 1 : 3300} onStop={stopped} />
        </motion.div>
        <span className={s.spin} data-off={spinning || landed !== null || undefined}>{copy.spin}</span>
      </button>
    </section>
  );
}

function Result({ set, copy, picks, colors, paint, figure, reduce, onAgain, next }: { set: WheelSet; copy: CareerWheelCopy; picks: number[]; colors: readonly [string, string]; paint: CSSProperties; figure: typeof LOOK; reduce: boolean; onAgain: () => void; next: ReactNode }) {
  const rating = ratingOf(set, picks);
  const rank = rankOf(set, rating);
  const [shown, setShown] = useState(reduce ? rating : 40);
  const still = useRef(reduce);
  const good = rating >= 75;
  useEffect(() => {
    playSfx(good ? "openingCrowdRoar" : "openingImpact");
    if (still.current) return;
    let frame = 0;
    const start = performance.now();
    const run = (now: number) => {
      const k = Math.min(1, (now - start) / 1300);
      setShown(Math.round(40 + (rating - 40) * (1 - (1 - k) ** 3)));
      if (k < 1) frame = requestAnimationFrame(run);
    };
    frame = requestAnimationFrame(run);
    return () => cancelAnimationFrame(frame);
  }, [rating, good]);
  const { share, sheet } = useShareCard({
    make: async () => ({
      small: copy.overall, big: String(rating), title: rank, game: `${copy.title} · quizball.io`,
      facts: picks.map((one, i) => ({ name: set.steps[i]!.title, value: set.steps[i]!.options[one]!.label })),
      paint: { a: colors[0], b: colors[1] }, hero: await avatarPainter(figure),
    }),
    text: `${copy.shareText(rating, rank)} ${typeof window === "undefined" ? "" : window.location.origin + window.location.pathname}`,
    name: "kariyer", copy: copy.sheet,
  });
  return (
    <section className={s.game} data-career-result={rating}>
      <motion.article className={s.card} style={paint} initial={reduce ? false : { rotateY: 80, scale: 0.85, opacity: 0 }} animate={{ rotateY: 0, scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 130, damping: 16 }}>
        {good && !reduce && CONFETTI.map(({ x, delay, turn, size }, i) => <motion.i key={i} aria-hidden className={s.bit} style={{ left: `${x}%`, width: size, height: size * 0.55, background: i % 3 ? "#ffe500" : "#fdeec2" }} initial={{ y: -30, rotate: turn }} animate={{ y: 640, rotate: turn + 540 }} transition={{ duration: 2.6, delay, repeat: 2, ease: "linear" }} />)}
        <header><span><strong>{shown}</strong><small>{copy.overall}</small></span><h2>{rank}</h2></header>
        <div className={s.cardFigure}><AvatarFigure customization={figure} width={190} /></div>
        <ul>{picks.map((one, i) => <motion.li key={i} initial={reduce ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 + i * 0.09 }}><small>{set.steps[i]!.title}</small><b>{set.steps[i]!.options[one]!.label}</b></motion.li>)}</ul>
        <footer>quizball.io</footer>
      </motion.article>
      <div className={s.after}>
        <button type="button" className={s.share} onClick={share}><Share2 aria-hidden />{copy.share}</button>
        <button type="button" className={s.again} onClick={onAgain}><RotateCcw aria-hidden />{copy.again}</button>
      </div>
      <div className={s.next}>{next}</div>
      {sheet}
    </section>
  );
}

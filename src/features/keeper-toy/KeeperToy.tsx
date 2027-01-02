"use client";

import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";

import { usePrefersReducedMotion } from "@/features/card-animations/CardFigure";
import { useToyEvents } from "@/features/browser-toys/toyEvents";
import type { ShareCopy } from "@/features/browser-toys/useShareCard";
import { playSfx } from "@/lib/sounds/gameSounds";
import { caughtAt, dealShots, NOTHING, ROUND_MS, settle, timesAt, type Outcome, type Score, type Shot, type ThingKind } from "./keeperRules";
import { KeeperScene, loadArt } from "./keeperScene";
import type { BonusAsk, BonusSource } from "@/features/browser-toys/bonus";
import { BonusQuestion, type BonusCopy } from "@/features/browser-toys/BonusQuestion";
import { KeeperResult } from "./KeeperResult";
import s from "./keeperToy.module.css";

/** Every text on screen; from the messages once the game is on its page. */
export interface KeeperCopy {
  title: string; hint: string; money: (amount: number) => string; seconds: string; times: (n: number) => string;
  /** What is shouted when a thing is saved, or gets in. */
  saved: Record<Exclude<ThingKind, "cat">, string>; goal: Record<Exclude<ThingKind, "cat">, string>; scratch: string; home: string;
  bonus: BonusCopy;
  over: string; earned: string; saves: string; row: string; goals: string; ranks: readonly string[]; silly: Partial<Record<ThingKind, string>>; clean: string;
  share: string; sum: string; sheet: ShareCopy; again: string; shareText: (amount: string, rank: string) => string;
}
interface Shout { id: number; text: string; won: string | null; tone: "good" | "bad" | "calm"; x: number; y: number }

const SOUND: Record<Outcome, Parameters<typeof playSfx>[0]> = { save: "kickoffSave", goal: "kickoffConceded", scratch: "wrongAnswer", home: "pass" };

/** `next`: the way on to our real games, under the result. `shots`: a fixed round, for a test. */
export function KeeperToy({ copy, next, shots: fixed, bonus }: { copy: KeeperCopy; next: ReactNode; shots?: Shot[]; bonus?: BonusSource }) {
  const calm = usePrefersReducedMotion();
  const canvas = useRef<HTMLCanvasElement>(null);
  const target = useRef({ x: 0.5, y: 0.66 });
  const keys = useRef(new Set<string>());
  /** The finger that holds the gloves; a second one on the screen changes nothing. */
  const finger = useRef<number | null>(null);
  const still = useRef(calm);
  useEffect(() => { still.current = calm; }, [calm]);
  /** Starts with the first touch: nobody is scored on while still looking. */
  const begun = useRef(false);
  const [started, setStarted] = useState(false);
  const [ready, setReady] = useState(false);
  const [round, setRound] = useState(0);
  const [left, setLeft] = useState(ROUND_MS / 1000);
  const [score, setScore] = useState<Score>(NOTHING);
  const [shouts, setShouts] = useState<Shout[]>([]);
  const [over, setOver] = useState<Score | null>(null);
  /** Fetched while the round runs; not there in time, or nothing won to double: no question, straight to the result. */
  const [ask, setAsk] = useState<BonusAsk | null>(null);
  const [asked, setAsked] = useState<BonusAsk | null>(null);
  const bonusRef = useRef(bonus);
  /** A question that gets here after the end must not replace the result. */
  const ended = useRef(false);
  useEffect(() => {
    if (!started) return;
    let live = true;
    bonusRef.current?.load().then((one) => { if (live && !ended.current) setAsk(one); }, () => undefined);
    return () => { live = false; };
  }, [started, round]);
  const copyRef = useRef(copy);
  useEffect(() => { copyRef.current = copy; });
  const fixedRef = useRef(fixed);
  const onEvent = useToyEvents();
  const tell = useRef(onEvent);
  useEffect(() => { tell.current = onEvent; });

  useEffect(() => {
    const node = canvas.current;
    if (!node || over) return;
    let frame = 0;
    let live = true;
    let scene: KeeperScene | null = null;
    const shots = fixedRef.current ?? dealShots();
    const settled = new Set<number>();
    const heard = new Set<number>();
    let now_ = NOTHING;
    let at = 0;
    let before = performance.now();
    let shown = ROUND_MS / 1000;
    const shout = (shot: Shot, outcome: Outcome, won: number) => {
      const c = copyRef.current;
      const text = outcome === "scratch" ? c.scratch : outcome === "home" ? c.home : (outcome === "save" ? c.saved : c.goal)[shot.kind as Exclude<ThingKind, "cat">];
      const one: Shout = { id: shot.id, text, won: won ? `${won > 0 ? "+" : "−"}${c.money(Math.abs(won))}` : null, tone: outcome === "save" ? "good" : outcome === "home" ? "calm" : "bad", x: shot.x, y: shot.y };
      setShouts((list) => [...list.slice(-1), one]);
      window.setTimeout(() => { if (live) setShouts((list) => list.filter(({ id }) => id !== one.id)); }, 820);
    };
    const run = (now: number) => {
      // A tab that was away goes on where it was; a slow phone still plays 45 seconds.
      const passed = now - before, step = document.hidden ? 0 : passed > 250 ? 16 : Math.max(0, passed);
      before = now;
      if (keys.current.size) {
        const go = step / 620, t = target.current;
        if (keys.current.has("ArrowLeft")) t.x -= go;
        if (keys.current.has("ArrowRight")) t.x += go;
        if (keys.current.has("ArrowUp")) t.y -= go;
        if (keys.current.has("ArrowDown")) t.y += go;
        t.x = Math.min(0.95, Math.max(0.05, t.x));
        t.y = Math.min(0.92, Math.max(0.25, t.y));
      }
      if (begun.current) at += step;
      scene!.follow(step, target.current);
      const air = shots.filter((shot) => shot.at - 260 <= at && !settled.has(shot.id));
      for (const shot of air) {
        if (at >= shot.at && !heard.has(shot.id)) { heard.add(shot.id); playSfx("kick"); }
        if (at < shot.at + shot.flight) continue;
        settled.add(shot.id);
        const caught = caughtAt(scene!.gloves, shot, scene!.aspect);
        const result = settle(now_, shot.kind, caught);
        const times = timesAt(result.score.streak);
        if (caught) scene!.save(shot, now);
        else if (shot.kind !== "cat") scene!.concede(shot, now);
        playSfx(result.outcome === "save" && shot.kind === "gold" ? "draftCoins" : SOUND[result.outcome]);
        if (result.outcome === "save" && times > timesAt(now_.streak)) playSfx("correctRanked");
        navigator.vibrate?.(caught ? 18 : shot.kind === "cat" ? 0 : [40, 30, 40]);
        now_ = result.score;
        setScore(now_);
        shout(shot, result.outcome, result.won);
      }
      // The shooters' last kicks stay known to the drawing, so a kick is played to its end.
      scene!.draw(now, step, at, shots.filter((shot) => shot.at - 260 <= at && (!settled.has(shot.id) || at - shot.at < 300)).map((shot) => (settled.has(shot.id) ? { ...shot, flight: 1 } : shot)), target.current);
      const seconds = Math.max(0, Math.ceil((ROUND_MS - at) / 1000));
      if (seconds !== shown) { shown = seconds; setLeft(seconds); if (seconds <= 5 && seconds > 0) playSfx("kickoffTick"); }
      if (at >= ROUND_MS + 500) { playSfx("whistle"); ended.current = true; setOver(now_); return; }
      frame = requestAnimationFrame(run);
    };
    const resize = () => scene?.resize();
    window.addEventListener("resize", resize);
    void loadArt().then((art) => {
      if (!live) return;
      scene = new KeeperScene(node, art, still.current);
      setReady(true);
      before = performance.now();
      frame = requestAnimationFrame(run);
    });
    return () => { live = false; cancelAnimationFrame(frame); window.removeEventListener("resize", resize); };
  }, [round, over]);

  // The round counts as played with its result, the doubled tea included.
  const bonusOpen = over !== null && over.money > 0 && ask !== null && asked !== ask && bonus !== undefined;
  const final = over && !bonusOpen ? over.money / 10 : null;
  useEffect(() => { if (final !== null) tell.current({ type: "over", score: final }); }, [final]);

  const begin = useCallback(() => { if (!begun.current) { begun.current = true; setStarted(true); tell.current({ type: "start" }); } }, []);
  const follow = (event: PointerEvent<HTMLDivElement>) => {
    if (finger.current !== null && finger.current !== event.pointerId) return;
    const box = event.currentTarget.getBoundingClientRect();
    // A thumb hides what is under it: the gloves are held a little above it.
    const lift = event.pointerType === "touch" ? 0.07 : 0;
    target.current = { x: Math.min(0.95, Math.max(0.05, (event.clientX - box.left) / box.width)), y: Math.min(0.92, Math.max(0.25, (event.clientY - box.top) / box.height - lift)) };
  };
  const nudge = (arrow: string) => { const t = target.current; target.current = { x: Math.min(0.95, Math.max(0.05, t.x + (arrow === "ArrowLeft" ? -0.05 : arrow === "ArrowRight" ? 0.05 : 0))), y: Math.min(0.92, Math.max(0.25, t.y + (arrow === "ArrowUp" ? -0.03 : arrow === "ArrowDown" ? 0.03 : 0))) }; };
  const key = (event: KeyboardEvent, down: boolean) => {
    if (!event.key.startsWith("Arrow")) return;
    event.preventDefault();
    if (down) {
      if (!ready) return;
      begin();
      // A tap between two slow frames moves them too.
      if (!event.repeat) nudge(event.key);
      keys.current.add(event.key);
    } else keys.current.delete(event.key);
  };
  const letGo = (event: PointerEvent) => { if (finger.current === event.pointerId) finger.current = null; };
  const again = () => { begun.current = false; ended.current = false; finger.current = null; keys.current.clear(); target.current = { x: 0.5, y: 0.66 }; setStarted(false); setScore(NOTHING); setShouts([]); setLeft(ROUND_MS / 1000); setOver(null); setAsk(null); setRound((n) => n + 1); };

  if (bonusOpen && over && ask && bonus) {
    return <BonusQuestion ask={ask} source={bonus} copy={copy.bonus} prize={copy.money(over.money * 2)} calm={calm} onAnswer={(right) => tell.current({ type: "over", score: (over.money * (right ? 2 : 1)) / 10 })} onDone={(right) => { setAsked(ask); if (right) setOver({ ...over, money: over.money * 2 }); }} />;
  }
  if (over) return <KeeperResult copy={copy} score={over} calm={calm} onAgain={again} next={next} />;
  const times = timesAt(score.streak);
  const toNext = score.streak >= 10 ? 1 : (score.streak % 5) / 5;
  return (
    <section className={s.game} data-keeper-toy={started ? "playing" : ready ? "ready" : "loading"}>
      <div
        className={s.field} role="application" aria-label={`${copy.title}. ${copy.hint}`} tabIndex={0}
        onPointerDown={(event) => { if (!ready || finger.current !== null) return; finger.current = event.pointerId; begin(); event.currentTarget.setPointerCapture(event.pointerId); follow(event); }}
        onPointerUp={letGo} onPointerCancel={letGo}
        onPointerMove={(event) => { if (event.pointerType === "mouse" && ready) begin(); follow(event); }}
        onKeyDown={(event) => key(event, true)} onKeyUp={(event) => key(event, false)} onBlur={() => keys.current.clear()}
      >
        <canvas ref={canvas} className={s.canvas} aria-hidden />
        <div className={s.top}>
          <div className={s.money}><strong>{copy.money(score.money)}</strong></div>
          <div className={s.clock} data-late={left <= 5 || undefined}><b>{left}</b><span className="sr-only">{copy.seconds}</span></div>
          <div className={s.row} data-times={times}><b>{copy.times(times)}</b><i><u style={{ width: `${toNext * 100}%` }} /></i></div>
        </div>
        <AnimatePresence>
          {shouts.map(({ id, text, won, tone, x, y }) => (
            <motion.div key={id} className={s.shout} data-tone={tone} style={{ left: `${Math.min(64, Math.max(36, x * 100))}%`, top: `${Math.max(24, y * 100 - 17)}%` }}
              initial={calm ? { opacity: 0 } : { opacity: 0, scale: 0.5, y: 24, rotate: -5 }} animate={{ opacity: 1, scale: 1, y: 0, rotate: -4 }} exit={{ opacity: 0, y: -34 }} transition={{ type: "spring", stiffness: 480, damping: 19 }}>
              <b>{text}</b>{won && <span>{won}</span>}
            </motion.div>
          ))}
        </AnimatePresence>
        {ready && !started && (
          <motion.div className={s.hint} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
            <h1>{copy.title}</h1>
            <p>{copy.hint}</p>
          </motion.div>
        )}
        <p className="sr-only" aria-live="polite">{shouts.at(-1)?.text}</p>
      </div>
    </section>
  );
}

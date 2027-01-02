"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { MonitorPlay } from "lucide-react";

import { BonusQuestion, type BonusCopy } from "@/features/browser-toys/BonusQuestion";
import type { BonusAsk, BonusSource } from "@/features/browser-toys/bonus";
import { useToyEvents } from "@/features/browser-toys/toyEvents";
import type { ShareCopy } from "@/features/browser-toys/useShareCard";
import { usePrefersReducedMotion } from "@/features/card-animations/CardFigure";
import { playSfx } from "@/lib/sounds/gameSounds";
import { RefereeResult } from "./RefereeResult";
import { CALLS, dealScenes, decideMs, forgive, markOf, mistakes, REPLAYS, rightCall, type Call, type Decision, type Scene, type SceneKind, type Team } from "./refereeRules";
import { loadArt, RefereeScene } from "./refereeScene";
import { playOf } from "./refereeStage";
import s from "./refereeToy.module.css";

export interface RefereeCopy {
  title: string; ask: Record<SceneKind, string>; calls: Record<Call, string>; replay: string; failed: string; retry: string; replays: (n: number) => string; /** To the next scene; after the last one. */ go: string; end: string;
  right: readonly string[]; wrong: readonly string[]; late: string; why: (scene: Scene) => string;
  mark: (tenths: number) => string; marks: string; left: string; bonus: BonusCopy;
  earned: string; outOf: string; good: string; bad: string; video: string; ranks: readonly string[]; fans: Record<Team, string>; even: string; clean: string;
  share: string; sum: string; again: string; sheet: ShareCopy; shareText: (mark: string, rank: string) => string;
}

/** The video shows this much before and after the decisive moment, slowed down. */
const REPLAY = { before: 420, speed: 0.3 };
const CLOSE_MS = 260;
const ARM_MS = 900;
/** Long enough to read why; a tap goes on sooner. */
const VERDICT_MS = { right: 2300, wrong: 3600 };
type Phase = "watch" | "replay" | "verdict";

/** What the running loop works with; the screen hears of it only when something it shows has changed. */
interface Run { phase: Phase; t: number; since: number; close: number; left: number; replayed: boolean; heard: boolean; call: Call | null }
const fresh = (index: number): Run => ({ phase: "watch", t: -250, since: 0, close: 0, left: decideMs(index), replayed: false, heard: false, call: null });

/** `next`: the way on to our real games, under the result. `scenes`: a fixed match, for a test. */
export function RefereeToy({ copy, next, scenes: fixed, bonus }: { copy: RefereeCopy; next: ReactNode; scenes?: Scene[]; bonus?: BonusSource }) {
  const calm = usePrefersReducedMotion();
  const canvas = useRef<HTMLCanvasElement>(null);
  const [scenes, setScenes] = useState(() => fixed ?? dealScenes());
  const [index, setIndex] = useState(0);
  const [ready, setReady] = useState(false);
  const [phase, setPhase] = useState<Phase>("watch");
  /** From the decisive moment on: a good referee need not wait for the end of the scene. */
  const [open, setOpen] = useState(false);
  const [seconds, setSeconds] = useState<number | null>(null);
  const [replays, setReplays] = useState(REPLAYS);
  const [decisions, setDecisions] = useState<Decision[]>([]);
  const [over, setOver] = useState(false);
  /** Fetched while the match runs; not there in time, or no mistake to wipe out: no question. */
  const [ask, setAsk] = useState<BonusAsk | null>(null);
  const [asked, setAsked] = useState(false);
  const [match, setMatch] = useState(0);
  const begun = useRef(false);
  const run = useRef<Run>(fresh(0));
  const art = useRef<RefereeScene | null>(null);
  const still = useRef(calm);
  useEffect(() => { still.current = calm; }, [calm]);
  const tell = useToyEvents();
  const scene = scenes[index]!;
  const bonusRef = useRef(bonus);
  const ended = useRef(false);
  const [failed, setFailed] = useState(false);
  const sound = useRef(0);
  useEffect(() => () => window.clearTimeout(sound.current), []);

  const decide = useCallback((call: Call | null) => {
    const now = run.current;
    if (now.phase === "verdict") return;
    if (!begun.current) { begun.current = true; tell({ type: "start" }); }
    const right = call === rightCall(scene);
    Object.assign(now, { phase: "verdict", since: 0, call });
    setPhase("verdict");
    setDecisions((list) => [...list, { scene, call, replay: now.replayed }]);
    playSfx("whistle");
    sound.current = window.setTimeout(() => playSfx(right ? "correctRanked" : "wrongAnswer"), 320);
    navigator.vibrate?.(right ? 18 : [40, 30, 40]);
  }, [scene, tell]);
  const video = useCallback(() => {
    const now = run.current;
    if (now.phase !== "watch" || now.replayed || replays === 0) return;
    if (!begun.current) { begun.current = true; tell({ type: "start" }); }
    Object.assign(now, { phase: "replay", t: playOf(scene).key - REPLAY.before, since: 0, replayed: true, heard: true });
    setPhase("replay");
    setReplays((n) => n - 1);
    playSfx("kickoffLock");
  }, [replays, scene, tell]);
  const goOn = useCallback(() => {
    if (run.current.phase !== "verdict" || run.current.since < 350) return;
    if (index === scenes.length - 1) { playSfx("whistle"); ended.current = true; setOver(true); return; }
    run.current = fresh(index + 1);
    setPhase("watch"); setOpen(false); setSeconds(null);
    setIndex(index + 1);
  }, [index, scenes.length]);

  const decideRef = useRef(decide), goOnRef = useRef(goOn);
  useEffect(() => { decideRef.current = decide; goOnRef.current = goOn; });
  useEffect(() => {
    const node = canvas.current;
    if (!node || over) return;
    let live = true;
    const box = node.getBoundingClientRect(), wide = box.width > box.height;
    void loadArt(wide, () => live).then((files) => { if (live) { art.current = new RefereeScene(node, files, wide); setReady(true); } }, () => { if (live) setFailed(true); });
    const resize = new ResizeObserver(() => art.current?.resize());
    resize.observe(node);
    return () => { live = false; resize.disconnect(); art.current = null; };
  }, [over, match]);

  useEffect(() => {
    if (!ready || over) return;
    const { key, length } = playOf(scene);
    let frame = 0, before = performance.now(), shown: number | null = null, opened = false;
    const tick = (time: number) => {
      // A tab that was away goes on where it was.
      const passed = time - before, step = document.hidden ? 0 : passed > 250 ? 16 : Math.max(0, passed), now = run.current;
      before = time;
      now.since += step;
      // The decisive moment is always drawn, however slow the phone.
      if (now.phase === "watch") now.t = Math.min(now.t < key ? key : length, now.t + step);
      else now.t = now.phase === "replay" ? Math.min(key, now.t + step * REPLAY.speed) : key;
      if (!now.heard && now.t >= key) { now.heard = true; playSfx(scene.kind === "guest" ? "pass" : scene.kind === "party" ? "draftCoins" : "kick"); }
      if (!opened && now.t >= key + (now.phase === "watch" ? 120 : 0)) { opened = true; setOpen(true); }
      const near = now.phase === "watch" ? 0 : 1;
      now.close = still.current ? near : near > now.close ? Math.min(1, now.close + step / CLOSE_MS) : Math.max(near, now.close - step / CLOSE_MS);
      const waits = (now.phase === "watch" && now.t >= length) || (now.phase === "replay" && now.t >= key);
      // No clock before the first touch: nobody is late while still finding out what this is.
      if (waits && (index > 0 || begun.current)) {
        now.left -= step;
        const whole = Math.max(0, Math.ceil(now.left / 1000));
        if (whole !== shown) { if (shown !== null && whole > 0 && whole <= 3) playSfx("kickoffTick"); shown = whole; setSeconds(whole); }
        if (now.left <= 0) decideRef.current(null);
      }
      if (now.phase === "verdict" && now.since >= (now.call === rightCall(scene) ? VERDICT_MS.right : VERDICT_MS.wrong)) goOnRef.current();
      const up = now.phase === "verdict" && now.call !== null && now.since < ARM_MS ? (still.current ? 1 : Math.min(1, now.since / 150, (ARM_MS - now.since) / 200)) : 0;
      const k = now.close;
      art.current?.draw(scene, { t: Math.max(0, now.t), close: k * k * (3 - 2 * k), lines: now.phase === "verdict" || (now.phase === "replay" && now.t >= key), arm: up > 0 ? { call: now.call!, up } : null });
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [ready, over, scene, index]);

  const played = decisions.length > 0;
  useEffect(() => {
    if (!played) return;
    let live = true;
    bonusRef.current?.load().then((one) => { if (live && !ended.current) setAsk(one); }, () => undefined);
    return () => { live = false; };
  }, [played, match]);

  const calls = CALLS[scene.kind];
  useEffect(() => {
    if (over) return;
    const key = (event: KeyboardEvent) => {
      if (event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;
      const call = calls[Number(event.key) - 1];
      if (call && open && phase !== "verdict") decide(call);
      else if (event.key.toLowerCase() === "v" && open) video();
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [calls, decide, open, over, phase, video]);

  const bonusOpen = over && !asked && ask !== null && bonus !== undefined && mistakes(decisions) > 0;
  const mark = useMemo(() => markOf(decisions), [decisions]);
  const final = over && !bonusOpen ? mark : null;
  useEffect(() => { if (final !== null) tell({ type: "over", score: final / 10 }); }, [final, tell]);
  const again = () => {
    begun.current = false; ended.current = false; run.current = fresh(0);
    setScenes(fixed ?? dealScenes()); setIndex(0); setPhase("watch"); setOpen(false); setSeconds(null); setReplays(REPLAYS); setDecisions([]); setAsk(null); setAsked(false); setReady(false); setOver(false); setMatch((n) => n + 1);
  };

  if (bonusOpen && ask && bonus) return <BonusQuestion ask={ask} source={bonus} copy={copy.bonus} prize="" calm={calm} onAnswer={(right) => tell({ type: "over", score: markOf(right ? forgive(decisions) : decisions) / 10 })} onDone={(right) => { if (right) setDecisions(forgive); setAsked(true); }} />;
  if (over) return <RefereeResult copy={copy} decisions={decisions} mark={mark} videos={REPLAYS - replays} calm={calm} onAgain={again} next={next} />;

  const last = phase === "verdict" ? decisions.at(-1) : undefined, answer = rightCall(scene), right = last?.call === answer;
  const said = last ? (last.call === null ? copy.late : (right ? copy.right : copy.wrong)[index % copy.right.length]!) : "";
  if (failed) return <section className={s.failed} role="alert"><p>{copy.failed}</p><button type="button" onClick={() => { setFailed(false); setMatch((n) => n + 1); }}>{copy.retry}</button></section>;
  return (
    <section className={s.game} data-referee-toy={ready ? phase : "loading"} data-open={open || undefined}>
      <div className={s.field} onPointerDown={goOn}>
        <canvas ref={canvas} className={s.canvas} aria-hidden />
        {phase === "replay" && <div className={s.video} aria-hidden><b>VAR</b></div>}
        <div className={s.top}>
          <ol aria-hidden>{scenes.map((one, i) => <li key={one.id} data-state={decisions[i] ? (decisions[i].call === rightCall(one) ? "right" : "wrong") : i === index ? "now" : undefined} />)}</ol>
          <span className={s.mark}>{copy.marks} <b>{copy.mark(mark)}</b></span>
        </div>
        {phase !== "verdict" && <h1 key={index} className={s.ask}>{copy.ask[scene.kind]}</h1>}
        {seconds !== null && phase !== "verdict" && <div className={s.clock} data-late={seconds <= 3 || undefined}><b>{seconds}</b><span className="sr-only">{copy.left}</span></div>}
        <AnimatePresence>
          {last && (
            <motion.div key={index} className={s.verdict} data-right={right || undefined} aria-hidden initial={calm ? { opacity: 0 } : { opacity: 0, scale: 0.6, rotate: -5 }} animate={{ opacity: 1, scale: 1, rotate: 0 }} exit={{ opacity: 0 }} transition={{ type: "spring", stiffness: 420, damping: 21 }}>
              <b>{said}</b>
              <span>{copy.why(scene)}</span>
            </motion.div>
          )}
        </AnimatePresence>
        <p className="sr-only" role="status">{last ? `${said} ${copy.why(scene)}` : ""}</p>
      </div>
      <div className={s.desk}>
        <div className={s.calls} data-count={calls.length}>
          {calls.map((call) => (
            <button key={call} type="button" disabled={!open || phase === "verdict"} onClick={() => decide(call)} data-state={last ? (call === answer ? "right" : call === last.call ? "wrong" : "rest") : undefined}>{copy.calls[call]}</button>
          ))}
        </div>
        {phase === "verdict"
          ? <button type="button" className={s.go} onClick={goOn}>{index === scenes.length - 1 ? copy.end : copy.go}</button>
          : <button type="button" className={s.replay} disabled={!open || phase !== "watch" || replays === 0} onClick={video}><MonitorPlay aria-hidden /><b>{copy.replay}</b><small>{copy.replays(replays)}</small></button>}
      </div>
    </section>
  );
}

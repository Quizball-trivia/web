"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { BonusQuestion, type BonusCopy } from "@/features/browser-toys/BonusQuestion";
import type { BonusAsk, BonusSource } from "@/features/browser-toys/bonus";
import { useToyEvents } from "@/features/browser-toys/toyEvents";
import type { ShareCopy } from "@/features/browser-toys/useShareCard";
import { usePrefersReducedMotion } from "@/features/card-animations/CardFigure";
import { playSfx } from "@/lib/sounds/gameSounds";
import { CLUBS, clubOf, dealCup, facesOf, firstPair } from "./clubs";
import { LEVELS, newBot, paceOn, think, type Bot } from "./headBot";
import { HeadKeys, MOVES, pressOf, type Move } from "./headKeys";
import { HeadPads, KEYS } from "./HeadPads";
import { HeadResult } from "./HeadResult";
import { newMatch, SIDES, STEP_MS, stepMatch, STILL, winnerOf, WIDTH, type ItemKind, type Match, type MatchEvent, type Side } from "./headRules";
import { HeadScene, type Mood } from "./headScene";
import s from "./headToy.module.css";

export interface HeadCopy {
  title: string; alone: string; aloneNote: string; together: string; togetherNote: string; yours: string; first: string; second: string; rival: string; before: string; after: string; begin: string; controls: Record<Move, string>;
  rounds: readonly string[]; go: string; goal: string; golden: string; wind: string; time: string; items: Record<ItemKind, string>; slipped: string;
  won: (score: string) => string; nextRound: (round: string, rival: string) => string; goOn: string; bonus: BonusCopy;
  final: string; cup: string; out: (round: string) => string; winner: (club: string) => string; cupLine: string; outLine: string; closeLine: string; goldenLine: string; bigLine: string;
  wins: string; scored: string; conceded: string; headers: string; kicks: string; fastest: string; seconds: (n: number) => string;
  share: string; again: string; rematch: string; change: string; sheet: ShareCopy; shareCup: (club: string, /** Null: the cup is won. */ round: string | null) => string; shareMatch: (line: string) => string;
}
/** A cup match is short; two people on one screen get a minute. */
const LENGTH_MS = { 1: 40_000, 2: 60_000 } as const;
type Screen = "pick" | "match" | "between" | "chance" | "over";
interface Shout { id: number; text: string; big: boolean; side: Side | null }
/** What the cup has brought so far. */
export interface Tally { wins: number; scored: number; conceded: number }
const NONE: Tally = { wins: 0, scored: 0, conceded: 0 };
const CALM: Record<Side, Mood> = { left: "ready", right: "ready" };

const KEY = "qb.headToy";
function remembered(): { clubs: [string, string]; people: 1 | 2 } {
  const fresh = { clubs: firstPair(), people: 1 as const };
  try {
    const kept = JSON.parse(window.localStorage.getItem(KEY) ?? "null") as { clubs?: string[]; people?: number } | null;
    const [a, b] = kept?.clubs ?? [];
    if (!a || !b || a === b || ![a, b].every((id) => CLUBS.some((one) => one.id === id))) return fresh;
    return { clubs: [a, b], people: kept?.people === 2 ? 2 : 1 };
  } catch { return fresh; }
}
/** As long as the view allows: a high view gets a shorter pitch with bigger heads. Two people's buttons stand beside it. */
function pitchFor(people: 1 | 2): number {
  const { innerWidth: w, innerHeight: h } = window;
  if (h > w) return WIDTH.tall;
  const beside = people === 2 ? 2 * Math.min(270, Math.max(132, w * 0.15)) : 0;
  return Math.min(WIDTH.wide, Math.max(WIDTH.tall, ((w - beside) / (h - 48)) * 9.25));
}
const keep = (clubs: [string, string], people: 1 | 2) => { try { window.localStorage.setItem(KEY, JSON.stringify({ clubs, people })); } catch { /* Private window: asked again next time. */ } };

/** `next`: the way on to our real games, under the result. `seed`: a fixed match, for a test. */
export function HeadToy({ copy, next, bonus, seed }: { copy: HeadCopy; next: ReactNode; bonus?: BonusSource; seed?: number }) {
  const calm = usePrefersReducedMotion();
  const canvas = useRef<HTMLCanvasElement>(null);
  const board = useRef<HTMLDivElement>(null);
  const [{ clubs, people }, setPick] = useState(remembered);
  const [cup, setCup] = useState(() => dealCup(clubs[0], LEVELS.length));
  const [round, setRound] = useState(0);
  const [screen, setScreen] = useState<Screen>("pick");
  const [tally, setTally] = useState<Tally>(NONE);
  const [done, setDone] = useState<Match | null>(null);
  const [score, setScore] = useState<Record<Side, number>>({ left: 0, right: 0 });
  const [clock, setClock] = useState({ seconds: 0, golden: false });
  const [shouts, setShouts] = useState<Shout[]>([]);
  /** One second chance in a cup, for a right answer. */
  const [ask, setAsk] = useState<BonusAsk | null>(null);
  const [used, setUsed] = useState(false);
  const [keys] = useState(() => new HeadKeys());
  const tell = useToyEvents();

  const rivalId = people === 1 ? cup[round]! : clubs[1];
  const teams = useMemo(() => {
    const faces = facesOf(clubs[0], rivalId);
    return { left: { club: clubOf(clubs[0]), face: faces.left }, right: { club: clubOf(rivalId), face: faces.right } };
  }, [clubs, rivalId]);

  const match = useRef<Match>(newMatch({ lengthMs: 1, seed: 1, width: pitchFor(1) }));
  const bot = useRef<Bot | null>(null);
  const moods = useRef<Record<Side, Mood>>(CALM);
  const scene = useRef<HeadScene | null>(null);
  const live = useRef({ screen, teams, people, round });
  useEffect(() => { live.current = { screen, teams, people, round }; scene.current?.ready(teams); }, [screen, teams, people, round]);
  const copyRef = useRef(copy);
  useEffect(() => { copyRef.current = copy; });
  const timers = useRef(new Set<number>());
  useEffect(() => { const all = timers.current; return () => { for (const one of all) window.clearTimeout(one); }; }, []);

  const shout = useCallback((text: string, big: boolean, side: Side | null, ms: number) => {
    const id = Math.random();
    setShouts((list) => [...list.filter((one) => one.big !== big), { id, text, big, side }]);
    const timer = window.setTimeout(() => { timers.current.delete(timer); setShouts((list) => list.filter((one) => one.id !== id)); }, ms);
    timers.current.add(timer);
  }, []);

  const playRound = useCallback((number: number, alone: boolean) => {
    const level = LEVELS[number]!, width = pitchFor(alone ? 1 : 2);
    match.current = newMatch({ lengthMs: LENGTH_MS[alone ? 1 : 2], width, pace: { right: alone ? paceOn(level, width) : 1 }, ...(seed === undefined ? {} : { seed }) });
    bot.current = alone ? newBot("right", level) : null;
    moods.current = CALM;
    keys.clear();
    setRound(number); setScore({ left: 0, right: 0 }); setClock({ seconds: LENGTH_MS[alone ? 1 : 2] / 1000, golden: false }); setShouts([]); setDone(null); setScreen("match");
    shout(alone ? copyRef.current.rounds[number]! : copyRef.current.title, true, null, 1300);
  }, [keys, seed, shout]);
  const begin = () => {
    keep(clubs, people);
    setTally(NONE); setUsed(false); setAsk(null);
    tell({ type: "start", kind: people === 1 ? "bot_match" : "full_game" });
    playRound(0, people === 1);
  };

  const finish = useCallback((ended: Match) => {
    const { people: now, round: at } = live.current, won = winnerOf(ended) === "left";
    setDone({ ...ended, score: { ...ended.score } });
    if (now === 2) { setScreen("over"); return; }
    setTally((was) => ({ wins: was.wins + (won ? 1 : 0), scored: was.scored + ended.score.left, conceded: was.conceded + ended.score.right }));
    setScreen(won ? (at === LEVELS.length - 1 ? "over" : "between") : "chance");
  }, []);

  const hear = useCallback((events: MatchEvent[], now: number) => {
    const c = copyRef.current, { teams: on, people: count } = live.current, game = match.current, art = scene.current;
    for (const event of events) {
      if (event.type === "start") { playSfx("whistle"); if (game.goals.length === 0) shout(c.go, true, null, 700); moods.current = CALM; }
      else if (event.type === "kick") { playSfx("kick"); art?.burst(game.ball.x, game.ball.y, "#ffffff", now); }
      else if (event.type === "header") { playSfx("pass", { rate: Math.min(1.3, 0.85 + event.speed / 30) }); if (event.speed > 7) art?.burst(game.ball.x, game.ball.y, on[event.side].club.b, now); }
      else if (event.type === "post") playSfx("kickoffMiss");
      else if (event.type === "item") { playSfx("draftCoins"); shout(c.items[event.kind], false, event.side, 1500); }
      else if (event.type === "slipper") { playSfx("kickoffTackle"); shout(c.slipped, false, event.side, 1100); if (count === 2 || event.side === "left") navigator.vibrate?.(60); }
      else if (event.type === "golden") { playSfx("draftHurry"); shout(c.golden, true, null, 1700); }
      else if (event.type === "wind") { playSfx("openingRush"); shout(c.wind, true, null, 1200); }
      else if (event.type === "goal") {
        playSfx(count === 1 && event.side === "right" ? "kickoffConceded" : "kickoffGoal");
        moods.current = { left: event.side === "left" ? "joy" : "hit", right: event.side === "right" ? "joy" : "hit" };
        setScore({ ...game.score });
        shout(c.goal, true, event.side, 1500);
        art?.goal(event.side, on, now);
        navigator.vibrate?.([40, 30, 60]);
      } else if (event.type === "over") { playSfx("whistle"); finish(game); }
    }
  }, [finish, shout]);

  const onPitch = screen === "pick" || screen === "match" || screen === "between";
  useEffect(() => {
    const node = canvas.current;
    if (!node || !onPitch) return;
    const art = new HeadScene(node, calm, () => { const top = board.current?.getBoundingClientRect().bottom ?? 0; return Math.max(0, top === 0 ? 0 : top - node.getBoundingClientRect().top + 4); });
    scene.current = art;
    art.ready(live.current.teams);
    const sizes = new ResizeObserver(() => art.resize());
    sizes.observe(node);
    let frame = 0, before = performance.now(), rest = 0, shown = "";
    const run = (now: number) => {
      // A tab that was away goes on where it was; a slow board draws less often, but plays as fast.
      const passed = now - before, step = document.hidden || passed > 1000 ? 0 : Math.max(0, passed);
      before = now;
      const game = match.current;
      if (live.current.screen === "match") {
        rest += step;
        while (rest >= STEP_MS && game.phase !== "over") {
          // The moment this step plays, on the clock of the presses.
          keys.until(now - rest + STEP_MS);
          rest -= STEP_MS;
          const input = { left: keys.read("left"), right: bot.current ? think(bot.current, game, STEP_MS) : live.current.people === 2 ? keys.read("right") : STILL };
          const heard = game.phase === "play", events = stepMatch(game, input);
          if (heard) keys.seen();
          if (events.length > 0) hear(events, now);
        }
        const seconds = Math.max(0, Math.ceil(game.clock / 1000)), mark = `${seconds}${game.golden}`;
        if (mark !== shown) { shown = mark; setClock({ seconds, golden: game.golden }); if (!game.golden && seconds <= 5 && seconds > 0 && game.phase === "play") playSfx("kickoffTick"); }
      }
      art.draw(now, step, game, live.current.teams, moods.current);
      frame = requestAnimationFrame(run);
    };
    frame = requestAnimationFrame(run);
    return () => { cancelAnimationFrame(frame); sizes.disconnect(); scene.current = null; };
  }, [calm, hear, keys, onPitch]);

  // With the scoreboard there, the view has less room.
  useEffect(() => { scene.current?.resize(); }, [screen, people]);

  // The keyboard belongs to the match while one is on.
  useEffect(() => {
    if (screen !== "match") return;
    const key = (event: KeyboardEvent) => {
      const press = pressOf(event.code, people);
      if (!press) return;
      // Let go of is let go of, whatever else is held.
      if (event.type === "keyup") { keys.hold(`k${event.code}`, null, event.timeStamp); return; }
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      // The cross above the game, reached with Tab, keeps its Enter and Space.
      if (["Enter", "NumpadEnter", "Space"].includes(event.code) && document.activeElement?.closest("button, a")) return;
      event.preventDefault();
      keys.hold(`k${event.code}`, press, event.timeStamp);
    };
    const away = () => keys.clear();
    window.addEventListener("keydown", key);
    window.addEventListener("keyup", key);
    window.addEventListener("blur", away);
    return () => { window.removeEventListener("keydown", key); window.removeEventListener("keyup", key); window.removeEventListener("blur", away); keys.clear(); };
  }, [keys, people, screen]);

  const alone = people === 1, playing = screen === "match";
  useEffect(() => {
    if (!alone || !playing || used || ask) return;
    let here = true;
    bonus?.load().then((one) => { if (here) setAsk(one); }, () => undefined);
    return () => { here = false; };
  }, [alone, playing, used, ask, bonus]);

  // Knocked out: one question for another try. No question there, or none left: the result.
  const chance = screen === "chance" && !used && ask !== null && bonus !== undefined;
  const ended = screen === "over" || (screen === "chance" && !chance);
  const points = done ? (alone ? tally.wins : done.score.left + done.score.right) : 0;
  // (Heard only once: the page keeps the first end of a round.)
  useEffect(() => { if (ended) tell({ type: "over", score: points }); }, [ended, points, tell]);

  if (chance && ask && bonus && done) {
    return <BonusQuestion ask={ask} source={bonus} copy={copy.bonus} prize="" calm={calm} onAnswer={(right) => { if (!right) tell({ type: "over", score: points }); }} onDone={(right) => {
      setUsed(true);
      if (!right) return;
      // The lost match does not count, it is played again.
      setTally((was) => ({ ...was, scored: was.scored - done.score.left, conceded: was.conceded - done.score.right }));
      playRound(round, true);
    }} />;
  }
  if (ended && done) {
    return <HeadResult copy={copy} match={done} teams={teams} people={people} round={round} tally={tally} calm={calm} next={next}
      onAgain={() => { if (alone) setCup(dealCup(clubs[0], LEVELS.length)); begin(); }}
      onChange={() => { setCup(dealCup(clubs[0], LEVELS.length)); setRound(0); match.current = newMatch({ lengthMs: 1, seed: 1, width: pitchFor(1) }); moods.current = CALM; setScreen("pick"); }} />;
  }

  const last = shouts.at(-1), news = last?.side && last.big ? `${last.text} ${teams.left.club.name} ${score.left}, ${teams.right.club.name} ${score.right}` : last?.text;
  const choose = (side: 0 | 1, id: string) => {
    const pair: [string, string] = side === 0 ? [id, clubs[1]] : [clubs[0], id];
    // The same club on both sides: they swap.
    if (pair[0] === pair[1]) pair[side === 0 ? 1 : 0] = clubs[side];
    setPick({ clubs: pair, people });
    if (pair[0] !== clubs[0]) setCup(dealCup(pair[0], LEVELS.length));
  };
  const turn = (side: 0 | 1, way: 1 | -1) => {
    const at = CLUBS.findIndex(({ id }) => id === clubs[side]);
    let to = (at + way + CLUBS.length) % CLUBS.length;
    if (!alone && CLUBS[to]!.id === clubs[side === 0 ? 1 : 0]) to = (to + way + CLUBS.length) % CLUBS.length;
    choose(side, CLUBS[to]!.id);
  };
  const picker = (side: 0 | 1, label: string) => {
    const club = clubOf(clubs[side]);
    return (
      <div className={s.club} data-side={side} style={{ "--a": club.a, "--b": club.b } as React.CSSProperties}>
        <label htmlFor={`head-club-${side}`}>{label}</label>
        <div>
          <button type="button" aria-label={`${label}: ${copy.before}`} onClick={() => turn(side, -1)}><ChevronLeft aria-hidden /></button>
          <select id={`head-club-${side}`} value={club.id} onChange={(event) => choose(side, event.target.value)}>{CLUBS.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}</select>
          <button type="button" aria-label={`${label}: ${copy.after}`} onClick={() => turn(side, 1)}><ChevronRight aria-hidden /></button>
        </div>
      </div>
    );
  };
  return (
    <section className={s.game} data-head-toy={screen} data-people={people}>
      <div className={s.field}>
        <canvas ref={canvas} className={s.canvas} aria-hidden />
        <AnimatePresence>
          {shouts.map(({ id, text, big, side }) => (
            <motion.p key={id} className={big ? s.shout : s.news} data-side={side ?? undefined} initial={calm ? { opacity: 0 } : { opacity: 0, scale: 0.5, rotate: -6 }} animate={{ opacity: 1, scale: 1, rotate: big ? -3 : 0 }} exit={{ opacity: 0 }} transition={{ type: "spring", stiffness: 460, damping: 19 }}>{text}</motion.p>
          ))}
        </AnimatePresence>
        <p className="sr-only" role="status">{news}</p>
        {screen === "match" && <p className="sr-only">{SIDES.slice(0, people).map((side) => `${people === 1 ? copy.yours : side === "left" ? copy.first : copy.second}: ${MOVES.map((move) => `${copy.controls[move]} ${KEYS[people === 1 ? "alone" : side === "left" ? "first" : "second"][move]}`).join(", ")}`).join(". ")}</p>}
      </div>
      {screen !== "pick" && (
        <div ref={board} className={s.board}>
          {SIDES.map((side) => <div key={side} className={s.team} data-side={side} style={{ "--a": teams[side].club.a, "--b": teams[side].club.b } as React.CSSProperties}><i aria-hidden /><span className="sr-only">{teams[side].club.name}</span><b aria-hidden>{teams[side].club.name}</b><abbr aria-hidden>{teams[side].club.short}</abbr><strong>{score[side]}</strong></div>)}
          <div className={s.clock} data-late={(!clock.golden && clock.seconds <= 5) || undefined} data-golden={clock.golden || undefined}><b>{clock.golden ? "★" : clock.seconds}</b><span className="sr-only">{copy.time}</span></div>
        </div>
      )}
      {screen === "pick" && (
        <div className={s.desk}>
          <h1 className="sr-only">{copy.title}</h1>
          {picker(0, alone ? copy.yours : copy.first)}
          {alone ? <div className={s.club} data-side={1} style={{ "--a": teams.right.club.a, "--b": teams.right.club.b } as React.CSSProperties}><span>{copy.rival}</span><p>{teams.right.club.name}</p></div> : picker(1, copy.second)}
          <div className={s.people} role="group">
            {([1, 2] as const).map((n) => <button key={n} type="button" aria-pressed={people === n} onClick={() => setPick({ clubs, people: n })}><b>{n === 1 ? copy.alone : copy.together}</b><small>{n === 1 ? copy.aloneNote : copy.togetherNote}</small></button>)}
          </div>
          <button type="button" className={s.begin} onClick={begin}>{copy.begin}</button>
        </div>
      )}
      {screen === "between" && done && (
        <div className={s.between}>
          <p><b>{copy.won(`${done.score.left}–${done.score.right}`)}</b><span>{copy.nextRound(copy.rounds[round + 1]!, clubOf(cup[round + 1]!).name)}</span></p>
          <button type="button" autoFocus className={s.begin} onClick={() => playRound(round + 1, true)}>{copy.goOn}</button>
        </div>
      )}
      {playing && <HeadPads side="left" people={people} club={teams.left.club} names={copy.controls} keys={keys} />}
      {playing && !alone && <HeadPads side="right" people={people} club={teams.right.club} names={copy.controls} keys={keys} />}
    </section>
  );
}

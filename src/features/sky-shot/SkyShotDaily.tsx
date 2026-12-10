"use client";
import "@/styles/application-utilities.css";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { AnimatePresence, motion } from "motion/react";
import { Flame } from "lucide-react";
import { asWordLocale, wordDailyCopy, wordSharedCopy } from "@/features/wordgames/copy";
import { isLiveDay, puzzleNumber } from "@/features/wordgames/daily/wordDaily.logic";
import { useServerNow, useWordDaily } from "@/features/wordgames/daily/useWordDaily";
import { DailyEnd, WordDailyLeaderboard, WordDailyScreen } from "@/features/wordgames/daily/WordDailyShell";
import { AnswerBox, Chips, GreenButton, TimeBar, TopBar, poppins } from "@/features/wordgames/ui";
import { usePlayerAvatar } from "@/hooks/usePlayerAvatar";
import type { EngineEventDetail } from "@/lib/analytics/public-games.analytics";
import { cn } from "@/lib/utils";
import { skyShotCopy } from "./skyShot.copy";
import { loadSkyShotStreak, skyShotApi, skyShotGame, type SkyShotKickResult, type SkyShotPrompt, type SkyShotResult, type SkyShotState, type SkyShotStreak } from "./skyShot.game";
import { ballSkinFor, betterThan, formatAltitude, MISS_EMOJI, nextBallSkin, shareRow, SKY_SHOT_CALENDAR, TIER_FLIGHTS, verdictOf } from "./skyShot.logic";
import type { SkyShotKick } from "./SkyShotScene";

// WebGL and the footballer model stay out of the page's first load (and off the server).
const SkyShotScene = dynamic(() => import("./SkyShotScene").then((m) => m.SkyShotScene), { ssr: false });

const loadBoard = (day: string, locale: string) => skyShotApi.leaderboard(day, locale);
/** The result card waits for the ball to reach its height; a scene that never reports it (no WebGL) must not hide the card. */
const APEX_FALLBACK_MS = 6_000;
const TIER_TONES = ["bg-white/15", "bg-brand-blue", "bg-brand-green", "bg-brand-yellow text-black", "bg-brand-yellow text-black"] as const;

const seedOf = (text: string) => [...text].reduce((sum, ch) => (sum * 31 + ch.charCodeAt(0)) >>> 0, 7);

export function SkyShotDaily({ locale, onExit, onEvent, initialDay, onDay }: {
  locale: string; onExit?: () => void; onEvent?: (event: "start" | "complete" | "replay", detail?: EngineEventDetail) => void; initialDay?: string | null; onDay?: (day: string, newest: boolean) => void;
}) {
  const game = skyShotGame(locale);
  const c = wordSharedCopy(locale);
  const d = wordDailyCopy(locale);
  const g = skyShotCopy(locale);
  const lang = asWordLocale(locale);
  const { avatarCustomization } = usePlayerAvatar();
  const [flash, setFlash] = useState<string | null>(null);
  const daily = useWordDaily<SkyShotState, SkyShotResult>({
    api: skyShotApi, calendar: SKY_SHOT_CALENDAR, locale, initialDay, onDay, onEvent,
    onResult: (result) => setFlash(result === "late" ? g.late : null),
  });
  const { state, day, run } = daily;
  const member = daily.owner !== "guest";
  const now = useServerNow(Boolean(state?.open), daily.clock);

  // The scene's code and the footballer model start loading on the intro, so the first prompt's clock is not spent on them.
  useEffect(() => { void import("./SkyShotScene"); }, []);

  // The streak (members only): read on arrival and again once today's run is finished.
  const [streak, setStreak] = useState<SkyShotStreak | null>(null);
  const finished = Boolean(state?.done);
  useEffect(() => {
    if (!daily.authReady || !member) return;
    let cancelled = false;
    void loadSkyShotStreak(locale).then((loaded) => { if (!cancelled) setStreak(loaded); });
    return () => { cancelled = true; };
  }, [daily.authReady, member, daily.owner, finished, locale]);
  const shownStreak = member ? streak : null;
  const skin = ballSkinFor(shownStreak?.current ?? 0);
  const next = nextBallSkin(shownStreak?.current ?? 0);

  // How many ranked players the day has, for "better than X%".
  const [players, setPlayers] = useState<{ day: string; count: number } | null>(null);
  const rankedDone = Boolean(state?.done && state.ranked && state.rank !== undefined);
  useEffect(() => {
    if (!rankedDone || !day) return;
    let cancelled = false;
    void skyShotApi.leaderboard(day, locale).then((board) => { if (!cancelled) setPlayers({ day, count: board.players }); }, () => undefined);
    return () => { cancelled = true; };
  }, [rankedDone, day, locale, daily.boardRefresh]);

  const promptText = (prompt: SkyShotPrompt | null) => (prompt ? g.prompt(prompt.family, prompt.label[lang] ?? prompt.label.en) : "");
  const fresh = (s: SkyShotState) => !s.done && !s.open && s.settled === null;
  const start = async () => {
    const opened = await daily.play();
    // A prompt is opened only by a click: a reload never burns its clock.
    if (opened && fresh(opened.state)) await daily.next();
  };
  const status = state?.done ? "done" : state && (state.kick > 0 || state.open || state.settled) ? "started" : "new";

  // The kick the scene plays: the settled one, until the next prompt is opened.
  const settled = state?.settled ?? null;
  const kickKey = run && state && settled ? `${run.run.id}:${state.kick}` : null;
  const kick = useMemo<SkyShotKick | null>(() => (kickKey ? { key: kickKey, tier: settled?.tier ?? null } : null), [kickKey, settled?.tier]);
  const [apexKey, setApexKey] = useState<string | null>(null);
  const onApex = useCallback((key: string) => setApexKey(key), []);
  useEffect(() => {
    if (!kickKey) return;
    const timer = window.setTimeout(() => setApexKey(kickKey), APEX_FALLBACK_MS);
    return () => window.clearTimeout(timer);
  }, [kickKey]);
  const landed = kickKey !== null && apexKey === kickKey;
  const altitude = useRef<HTMLSpanElement>(null);
  const onAltitude = useCallback((metres: number) => { if (altitude.current) altitude.current.textContent = formatAltitude(metres); }, []);
  const seed = useMemo(() => seedOf(daily.owner), [daily.owner]);

  let play = null;
  // The run is finished by its last answer: that kick's own result stays on screen until the player moves on.
  if (state && day && (!state.done || settled)) {
    // The ticking clock can be a beat older than a deadline that has just arrived: never show more than the full time.
    const msLeft = state.open && state.deadline ? Math.min(state.kickMs, Math.max(0, Date.parse(state.deadline) - now)) : 0;
    const lockLeft = state.open && state.lockedUntil ? Math.max(0, Date.parse(state.lockedUntil) - now) : 0;
    const busy = daily.pending !== null;
    const note = lockLeft > 0 ? g.locked(Math.ceil(lockLeft / 1000)) : busy ? g.sending : daily.notice === "connection" ? d.notices.connection : null;
    const lastKick = state.kick + 1 >= state.totalKicks;
    const tier = settled?.tier ?? null;
    play = (
      <div className="flex flex-1 flex-col">
        <TopBar brand={game.brand} seconds={state.open ? Math.ceil(msLeft / 1000) : null} exitLabel={c.exit} onExit={() => (onExit ? onExit() : daily.setView("intro"))}
          right={<span className="shrink-0 text-[11px] font-black uppercase tracking-wide text-white/55">{g.kick(state.kick + 1, state.totalKicks)}</span>} />
        <div className="relative mt-3 h-[38vh] min-h-56 overflow-hidden rounded-3xl bg-game-art-night" data-sky-shot-scene>
          <SkyShotScene className="absolute inset-0" customization={avatarCustomization} seed={seed} kick={kick} skin={skin} onAltitude={onAltitude} onApex={onApex} />
          <div className="pointer-events-none absolute inset-x-3 top-3 flex items-start justify-between">
            <div className="rounded-2xl bg-black/45 px-3 py-1.5 backdrop-blur-sm">
              <p className="text-[10px] font-black uppercase tracking-[0.18em] text-white/65">{g.altitude}</p>
              <span ref={altitude} className="text-lg font-black tabular-nums text-white" style={poppins} data-sky-shot-altitude>0 m</span>
            </div>
            <div className="rounded-2xl bg-black/45 px-3 py-1.5 text-right backdrop-blur-sm">
              <p className="text-[10px] font-black uppercase tracking-[0.18em] text-white/65">{d.points}</p>
              <span className="text-lg font-black tabular-nums text-white" style={poppins} data-daily-score>{state.score}<span className="text-xs text-white/55"> / {state.maxScore}</span></span>
            </div>
          </div>
          <AnimatePresence>
            {settled && landed && (
              <motion.div key={kickKey} initial={{ opacity: 0, scale: 0.7, y: 12 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ type: "spring", stiffness: 320, damping: 20 }}
                className="pointer-events-none absolute inset-x-3 bottom-3 flex justify-center">
                <div className={cn("rounded-2xl px-4 py-2 text-center shadow-lg shadow-black/30", tier === null ? "bg-black/60" : TIER_TONES[tier])}>
                  <p className="text-lg font-black uppercase leading-tight" style={poppins}>{tier === null ? `${MISS_EMOJI} ${g.miss}` : `${TIER_FLIGHTS[tier].emoji} ${g.tiers[tier]}`}</p>
                  <p className="text-sm font-black tabular-nums" style={poppins}>+{settled.points} {g.points}</p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        {state.open && (
          <>
            <div className="mt-3 rounded-2xl bg-brand-green px-4 py-3 text-white shadow-lg shadow-black/20">
              <p className="text-base font-black leading-snug" style={poppins} data-sky-shot-prompt>{promptText(state.prompt)}</p>
              <TimeBar className="mt-2" share={msLeft / state.kickMs} urgent={msLeft <= 5_000} />
            </div>
            <div className="mt-2 min-h-6" aria-live="polite">
              <AnimatePresence mode="wait">
                {state.last && state.last.kind !== "ok" && (
                  <motion.p key={state.last.n} initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0, x: [0, -6, 6, -3, 0] }} exit={{ opacity: 0 }} className="text-sm font-bold text-brand-red-light">
                    {state.last.kind === "used" ? g.used(state.last.text) : g.wrong(state.last.text)}
                  </motion.p>
                )}
              </AnimatePresence>
            </div>
            <div className="flex-1" />
            <AnswerBox placeholder={c.placeholder} say={c.say} disabled={note !== null} note={note} onSubmit={(text) => void daily.answer(text)} />
          </>
        )}
        {settled && landed && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-3 rounded-2xl bg-brand-blue px-4 py-4 text-white shadow-lg shadow-black/20" role="status">
            <p className="text-xs font-bold text-white/75">{promptText(settled.prompt)}</p>
            <p className="mt-1 text-sm font-semibold">{settled.found ? g.yourAnswer(settled.found) : g.missLine}</p>
            <p className="mt-1 text-xs text-white/75">{tier === null ? null : g.tierLines[tier]}</p>
            {settled.obvious && (
              <>
                <p className="mt-3 text-xs font-black uppercase tracking-wide text-white/75">{TIER_FLIGHTS[0].emoji} {g.obvious}</p>
                <Chips className="mt-1.5" names={[settled.obvious]} />
              </>
            )}
            {settled.rarest && settled.rarest.length > 0 && (
              <>
                <p className="mt-3 text-xs font-black uppercase tracking-wide text-white/75">{TIER_FLIGHTS[TIER_FLIGHTS.length - 1].emoji} {g.rarest}</p>
                <Chips className="mt-1.5" names={settled.rarest} />
              </>
            )}
            {settled.total !== null && <p className="mt-2 text-xs text-white/70">{g.answers(settled.total)}</p>}
            {flash && <p className="mt-2 text-xs text-white/70">{flash}</p>}
            <GreenButton className="mt-4" disabled={busy} onClick={() => (state.done ? daily.setView("end") : void daily.next())}>{lastKick ? g.finish : g.nextKick}</GreenButton>
          </motion.div>
        )}
        {fresh(state) && (
          <>
            <div className="flex-1" />
            <GreenButton className="mt-6" disabled={busy} onClick={() => void daily.next()}>{d.resume}</GreenButton>
          </>
        )}
        {daily.notice && daily.notice !== "connection" && <p role="alert" className="mt-3 text-center text-sm font-semibold text-brand-red-light">{d.notices[daily.notice]}</p>}
      </div>
    );
  }

  const streakLine = shownStreak && shownStreak.current > 0 ? g.streak(shownStreak.current) : null;
  const percent = state?.done && players && players.day === day ? betterThan(state.rank, players.count) : null;
  const kickRow = (r: SkyShotKickResult, i: number) => (
    <li key={i} className="rounded-xl border border-white/10 px-3 py-2 text-sm">
      <div className="flex items-center gap-2">
        <span className="shrink-0 text-base" aria-hidden>{r.tier === null ? MISS_EMOJI : TIER_FLIGHTS[r.tier].emoji}</span>
        <span className="min-w-0 flex-1 truncate font-semibold">{r.found ?? g.notFound}</span>
        <span className="shrink-0 text-xs font-black tabular-nums text-white/80" style={poppins}>+{r.points}</span>
      </div>
      <p className="mt-1 pl-7 text-xs text-white/55">{r.prompt ? promptText(r.prompt) : `#${i + 1}`}</p>
      {r.rarest && r.rarest.length > 0 && <p className="mt-0.5 pl-7 text-xs text-white/45">{TIER_FLIGHTS[TIER_FLIGHTS.length - 1].emoji} {r.rarest.join(" · ")}</p>}
    </li>
  );

  const end = state?.done && day ? (
    <DailyEnd game={game} locale={locale} day={day} shareText={g.shareText(puzzleNumber(SKY_SHOT_CALENDAR, day), state.score, state.maxScore, shareRow(state.results))} guestOnPastBoard={daily.guestOnPastBoard}
      ranked={state.ranked} rank={state.rank} onArchive={() => daily.setView("archive")} onExit={onExit}
      leaderboard={<WordDailyLeaderboard game={game} locale={locale} load={loadBoard} day={isLiveDay(SKY_SHOT_CALENDAR, day, daily.today) ? day : undefined} refreshKey={daily.boardRefresh} placement="end" className="mt-6" />}>
      <div className="rounded-3xl bg-brand-blue px-5 pb-5 pt-4 text-center">
        <p className="text-xs font-black uppercase tracking-[0.2em] text-white/75">{g.endTitle} · #{puzzleNumber(SKY_SHOT_CALENDAR, day)}</p>
        <p className="mt-2 text-3xl leading-none tracking-widest" aria-hidden>{shareRow(state.results)}</p>
        <p className="mt-3 text-6xl font-black leading-none tabular-nums" style={poppins} data-daily-final>{state.score}<span className="text-2xl text-white/60"> / {state.maxScore}</span></p>
        <p className="mt-2 text-sm font-bold text-white/85">{g.verdicts[verdictOf(state.score)]}</p>
        {percent !== null && <p className="mt-1 text-xs font-bold text-white/75" data-sky-shot-percent>{g.betterThan(percent)}</p>}
      </div>
      {member && (
        <div className="mt-3 rounded-2xl border border-brand-yellow/50 bg-brand-yellow/10 px-4 py-3" data-sky-shot-streak>
          <p className="flex items-center gap-2 text-sm font-black text-white" style={poppins}><Flame className="size-4 text-brand-yellow" aria-hidden />{streakLine ?? g.streakStart}</p>
          {next && <p className="mt-1 text-xs text-white/75">{g.unlockIn(next.days, g.balls[next.skin.id])}</p>}
          {skin.id !== "match" && <p className="mt-1 text-xs text-white/75">{g.yourBall(g.balls[skin.id])}</p>}
        </div>
      )}
      <p className="mt-4 text-xs font-black uppercase tracking-wide text-white/60">{g.summary}</p>
      <ul className="mt-2 space-y-1.5">{state.results.map(kickRow)}</ul>
    </DailyEnd>
  ) : null;

  // The intro reminds a member what is at stake today.
  const banner = member && shownStreak && status !== "done" ? (
    <div className="rounded-2xl border border-brand-yellow/50 bg-brand-yellow/10 px-4 py-3" data-sky-shot-streak>
      <p className="flex items-center gap-2 text-sm font-black text-white" style={poppins}>
        <Flame className="size-4 text-brand-yellow" aria-hidden />{shownStreak.current > 0 ? g.streakKeep(shownStreak.current) : g.streakStart}
      </p>
      {next && <p className="mt-1 text-xs text-white/75">{g.unlockIn(next.days, g.balls[next.skin.id])}</p>}
    </div>
  ) : undefined;

  return <WordDailyScreen game={game} locale={locale} daily={daily} status={status} onStart={() => void start()} onExit={onExit} play={play} end={end} banner={banner} />;
}

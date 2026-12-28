"use client";
import { useStartWhenSeen } from "@/features/wordgames/daily/useAutoStart";
import { useSupports3D } from "@/lib/graphics/support3d";
import "@/styles/application-utilities.css";

/**
 * Sky Shot, the whole screen: the 3D stadium fills the viewport from the lobby to the result, and everything else is a
 * game HUD drawn over it. It shares the daily games' server run (useWordDaily) and none of their screens.
 */

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import dynamic from "next/dynamic";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUp, CalendarDays, Flame, Loader2, Pause, Trophy, X } from "lucide-react";
import { SignInLink } from "@/features/marketing/public/PublicLinks";
import { SIGN_UP_PATH } from "@/lib/seo/public-game-runtime";
import { ACCOUNT_MISMATCH, fetchRewards, type StreakPay } from "@/features/rewards/rewards.api";
import { StreakMoment, type StreakMomentData } from "@/features/streaks/StreakMoment";
import { markSeen, momentForFinish, seen } from "@/features/streaks/streakMoments";
import { usePlayerStreak } from "@/features/streaks/usePlayerStreak";
import { CoinIcon } from "@/features/store/components/CoinIcon";
import { useLocale } from "@/contexts/LocaleContext";
import { asWordLocale, wordDailyCopy, wordSharedCopy } from "@/features/wordgames/copy";
import type { WordBoard } from "@/features/wordgames/daily/wordDaily.api";
import { isLiveDay, puzzleNumber } from "@/features/wordgames/daily/wordDaily.logic";
import { boardHeading, TodayMissingNote } from "@/features/wordgames/daily/TodayMissingNote";
import { useServerNow, useWordDaily } from "@/features/wordgames/daily/useWordDaily";
import { poppins } from "@/features/wordgames/ui";
import { usePlayerAvatar } from "@/hooks/usePlayerAvatar";
import type { EngineEventDetail } from "@/lib/analytics/public-games.analytics";
import { cn } from "@/lib/utils";
import { AnswerCheck } from "./AnswerCheck";
import { AltitudeGauge, Logo, Pips } from "./skyShot.hud";
import { SkyShotBoard } from "./SkyShotBoard";
import { skyShotBoardScores } from "./skyShot.board";
import { ExitButton, SkyShotEnd, useWideScreen } from "./SkyShotEnd";
import { skyShotCopy } from "./skyShot.copy";
import { loadSkyShotStreak, skyShotApi, type SkyShotCheck, type SkyShotPrompt, type SkyShotResult, type SkyShotState, type SkyShotStreak } from "./skyShot.game";
import { formatAltitude, heightOfScore, metresAt, shareRow, SKY_SHOT_CALENDAR, TIER_EMOJI, TOP_Y } from "./skyShot.logic";
import type { SkyShotKick } from "./SkyShotScene";
import { ReportScope } from "@/features/report";

// WebGL and the footballer model stay out of the page's first load (and off the server).
const SkyShotScene = dynamic(() => import("./SkyShotScene").then((m) => m.SkyShotScene), { ssr: false });

const ROUTE = "/sky-shot";
/** The result waits for the ball to reach its height; a scene that never reports it (no WebGL) must not hide it. */
const APEX_FALLBACK_MS = 6_500;
/** Without the 3D scene there is no ball to wait for: only a beat between the kick and its result. */
const FLAT_KICK_MS = 700;
/** How high a run with this score has climbed, as the counter writes it. */
const altitudeOfScore = (score: number) => formatAltitude(metresAt(heightOfScore(score)));
const TIER_GLOW = ["#ffffff", "#7dd3ff", "#8dffb0", "#ffd24a", "#ff8cf0"] as const;

const seedOf = (text: string) => [...text].reduce((sum, ch) => (sum * 31 + ch.charCodeAt(0)) >>> 0, 7);
const pad = (n: number) => String(n).padStart(2, "0");

/** The visible part of the window: on a phone the keyboard takes the rest, and the answer bar must stay above it. */
function useVisibleViewport() {
  const [box, setBox] = useState<{ height: number; top: number } | null>(null);
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    const read = () => setBox({ height: viewport.height, top: viewport.offsetTop });
    read();
    viewport.addEventListener("resize", read);
    viewport.addEventListener("scroll", read);
    return () => { viewport.removeEventListener("resize", read); viewport.removeEventListener("scroll", read); };
  }, []);
  return box;
}

/** Time left until the next day's prompts (the days turn at midnight in Buenos Aires, UTC-3 all year). */
function useNextDayCountdown(active: boolean) {
  const [left, setLeft] = useState<string | null>(null);
  useEffect(() => {
    if (!active) return;
    const tick = () => {
      const now = Date.now();
      const turn = new Date(now);
      turn.setUTCHours(3, 0, 0, 0);
      if (turn.getTime() <= now) turn.setUTCDate(turn.getUTCDate() + 1);
      const seconds = Math.max(0, Math.floor((turn.getTime() - now) / 1000));
      setLeft(`${pad(Math.floor(seconds / 3600))}:${pad(Math.floor((seconds % 3600) / 60))}:${pad(seconds % 60)}`);
    };
    const first = window.setTimeout(tick, 0);
    const timer = window.setInterval(tick, 1000);
    return () => { window.clearTimeout(first); window.clearInterval(timer); };
  }, [active]);
  // A countdown that is no longer wanted (a past day's result) is not left frozen on screen.
  return active ? left : null;
}

/** While an answer is looked up in the background the run is read this often. */
const CHECK_POLL_MS = 2_500;
const LATE_POINTS_MS = 4_500;

const GLASS = "border border-white/15 bg-skyshot-night/70 backdrop-blur-md";
const CTA = "flex h-12 w-full items-center justify-center gap-2 rounded-full bg-brand-yellow text-base font-bold uppercase text-black transition-colors hover:brightness-105 active:brightness-95 disabled:opacity-50";

/** A clock that empties round its number. */
function TimerRing({ seconds, share, urgent, paused }: { seconds: number; share: number; urgent: boolean; paused: boolean }) {
  const around = 2 * Math.PI * 20;
  return (
    <div className="relative size-14 shrink-0" role="timer" aria-label={`${seconds}`}>
      <svg viewBox="0 0 48 48" className="size-full -rotate-90">
        <circle cx="24" cy="24" r="20" fill="none" stroke="rgba(255,255,255,0.16)" strokeWidth="5" />
        <circle cx="24" cy="24" r="20" fill="none" stroke={urgent ? "#ff5d5d" : "#ffd24a"} strokeWidth="5" strokeLinecap="round" strokeDasharray={around} strokeDashoffset={around * (1 - Math.max(0, Math.min(1, share)))} />
      </svg>
      <span className={cn("absolute inset-0 flex items-center justify-center text-lg font-black tabular-nums", urgent ? "text-brand-red-soft" : "text-white")} style={poppins}>{paused ? <Pause className="size-5 animate-pulse fill-current motion-reduce:animate-none" aria-hidden /> : seconds}</span>
    </div>
  );
}

/** Sparks thrown out when a rare answer lands. */
function Burst({ colour }: { colour: string }) {
  const sparks = useMemo(() => Array.from({ length: 18 }, (_, i) => ({ angle: (i / 18) * Math.PI * 2 + (i % 2) * 0.2, far: 90 + ((i * 53) % 70), size: 6 + ((i * 7) % 7) })), []);
  return (
    <div className="pointer-events-none absolute left-1/2 top-1/2" aria-hidden>
      {sparks.map((spark, i) => (
        <motion.span key={i} className="absolute rounded-full" style={{ width: spark.size, height: spark.size, background: i % 3 === 0 ? "#ffffff" : colour }}
          initial={{ x: 0, y: 0, opacity: 1, scale: 1 }} animate={{ x: Math.cos(spark.angle) * spark.far, y: Math.sin(spark.angle) * spark.far, opacity: 0, scale: 0.3 }} transition={{ duration: 0.9, ease: "easeOut" }} />
      ))}
    </div>
  );
}

function Chips({ names }: { names: readonly string[] }) {
  return <div className="mt-1.5 flex flex-wrap gap-1.5">{names.map((name) => <span key={name} className="rounded-full bg-white/12 px-3 py-1 text-sm font-semibold">{name}</span>)}</div>;
}

/** A panel that rises from the bottom edge over the scene. */
function Sheet({ children, onClose, closeLabel, tall = false }: { children: ReactNode; onClose?: () => void; closeLabel?: string; tall?: boolean }) {
  return (
    <motion.div initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={{ type: "spring", stiffness: 260, damping: 30 }}
      className={cn("pointer-events-auto absolute inset-x-0 bottom-0 overflow-y-auto rounded-t-[32px] border-t border-white/15 bg-skyshot-night/90 px-5 pb-[max(env(safe-area-inset-bottom),20px)] pt-3 backdrop-blur-xl", tall ? "max-h-[60%]" : "max-h-[50%]")}>
      <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/25" />
      {onClose && <button type="button" onClick={onClose} aria-label={closeLabel} className="absolute right-4 top-4 flex size-9 items-center justify-center rounded-full bg-white/10 hover:bg-white/20"><X className="size-4" /></button>}
      {children}
    </motion.div>
  );
}

/** A kick without points whose answers are still being looked up: the points may yet come. */
function StillChecking({ checks, kick, label }: { checks: readonly SkyShotCheck[]; kick: number; label: (text: string) => string }) {
  return checks.filter((check) => check.kick === kick && check.status === "waiting").map((check) => (
    <p key={check.text} className="mt-2 flex items-center gap-2 text-sm font-bold text-brand-yellow" data-sky-shot-later><Loader2 className="size-4 shrink-0 animate-spin motion-reduce:animate-none" aria-hidden />{label(check.text)}</p>
  ));
}

export function SkyShotGame({ locale, onExit, onEvent, initialDay, onDay }: {
  locale: string; onExit: () => void; onEvent?: (event: "start" | "complete" | "replay", detail?: EngineEventDetail) => void; initialDay?: string | null; onDay?: (day: string, newest: boolean) => void;
}) {
  const c = wordSharedCopy(locale);
  const d = wordDailyCopy(locale);
  const g = skyShotCopy(locale);
  const lang = asWordLocale(locale);
  const { avatarCustomization } = usePlayerAvatar();
  const viewport = useVisibleViewport();
  const wide = useWideScreen();
  const [flash, setFlash] = useState<string | null>(null);
  const daily = useWordDaily<SkyShotState, SkyShotResult>({
    api: skyShotApi, calendar: SKY_SHOT_CALENDAR, locale, initialDay, onDay, onEvent,
    onResult: (result) => setFlash(result === "late" ? g.late : null),
  });
  const { state, day, run, view } = daily;
  const member = daily.owner !== "guest";
  const now = useServerNow(Boolean(state?.open), daily.clock);
  const busy = daily.pending !== null;
  // Answers looked up while the player plays on: the run is read quietly until each of them has its verdict.
  const checks = useMemo(() => state?.checks ?? [], [state?.checks]);
  const awaiting = checks.some((check) => check.status === "waiting");
  const refresh = useRef(daily.refresh);
  useEffect(() => { refresh.current = daily.refresh; });
  useEffect(() => {
    if (!awaiting) return;
    const timer = window.setInterval(() => { if (document.visibilityState === "visible") void refresh.current(); }, CHECK_POLL_MS);
    return () => window.clearInterval(timer);
  }, [awaiting]);
  // Points that came for a kick already behind the player are announced; on the kick itself the ball flies.
  const checksSeen = useRef<{ run: string; checks: readonly SkyShotCheck[] } | null>(null);
  const [lateQueue, setLateQueue] = useState<ReadonlyArray<{ run: string; key: string; text: string; points: number }>>([]);
  const checksRun = run?.run.id;
  const latePoints = lateQueue.find((late) => late.run === checksRun) ?? null;
  const kickOnScreen = view === "play" ? state?.kick : null;
  useEffect(() => {
    if (!checksRun) return;
    const before = checksSeen.current;
    checksSeen.current = { run: checksRun, checks };
    if (before?.run !== checksRun) return;
    const came = checks.filter((check) => check.points > 0 && check.kick !== kickOnScreen && before.checks.some((old) => old.status === "waiting" && old.kick === check.kick && old.text === check.text));
    if (came.length > 0) setLateQueue((queue) => [...queue, ...came.map((check) => ({ run: checksRun, key: `${check.kick}:${check.text}`, text: check.text, points: check.points }))]);
  }, [checksRun, checks, kickOnScreen]);
  const number = day ? puzzleNumber(SKY_SHOT_CALENDAR, day) : null;

  // The scene's code and the footballer model start loading at once, so the first prompt's clock is not spent on them.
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
  // What the streak pays (members with the rewards on): for the lobby's note and the result's streak card.
  const { t } = useLocale();
  const tr = t as unknown as (key: string, params?: Record<string, string | number>) => string;
  const pay: StreakPay | null = usePlayerStreak(member).member?.pay ?? null;

  // The streak moment: a run finished in this sitting (never a result opened again) asks what it did for the streak
  // while its last answer is still on screen, so Finish can play the moment before the result and the ranking.
  const runId = run?.run.id ?? null;
  // The run this page has seen unfinished (set while rendering: it must be known in the render that finishes it).
  const [liveRun, setLiveRun] = useState<string | null>(null);
  if (runId && state && !state.done && liveRun !== runId) setLiveRun(runId);
  const owner = daily.owner;
  const justFinished = member && finished && runId !== null && liveRun === runId;
  const [streakMoment, setStreakMoment] = useState<{ run: string; data: StreakMomentData } | null>(null);
  // The run whose moment is on screen. Kept by run: if that run is no longer this page's (another account signed in
  // in another tab) the moment is gone with it and the HUD is back, never an empty stadium with no way out.
  const [momentRun, setMomentRun] = useState<string | null>(null);
  useEffect(() => {
    if (!justFinished || !runId) return;
    const key = `finish:sky_shot:${runId}`;
    if (seen(key)) return;
    let cancelled = false;
    void (async () => {
      // The finish is counted in the run's own transaction; a retry covers a slow read replica.
      for (const wait of [0, 500, 1_200]) {
        if (wait) await new Promise((resolve) => setTimeout(resolve, wait));
        if (cancelled) return;
        const rewards = await fetchRewards({ source: "sky_shot", ref: runId }, owner).catch(() => null);
        if (cancelled || rewards === ACCOUNT_MISMATCH) return;
        if (!rewards) continue;
        if (!rewards.finish) continue;
        const data = momentForFinish(rewards);
        if (data) setStreakMoment({ run: runId, data });
        return;
      }
    })();
    return () => { cancelled = true; };
  }, [justFinished, runId, owner]);
  const readyMoment = streakMoment && streakMoment.run === runId ? streakMoment.data : null;
  const momentOpen = momentRun !== null && momentRun === runId && readyMoment !== null;
  useEffect(() => {
    if (!latePoints || momentOpen) return;
    const timer = window.setTimeout(() => setLateQueue((queue) => queue.filter((late) => late !== latePoints)), LATE_POINTS_MS);
    return () => window.clearTimeout(timer);
  }, [latePoints, momentOpen]);
  const closeMoment = () => {
    if (runId) markSeen(`finish:sky_shot:${runId}`);
    setMomentRun(null);
    setStreakMoment(null);
    daily.setView("end");
  };

  // The day's ranking: for the end screen and for the lobby's ranking panel.
  const [panel, setPanel] = useState<"board" | null>(null);
  const [board, setBoard] = useState<{ day: string; data: WordBoard } | null>(null);
  const [boardFailed, setBoardFailed] = useState(false);
  const [boardTry, setBoardTry] = useState(0);
  const wantsBoard = Boolean(day) && (panel === "board" || (finished && view === "end"));
  useEffect(() => {
    if (!wantsBoard || !day) return;
    let cancelled = false;
    setBoardFailed(false);
    void skyShotApi.leaderboard(day, locale).then((data) => { if (!cancelled) setBoard({ day, data }); }, () => { if (!cancelled) setBoardFailed(true); });
    return () => { cancelled = true; };
  }, [wantsBoard, day, locale, daily.boardRefresh, boardTry]);
  const dayBoard = board && board.day === day ? board.data : null;

  const promptText = (prompt: SkyShotPrompt | null) => (prompt ? prompt.question[lang] ?? prompt.question.en : "");
  const fresh = (s: SkyShotState) => !s.done && !s.open && s.settled === null;
  const start = async () => {
    const opened = await daily.play();
    // A prompt is opened only by a tap: a reload never burns its clock.
    if (opened && fresh(opened.state)) await daily.next();
  };
  const startsItself = daily.versions != null && daily.authReady && daily.autoStart.due && (!daily.todayMissing || daily.autoStart.chosen);
  useStartWhenSeen(startsItself && daily.autoStart.ready, daily.autoStart.listDay, () => { daily.autoStart.spend(); void start(); });
  const status = state?.done ? "done" : state && (state.kick > 0 || state.open || state.settled) ? "started" : "new";

  // What the scene plays. The climb is one journey: while playing, the ball waits where the run's score has taken it and
  // the settled kick climbs on from there; on the end screen the whole climb is flown once more, from the grass (and
  // again, higher, when points come late).
  const settled = state?.settled ?? null;
  const playing = view === "play" && state !== null && (!state.done || settled !== null);
  // A kick lost to the clock that a late verdict brings back is flown after all: it is another kick for the scene.
  const cameLate = checks.some((check) => check.kick === state?.kick && check.points > 0);
  const kickKey = !run || !state ? null : playing ? (settled ? `${run.run.id}:${state.kick}${cameLate ? ":late" : ""}` : null) : view === "end" && state.done ? `${run.run.id}:end:${state.score}` : null;
  const banked = playing && state ? state.score - (settled?.points ?? 0) : 0;
  const kickPoints = playing ? settled?.points ?? 0 : state?.score ?? 0;
  const kick = useMemo<SkyShotKick | null>(() => (kickKey ? { key: kickKey, points: kickPoints } : null), [kickKey, kickPoints]);
  const [apexKey, setApexKey] = useState<string | null>(null);
  const onApex = useCallback((key: string) => setApexKey(key), []);
  const altitude = useRef<HTMLSpanElement>(null);
  const marker = useRef<HTMLDivElement>(null);
  const onAltitude = useCallback((metres: number, progress: number) => {
    if (altitude.current) altitude.current.textContent = formatAltitude(metres);
    if (marker.current) marker.current.style.bottom = `${Math.max(0, Math.min(1, progress)) * 100}%`;
  }, []);
  const kickTop = heightOfScore(banked + kickPoints);
  const flat = useSupports3D() === false;
  useEffect(() => {
    if (!kickKey) return;
    // A scene that never reports (no WebGL, a texture that failed) must not hold the result back, nor leave the
    // counter where the kick started: after this long the kick has landed at its height either way.
    const timer = window.setTimeout(() => { setApexKey(kickKey); onAltitude(Math.round(metresAt(kickTop)), kickTop / TOP_Y); }, flat ? FLAT_KICK_MS : APEX_FALLBACK_MS);
    return () => window.clearTimeout(timer);
  }, [kickKey, kickTop, flat, onAltitude]);
  const landed = kickKey !== null && apexKey === kickKey;
  const seed = useMemo(() => seedOf(daily.owner), [daily.owner]);

  // The answer bar.
  // What is typed belongs to one prompt: a name left unsent when the clock ran out never shows up under the next one.
  const promptKey = run && state ? `${run.run.id}:${state.kick}` : "";
  const [typed, setTyped] = useState({ key: "", text: "" });
  const draft = typed.key === promptKey ? typed.text : "";
  const setDraft = (text: string) => setTyped({ key: promptKey, text });
  const input = useRef<HTMLInputElement>(null);
  // An answer whose request failed, checked against the run once the re-read copy is on screen (see submit).
  const [unsent, setUnsent] = useState<{ key: string; text: string; version: number } | null>(null);
  const runVersion = run?.run.version;
  const offline = daily.notice === "connection";
  useEffect(() => {
    // Still offline: nobody knows yet whether it was judged. It waits for the run to be read again.
    if (!unsent || offline) return;
    if (unsent.version === runVersion) setTyped((now) => (now.key === unsent.key && now.text === "" ? { key: unsent.key, text: unsent.text } : now));
    setUnsent(null);
  }, [unsent, runVersion, offline]);
  // While an answer is being checked the clock stands still: the server gives that wait back.
  const [sentAt, setSentAt] = useState(0);
  const [sentText, setSentText] = useState("");
  // Back on the page (a reload) while an answer is still being checked: the same card until the verdict is in, also
  // while the run is being read again (that read is a server call too, so `busy`: the card must not blink with it).
  const resumedCheck = !(busy && sentAt > 0) && Boolean(state?.open && state.checkingUntil);
  const clock = busy && sentAt ? sentAt : resumedCheck && state ? Date.parse(state.serverNow) : now;
  // Only a wait worth noticing turns the clock into a pause sign.
  const pausedShown = resumedCheck || (busy && sentAt > 0 && now - sentAt > 400);
  const msLeft = state?.open && state.deadline ? Math.min(state.kickMs, Math.max(0, Date.parse(state.deadline) - clock)) : 0;
  const lockLeft = state?.open && state.lockedUntil ? Math.max(0, Date.parse(state.lockedUntil) - now) : 0;
  const note = lockLeft > 0 ? g.locked(Math.ceil(lockLeft / 1000)) : busy || resumedCheck ? g.sending : daily.notice === "connection" ? d.notices.connection : null;
  const canType = Boolean(state?.open) && note === null;
  useEffect(() => { if (canType) input.current?.focus({ preventScroll: true }); }, [canType, state?.kick]);
  // What the last answer came to: one that was looked up meanwhile has its verdict in `checks`.
  const last = state?.last ?? null;
  const lastCheck = last?.kind === "unsure" ? checks.find((check) => check.kick === state?.kick && check.text === last.text) : undefined;
  const lastNote = !last || last.kind === "ok" ? null
    : lastCheck?.status === "waiting" ? { tone: "checking" as const, text: g.checkingOn(last.text) }
    : last.kind === "used" ? { tone: "bad" as const, text: g.used(last.text) }
    : last.kind === "wrong" || lastCheck?.status === "no" ? { tone: "bad" as const, text: g.wrong(last.text) }
    : { tone: "open" as const, text: g.unsure(last.text) };
  const alsoWaiting = checks.filter((check) => check !== lastCheck && check.kick === state?.kick && check.status === "waiting");
  const submit = () => {
    if (!draft.trim() || !canType) return;
    const sent = { key: promptKey, text: draft };
    const version = run?.run.version;
    // An answer that never reached the server (the connection dropped) comes back into the box. Only when the run is
    // read back unchanged: a copy that moved on was judged, and a judged answer is not offered again.
    setSentAt(now);
    setSentText(draft.trim());
    void daily.answer(draft).then((result) => { if (result === null && version !== undefined) setUnsent({ ...sent, version }); }, () => undefined)
      .finally(() => { setSentAt(0); setSentText(""); });
    setDraft("");
  };

  const countdown = useNextDayCountdown(finished && view === "end" && day !== null && isLiveDay(SKY_SHOT_CALENDAR, day, daily.today));
  const [copied, setCopied] = useState(false);
  const share = async () => {
    if (!state || !day || number === null) return;
    const text = `${g.shareText(number, state.score, state.maxScore, shareRow(state.results))}\n${window.location.origin}${ROUTE}?dia=${day}`;
    try {
      if (typeof navigator.share === "function") { await navigator.share({ text }); return; }
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2_000);
    } catch { /* the share sheet was closed, or there is no clipboard */ }
  };

  const signIn = (placement: string, className: string, label: string) => (
    <SignInLink href={SIGN_UP_PATH} placement={`skyShot_${placement}`} modeId="skyShot" returnTo={ROUTE} className={className}>{label}</SignInLink>
  );
  const streakChip = shownStreak && shownStreak.current > 0 ? (
    <span className="flex h-11 items-center gap-1 rounded-full border border-brand-yellow/60 bg-black/45 px-3 text-sm font-black tabular-nums text-brand-yellow backdrop-blur-md" data-sky-shot-streak><Flame className="size-4" aria-hidden />{shownStreak.current}</span>
  ) : null;
  const alert = daily.notice && daily.notice !== "connection" ? <p role="alert" className="rounded-2xl bg-brand-red-soft/20 px-4 py-2 text-center text-sm font-semibold text-brand-red-soft">{d.notices[daily.notice]}</p> : null;

  let hud: ReactNode;
  if (daily.versions === null) {
    hud = (
      <>
        <ExitButton onClick={onExit} label={c.exit} />
        <div className="pointer-events-auto m-auto flex flex-col items-center gap-4 text-center">
          <Logo words={g.brand} className="text-6xl" />
          <p className="text-sm text-white/80">{d.loadError}</p>
          <button type="button" onClick={daily.reload} className={cn(CTA, "h-12 px-8 text-sm")} style={poppins}>{d.retry}</button>
        </div>
      </>
    );
  } else if (daily.versions === undefined || !daily.authReady) {
    hud = <><ExitButton onClick={onExit} label={c.exit} /><div className="m-auto flex flex-col items-center gap-3"><Logo words={g.brand} className="animate-pulse text-7xl" /><p className="text-sm text-white/70">{d.loading}</p></div></>;
  } else if (!day) {
    hud = (
      <>
        <ExitButton onClick={onExit} label={c.exit} />
        <div className="pointer-events-auto m-auto flex flex-col items-center gap-4 text-center">
          <Logo words={g.brand} className="text-7xl" />
          <p className={cn(GLASS, "rounded-2xl px-4 py-3 text-sm text-white/85")}>{d.soon}</p>
        </div>
      </>
    );
  } else if (playing && state) {
    const tier = settled?.tier ?? null;
    const lastKick = state.kick + 1 >= state.totalKicks;
    hud = (
      <>
        <header className="pointer-events-auto flex items-center justify-between gap-2 lg:justify-center lg:gap-4">
          <ExitButton onClick={() => daily.setView("intro")} label={c.exit} />
          <Pips results={state.results} current={state.done ? null : state.results.length} total={state.totalKicks} />
          <p dir="ltr" className="flex h-11 shrink-0 items-baseline rounded-full border border-white/15 bg-black/65 px-2 pt-2 sm:px-3 font-black tabular-nums backdrop-blur-md" style={poppins}>
            <span className="text-lg text-brand-yellow" data-daily-score>{state.score}</span><span className="text-[11px] text-white/55">/{state.maxScore}</span>
          </p>
        </header>

        <AnimatePresence>
          {state.open && (
            <motion.div key={`prompt-${state.kick}`} initial={{ y: -40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -30, opacity: 0 }} transition={{ type: "spring", stiffness: 300, damping: 24 }}
              className={cn(GLASS, "mt-3 flex items-center gap-3 rounded-3xl p-3 shadow-2xl shadow-black/40")}>
              <TimerRing seconds={Math.ceil(msLeft / 1000)} share={msLeft / state.kickMs} urgent={msLeft <= 5_000} paused={pausedShown} />
              <div className="min-w-0">
                <p className="text-[10px] font-black uppercase tracking-[0.22em] text-brand-yellow">{g.kick(state.kick + 1, state.totalKicks)}</p>
                <p className="text-lg font-black leading-tight" style={poppins} data-sky-shot-prompt>{promptText(state.prompt)}</p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* The climb: the number everyone watches, and the tier it earned once the ball is up there. */}
        {settled && (
          <div className="pointer-events-none mt-3 flex flex-col items-center text-center">
            <p className="text-[11px] font-black uppercase tracking-[0.3em] text-white/70">{g.altitude}</p>
            <span ref={altitude} className="text-6xl font-black italic leading-none tabular-nums drop-shadow-[0_4px_0_rgba(0,0,0,0.4)]" style={poppins} data-sky-shot-altitude>{altitudeOfScore(banked)}</span>
            <AnimatePresence>
              {landed && (
                <motion.div key={kickKey} initial={{ scale: 0.3, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 380, damping: 16 }} className="relative mt-2">
                  {tier !== null && tier >= 2 && <Burst colour={TIER_GLOW[tier]} />}
                  {/* What this kick added to the climb. */}
                  <p className="flex items-center gap-2 rounded-full border border-white/15 bg-black/55 py-1 pl-3 pr-1 text-base font-black tabular-nums backdrop-blur-md" style={{ ...poppins, color: tier === null ? "#ffffff" : TIER_GLOW[tier] }} data-sky-shot-climb>
                    <span aria-hidden>{tier === null ? "💨" : TIER_EMOJI[tier]}</span>
                    <span>{tier === null ? g.miss : `▲ ${formatAltitude(metresAt(heightOfScore(state.score)) - metresAt(heightOfScore(banked)))}`}</span>
                    <span className="rounded-full bg-brand-yellow px-2.5 py-0.5 text-black">+{settled.points}</span>
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}

        <AltitudeGauge marker={marker} score={banked} />
        <div className="flex-1" />

        {state.open && (
          <div className="pointer-events-auto">
            <div className="mb-2 min-h-6 text-center" aria-live="polite">
              <AnimatePresence mode="wait">
                {(busy && sentAt) || resumedCheck ? (
                  <AnswerCheck key="checking" text={busy && sentAt > 0 ? sentText : ""} copy={g} immediate={resumedCheck} notice={offline ? d.notices.connection : null} />
                ) : last && lastNote && (
                  <motion.p key={`${last.n}:${lastNote.tone}`} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0, x: lastNote.tone === "checking" ? 0 : [0, -8, 8, -4, 0] }} exit={{ opacity: 0 }} data-sky-shot-note={lastNote.tone}
                    className={cn("mx-auto flex w-fit items-center gap-2 rounded-3xl px-4 py-1 text-sm font-black shadow-lg", lastNote.tone === "bad" ? "bg-brand-red-soft text-white" : lastNote.tone === "checking" ? "bg-white text-black" : "bg-brand-yellow text-black")}>
                    {lastNote.tone === "checking" && <Loader2 className="size-4 shrink-0 animate-spin text-brand-blue motion-reduce:animate-none" aria-hidden />}{lastNote.text}
                  </motion.p>
                )}
              </AnimatePresence>
              {alsoWaiting.length > 0 && (
                <p className="mt-1.5 flex flex-wrap justify-center gap-1.5" data-sky-shot-waiting>
                  {alsoWaiting.map((check) => <span key={check.text} className="flex items-center gap-1.5 rounded-full bg-black/55 px-3 py-0.5 text-xs font-bold"><Loader2 className="size-3 animate-spin motion-reduce:animate-none" aria-hidden /><bdi>{check.text}</bdi></span>)}
                </p>
              )}
            </div>
            <form onSubmit={(e) => { e.preventDefault(); submit(); }} className={cn(GLASS, "flex items-center gap-2 rounded-full p-2 shadow-2xl shadow-black/50")}>
              <input ref={input} value={draft} disabled={!canType} onChange={(e) => setDraft(e.target.value.slice(0, 60))} autoComplete="off" autoCapitalize="words" autoCorrect="off" spellCheck={false} enterKeyHint="send"
                placeholder={busy || resumedCheck ? "" : note ?? g.placeholder} aria-label={g.placeholder}
                className="h-12 min-w-0 flex-1 bg-transparent px-4 text-lg font-bold text-white outline-none placeholder:text-white/45 disabled:opacity-60" style={poppins} />
              <button type="submit" disabled={!canType || !draft.trim()} aria-label={c.say}
                className="flex size-12 shrink-0 items-center justify-center rounded-full bg-brand-yellow text-black shadow-[0_3px_0_#b98a00] transition-transform active:translate-y-0.5 disabled:opacity-40"><ArrowUp className="size-6" strokeWidth={3} /></button>
            </form>
          </div>
        )}

        {fresh(state) && <button type="button" disabled={busy} onClick={() => void daily.next()} className={cn(CTA, "pointer-events-auto")} style={poppins}>{d.resume}</button>}
        {alert && <div className="pointer-events-auto mt-2">{alert}</div>}

        <AnimatePresence>
          {settled && landed && (
            <Sheet key={`result-${kickKey}`}>
              <div role="status">
                <p className="text-xs font-bold text-white/55">{promptText(settled.prompt)}</p>
                <p className="mt-1 text-xl font-black leading-tight" style={poppins}>{settled.found ?? g.missLine}</p>
                {tier !== null && <p className="mt-1 text-sm text-white/70">{g.tierLines[tier]}</p>}
                {tier === null && <StillChecking checks={checks} kick={state.kick} label={g.checkingLater} />}
                {settled.obvious && (
                  <>
                    <p className="mt-4 text-[11px] font-black uppercase tracking-[0.18em] text-white/55">{TIER_EMOJI[0]} {g.obvious}</p>
                    <Chips names={[settled.obvious]} />
                  </>
                )}
                {settled.rarest && settled.rarest.length > 0 && (
                  <>
                    <p className="mt-3 text-[11px] font-black uppercase tracking-[0.18em] text-brand-yellow">{TIER_EMOJI[TIER_EMOJI.length - 1]} {g.rarest}</p>
                    <Chips names={settled.rarest} />
                  </>
                )}
                {settled.total !== null && <p className="mt-3 text-xs text-white/50">{g.answers(settled.total)}</p>}
                {flash && <p className="mt-1 text-xs text-white/50">{flash}</p>}
                <button type="button" disabled={busy} onClick={() => (state.done ? (readyMoment ? setMomentRun(runId) : daily.setView("end")) : void daily.next())} className={cn(CTA, "mt-5")} style={poppins} data-sky-shot-finish={state.done ? "" : undefined}>{lastKick ? g.finish : g.nextKick}</button>
              </div>
            </Sheet>
          )}
        </AnimatePresence>
      </>
    );
  } else if (view === "end" && state?.done) {
    hud = (
      <ReportScope target={day ? { game: "sky-shot", place: "daily", context: day } : null} locale={locale} typed rounds={state.results.length}>
      <SkyShotEnd locale={locale} state={state} number={number} board={dayBoard} onBoardRetry={boardFailed ? () => setBoardTry((n) => n + 1) : undefined} boardTitle={boardHeading(d.board.title, day, daily.today, locale)}
        countdown={countdown} member={member} streak={shownStreak} pay={pay} practiceNote={daily.guestOnPastBoard ? d.guestPast : d.practice}
        todayMissing={daily.todayMissing ? <TodayMissingNote locale={locale} day={day} /> : null} signIn={signIn} copied={copied} promptText={promptText}
        onShare={() => void share()} onArchive={() => daily.setView("archive")} onExit={onExit} exitLabel={c.exit} />
      </ReportScope>
    );
  } else if (startsItself || (view === "intro" && busy && !daily.notice)) {
    // Opening straight on the first kick: the stadium is already there.
    hud = (
      <header className="pointer-events-auto flex min-h-11 items-center justify-between lg:justify-end">
        <ExitButton onClick={onExit} label={c.exit} />
        {streakChip}
      </header>
    );
  } else {
    // The lobby: the player and the ball, waiting (after leaving a run, or when it could not start by itself).
    hud = (
      <>
        <header className="pointer-events-auto flex min-h-11 items-center justify-between lg:justify-end">
          <ExitButton onClick={onExit} label={c.exit} />
          {streakChip}
        </header>
        <div className="mt-2 flex items-start justify-between gap-3 sm:mt-4">
          <Logo words={g.brand} className="shrink-0 text-[clamp(2.25rem,11vw,3.75rem)]" />
          <p className="min-w-0 max-w-[13rem] rounded-2xl bg-skyshot-night/85 px-3 py-2 text-xs font-bold leading-snug text-white [overflow-wrap:anywhere]">{number !== null && <span className="text-brand-yellow">#{number} · </span>}{g.tag}</p>
        </div>
        {/* The whole game on one ruler: what an answer of each rarity is worth. */}
        <AltitudeGauge score={0} labels />
        <div className="flex-1" />
        <div className="pointer-events-auto space-y-3">
          {daily.todayMissing && <TodayMissingNote locale={locale} day={day} className={GLASS} />}
          {member && shownStreak && status !== "done" && (
            <div className={cn(GLASS, "rounded-2xl px-4 py-2.5")} data-sky-shot-streak-note>
              <p className="flex items-center gap-2 text-sm font-bold">
                <Flame className="size-4 shrink-0 text-brand-yellow" aria-hidden />
                <span className="min-w-0 flex-1">{shownStreak.current > 0 ? g.streakKeep(shownStreak.current) : g.streakStart}</span>
                {pay && (
                  <span className="flex shrink-0 items-center gap-1 rounded-full bg-brand-yellow px-2.5 py-1 text-sm font-black tabular-nums text-black" data-sky-shot-streak-pay={pay.today}>
                    <CoinIcon size={16} />+{pay.today.toLocaleString(locale)}
                  </span>
                )}
              </p>
              {/* A streak not started yet, or one that can still pay more: say that the pay grows with it. */}
              {pay && (
                <p className="mt-1.5 pl-6 text-xs font-semibold leading-snug text-white/70">
                  {pay.next ? tr("streak.payNext", { days: pay.next.days, coins: pay.next.coins.toLocaleString(locale) }) + " · " : ""}
                  {tr("streak.payGrows", { coins: Math.max(...pay.tiers.map((tier) => tier.coins)).toLocaleString(locale) })}
                </p>
              )}
            </div>
          )}
          {!member && signIn("lobby", "block px-2 py-1 text-center text-sm font-semibold text-white hover:underline", g.guestPrompt)}
          {alert}
          <button type="button" disabled={busy} onClick={() => void start()} className={CTA} style={poppins} data-sky-shot-start>
            {status === "done" ? d.seeResult : status === "started" ? d.resume : g.kickOff}
          </button>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => setPanel("board")} className={cn(GLASS, "flex min-h-12 items-center justify-center gap-1.5 rounded-3xl px-2 py-2 text-sm font-black [overflow-wrap:anywhere] hover:bg-black/60")}><Trophy className="size-4 shrink-0 text-brand-yellow" aria-hidden />{d.board.title}</button>
            <button type="button" onClick={() => daily.setView("archive")} className={cn(GLASS, "flex min-h-12 items-center justify-center gap-1.5 rounded-3xl px-2 py-2 text-sm font-black [overflow-wrap:anywhere] hover:bg-black/60")}><CalendarDays className="size-4 shrink-0 text-brand-yellow" aria-hidden />{d.archive}</button>
          </div>
        </div>
        <AnimatePresence>
          {panel === "board" && (
            <Sheet key="board" tall onClose={() => setPanel(null)} closeLabel={d.back}>
              <SkyShotBoard board={dayBoard} title={boardHeading(d.board.title, day, daily.today, locale)} empty={d.board.empty} players={d.board.players} {...skyShotBoardScores(locale)} />
              {!member && <div className="mt-4 text-center text-sm text-white/70"><p>{g.guestPrompt}</p>{signIn("board", "mt-2 inline-flex h-10 items-center rounded-full bg-brand-yellow px-5 text-xs font-black uppercase text-black", d.board.joinButton)}</div>}
            </Sheet>
          )}
          {view === "archive" && day && (
            <Sheet key="days" tall onClose={() => daily.setView(status === "done" ? "end" : "intro")} closeLabel={d.back}>
              <h2 className="text-xs font-black uppercase tracking-[0.2em] text-white/60">{d.archiveTitle}</h2>
              <ul className="mt-3 grid grid-cols-2 gap-2">
                {daily.days.map((each) => (
                  <li key={each}>
                    <button type="button" onClick={() => daily.openDay(each)} className={cn("flex h-14 w-full flex-col items-center justify-center rounded-2xl text-sm font-black", each === day ? "bg-brand-yellow text-black" : "bg-white/[0.07] hover:bg-white/15")} style={poppins}>
                      <span>#{puzzleNumber(SKY_SHOT_CALENDAR, each)}</span>
                      <span className="text-[10px] font-bold opacity-65">{each === daily.today ? d.today : each}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </Sheet>
          )}
        </AnimatePresence>
      </>
    );
  }

  return (
    <div lang={locale} className="fixed inset-x-0 z-40 select-none overflow-hidden bg-skyshot-deep text-white" style={{ top: viewport?.top ?? 0, height: viewport ? viewport.height : "100dvh" }} data-sky-shot>
      <SkyShotScene className="absolute inset-0" customization={avatarCustomization} seed={seed} rest={banked} kick={kick} cover={playing ? 0.47 : wide && view === "end" && state?.done ? 0.1 : 0.6} intro={!playing && !(view === "end" && state?.done)} onAltitude={onAltitude} onApex={onApex} />
      {/* Shade at the top and bottom edges: the HUD stays readable over a bright sky. */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-black/55 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-72 bg-gradient-to-t from-black/70 to-transparent" />
      <div className="pointer-events-none absolute inset-0">
        <div className="relative mx-auto flex h-full max-w-lg flex-col px-4 pb-[max(env(safe-area-inset-bottom),16px)] pt-[max(env(safe-area-inset-top),12px)]">{momentOpen ? null : hud}</div>
      </div>
      <AnimatePresence mode="wait">
        {latePoints && !momentOpen && (
          <motion.p key={latePoints.key} role="status" initial={{ opacity: 0, y: -16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }} data-sky-shot-late={latePoints.points}
            className="pointer-events-none absolute inset-x-4 top-[max(env(safe-area-inset-top),12px)] z-50 mx-auto mt-14 flex w-fit max-w-full items-center gap-2 rounded-3xl bg-brand-green px-4 py-2 text-sm font-black text-white shadow-2xl shadow-black/40" style={poppins}>
            <span className="min-w-0 [overflow-wrap:anywhere]">{g.wasRight(latePoints.text)}</span><span className="shrink-0 rounded-full bg-brand-yellow px-2.5 py-0.5 tabular-nums text-black">+{latePoints.points}</span>
          </motion.p>
        )}
      </AnimatePresence>
      {/* Longshot done: the streak ticks up over the sky, before the result and the ranking. */}
      <AnimatePresence>
        {momentOpen && readyMoment && <StreakMoment key="streak" data={readyMoment} over="scene" onClose={closeMoment} />}
      </AnimatePresence>
    </div>
  );
}

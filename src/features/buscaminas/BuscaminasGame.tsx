"use client";

import { useAutoStart, useStartWhenSeen } from "@/features/wordgames/daily/useAutoStart";
import { GameStartArt } from "@/features/play-redesign/v2/GameStartArt";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { motion } from "motion/react";
import { ArrowLeft, Bomb, Check, Copy, Flag, Share2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { API_BASE_URL } from "@/lib/config";
import { useAuthStore } from "@/stores/auth.store";
import { useUserPreferences } from "@/lib/preferences/userPreferences";
import { playSfx } from "@/lib/sounds/gameSounds";
import type { EngineEventDetail } from "@/lib/analytics/public-games.analytics";
import { findPublicGameByModeId } from "@/lib/seo/public-game-links";
import type { Locale } from "@/lib/i18n/locale";
import {
  LAUNCH_DAY, TARGETS_PER_ROUND, addDays, dailyMaxScore, dailyResults, dailyRoundsFor, dailyRoundsOf, dailyScoreOf, defaultDayFor, extendedRoundsPlayed, isDailyDone, isLiveDay, playableDays, puzzleDayFor, puzzleNumber, releaseDay, resultGrid,
  type BuscaminasCard, type BuscaminasDay, type BuscaminasRound, type RoundResult,
} from "./buscaminas.logic";
import { clearRun, finishedScores, inProgressDays, loadRun, saveRun, streakFrom } from "./buscaminas.storage";
import { isTodayMissing, TodayMissingNote } from "@/features/wordgames/daily/TodayMissingNote";
import { BuscaminasLeaderboard } from "./BuscaminasLeaderboard";
import { RelatedGames } from "@/features/marketing/public/RelatedGames";
import { SignInLink } from "@/features/marketing/public/PublicLinks";
import { BuscaminasApiError, buscaminasApi, describeFailure, isNetworkFailure, type BuscaminasRun, type BuscaminasRunState } from "@/lib/repositories/buscaminas.repo";
import { buscaminasCopy, promptFor } from "./buscaminas.copy";
import { useStageSet } from "@/features/stage/set/stageSet";
import { SoloStage } from "@/features/wordgames/SoloStage";
import { buscaminasStage } from "./buscaminas.stage";
import { soloMinesView } from "./buscaminas.solo";
import { encodeShare } from "./buscaminas.share";
import { actionOf, trackActionError, trackActionRecovered, trackArchiveOpen, trackLoadError, trackReport, trackRoundEnd, trackRunComplete, trackRunStart, trackShare } from "./buscaminas.analytics";
import { PlayWithFriendButton } from "@/features/duel/PlayWithFriendButton";
import { labelColon } from "@/lib/i18n/typography";
import { ReportFlag, numbered } from "@/features/report";

const poppins = { fontFamily: "'Poppins', sans-serif" } as const;
// Boards come from the backend, which serves a day only once it is playable (future boards stay private).
const boardsUrl = `${API_BASE_URL}/api/v1/buscaminas/boards`;
const dayUrl = (day: string) => `${boardsUrl}/${day}`;
type View = "intro" | "play" | "end" | "archive";
/** A dropped connection usually comes back within a second or two: wait before re-syncing or resending. */
const RECOVERY_DELAY_MS = 800;
const LOAD_RETRY_DELAY_MS = 1500;
const BOARDS_RETRY_MS = 5_000;

/** Whether a re-synced run is exactly this move applied, and not progress made elsewhere (another tab). */
function moveLanded(key: string, before: BuscaminasRun, after: BuscaminasRun): boolean {
  if (after.run.id !== before.run.id || after.run.version !== before.run.version + 1) return false;
  const [b, a] = [before.state, after.state];
  if (key === "bank") return a.round === b.round && !b.settled && a.settled?.outcome === "banked";
  if (key === "next") return a.round === b.round + 1 || (a.done && !b.done);
  // A tap is keyed by the card id.
  return a.round === b.round && (a.picked.includes(key) || a.mine === key);
}

export function BuscaminasGame({ locale, onExit, onEvent, initialDay }: {
  locale: Locale;
  onExit?: () => void;
  onEvent?: (event: "start" | "complete" | "replay", detail?: EngineEventDetail) => void;
  /** A past day from the archive link (?dia=); ignored when it isn't playable yet. */
  initialDay?: string | null;
}) {
  const c = buscaminasCopy(locale);
  const [today, setToday] = useState(() => releaseDay());
  const [versions, setVersions] = useState<Record<string, number> | undefined>(undefined);
  /** The release day the index was read on: an index from before midnight says nothing about the new day. */
  const [indexDay, setIndexDay] = useState<string | null>(null);
  /** The list was asked for once, whatever came of it: before that nobody knows whether today's board is there. */
  const [listAsked, setListAsked] = useState(false);
  const todayMissing = isTodayMissing(versions, indexDay, today, LAUNCH_DAY);
  const days = useMemo(() => playableDays(today).filter((d) => !todayMissing || !versions || d in versions), [today, todayMissing, versions]);
  // An archive pick or a started board stays put; otherwise the screen follows today's puzzle across midnight.
  const [chosenDay, setChosenDay] = useState<string | null>(() => (initialDay && playableDays(releaseDay()).includes(initialDay) ? initialDay : null));
  const [lockedDay, setLockedDay] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const firstTodayRef = useRef(today);
  const startedRef = useRef(false);
  const replayPendingRef = useRef(false);
  const currentDayRef = useRef<string | null>(null);
  const currentOwnerRef = useRef<string | null>(null);
  /** True while the player and board a request was made for are still the ones on screen. */
  const stillCurrent = (requestOwner: string, requestDay: string) => currentOwnerRef.current === requestOwner && currentDayRef.current === requestDay;
  const authStatus = useAuthStore((s) => s.status);
  const userId = useAuthStore((s) => s.user?.id);
  const owner = authStatus === "authenticated" && userId ? userId : "guest";
  const liveDay = puzzleDayFor(today);
  // Nothing stored for today: the newest stored day opens, and the screen says it is an older one.
  const day = chosenDay ?? lockedDay ?? ((todayMissing ? days[0] : undefined) ?? defaultDayFor(today, owner !== "guest"));
  const live = isLiveDay(liveDay, today) && !todayMissing;
  const guestOnPastBoard = owner === "guest" && !isLiveDay(day, today) && live;
  const guestOnYesterday = guestOnPastBoard && day === addDays(liveDay, -1);
  // Guests can't open today's live board; they see it listed as needing an account instead.
  const openableDays = useMemo(() => (owner === "guest" && live ? days.filter((d) => d !== liveDay) : days), [days, live, liveDay, owner]);
  const authReady = authStatus !== "loading";
  const [attempt, setAttempt] = useState(0);
  const loadKey = `${day}#${attempt}#${owner}`;
  const [loaded, setLoaded] = useState<{ key: string; data: BuscaminasDay } | null>(null);
  const [failedKey, setFailedKey] = useState<string | null>(null);
  const content = loaded?.key === loadKey ? loaded.data : null;
  const loadFailed = failedKey === loadKey;
  /** The index holds no day at all and the board could not be had: today's is simply not there yet. */
  const noBoard = loadFailed && todayMissing && days.length === 0;
  const [run, setRun] = useState<BuscaminasRun | null>(null);
  const [view, setView] = useState<View>("intro");
  const [pending, setPending] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [boardRefresh, setBoardRefresh] = useState(0);
  const contentVersion = content?.contentVersion ?? 1;
  const state = run?.state ?? null;
  useEffect(() => { currentDayRef.current = day; }, [day]);
  // Signing in or out mid-visit is a new player: drop in-flight results and start a fresh funnel session.
  useEffect(() => {
    if (currentOwnerRef.current !== null && currentOwnerRef.current !== owner) {
      startedRef.current = false;
      replayPendingRef.current = false;
    }
    currentOwnerRef.current = owner;
  }, [owner]);
  // Leaving the game invalidates any start still in flight (no run or funnel event after exit).
  useEffect(() => () => { currentDayRef.current = null; }, []);

  useEffect(() => {
    const check = () => setToday(releaseDay());
    const timer = window.setInterval(check, 60_000);
    document.addEventListener("visibilitychange", check);
    window.addEventListener("focus", check);
    return () => { window.clearInterval(timer); document.removeEventListener("visibilitychange", check); window.removeEventListener("focus", check); };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    let retryTimer: number | undefined;
    const fresh = today !== firstTodayRef.current;
    // Asked again until it answers: today's board waits for the list of its own day.
    const read = () => {
      fetch(fresh ? `${boardsUrl}?r=${today}` : boardsUrl, { signal: controller.signal })
        .then((res) => (res.ok ? res.json() : null))
        .then((data: { days?: Record<string, number> } | null) => {
          if (!data?.days) throw new Error("boards");
          setVersions(data.days);
          setIndexDay(today);
          setListAsked(true);
        })
        .catch(() => {
          if (controller.signal.aborted) return;
          setListAsked(true);
          retryTimer = window.setTimeout(read, BOARDS_RETRY_MS);
        });
    };
    read();
    return () => { controller.abort(); window.clearTimeout(retryTimer); };
  }, [today]);

  const loadRetriedRef = useRef(new Set<string>());
  useEffect(() => {
    // The saved run belongs to a guest or an account; wait until we know which.
    if (!authReady) return;
    const controller = new AbortController();
    let retryTimer: number | undefined;
    // A retry after a content correction must not get the old board back from the HTTP cache.
    fetch(attempt > 0 ? `${dayUrl(day)}?r=${attempt}` : dayUrl(day), { signal: controller.signal, cache: attempt > 0 ? "no-store" : "default" })
      .then(async (res) => {
        if (!res.ok) throw Object.assign(new Error("load"), { status: res.status });
        const data = (await res.json()) as BuscaminasDay;
        const saved = loadRun(day, data.contentVersion ?? 1, owner);
        loadRetriedRef.current.delete(`${day}#${owner}`);
        setLoaded({ key: loadKey, data });
        setRun(saved);
        // A finished daily run reopens on its result; the extended challenge is resumed from there.
        setView(saved && isDailyDone(saved.state) ? "end" : "intro");
      })
      .catch((error: { name?: string; status?: number }) => {
        if (error?.name === "AbortError") return;
        // A dropped connection gets one quiet retry per board before the error screen.
        const retrying = error instanceof TypeError && !loadRetriedRef.current.has(`${day}#${owner}`);
        trackLoadError({ puzzleId: day, status: error?.status ?? null, retrying, ...describeFailure(error) });
        if (retrying) {
          loadRetriedRef.current.add(`${day}#${owner}`);
          retryTimer = window.setTimeout(() => setAttempt((n) => n + 1), LOAD_RETRY_DELAY_MS);
          return;
        }
        setFailedKey(loadKey);
      });
    return () => { controller.abort(); window.clearTimeout(retryTimer); };
  }, [attempt, authReady, day, loadKey, owner]);

  useEffect(() => {
    if (content && run) saveRun(day, contentVersion, run, owner);
  }, [content, contentVersion, day, owner, run]);

  const round = state && content ? content.rounds[state.round] ?? null : null;

  // Warm the next round's portraits while this one is played.
  useEffect(() => {
    const next = state ? content?.rounds[state.round + 1] : undefined;
    if (!next) return;
    const handle = window.setTimeout(() => next.cards.forEach((card) => { const img = new window.Image(); img.src = card.img; }), 600);
    return () => window.clearTimeout(handle);
  }, [content, state]);

  const { soundEnabled } = useUserPreferences();
  const cue = useCallback((name: "correctRanked" | "wrongAnswer") => { if (soundEnabled) playSfx(name); }, [soundEnabled]);

  /** Where a run picked up mid-session lands: its result once the daily run is over, unless the player is already in the extended rounds. */
  const landingView = (s: BuscaminasRunState): View =>
    s.done || (isDailyDone(s) && !(view === "play" && state && isDailyDone(state))) ? "end" : "play";

  const apply = (next: BuscaminasRun, r: BuscaminasRound | null) => {
    const settled = next.state.settled;
    if (settled && !state?.settled && r) {
      trackRoundEnd({ puzzleId: day, contentVersion, round: next.state.round + 1, difficulty: r.difficulty, outcome: settled.outcome, found: settled.found, points: settled.points });
      if (settled.outcome === "mine") cue("wrongAnswer");
      if (settled.outcome === "perfect") cue("correctRanked");
    }
    setRun(next);
    // Only a run that finishes on this screen counts as a completion (not reopening one that was already done).
    // The daily run is the game; finishing the optional extended rounds is tracked on its own.
    if (state && isDailyDone(next.state) && !isDailyDone(state)) {
      const daily = dailyResults(next.state);
      const dailyScore = dailyScoreOf(next.state);
      onEvent?.("complete", { score: dailyScore });
      trackRunComplete({ puzzleId: day, phase: "daily", ranked: next.state.ranked, score: dailyScore, perfects: daily.filter((x) => x.outcome === "perfect").length, mines: daily.filter((x) => x.outcome === "mine").length, rank: next.state.rank ?? null });
      if (next.state.ranked) setBoardRefresh((n) => n + 1);
      setView("end");
    } else if (next.state.done && state && !state.done) {
      trackRunComplete({ puzzleId: day, phase: "extended", ranked: next.state.ranked, score: next.state.score, perfects: next.state.results.filter((x) => x.outcome === "perfect").length, mines: next.state.results.filter((x) => x.outcome === "mine").length, rank: next.state.rank ?? null });
      setView("end");
    }
  };

  /** One server action at a time; a forked or outdated run is dropped and restarted from the server's copy. */
  const act = async (key: string, call: () => Promise<BuscaminasRun | null>, r: BuscaminasRound | null) => {
    if (pending) return;
    setPending(key);
    setNotice(null);
    const requestOwner = owner;
    const requestDay = day;
    try {
      let result: BuscaminasRun | null;
      let recoveredVia: "resync" | "retry" | null = null;
      try {
        result = await call();
      } catch (error) {
        if (!isNetworkFailure(error) || !stillCurrent(requestOwner, requestDay)) throw error;
        // No answer: the move may still have reached the server. Ask for the run, and resend only if it did not.
        trackActionError({ puzzleId: day, action: actionOf(key), status: null, code: null, ...describeFailure(error) });
        await new Promise((resolve) => window.setTimeout(resolve, RECOVERY_DELAY_MS));
        if (!stillCurrent(requestOwner, requestDay)) return;
        const before = run;
        const look = async (): Promise<{ seen: "landed" | "moved"; current: BuscaminasRun } | { seen: "unchanged" }> => {
          if (key === "start" || !before) return { seen: "unchanged" };
          const current = await buscaminasApi.start(requestDay, contentVersion, locale);
          if (moveLanded(key, before, current)) return { seen: "landed", current };
          if (current.run.id !== before.run.id || current.run.version > before.run.version) return { seen: "moved", current };
          return { seen: "unchanged" };
        };
        let found = await look();
        if (!stillCurrent(requestOwner, requestDay)) return;
        result = null;
        if (found.seen === "unchanged") {
          try {
            // The server's version check makes a resend safe: a move it already applied comes back as stale_state.
            result = await call();
            recoveredVia = "retry";
          } catch (resendError) {
            // The original request can land after the look: the resend then meets stale_state. Look once more.
            if (!(resendError instanceof BuscaminasApiError && resendError.message === "stale_state") || !stillCurrent(requestOwner, requestDay)) throw resendError;
            found = await look();
            if (!stillCurrent(requestOwner, requestDay)) return;
            if (found.seen === "unchanged") throw resendError;
          }
        }
        if (found.seen === "landed") {
          result = found.current;
          recoveredVia = "resync";
        } else if (found.seen === "moved") {
          // Progress made elsewhere: show it without counting it as this move.
          setRun(found.current);
          setView(landingView(found.current.state));
          return;
        }
      }
      // The player changed (sign-in/out) or left this board while the request was in flight.
      if (!stillCurrent(requestOwner, requestDay)) return;
      if (result) {
        apply(result, r);
        if (recoveredVia) trackActionRecovered({ puzzleId: day, action: actionOf(key), via: recoveredVia });
      }
    } catch (error) {
      if (!stillCurrent(requestOwner, requestDay)) return;
      trackActionError({ puzzleId: day, action: actionOf(key), status: error instanceof BuscaminasApiError ? error.status : null, code: error instanceof BuscaminasApiError ? error.message : null, ...describeFailure(error) });
      const code = error instanceof BuscaminasApiError ? error.message : null;
      const status = error instanceof BuscaminasApiError ? error.status : null;
      const newer = code === "stale_state" && run ? loadRun(day, contentVersion, owner) : null;
      if (code === "day_over") {
        // Argentine midnight passed mid-run: that board is closed (its token is useless), move on to today's.
        clearRun(day, owner);
        setToday((t) => (t > day ? t : addDays(day, 1)));
        setLockedDay(null);
        setChosenDay(null);
        setRun(null);
        setView("intro");
        setNotice(c.dayOver);
      } else if (code === "sign_in_for_today") {
        // Today's board needs an account: move the guest to yesterday's, the board the notice describes.
        clearRun(day, owner);
        setRun(null);
        if (days.includes(addDays(day, -1))) {
          setChosenDay(addDays(day, -1));
          setLockedDay(null);
        }
        setView("intro");
        setNotice(c.guestYesterday);
      } else if (status === 503) {
        setView(run ? view : "intro");
        setNotice(c.maintenance);
      } else if (code === "stale_state" && run && newer && newer.run.version > run.run.version) {
        // Another tab moved this run on: continue from its newer copy.
        setRun(newer);
        setView(landingView(newer.state));
      } else if (code === "stale_state" && run) {
        // Every run is a server row: re-sync from it.
        try {
          const current = await buscaminasApi.start(requestDay, contentVersion, locale);
          if (!stillCurrent(requestOwner, requestDay)) return;
          setRun(current);
          setView(landingView(current.state));
        } catch (resyncError) {
          if (!stillCurrent(requestOwner, requestDay)) return;
          setNotice(resyncError instanceof BuscaminasApiError && resyncError.status === 503 ? c.maintenance : c.actionError);
        }
      } else if (code === "too_many_runs") {
        setView("intro");
        setNotice(c.tooManyRuns);
      } else if (status === 409 || status === 401 || status === 403 || status === 404) {
        // 404: the run is gone (e.g. its guest session expired and was purged); retrying the same id never recovers.
        // Starting over is a new session, as when opening another day.
        replayPendingRef.current ||= startedRef.current;
        startedRef.current = false;
        clearRun(day, owner);
        setRun(null);
        setView("intro");
        setNotice(status === 409 ? c.restarted : c.sessionChanged);
        // The server holds a newer version of this day: reload the board so cards and answers match again.
        if (code === "content_changed") setAttempt((n) => n + 1);
      } else {
        setNotice(c.actionError);
      }
    } finally {
      setPending(null);
    }
  };

  /** Funnel events fire once a board is really open (resumed locally or confirmed by the server). */
  const markStarted = () => {
    if (replayPendingRef.current) { replayPendingRef.current = false; onEvent?.("replay"); }
    if (!startedRef.current) { startedRef.current = true; onEvent?.("start"); }
  };
  const start = () => {
    const requestedDay = day;
    const requestOwner = owner;
    setLockedDay(requestedDay);
    if (run) {
      if (!isDailyDone(run.state)) markStarted();
      trackRunStart({ puzzleId: requestedDay, contentVersion, ranked: run.state.ranked, resumed: true, round: run.state.round + 1 });
      setView(isDailyDone(run.state) ? "end" : "play");
      return;
    }
    void act("start", async () => {
      const fresh = await buscaminasApi.start(requestedDay, contentVersion, locale);
      // The player switched boards while this was in flight: never attach day A's run to day B.
      if (!stillCurrent(requestOwner, requestedDay)) return null;
      if (!isDailyDone(fresh.state)) markStarted();
      trackRunStart({ puzzleId: requestedDay, contentVersion, ranked: fresh.state.ranked, resumed: fresh.state.round > 0 || fresh.state.results.length > 0, round: fresh.state.round + 1 });
      setView(isDailyDone(fresh.state) ? "end" : "play");
      return fresh;
    }, null);
  };
  const auto = useAutoStart(day, { linkedDay: initialDay, onFirstScreen: view === "intro" });
  const startsItself = auto.due && view === "intro" && !notice && (!todayMissing || auto.chosen);
  useStartWhenSeen(startsItself && (listAsked || auto.chosen) && content !== null && pending === null, auto.chosen ? null : indexDay, () => { auto.spend(); start(); });
  const pick = (card: BuscaminasCard) => { if (run && round) void act(card.id, () => buscaminasApi.tap(run, card.id, locale), round); };
  const bank = () => { if (run && round) void act("bank", () => buscaminasApi.bank(run, locale), round); };
  const advance = () => {
    if (!run) return;
    void act("next", () => buscaminasApi.next(run, locale), null).then(() => scrollRef.current?.scrollTo?.({ top: 0 }));
  };
  const openDay = (target: string) => {
    trackArchiveOpen({ puzzleId: target, daysBack: days.indexOf(target) });
    // A finished day opens on its result: that is a look back, not a new session.
    if (target !== day && !(target in finishedScores([target], owner, versions))) {
      // Counted when this day's board is actually started, not on browsing.
      replayPendingRef.current ||= startedRef.current;
      startedRef.current = false;
    }
    setNotice(null);
    auto.arm(target);
    setChosenDay(target);
    setLockedDay(null);
    setView(target === day && state && isDailyDone(state) ? "end" : "intro");
  };

  const onStage = useMemo(() => (view === "play" && content && round && state ? soloMinesView(state, round, content.rounds.length) : null), [view, content, round, state]);
  const screen = (
    <div ref={scrollRef} className="fixed inset-0 z-40 flex flex-col overflow-y-auto bg-surface-page-alt bg-[url('/assets/bg-pattern.webp')] bg-cover bg-center text-white">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col px-4 pb-6 pt-3">
        {noBoard ? (
          <Centered>
            <TodayMissingNote locale={locale} day={null} />
            {onExit && <ExitLink label={c.exit} onExit={onExit} />}
          </Centered>
        ) : loadFailed ? (
          <Centered>
            <p className="text-center text-sm text-white/80">{c.loadError}</p>
            <button type="button" onClick={() => setAttempt((n) => n + 1)} className="mt-4 h-11 rounded-full bg-brand-yellow px-6 text-sm font-black uppercase text-black" style={poppins}>{c.retry}</button>
            {onExit && <ExitLink label={c.exit} onExit={onExit} />}
          </Centered>
        ) : !content ? (
          <Centered><p className="animate-pulse text-sm text-white/70">{c.loading}</p>{onExit && <ExitLink label={c.exit} onExit={onExit} />}</Centered>
        ) : view === "archive" ? (
          <Archive locale={locale} days={openableDays} lockedLiveDay={openableDays.length !== days.length ? liveDay : null} versions={versions} today={today} current={day} currentState={state} onBack={() => setView(state && isDailyDone(state) ? "end" : "intro")} onOpen={openDay} />
        ) : view === "end" && state ? (
          <EndScreen locale={locale} day={day} liveDay={live ? liveDay : null} todayMissing={todayMissing} guestOnYesterday={guestOnYesterday} state={state} days={days} versions={versions} boardRefresh={boardRefresh} totalRounds={content.rounds.length} onExtended={() => { setView("play"); scrollRef.current?.scrollTo?.({ top: 0 }); }} onArchive={() => setView("archive")} onExit={onExit} />
        ) : startsItself || (view === "intro" && pending === "start" && !notice) ? (
          <Centered><p className="animate-pulse text-sm text-white/70">{c.loading}</p>{onExit && <ExitLink label={c.exit} onExit={onExit} />}</Centered>
        ) : view === "intro" || !round || !state ? (
          <Intro locale={locale} number={puzzleNumber(day)} shortRun={(state ? dailyRoundsOf(state) : dailyRoundsFor(day)) < content.rounds.length} state={state} busy={pending === "start"} notice={notice} guestOnPastBoard={guestOnPastBoard} guestOnYesterday={guestOnYesterday} todayMissingDay={todayMissing ? day : null} onStart={start} onArchive={() => setView("archive")} onExit={onExit} />
        ) : (
          <Board locale={locale} content={content} round={round} state={state} pending={pending} notice={notice} onPick={pick} onBank={bank} onNext={advance} onExit={onExit} />
        )}
      </div>
    </div>
  );
  return onStage ? <SoloStage spec={buscaminasStage} view={onStage} run={`${owner}:${day}`} locale={locale}>{screen}</SoloStage> : screen;
}

function Centered({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-1 flex-col items-center justify-center">{children}</div>;
}

function ExitLink({ label, onExit }: { label: string; onExit: () => void }) {
  return <button type="button" onClick={onExit} className="mt-4 text-sm font-bold text-white/60 underline-offset-4 hover:text-white hover:underline">{label}</button>;
}

function Brand({ locale, className }: { locale: Locale; className?: string }) {
  const c = buscaminasCopy(locale);
  return (
    <p className={cn("font-black uppercase tracking-tight", className)} style={poppins}>
      {c.brandA} <span className="text-brand-yellow">{c.brandB}</span>
    </p>
  );
}

function Intro({ locale, number, shortRun, state, busy, notice, guestOnPastBoard, guestOnYesterday, todayMissingDay, onStart, onArchive, onExit }: { locale: Locale; number: number; shortRun: boolean; state: BuscaminasRunState | null; busy: boolean; notice: string | null; guestOnPastBoard: boolean; guestOnYesterday: boolean; todayMissingDay: string | null; onStart: () => void; onArchive: () => void; onExit?: () => void }) {
  const c = buscaminasCopy(locale);
  const inProgress = Boolean(state && (state.round > 0 || state.picked.length > 0 || state.results.length > 0));
  return (
    <div className="flex flex-1 flex-col">
      {onExit && (
        <button type="button" onClick={onExit} aria-label={c.exit} className="flex size-10 items-center justify-center rounded-full bg-white/10 hover:bg-white/20"><ArrowLeft className="size-5" /></button>
      )}
      <div className="flex flex-1 flex-col justify-center">
        <Brand locale={locale} className="text-3xl leading-none" />
        <p className="mt-2 text-sm font-bold text-white/60" style={poppins}>#{number}</p>
        {todayMissingDay && <TodayMissingNote locale={locale} day={todayMissingDay} className="mt-4" />}
        {guestOnPastBoard && notice !== buscaminasCopy(locale).guestYesterday && (
          <div className="mt-4 rounded-2xl border border-brand-yellow/60 bg-brand-yellow/10 px-4 py-3">
            <p className="text-sm text-white/90">{guestOnYesterday ? c.guestYesterday : c.board.guestPlay}</p>
            <SignInLink placement="buscaminas_intro" modeId="buscaminas" returnTo="/buscaminas" className="mt-2 inline-flex h-9 items-center rounded-full bg-brand-yellow px-4 text-xs font-black uppercase text-black hover:bg-brand-yellow-deep">{c.playToday}</SignInLink>
          </div>
        )}
        <GameStartArt slug="buscaminas" className="mt-5" />
        <ul className="mt-6 space-y-2.5">
          {(shortRun ? c.intro.lines : [c.intro.longRun, ...c.intro.lines.slice(1)]).map((line) => (
            <li key={line} className="flex gap-2.5 text-[15px] leading-snug text-white/85"><span aria-hidden className="mt-2 size-1.5 shrink-0 rounded-full bg-brand-yellow" />{line}</li>
          ))}
        </ul>
        {notice && <p role="alert" className="mt-6 rounded-xl bg-brand-red-soft/20 px-3 py-2 text-sm font-semibold text-white">{notice}</p>}
        <button type="button" onClick={onStart} disabled={busy} className="mt-8 h-14 rounded-full bg-brand-green text-base font-black uppercase tracking-wide text-white hover:bg-brand-green-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 disabled:opacity-60" style={poppins}>
          {busy ? c.loading : inProgress && state ? c.intro.resume(state.round + 1) : c.intro.start}
        </button>
        <PlayWithFriendButton game="buscaminas" locale={locale} className="mt-3" />
        <button type="button" onClick={onArchive} disabled={busy} className="mt-3 h-11 rounded-full bg-white/10 text-sm font-bold uppercase tracking-wide text-white/85 hover:bg-white/15 disabled:opacity-50" style={poppins}>{c.intro.past}</button>
        <p className="mt-4 text-center text-xs text-white/50">{c.intro.newBoard}</p>
      </div>
    </div>
  );
}

function Board({ locale, content, round, state, pending, notice, onPick, onBank, onNext, onExit }: {
  locale: Locale; content: BuscaminasDay; round: BuscaminasRound; state: BuscaminasRunState; pending: string | null; notice: string | null;
  onPick: (card: BuscaminasCard) => void; onBank: () => void; onNext: () => void; onExit?: () => void;
}) {
  const c = buscaminasCopy(locale);
  const onSet = useStageSet() !== null;
  const targets = TARGETS_PER_ROUND;
  const found = state.found;
  const settled = state.settled;
  const reveal = settled?.reveal;
  const total = content.rounds.length;
  // The daily run, then (opt-in) the extended challenge: each phase has its own counter and progress bar.
  const dailyTotal = Math.min(dailyRoundsOf(state), total);
  const extended = state.round >= dailyTotal;
  const phaseStart = extended ? dailyTotal : 0;
  const phaseEnd = extended ? total : dailyTotal;
  const [reported, setReported] = useState<string | null>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  useEffect(() => { if (settled) nextRef.current?.focus({ preventScroll: true }); }, [settled]);
  const report = () => {
    trackReport({ puzzleId: content.day, contentVersion: content.contentVersion ?? 1, round: state.round + 1, roundId: round.id, playerIds: round.cards.map((card) => card.id) });
    setReported(round.id);
  };
  const chip = { easy: "border-brand-green-light text-brand-green-light", medium: "border-brand-yellow text-brand-yellow", hard: "border-brand-orange text-brand-orange" }[round.difficulty];

  return (
    <div className="flex flex-1 flex-col">
      <header className="flex items-center gap-3">
        {onExit && (
          <button type="button" onClick={onExit} aria-label={c.exit} className="flex size-9 shrink-0 items-center justify-center rounded-full bg-white/10 hover:bg-white/20"><X className="size-4" /></button>
        )}
        <Brand locale={locale} className="min-w-0 flex-1 truncate text-[13px]" />
        <span className={cn("shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-black uppercase", chip)} style={poppins}>{c.difficulty[round.difficulty]}</span>
      </header>

      <div className="mt-3 flex items-center gap-3">
      <p className="shrink-0 text-xs font-black uppercase tabular-nums text-white/80" style={poppins}>{extended ? c.extendedRound(state.round + 1, total) : c.round(state.round + 1, dailyTotal)}</p>
      <ol className="flex flex-1 gap-1" aria-hidden>
        {content.rounds.slice(phaseStart, phaseEnd).map((r, j) => {
          const i = phaseStart + j;
          const result: RoundResult | null | undefined = i < state.results.length ? state.results[i] : i === state.round ? settled : undefined;
          return (
            <li key={r.id} className={cn("h-1.5 flex-1 rounded-full", result?.outcome === "perfect" ? "bg-brand-green-light" : result?.outcome === "banked" ? "bg-brand-yellow" : result?.outcome === "mine" ? "bg-brand-red-soft" : i === state.round ? "bg-white/60" : "bg-white/15")} />
          );
        })}
      </ol>
      </div>

      <motion.div key={round.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="mt-2 rounded-2xl border border-white/10 bg-white/[0.07] px-3 py-2 sm:px-4 sm:py-3">
        <h2 className="text-balance text-center text-[17px] font-black leading-snug" style={poppins}>{promptFor(round.prompt, locale)}</h2>
      </motion.div>

      <div className="mt-3 flex items-center gap-3">
        <p className="shrink-0 text-xs font-black uppercase tracking-wide text-white/70" style={poppins}>
          {c.found}{labelColon(locale)} <span className="text-brand-green-light">{found}</span> / {targets}
        </p>
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10">
          <div className="h-full rounded-full bg-brand-green-light transition-[width] duration-300" style={{ width: `${(found / targets) * 100}%` }} />
        </div>
      </div>

      <div className={cn("mt-3 grid grid-cols-4 gap-2", onSet && "max-[899px]:gap-1.5 max-[899px]:mt-2")}>
        {round.cards.map((card, index) => (
          <PlayerCard
            key={card.id}
            card={card}
            index={index}
            picked={state.picked.includes(card.id)}
            mine={state.mine === card.id}
            revealOk={Boolean(reveal?.ok.includes(card.id))}
            revealMine={Boolean(reveal?.mines.includes(card.id))}
            revealed={Boolean(settled)}
            checking={pending === card.id}
            locked={pending !== null}
            labels={{ mine: c.mineCard, fit: c.fitCard }}
            onPick={() => onPick(card)}
          />
        ))}
      </div>

      <div className={cn("mt-auto pt-4", onSet && "min-[900px]:sticky bottom-0 max-[899px]:pt-2 -mx-2 rounded-t-2xl min-[900px]:bg-slate-950 px-2 pb-1")}>
        {notice && <p role="alert" className="mb-2 rounded-xl bg-brand-red-soft/20 px-3 py-2 text-center text-sm font-semibold">{notice}</p>}
        {settled ? (
          <div className="flex flex-col gap-2">
            {!reveal && <p className="text-center text-[11px] text-white/55">{c.revealLater}</p>}
            <p className={cn("text-center text-sm font-black", settled.outcome === "mine" ? "text-brand-red-soft" : settled.outcome === "perfect" ? "text-brand-green-light" : "text-brand-yellow")} style={poppins} role="status">
              {settled.outcome === "mine" ? c.mine(settled.found) : settled.outcome === "perfect" ? c.perfect(settled.points) : c.banked(settled.points)}
            </p>
            <button ref={nextRef} type="button" onClick={onNext} disabled={pending !== null} className="disabled:opacity-60 h-14 rounded-full bg-brand-green text-base font-black uppercase tracking-wide text-white hover:bg-brand-green-deep" style={poppins}>
              {state.results.length + 1 >= phaseEnd ? c.finish : c.next}
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-1.5">
            <button type="button" onClick={onBank} disabled={found < 1 || pending !== null} className="min-h-12 py-2 sm:min-h-14 rounded-full bg-brand-yellow text-base font-black uppercase tracking-wide text-black transition-opacity hover:bg-brand-yellow-deep disabled:opacity-40" style={poppins}>
              {c.bank(found)}
            </button>
            {found < 1 && <p className={cn("text-center text-xs text-white/50", onSet && "max-[899px]:hidden")}>{c.bankHint}</p>}
          </div>
        )}
        <button type="button" onClick={report} disabled={reported === round.id} className="mx-auto mt-2.5 flex items-center gap-1.5 text-[11px] font-semibold text-white/45 hover:text-white/75 disabled:text-white/60">
          <Flag className="size-3" /> {reported === round.id ? c.reported : c.report}
        </button>
      </div>
    </div>
  );
}

function PlayerCard({ card, index, picked, mine, revealOk, revealMine, revealed, checking, locked, labels, onPick }: {
  card: BuscaminasCard; index: number; picked: boolean; mine: boolean; revealOk: boolean; revealMine: boolean; revealed: boolean; checking: boolean; locked: boolean;
  labels: { mine: string; fit: string }; onPick: () => void;
}) {
  const [failed, setFailed] = useState(false);
  // On a phone the wall above has the faces: the board is the same sixteen places as name keys.
  const onSet = useStageSet() !== null;
  const hit = picked && !mine;
  const missedTarget = revealed && !picked && revealOk;
  const hiddenMine = revealed && !picked && revealMine;
  const initials = card.name.split(/\s+/).map((part) => part[0]).join("").slice(0, 2);
  return (
    <motion.button
      type="button"
      onClick={() => { if (!picked && !revealed && !locked) onPick(); }}
      aria-disabled={picked || revealed || locked}
      aria-label={`${card.name}${hit ? " ✓" : mine || hiddenMine ? ` — ${labels.mine}` : missedTarget ? ` — ${labels.fit}` : ""}`}
      aria-pressed={picked}
      initial={{ opacity: 0, scale: 0.94 }}
      animate={mine ? { opacity: 1, scale: 1, x: [0, -5, 5, -4, 4, 0] } : { opacity: 1, scale: 1, x: 0 }}
      transition={mine ? { duration: 0.4 } : { delay: index * 0.015, duration: 0.18 }}
      whileTap={picked || revealed || locked ? undefined : { scale: 0.95 }}
      className={cn(
        "relative flex flex-col overflow-hidden rounded-xl border-2 bg-surface-page-deep text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70",
        hit ? "border-brand-green-light shadow-[0_0_14px_rgba(88,204,2,0.35)]"
          : mine ? "border-brand-red-soft shadow-[0_0_14px_rgba(255,75,75,0.45)]"
          : missedTarget ? "border-dashed border-brand-green-light/60 opacity-70"
          : hiddenMine ? "border-brand-red-soft/60 opacity-80"
          : checking ? "animate-pulse border-white/70"
          : "border-white/10 hover:border-white/35",
      )}
    >
      <div className={cn("relative w-full bg-white/[0.04]", onSet ? "aspect-[4/5] [@media(max-height:940px)]:aspect-[6/5] max-[899px]:absolute max-[899px]:inset-0 max-[899px]:aspect-auto max-[899px]:[&>img]:hidden" : "aspect-[4/5]")}>
        {failed ? (
          <div className={cn("flex size-full items-center justify-center text-lg font-black text-white/40", onSet && "max-[899px]:hidden")} style={poppins}>{initials}</div>
        ) : (
          <Image src={card.img} alt="" fill unoptimized sizes="96px" draggable={false} onError={() => setFailed(true)} className={cn("object-cover", mine && "saturate-50")} />
        )}
        {mine && <div className="absolute inset-0 bg-brand-red-soft/35" />}
        {(hit || mine || hiddenMine) && (
          <span className={cn("absolute right-1 top-1 flex size-5 items-center justify-center rounded-full", onSet && "max-[899px]:right-0.5 max-[899px]:top-0.5 max-[899px]:size-3.5", hit ? "bg-brand-green-light text-black" : "bg-brand-red-soft text-white")}>
            {hit ? <Check className="size-3.5" strokeWidth={3.5} /> : <Bomb className="size-3" strokeWidth={2.5} />}
          </span>
        )}
      </div>
      <span className={cn(onSet && "max-[899px]:relative max-[899px]:min-h-[42px] max-[899px]:w-full", onSet && (hit || mine || hiddenMine) && "max-[899px]:pt-4", "flex min-h-[26px] items-center justify-center px-1 py-0.5 text-center font-black uppercase leading-[1.1] [overflow-wrap:anywhere]", card.name.length > 11 || (onSet && card.name.length > 9) ? "text-[9px]" : "text-[10px]", hit ? "text-brand-green-light" : mine ? "text-brand-red-soft" : "text-white")} style={poppins}>{card.name}</span>
    </motion.button>
  );
}

function EndScreen({ locale, day, liveDay, todayMissing, guestOnYesterday, state, days, versions, boardRefresh, totalRounds, onExtended, onArchive, onExit }: { locale: Locale; day: string; liveDay: string | null; todayMissing: boolean; guestOnYesterday: boolean; state: BuscaminasRunState; days: string[]; versions?: Record<string, number>; boardRefresh: number; totalRounds: number; onExtended: () => void; onArchive: () => void; onExit?: () => void }) {
  const rankedDay = day === liveDay;
  const c = buscaminasCopy(locale);
  // The result is the daily run's: its score, squares and share. The extended challenge is offered (or summed up) below.
  const results: RoundResult[] = dailyResults(state);
  const score = dailyScoreOf(state);
  // Days before the short daily run rank the whole board: no extended part, score out of 300.
  const dailyTotal = Math.min(dailyRoundsOf(state), totalRounds);
  const extendedLeft = !state.done && totalRounds > dailyTotal;
  const extendedStarted = state.round > dailyTotal || state.picked.length > 0 || Boolean(state.settled);
  const extendedPlayed = extendedRoundsPlayed(state);
  // The extended challenge's own points and rounds: the whole run minus the daily run.
  const extendedSummary = state.done && extendedPlayed > 0 ? c.end.extendedScore(state.score - score, extendedPlayed) : null;
  // Rounds still ahead, the one in progress included (15 before the extended challenge starts).
  const extendedRemaining = totalRounds - Math.max(state.round, dailyTotal);
  const perfects = results.filter((r) => r.outcome === "perfect").length;
  const mines = results.filter((r) => r.outcome === "mine").length;
  const number = puzzleNumber(day);
  const grid = resultGrid(results);
  // This day's result may not be persisted yet when the screen first renders.
  const owner = useAuthStore((s) => (s.status === "authenticated" && s.user?.id ? s.user.id : "guest"));
  const streak = useMemo(() => streakFrom(days, { ...finishedScores(days, owner, versions), [day]: score }), [day, days, owner, score, versions]);
  const [copied, setCopied] = useState(false);
  const guest = useAuthStore((s) => s.status) !== "authenticated";
  const sharePath = `/r/${encodeShare(number, results, locale)}`;
  const shareUrl = typeof window === "undefined" ? sharePath : `${window.location.origin}${sharePath}`;
  const text = c.shareText(number, score, extendedSummary ? `${grid}\n${extendedSummary}` : grid, shareUrl);
  const canNativeShare = typeof navigator !== "undefined" && typeof navigator.share === "function";
  const self = findPublicGameByModeId("buscaminas");

  const whatsapp = () => {
    trackShare({ puzzleId: day, method: "whatsapp", result: "attempted", score });
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
  };
  const native = async () => {
    try {
      await navigator.share({ text });
      trackShare({ puzzleId: day, method: "native", result: "succeeded", score });
    } catch (error) {
      trackShare({ puzzleId: day, method: "native", result: (error as { name?: string })?.name === "AbortError" ? "cancelled" : "failed", score });
    }
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
      trackShare({ puzzleId: day, method: "copy", result: "succeeded", score });
    } catch {
      trackShare({ puzzleId: day, method: "copy", result: "failed", score });
    }
  };
  const isToday = day === days[0] && !todayMissing;

  return (
    <div className="flex flex-1 flex-col">
      {onExit && (
        <button type="button" onClick={onExit} aria-label={c.exit} className="flex size-10 items-center justify-center rounded-full bg-white/10 hover:bg-white/20"><ArrowLeft className="size-5" /></button>
      )}
      {todayMissing && <TodayMissingNote locale={locale} day={day} className="mt-3" />}
      <div className="mt-2 rounded-3xl bg-brand-blue p-5 text-center">
        <Brand locale={locale} className="text-lg" />
        <p className="text-xs font-bold text-white/70" style={poppins}>#{number}{dailyTotal < totalRounds ? ` · ${c.end.daily}` : ""}</p>
        <p className="mt-4 text-6xl font-black tabular-nums" style={poppins}>{score}</p>
        <p className="text-xs font-bold uppercase tracking-wide text-white/70">{c.end.score} · {c.end.of(dailyMaxScore(dailyTotal))}</p>
        {state.ranked && state.rank ? (
          <p className="mx-auto mt-3 w-fit rounded-full bg-brand-yellow px-4 py-1 text-sm font-black text-black" style={poppins}>{c.board.rank(state.rank)}</p>
        ) : (
          <p className="mt-3 text-xs text-white/70">{guest && !todayMissing ? (guestOnYesterday ? c.guestYesterday : c.board.guestPlay) : rankedDay ? null : c.board.unranked}</p>
        )}
        <p aria-hidden className="mt-4 whitespace-pre text-xl leading-snug tracking-[0.12em]">{grid}</p>
        <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
          <Stat label={c.end.perfects} value={String(perfects)} />
          <Stat label={c.end.mines} value={String(mines)} />
          <Stat label={c.end.streak} value={c.end.days(streak)} />
        </dl>
        {extendedSummary && <p className="mt-3 text-xs font-bold text-white/75">{extendedSummary}</p>}
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2">
        <button type="button" onClick={whatsapp} className="col-span-2 flex h-14 items-center justify-center gap-2 rounded-full bg-brand-green text-base font-black uppercase tracking-wide text-white hover:bg-brand-green-deep" style={poppins}>
          <Share2 className="size-5" /> {c.end.whatsapp}
        </button>
        {canNativeShare && (
          <button type="button" onClick={native} className="flex h-11 items-center justify-center gap-2 rounded-full bg-white/10 text-sm font-bold uppercase text-white hover:bg-white/15" style={poppins}>
            <Share2 className="size-4" /> {c.end.share}
          </button>
        )}
        <button type="button" onClick={copy} className={cn("flex h-11 items-center justify-center gap-2 rounded-full bg-white/10 text-sm font-bold uppercase text-white hover:bg-white/15", !canNativeShare && "col-span-2")} style={poppins}>
          <Copy className="size-4" /> {copied ? c.end.copied : c.end.copy}
        </button>
      </div>

      {extendedLeft && (
        <div className="mt-4 rounded-2xl border border-brand-yellow/50 bg-brand-yellow/10 px-4 py-3">
          <p className="text-sm font-black uppercase" style={poppins}>{c.end.extendedTitle}</p>
          <p className="mt-1 text-sm text-white/80">{c.end.extendedHint(extendedRemaining)}</p>
          <button type="button" onClick={onExtended} className="mt-3 h-11 w-full rounded-full bg-brand-yellow text-sm font-black uppercase tracking-wide text-black hover:bg-brand-yellow-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70" style={poppins}>
            {extendedStarted ? c.end.extendedResume(state.round + 1) : c.end.extendedStart}
          </button>
        </div>
      )}

      {isToday && <p className="mt-3 text-center text-sm text-white/60">{c.end.comeBack}</p>}
      <PlayWithFriendButton game="buscaminas" locale={locale} className="mt-3" />
      <button type="button" onClick={onArchive} className="mt-3 h-11 rounded-full border border-white/15 text-sm font-bold uppercase tracking-wide text-white/85 hover:bg-white/10" style={poppins}>{c.end.past}</button>
      <ReportFlag target={{ game: "buscaminas", place: "daily", context: day }} locale={locale} items={numbered(state.results.length)} className="mx-auto mt-2" />

      {liveDay && <BuscaminasLeaderboard locale={locale} day={liveDay} refreshKey={boardRefresh} placement="end" className="mt-4" />}

      <RelatedGames game={self} locale={locale} title={c.end.more} />
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-black/20 px-2 py-2">
      <dt className="text-[10px] font-bold uppercase leading-tight text-white/60">{label}</dt>
      <dd className="mt-0.5 text-lg font-black tabular-nums" style={poppins}>{value}</dd>
    </div>
  );
}

function Archive({ locale, days, lockedLiveDay, versions, today, current, currentState, onBack, onOpen }: { locale: Locale; days: string[]; lockedLiveDay: string | null; versions?: Record<string, number>; today: string; current: string; currentState: BuscaminasRunState | null; onBack: () => void; onOpen: (day: string) => void }) {
  const c = buscaminasCopy(locale);
  const owner = useAuthStore((s) => (s.status === "authenticated" && s.user?.id ? s.user.id : "guest"));
  const scores = useMemo(() => finishedScores(days, owner, versions), [days, owner, versions]);
  const unfinished = useMemo(() => inProgressDays(days, owner, versions), [days, owner, versions]);
  const todayPuzzle = puzzleDayFor(today);
  return (
    <div className="flex flex-1 flex-col">
      <button type="button" onClick={onBack} aria-label={c.archive.back} className="flex size-10 items-center justify-center rounded-full bg-white/10 hover:bg-white/20"><ArrowLeft className="size-5" /></button>
      <h2 className="mt-3 text-2xl font-black uppercase" style={poppins}>{c.archive.title}</h2>
      {lockedLiveDay && (
        <div className="mt-4 flex items-center justify-between gap-3 rounded-2xl border border-brand-yellow/60 bg-brand-yellow/10 px-4 py-3">
          <span className="font-black" style={poppins}>#{puzzleNumber(lockedLiveDay)} <span className="ml-2 text-xs font-bold text-white/55">{c.archive.today}</span></span>
          <SignInLink placement="buscaminas_archive" modeId="buscaminas" returnTo="/buscaminas" className="inline-flex h-9 items-center rounded-full bg-brand-yellow px-4 text-xs font-black uppercase text-black hover:bg-brand-yellow-deep">{c.playToday}</SignInLink>
        </div>
      )}
      <ul className="mt-4 flex flex-col gap-2">
        {days.map((d) => {
          const score = d === current && currentState && isDailyDone(currentState) ? dailyScoreOf(currentState) : scores[d];
          const started = (d === current && currentState && !isDailyDone(currentState)) || unfinished.has(d);
          return (
            <li key={d}>
              <button type="button" onClick={() => onOpen(d)} className={cn("flex w-full items-center justify-between rounded-2xl border px-4 py-3 text-left hover:bg-white/10", d === current ? "border-brand-yellow bg-white/[0.08]" : "border-white/10 bg-white/[0.05]")}>
                <span className="font-black" style={poppins}>#{puzzleNumber(d)} <span className="ml-2 text-xs font-bold text-white/55">{d === todayPuzzle ? c.archive.today : d}</span></span>
                <span className={cn("text-sm font-bold", score !== undefined ? "text-brand-green-light" : "text-white/45")}>{score !== undefined ? c.archive.played(score) : started ? c.archive.inProgress : c.archive.notPlayed}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

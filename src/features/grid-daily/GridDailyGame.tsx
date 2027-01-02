"use client";

import { FormEvent, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { LoaderCircle, X } from "lucide-react";
import { SEASON_3_ENABLED } from "@/lib/config";
import { RankEmblem } from "@/components/shared/RankEmblem";
import { TierFrameAvatar } from "@/components/TierFrameAvatar";
import { useTierLabel } from "@/hooks/useTierLabel";
import { AvatarDisplay } from "@/components/AvatarDisplay";
import {
  FOOTBALL_GRID_COPY,
  FootballGridTurnPanel,
  GridRulesPanel,
  MatchBoard,
} from "@/features/football-grid/FootballGridFlowScreen";
import { rememberPostAuthRedirect } from "@/lib/auth/postAuthRedirect";
import { DailyGameApiError } from "@/lib/repositories/dailyGameApi";
import type { Locale } from "@/lib/i18n/messages";
import type { FootballGridCommandResultPayload, FootballGridState } from "@/lib/realtime/socket.types";
import { useAuthStore } from "@/stores/auth.store";
import { useAuthPromptStore } from "@/stores/authPrompt.store";
import { cn } from "@/lib/utils";
import { smallTableLine, tableCountry } from "@/features/wordgames/daily/countryTable";
import { gridDailyApi, type GridDailyBoard, type GridDailyRun } from "./gridDaily.api";
import { fillDaily, GRID_DAILY_COPY } from "./gridDaily.copy";
import { boardHeading, TodayMissingNote } from "@/features/wordgames/daily/TodayMissingNote";
import { candidateDays, CONTENT_START, elapsedFromSpeed, formatClock, missLanded, puzzleNumber, refusalKey, releaseDay, shareGrid, TOTAL_CELLS } from "./gridDaily.logic";
import { criterionLabel } from "@/features/football-grid/criterionLabel";
import { localizedPlayerName } from "@/lib/football-grid/playerName";
import type { GridMiss } from "@/features/football-grid/stage/GridWallStage";
import { GRID_WALL_WIN_HOLD_MS } from "@/features/football-grid/stage/gridWall";
import type { StageTierChoice } from "@/features/stage/stageTier";
import { KICK_LAND_MS } from "@/features/stage/stageTiming";
import { DailyGridStage, HiddenBoard, hiddenState } from "./DailyGridStage";
import { ReportFlag } from "@/features/report";

const SELF = "daily-me";
/** A run past the hour has no exact time on the board. */
const rowTime = (speed: number): string => { const seconds = elapsedFromSpeed(speed); return seconds === null ? "60:00+" : formatClock(seconds * 1_000); };
type Feedback = FootballGridCommandResultPayload["outcome"] | undefined;
/** The last name a square refused, which the player may report as right ("Think this is right?"). */
type Refusal = { cellIndex: number; text: string; status: "idle" | "sending" | "sent" | "failed" };
type Load = { kind: "loading" } | { kind: "unavailable" } | { kind: "signin" } | { /** A shared link's day cannot be played any more, or not yet. */ kind: "gone" } | { kind: "ready"; day: string; run: GridDailyRun; /** The server has begun a day it holds no board for. */ todayMissing: boolean };

function boardState(run: GridDailyRun, locale: Locale): FootballGridState | null {
  if (!run.board) return null;
  return {
    matchId: `daily:${run.state.day}`,
    status: run.state.done ? "completed" : "active",
    phase: run.state.done ? "terminal" : "turn",
    board: run.board,
    players: [
      { userId: SELF, seat: 1, isBot: false, handoffAcknowledged: true, ready: true, noActionTimeouts: 0, pauseBudgetRemainingMs: 0 },
      { userId: "daily-none", seat: 2, isBot: false, handoffAcknowledged: true, ready: true, noActionTimeouts: 0, pauseBudgetRemainingMs: 0 },
    ],
    openerUserId: SELF,
    currentPlayerUserId: run.state.done ? null : SELF,
    winnerUserId: null,
    turnNumber: run.run.version,
    stateVersion: run.run.version,
    claims: run.state.cells.flatMap((cell, cellIndex) => (cell ? [{
      cellIndex,
      footballPlayerId: cell.playerId,
      displayName: localizedPlayerName(locale, cell.name, cell),
      imageUrl: cell.imageUrl,
      claimantUserId: SELF,
      turnNumber: 0,
    }] : [])),
    phaseDeadlineAt: null,
    turnDeadlineAt: null,
    turnRemainingMs: null,
    pausedAt: null,
    reconnectDeadlineAt: null,
    completionReason: null,
  };
}

/** Time since the kick-off; frozen at the finish. Zero until the kick-off. */
function useElapsed(startedAt: number | null, finishedAt: number | null, clockOffsetMs: number): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (startedAt === null || finishedAt !== null) return;
    const interval = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(interval);
  }, [finishedAt, startedAt]);
  if (startedAt === null) return 0;
  return Math.max(0, (finishedAt ?? now + clockOffsetMs) - startedAt);
}

/** The day's page, on the board it was played on. */
const linkTo = (day: string, country: string) => `/daily-grid?dia=${day}&c=${country}`;
/** The player asks for today's own: a reload, or the address opened in another browser, is for that one too. */
const leaveLink = () => window.history.replaceState(window.history.state, "", window.location.pathname);

export function GridDailyGame({ locale, initialDay, initialCountry, onExit, api = gridDailyApi, tier }: { locale: Locale; initialDay?: string | null; /** Whose board a shared link opens. */ initialCountry?: string | null; onExit: () => void; /** The dev page's board in place of the server. */ api?: typeof gridDailyApi; tier?: StageTierChoice }) {
  const tierLabelOf = useTierLabel();
  const copy = GRID_DAILY_COPY[locale];
  const gridCopy = FOOTBALL_GRID_COPY[locale];
  const authStatus = useAuthStore((state) => state.status);
  const myId = useAuthStore((state) => state.user?.id);
  const openAuthPrompt = useAuthPromptStore((state) => state.open);
  const member = authStatus === "authenticated";
  const [load, setLoad] = useState<Load>({ kind: "loading" });
  const [selectedCell, setSelectedCell] = useState<number | null>(null);
  const [answer, setAnswer] = useState("");
  const [feedback, setFeedback] = useState<Feedback>(undefined);
  const [pending, setPending] = useState(false);
  const [confirmFinish, setConfirmFinish] = useState(false);
  const [kickOffFailed, setKickOffFailed] = useState(false);
  /** The last guess was refused because the run had moved on elsewhere (another tab): nothing was spent. */
  const [movedElsewhere, setMovedElsewhere] = useState(false);
  const [refusal, setRefusal] = useState<Refusal | null>(null);
  /** The last guess that spent a try without filling its square: the ball that comes back off the wall. */
  const [miss, setMiss] = useState<GridMiss | null>(null);
  /** On the goal wall the result waits for the last shot (and, with all nine filled, for the celebration). */
  const [settling, setSettling] = useState(false);
  const settleTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(settleTimer.current), []);
  /** The name typed was already refused for this square on this device: it was not sent, so nothing was spent. */
  const [repeatTried, setRepeatTried] = useState<false | "tried" | "maybe">(false);
  /**
   * Names that spent a guess on a square in this load without filling it (see refusalKey), and why: the same name
   * never costs a second guess there. Only a "wrong" one can be reported (an already-used footballer is not a dispute).
   */
  /** Names each square refused ("wrong" / "used"), and "maybe": a guess whose answer was lost and that may have landed. */
  const refusedKeys = useRef(new Map<string, "wrong" | "used" | "maybe">());
  /** data: null = the rankings could not be fetched (the player can ask again). */
  const [loadedBoard, setBoard] = useState<{ day: string; data: GridDailyBoard | null } | null>(null);
  const [boardAttempt, setBoardAttempt] = useState(0);
  const finishButton = useRef<HTMLButtonElement | null>(null);
  const [copied, setCopied] = useState(false);
  // The server stamps the first guess with its own clock; the timer follows that clock, not this device's.
  const clockOffset = useRef(0);
  const pendingRef = useRef(false);
  /** Changes with every (re)load: an answer to an earlier load, or for another day, is dropped. */
  const generation = useRef(0);

  /** What a shared link names, until the player asks for today's own instead. */
  const [ownDay, setOwnDay] = useState(false);
  /** They signed in to play today's: the page stays the same one, and the friend's day it was opened with is no longer asked for. */
  const [forToday, setForToday] = useState(false);
  const plain = ownDay || (forToday && member);
  const named = plain ? null : initialDay;
  const exact = useMemo(() => (!plain && initialDay && initialCountry ? { day: initialDay, country: initialCountry } : null), [plain, initialDay, initialCountry]);

  const open = useCallback(async () => {
    const mine = ++generation.current;
    setLoad({ kind: "loading" });
    setKickOffFailed(false);
    setMovedElsewhere(false);
    setSelectedCell(null);
    setAnswer("");
    setFeedback(undefined);
    setRefusal(null);
    setMiss(null);
    window.clearTimeout(settleTimer.current);
    setSettling(false);
    setRepeatTried(false);
    refusedKeys.current = new Map();
    if (exact) {
      // Exactly the day and the board of the link: no list of days is asked, which can be some minutes old, and no other day is opened.
      try {
        const run = await api.start(exact.day, locale, exact.country);
        if (mine !== generation.current) return;
        clockOffset.current = run.serverNow - Date.now();
        setLoad({ kind: "ready", day: exact.day, run, todayMissing: false });
      } catch (error) {
        if (mine !== generation.current) return;
        const refused = error instanceof DailyGameApiError && error.message === "sign_in_for_today";
        setLoad({ kind: refused ? "signin" : error instanceof DailyGameApiError && error.status === 404 ? "gone" : "unavailable" });
      }
      return;
    }
    try {
      const { days } = await api.boards(locale);
      const candidates = candidateDays(days, member, releaseDay());
      const wanted = named && days[named] ? [named, ...candidates.filter((day) => day !== named)] : candidates;
      let refused = false;
      for (const day of wanted) {
        try {
          const run = await api.start(day, locale);
          if (mine !== generation.current) return;
          clockOffset.current = run.serverNow - Date.now();
          // By the server's clock: a device running ahead must not announce a missing day.
          const serverToday = releaseDay(new Date(run.serverNow));
          setLoad({ kind: "ready", day, run, todayMissing: serverToday >= CONTENT_START && !(serverToday in days) });
          return;
        } catch (error) {
          // A guest is refused the day still open on the server's clock: the next candidate is an older day.
          if (!(error instanceof DailyGameApiError && error.message === "sign_in_for_today")) throw error;
          refused = true;
          // The day a link names: they are told so, and no older one opens in its place.
          if (day === named) break;
        }
      }
      // Every listed day is still open and this visitor is a guest: what they need is an account, not a retry.
      if (mine === generation.current) setLoad({ kind: refused ? "signin" : "unavailable" });
    } catch {
      if (mine === generation.current) setLoad({ kind: "unavailable" });
    }
  }, [api, exact, named, locale, member]);

  useEffect(() => {
    if (authStatus === "loading") return;
    void open();
  }, [authStatus, open]);

  const run = load.kind === "ready" ? load.run : null;
  const day = load.kind === "ready" ? load.day : null;
  const done = run?.state.done ?? false;
  const country = run?.country;

  useEffect(() => {
    if (!day || !done) return;
    let cancelled = false;
    api.leaderboard(day, locale, country).then((data) => { if (!cancelled) setBoard({ day, data }); }, () => { if (!cancelled) setBoard({ day, data: null }); });
    return () => { cancelled = true; };
  }, [api, boardAttempt, country, day, done, locale, myId]);

  // A finished grid left open overnight: when the player comes back to the tab on a new day, that day's grid loads.
  useEffect(() => {
    if (!day || !done || !member || named) return;
    const onVisible = () => { if (document.visibilityState === "visible" && releaseDay() > day) void open(); };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [day, done, member, named, open]);

  // The Kick off button is gone once the run has started, however that came about (the press, a lost answer
  // recovered, another tab): keyboard focus moves to the board that replaced it.
  const onIntro = load.kind === "ready" && run !== null && !done && run.state.startedAt === null;
  const leftIntro = useRef(false);
  useEffect(() => {
    if (onIntro) { leftIntro.current = true; return; }
    if (!leftIntro.current) return;
    leftIntro.current = false;
    if (load.kind !== "ready") return;
    const frame = window.requestAnimationFrame(() => document.querySelector<HTMLElement>('[data-grid-anchor^="cell-"]:not([disabled])')?.focus());
    return () => window.cancelAnimationFrame(frame);
  }, [load.kind, onIntro]);

  // Rankings fetched for another day are never shown under this one.
  const boardEntry = loadedBoard && loadedBoard.day === day ? loadedBoard : null;
  const board = boardEntry?.data ?? null;
  // A country's own table: its name stands on it, and with few people it is one line instead of an almost empty list.
  const ofCountry = board ? tableCountry(board, locale) : "";
  const small = board && smallTableLine(board, locale, { count: (n) => fillDaily(copy.players, { n }), empty: copy.empty });
  const boardFailed = boardEntry !== null && boardEntry.data === null;
  const elapsed = useElapsed(run?.state.startedAt ?? null, run?.state.finishedAt ?? null, clockOffset.current);
  const state = useMemo(() => {
    if (!run) return null;
    // Before the kick-off there is no board to show; the goal wall stands there with its squares covered.
    return boardState(run, locale) ?? (SEASON_3_ENABLED ? hiddenState(run.state.day, SELF) : null);
  }, [locale, run]);

  /** Shows a run the server returned for this load of this day; anything else arrived too late to matter. */
  const apply = (next: GridDailyRun, mine: number): boolean => {
    if (mine !== generation.current || load.kind !== "ready" || next.state.day !== load.day) return false;
    clockOffset.current = next.serverNow - Date.now();
    setLoad({ ...load, run: next });
    return true;
  };

  /**
   * The server's copy of the run wins: after a refused move, or one whose answer never arrived, the screen shows
   * what the server holds and the sheet closes (the cell may have been filled from another tab).
   */
  const resync = async (mine: number): Promise<GridDailyRun | null> => {
    if (load.kind !== "ready" || mine !== generation.current) return null;
    setSelectedCell(null);
    setAnswer("");
    setFeedback(undefined);
    try {
      // The board on screen, should the server not find this run any more; else the one the link names.
      const board = load.run.country ?? exact?.country;
      const fresh = await api.start(load.day, locale, ...(board ? [board] : []));
      return apply(fresh, mine) ? fresh : null;
    } catch {
      if (mine === generation.current) setLoad({ kind: "unavailable" });
      return null;
    }
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!run || !day || selectedCell === null || pendingRef.current || !answer.trim()) return;
    const text = answer.trim();
    const cellIndex = selectedCell;
    setMovedElsewhere(false);
    // Typed again for the same square (the tester lost two guesses to one disputed name): not sent, nothing spent.
    // The sheet closes so the notice, and for a refused name the report, are in view rather than under its overlay.
    const tried = refusedKeys.current.get(refusalKey(cellIndex, text));
    // A lost guess that may have counted is only a warning: shown once, then the next send goes through, since it was
    // never judged (another tab's miss looks exactly the same from here) and could be right.
    if (tried === "maybe") {
      refusedKeys.current.delete(refusalKey(cellIndex, text));
      setFeedback(undefined);
      setRepeatTried("maybe");
      setSelectedCell(null); // the notice sits under the answer sheet's overlay otherwise
      return;
    }
    if (tried) {
      setFeedback(undefined);
      setRepeatTried("tried");
      setSelectedCell(null);
      setAnswer("");
      if (tried === "wrong") {
        setRefusal((current) => (current && current.cellIndex === cellIndex && refusalKey(cellIndex, current.text) === refusalKey(cellIndex, text) ? current : { cellIndex, text, status: "idle" }));
      }
      return;
    }
    setRepeatTried(false);
    const mine = generation.current;
    pendingRef.current = true;
    setPending(true);
    try {
      const result = await api.guess({ day, runId: run.run.id, version: run.run.version, cellIndex, text }, locale);
      if (!apply(result, mine)) return;
      setFeedback(result.outcome);
      if (SEASON_3_ENABLED && result.state.done) {
        setSettling(true);
        settleTimer.current = window.setTimeout(() => setSettling(false), result.state.score === TOTAL_CELLS ? GRID_WALL_WIN_HOLD_MS : KICK_LAND_MS + 1_200);
      }
      if (result.outcome === "wrong" || result.outcome === "already_used") setMiss({ key: `${result.run.id}:${result.run.version}`, userId: SELF, cell: cellIndex, ...(result.outcome === "already_used" ? { used: { cell: null } } : {}) });
      if (result.outcome === "wrong") {
        refusedKeys.current.set(refusalKey(cellIndex, text), "wrong");
        setRefusal({ cellIndex, text, status: "idle" });
      } else if (result.outcome === "already_used") {
        refusedKeys.current.set(refusalKey(cellIndex, text), "used");
      }
      if (result.outcome !== "ambiguous") { setSelectedCell(null); setAnswer(""); }
    } catch (error) {
      // Refused, or no answer at all (the guess may have landed): either way the server's run is the truth.
      const stale = error instanceof DailyGameApiError && error.message === "stale_state";
      const fresh = await resync(mine);
      // The screen quietly catching up would leave the player wondering where the guess went.
      if (stale && fresh && mine === generation.current) setMovedElsewhere(true);
      // The answer was lost and a guess was spent with nothing else changing: it probably missed. The run does not
      // record which name missed where, so warn before this name is sent again (it is not blocked: the spent guess
      // could be another tab's).
      if (!stale && fresh && mine === generation.current && missLanded(run.state, fresh.state, cellIndex)) {
        refusedKeys.current.set(refusalKey(cellIndex, text), "maybe");
      }
    } finally {
      pendingRef.current = false;
      setPending(false);
    }
  };

  const kickOff = async () => {
    if (!run || pendingRef.current) return;
    const mine = generation.current;
    pendingRef.current = true;
    setPending(true);
    setKickOffFailed(false);
    try {
      apply(await api.kickOff({ runId: run.run.id, version: run.run.version }, locale), mine);
    } catch {
      // The kick-off may have landed all the same (a lost answer, or another tab made it): only a run the server
      // still holds as not started is a failure to tell the player about.
      const fresh = await resync(mine);
      // Still this load: a page that has moved on to another day or account must not inherit the message.
      if (mine === generation.current && fresh && fresh.state.startedAt === null && !fresh.state.done) setKickOffFailed(true);
    } finally {
      pendingRef.current = false;
      setPending(false);
    }
  };

  const finish = async () => {
    if (!run || pendingRef.current) return;
    const mine = generation.current;
    pendingRef.current = true;
    setPending(true);
    setConfirmFinish(false);
    try {
      if (apply(await api.finish({ runId: run.run.id, version: run.run.version }, locale), mine)) setSelectedCell(null);
    } catch {
      await resync(mine);
    } finally {
      pendingRef.current = false;
      setPending(false);
    }
  };

  const report = async () => {
    if (!day || !refusal || refusal.status === "sending" || refusal.status === "sent") return;
    const mine = generation.current;
    const sent = refusal;
    setRefusal({ ...sent, status: "sending" });
    const ok = await api.report({ day, cellIndex: sent.cellIndex, text: sent.text }, locale);
    if (mine !== generation.current) return;
    setRefusal((current) => (current && current.cellIndex === sent.cellIndex && current.text === sent.text ? { ...current, status: ok ? "sent" : "failed" } : current));
  };

  const share = async () => {
    if (!run || !day) return;
    const text = fillDaily(copy.shareText, {
      n: puzzleNumber(day),
      score: run.state.score,
      time: formatClock(elapsed),
      grid: shareGrid(run.state.cells),
      url: `${window.location.origin}${country ? linkTo(day, country) : "/daily-grid"}`,
    });
    try {
      if (navigator.share) await navigator.share({ text });
      else { await navigator.clipboard.writeText(text); setCopied(true); window.setTimeout(() => setCopied(false), 2_000); }
    } catch { /* the share sheet was dismissed */ }
  };

  // The pieces both looks share: the plain page, and the goal wall with them under it.
  const missingNote = load.kind === "ready" && load.todayMissing ? <TodayMissingNote locale={locale} day={day} className="mt-4" /> : null;
  // A guest is on a day that is over, a friend's too: signing in is for today's.
  const guestNote = member ? null : (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-raised px-4 py-3">
      <p className="min-w-0 flex-1 text-sm font-semibold text-white">{copy.guestNote}</p>
      <button type="button" onClick={() => { setForToday(true); leaveLink(); rememberPostAuthRedirect("/daily-grid"); openAuthPrompt(); }} className="h-10 shrink-0 rounded-xl bg-brand-yellow px-4 text-xs font-black text-black">{copy.signIn}</button>
    </div>
  );
  const kickOffPanel = (
    <>
      <p className="mx-auto mt-5 max-w-xs text-center text-sm font-semibold text-white/70">{copy.kickOffNote}</p>
      {kickOffFailed && <p role="alert" data-daily-kickoff-error className="mx-auto mt-3 max-w-xs text-center text-sm font-bold text-brand-red-soft">{copy.kickOffFailed}</p>}
      <button type="button" disabled={pending} onClick={() => void kickOff()} data-daily-action="kickoff"
        className="mt-4 h-14 w-full rounded-2xl bg-brand-yellow text-base font-black text-play-ink transition-colors hover:bg-brand-yellow-deep disabled:opacity-50">
        {copy.kickOff}
      </button>
    </>
  );
  const stageHeader = (n: number, under: ReactNode) => (
    <div className="mx-auto w-full max-w-[28rem] px-3 pt-2">
      <div className="relative flex min-h-10 items-center justify-center px-12 text-center">
        <button type="button" onClick={onExit} aria-label={copy.back} className="absolute start-0 top-0 grid size-10 place-items-center rounded-full bg-surface-card/90 text-white/70 transition-colors hover:text-white"><X className="size-5" aria-hidden="true" /></button>
        <h1 className="font-poppins text-lg font-black leading-tight">{copy.title} <span dir="ltr" className="inline-block text-white/70">#{n}</span></h1>
      </div>
      {under}
    </div>
  );

  // Before the kick-off the squares are not on this device at all: the first look and the clock start together.
  if (!SEASON_3_ENABLED && load.kind === "ready" && run && day && !run.state.done && run.state.startedAt === null) {
    return (
      <main className="min-h-dvh bg-surface-page-alt px-4 pb-16 pt-6 text-white" data-daily-grid="intro">
        <div className="mx-auto flex w-full max-w-[26rem] flex-col font-poppins sm:max-w-[28rem]">
          <header className="text-center">
            <p className="text-xs font-black text-white/50">{gridCopy.title}</p>
            <h1 className="mt-1 text-3xl font-black leading-tight">{copy.title} <span dir="ltr" className="inline-block text-white/50">#{puzzleNumber(day)}</span></h1>
            <p className="mx-auto mt-1.5 max-w-xs text-sm text-white/70">{copy.subtitle}</p>
          </header>
          {missingNote}
          {guestNote}
          <div aria-hidden="true" dir="ltr" className="mx-auto mt-6 grid w-full max-w-[17rem] grid-cols-3 gap-2">
            {Array.from({ length: TOTAL_CELLS }, (_, index) => (
              <span key={index} className="grid aspect-square place-items-center rounded-xl border-2 border-line bg-line/30 text-2xl font-black text-white/50">?</span>
            ))}
          </div>
          {kickOffPanel}
          <button type="button" onClick={onExit} className="mt-5 text-center text-sm font-bold text-white/70 underline underline-offset-4">{copy.back}</button>
        </div>
      </main>
    );
  }

  if (load.kind !== "ready" || !run || !state || !day) {
    return (
      <main className="flex min-h-[70dvh] flex-col items-center justify-center gap-4 px-6 text-center font-poppins text-white">
        {load.kind === "loading" || authStatus === "loading" ? (
          <>
            <LoaderCircle className="size-8 animate-spin text-brand-yellow" aria-hidden="true" />
            <p className="text-sm font-bold text-white/70">{copy.loading}</p>
          </>
        ) : load.kind === "signin" ? (
          <>
            <p className="max-w-xs text-sm font-semibold text-white/70">{copy.signInToday}</p>
            <button type="button" onClick={() => { rememberPostAuthRedirect(exact ? linkTo(exact.day, exact.country) : "/daily-grid"); openAuthPrompt(); }} className="h-12 rounded-2xl bg-brand-yellow px-8 text-sm font-black text-black">{copy.signIn}</button>
            <button type="button" onClick={onExit} className="text-sm font-bold text-white/70 underline underline-offset-4">{copy.back}</button>
          </>
        ) : load.kind === "gone" ? (
          <>
            <p className="max-w-xs text-sm font-semibold text-white/70">{copy.linkGone}</p>
            <button type="button" onClick={() => { leaveLink(); setOwnDay(true); }} data-daily-action="own-day" className="h-12 rounded-2xl bg-brand-yellow px-8 text-sm font-black text-play-ink">{copy.playToday}</button>
            <button type="button" onClick={onExit} className="text-sm font-bold text-white/70 underline underline-offset-4">{copy.back}</button>
          </>
        ) : (
          <>
            <p className="max-w-xs text-sm font-semibold text-white/70">{copy.unavailable}</p>
            <button type="button" onClick={() => void open()} className="h-12 rounded-2xl bg-brand-yellow px-8 text-sm font-black text-play-ink">{copy.retry}</button>
            <button type="button" onClick={onExit} className="text-sm font-bold text-white/70 underline underline-offset-4">{copy.back}</button>
          </>
        )}
      </main>
    );
  }

  const refusedRow = refusal ? state.board.rows[Math.floor(refusal.cellIndex / 3)] : null;
  const refusedColumn = refusal ? state.board.columns[refusal.cellIndex % 3] : null;
  const reportRow = refusal && refusedRow && refusedColumn ? (
    <div className="mt-2 rounded-xl bg-line/30 px-3 py-2 text-center" data-daily-report={refusal.status}>
      {refusal.status === "sent" ? (
        <p role="status" className="text-xs font-bold text-brand-green-light">{copy.reported}</p>
      ) : (
        <>
          <p className="text-xs font-semibold text-white/70">
            {fillDaily(copy.reportPrompt, { name: refusal.text, square: `${criterionLabel(refusedRow, locale)} × ${criterionLabel(refusedColumn, locale)}` })}
          </p>
          <button type="button" onClick={() => void report()} disabled={refusal.status === "sending"} data-daily-action="report"
            className="mt-1.5 inline-flex h-8 items-center gap-1.5 rounded-lg border-2 border-line px-3 text-xs font-black text-white/70 transition-colors hover:bg-line/30 disabled:opacity-50">
            {refusal.status === "sending" && <LoaderCircle className="size-3.5 animate-spin" aria-hidden="true" />}
            {copy.reportAction}
          </button>
          {refusal.status === "failed" && <p role="alert" className="mt-1 text-xs font-bold text-brand-red-soft">{copy.reportFailed}</p>}
        </>
      )}
    </div>
  ) : null;
  const feedbackLine = feedback === "correct" ? copy.correct : feedback === "wrong" ? copy.wrong
    : feedback === "ambiguous" ? copy.ambiguous : feedback === "already_used" ? copy.alreadyUsed : null;
  const stats = (
    <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
      {[
        { label: copy.guesses, value: `${run.state.guessesLeft}`, key: "guesses" },
        { label: copy.filled, value: `${run.state.score}/${TOTAL_CELLS}`, key: "score" },
        { label: copy.time, value: formatClock(elapsed), key: "time" },
      ].map((stat) => (
        <div key={stat.key} className="rounded-xl bg-surface-card/80 px-2 py-2" data-daily-stat={stat.key}>
          <dt className="text-xs font-bold text-white/70">{stat.label}</dt>
          <dd className="text-xl font-black tabular-nums text-brand-yellow">{stat.value}</dd>
        </div>
      ))}
    </dl>
  );
  const result = done ? (
    <section className="mt-4 rounded-2xl bg-surface-card/80 p-4 text-center" data-daily-result>
      <h2 className={cn("text-3xl font-black", run.state.score === TOTAL_CELLS ? "text-brand-green" : "text-brand-yellow")}>
        {run.state.score === TOTAL_CELLS ? copy.resultPerfect : fillDaily(copy.resultTitle, { score: run.state.score })}
      </h2>
      <p className="mt-1 text-sm font-semibold text-white/70">{fillDaily(copy.resultTime, { time: formatClock(elapsed) })}</p>
      {/* The other tab finished the run while this one was sending a guess: the result alone would not say where it went. */}
      {movedElsewhere && <p role="status" data-daily-feedback="moved" className="mt-2 text-xs font-bold text-brand-yellow">{copy.movedElsewhereDone}</p>}
      <p className="mt-2 text-xs font-bold text-white/70">
        {run.state.ranked && run.state.rank ? fillDaily(copy.rank, { rank: run.state.rank }) : run.state.ranked ? "" : copy.practice}
      </p>
      <button type="button" onClick={() => void share()} data-daily-action="share"
        className="mt-3 h-12 w-full rounded-2xl bg-brand-yellow text-sm font-black text-play-ink transition-colors hover:bg-brand-yellow-deep">
        {copied ? copy.copied : copy.share}
      </button>
      <p className="mt-2 text-xs text-white/50">{copy.comeBack}</p>
      <ReportFlag target={{ game: "grid-daily", place: "daily", context: day }} locale={locale} className="mx-auto" />
    </section>
  ) : null;
  const boardOf = (shown: FootballGridState) => (
    <MatchBoard state={shown} selfUserId={SELF} locale={locale} selectedCell={selectedCell}
      onSelect={(cell) => { if (!pending) { setSelectedCell(cell); setAnswer(""); setFeedback(undefined); setMovedElsewhere(false); setRepeatTried(false); } }} />
  );
  const play = (
    <>
      <p role="status" data-daily-feedback={movedElsewhere ? "moved" : repeatTried ? "repeat" : feedback ?? ""} className={cn("mt-3 min-h-5 text-center text-xs font-bold",
        movedElsewhere || repeatTried || feedback === "ambiguous" ? "text-brand-yellow" : feedback === "correct" ? "text-brand-green-light" : feedback ? "text-brand-red-soft" : "text-white/70")}>
        {movedElsewhere ? copy.movedElsewhere : repeatTried === "maybe" ? copy.maybeTried : repeatTried ? copy.alreadyTried : feedbackLine ?? (SEASON_3_ENABLED ? null : copy.tapCell)}
      </p>
      {reportRow}
      <FootballGridTurnPanel
        state={state}
        locale={locale}
        isMyTurn
        selectedCell={selectedCell}
        answer={answer}
        onAnswerChange={(value) => { setAnswer(value); setRepeatTried(false); }}
        onSubmit={(event) => { void submit(event); }}
        onCancel={() => { setSelectedCell(null); setAnswer(""); setRepeatTried(false); }}
        pending={pending}
        sheetNotice={feedback === "ambiguous" ? copy.ambiguous : null}
          portalSheet={SEASON_3_ENABLED}
      />
      {confirmFinish ? (
        <div role="dialog" aria-label={fillDaily(copy.finishConfirm, { n: run.state.guessesLeft })} className="mt-3 rounded-2xl bg-raised p-3 text-center">
          <p className="text-sm font-black text-white/70">{fillDaily(copy.finishConfirm, { n: run.state.guessesLeft })}</p>
          <div className="mt-2.5 flex gap-2">
            <button type="button" data-daily-action="finish-yes" onClick={() => void finish()} className="h-10 flex-1 rounded-xl bg-brand-yellow text-xs font-black text-play-ink">{copy.yes}</button>
            <button type="button" autoFocus onClick={() => { setConfirmFinish(false); window.requestAnimationFrame(() => finishButton.current?.focus()); }}
              className="h-10 flex-1 rounded-xl border-2 border-line text-xs font-black text-white/70">{copy.no}</button>
          </div>
        </div>
      ) : (
        <button ref={finishButton} type="button" disabled={pending} onClick={() => setConfirmFinish(true)} data-daily-action="finish"
          className="mt-3 h-10 w-full rounded-xl border-2 border-line text-xs font-black text-white/70 transition-colors hover:bg-line/30 disabled:opacity-40">
          {copy.finish}
        </button>
      )}
    </>
  );
  const rankings = done ? (
    <section className="mt-6" aria-label={copy.leaderboard} data-daily-leaderboard>
      <div className="mb-2 flex items-baseline justify-between gap-2">
        <h2 className="text-lg font-black">{boardHeading(copy.leaderboard, day, releaseDay(), locale)}</h2>
        {board && board.players > 0 && !small && <span className="text-xs text-white/70">{ofCountry && `${ofCountry} · `}{fillDaily(copy.players, { n: board.players })}</span>}
      </div>
      {boardFailed ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl bg-line/30 px-4 py-6 text-center">
          <p className="text-sm text-white/70">{copy.leaderboardFailed}</p>
          <button type="button" onClick={() => { setBoard(null); setBoardAttempt((current) => current + 1); }} data-daily-action="leaderboard-retry"
            className="h-10 rounded-xl border-2 border-line px-5 text-xs font-black text-white/70">{copy.retry}</button>
        </div>
      ) : !board ? (
        <div className="h-40 animate-pulse rounded-2xl bg-line/30" />
      ) : small ? (
        <p data-daily-small className="rounded-2xl bg-line/30 px-4 py-4 text-center text-sm font-bold">{small}</p>
      ) : board.top.length === 0 ? (
        <p className="rounded-2xl bg-line/30 px-4 py-6 text-center text-sm text-white/70">{copy.empty}</p>
      ) : (
        <ol className="overflow-hidden rounded-2xl bg-surface-card/80">
          {[...board.top.slice(0, 10), ...(board.me && !board.top.slice(0, 10).some((row) => row.userId === board.me!.userId) ? [board.me] : [])].map((row) => (
            <li key={row.userId} className={cn("flex items-center gap-3 border-b border-line px-3 py-2 last:border-b-0", row.userId === myId && "bg-brand-blue/25")}>
              <span className="w-6 text-center text-sm font-black tabular-nums text-white/70">{row.rank}</span>
              {SEASON_3_ENABLED ? <TierFrameAvatar leaderboard tier={row.tier ?? "Academy"} avatarCustomization={row.avatarCustomization} avatarFallback={row.avatarUrl ?? undefined} ballId={row.ballId} size="sm" /> : <AvatarDisplay customization={row.avatarCustomization ?? { base: row.avatarUrl ?? undefined }} size="sm" shape="square" />}
              <span className="min-w-0 flex-1 truncate text-sm font-bold">{row.username}</span>
              {SEASON_3_ENABLED && <RankEmblem tier={row.tier} label={row.tier ? tierLabelOf(row.tier) : ""} className="size-7 max-[419px]:hidden" />}
              <span className="text-sm font-black tabular-nums text-brand-yellow">{row.score}/{TOTAL_CELLS}</span>
              <span className="w-14 text-right text-xs tabular-nums text-white/70">{rowTime(row.speed)}</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  ) : null;

  if (SEASON_3_ENABLED) {
    const intro = !done && run.state.startedAt === null;
    return (
      <DailyGridStage
        state={state}
        selfUserId={SELF}
        locale={locale}
        selectedCell={selectedCell}
        miss={miss}
        tier={tier}
        header={stageHeader(puzzleNumber(day), intro || (done && !settling) ? null : stats)}
        board={(shown) => (intro ? <HiddenBoard /> : boardOf(shown))}
        foot={
          <div className="font-poppins" data-daily-grid={intro ? "intro" : done ? "done" : "play"}>
            {intro ? <><p className="text-center text-sm text-white/70">{copy.subtitle}</p>{missingNote}{guestNote}{kickOffPanel}</>
              : done ? !settling && <>{missingNote}{result}{guestNote}{reportRow}{rankings}<GridRulesPanel board={state.board} locale={locale} /></>
              : <>{play}<GridRulesPanel board={state.board} locale={locale} /></>}
          </div>
        }
      />
    );
  }
  return (
    <main className="min-h-dvh bg-surface-page-alt px-4 pb-16 pt-6 text-white" data-daily-grid={done ? "done" : "play"}>
      <div className="mx-auto flex w-full max-w-[26rem] flex-col font-poppins sm:max-w-[28rem]">
        <header className="text-center">
          <p className="text-xs font-black text-white/50">{gridCopy.title}</p>
          <h1 className="mt-1 text-3xl font-black leading-tight">{copy.title} <span dir="ltr" className="inline-block text-white/50">#{puzzleNumber(day)}</span></h1>
          {!done && <p className="mx-auto mt-1.5 max-w-xs text-sm text-white/70">{copy.subtitle}</p>}
        </header>
        {missingNote}
        {guestNote}
        {stats}

        {result}

        <div className="mt-4">
          {boardOf(state)}
        </div>
        {done && reportRow}

        {!done && play}

        {rankings}

        <GridRulesPanel board={state.board} locale={locale} />
        <button type="button" onClick={onExit} className="mt-5 text-center text-sm font-bold text-white/70 underline underline-offset-4">{copy.back}</button>
      </div>
    </main>
  );
}

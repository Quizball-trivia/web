"use client";
import "@/styles/application-utilities.css";

import { useRef, useState } from "react";
import { wordDailyCopy } from "@/features/wordgames/copy";
import { useWordDaily } from "@/features/wordgames/daily/useWordDaily";
import { isLiveDay, puzzleNumber } from "@/features/wordgames/daily/wordDaily.logic";
import { DailyIntro, DailySignIn, WordDailyLeaderboard, WordDailyScreen } from "@/features/wordgames/daily/WordDailyShell";
import { Frame, poppins } from "@/features/wordgames/ui";
import { CodenamesMeanings } from "./CodenamesMeanings";
import { CodenamesWordsPractice } from "./CodenamesWordsPractice";
import type { EngineEventDetail } from "@/lib/analytics/public-games.analytics";
import { codenamesCopy } from "./codenames.copy";
import { CODENAMES_CALENDAR, codenamesDailyApi, codenamesDailyGame, loadCodenamesBoard, meaningsOf, toSoloState, type CodenamesDailyState, type CodenamesMove } from "./codenames.daily";
import { afterMissed, pickOn, reconcilePick, type DailyPick, type StaleNote } from "./codenames.pick";
import { CodenamesEndView, CodenamesPlayView } from "./CodenamesSolo";
import { WORDS_BOARD } from "./codenames.view";

export { codenamesDailyGame };

interface CodenamesDailyProps {
  /** Where the screen runs, for analytics (practice boards track their own sessions). */
  surface?: "app" | "public_game";
  locale: string; onExit?: () => void; onEvent?: (event: "start" | "complete" | "replay", detail?: EngineEventDetail) => void; initialDay?: string | null; onDay?: (day: string, newest: boolean) => void;
}

/** Football Codenames alone: the day's word board, ranked, and extra boards any time (a guest's only board on day one). */
export function CodenamesDaily({ locale, onExit, onEvent, initialDay, onDay, surface = "public_game" }: CodenamesDailyProps) {
  const game = codenamesDailyGame(locale);
  const c = codenamesCopy(locale);
  const d = wordDailyCopy(locale);
  /** "left": the player closed the extra board (it opens by itself only once, when no daily board is open to them). */
  const [practice, setPractice] = useState<"unasked" | "on" | "left">("unasked");
  // The pick lives here, not in the board: a confirmed card another tab made stale is held against the re-synced copy.
  const [held, setHeld] = useState<{ owner: string; day: string; pick: DailyPick } | null>(null);
  const [staleNote, setStaleNote] = useState<{ owner: string; day: string; note: StaleNote } | null>(null);
  /** Bumped by every pick, flip and stop: a move's late recovery only speaks if the player has done nothing since. */
  const inputRef = useRef(0);
  const daily = useWordDaily<CodenamesDailyState, CodenamesMove>({
    api: codenamesDailyApi, calendar: CODENAMES_CALENDAR, locale, initialDay, onDay, onEvent, resendLostAnswers: true,
    onAnswerNotSaved: (missed) => {
      const out = afterMissed(missed);
      if (!out || missed.extra?.input !== inputRef.current) return;
      const at = { owner: daily.owner, day: missed.fresh.state.day };
      setHeld(out.pick && { ...at, pick: out.pick });
      setStaleNote(out.note && { ...at, note: out.note });
    },
  });
  const { state, day, run, owner } = daily;
  const busy = daily.pending !== null;
  const solo = state ? toSoloState(state) : null;
  const number = day ? puzzleNumber(CODENAMES_CALENDAR, day) : 0;
  const exit = () => (onExit ? onExit() : daily.setView("intro"));
  const status: "new" | "started" | "done" = state?.done ? "done" : state && state.flips.length > 0 ? "started" : "new";

  const onScreen = <T extends { owner: string; day: string }>(x: T | null) => (x && x.owner === owner && x.day === day ? x : null);
  // Read against the copy on screen once no call is in flight (pure: the same pick and copy always read the same).
  const heldPick = onScreen(held)?.pick ?? null;
  const settled = heldPick && run && !busy ? reconcilePick(heldPick, run) : null;
  const pick = settled ? settled.pick : heldPick;
  const note = settled?.note ?? onScreen(staleNote)?.note ?? null;

  const select = (cardId: string | null) => {
    inputRef.current += 1;
    setStaleNote(null);
    setHeld(cardId && run && day ? { owner, day, pick: pickOn(run, cardId) } : null);
  };
  const flip = (cardId: string) => {
    if (!state || !run || !day) return;
    const at = state.cards.findIndex((card) => card.id === cardId);
    if (at < 0 || state.cards[at].kind !== null) return;
    inputRef.current += 1;
    // A call still in flight would drop this one: held as confirmed, and asked for again once that call settles.
    if (busy || daily.busy()) { setHeld({ owner, day, pick: { ...(pick ?? pickOn(run, cardId)), cardId, confirmed: true } }); return; }
    setHeld(null);
    setStaleNote(null);
    void daily.answer(String(at), { input: inputRef.current });
  };

  const openPractice = () => setPractice("on");
  // No daily board to open (before the first one, or a guest on it): the extra boards are the game.
  const onlyPractice = Boolean(daily.versions && daily.authReady && !day);
  const invite = daily.guestLockedOut && (
    <div className="rounded-2xl border border-brand-yellow/60 bg-brand-yellow/10 px-4 py-3">
      <p className="text-sm text-white/90">{d.guestToday}</p>
      <DailySignIn game={game} placement={practice === "left" ? "intro" : "end"} className="mt-2 inline-flex h-9 items-center rounded-full bg-brand-yellow px-4 text-xs font-black uppercase text-black">{d.playToday}</DailySignIn>
    </div>
  );
  if (practice === "on" || (onlyPractice && practice === "unasked")) {
    return <CodenamesWordsPractice key={locale} locale={locale} surface={surface} invite={invite} onExit={() => (onlyPractice && onExit ? onExit() : setPractice("left"))} />;
  }
  if (onlyPractice) {
    return (
      <Frame lang={locale}>
        <DailyIntro game={{ ...game, tag: c.words.practiceTag }} locale={locale} number={null} status="new" busy={false} notice={null}
          guestOnPastBoard={false} guestLockedOut={false} onStart={openPractice} onExit={onExit}
          banner={invite} />
      </Frame>
    );
  }

  // A run kept from before a correction of its day comes back without its board: only the score.
  const hasBoard = Boolean(solo && solo.cards.length === WORDS_BOARD.size);
  const play = solo && hasBoard && day ? (
    <CodenamesPlayView locale={locale} number={number} state={solo} pending={busy} onFlip={flip} selected={pick?.cardId ?? null} onSelect={select}
      notice={(daily.notice || note) && (
        <p role="status" data-codenames-notice className="mt-2 rounded-xl bg-white/[0.08] px-3 py-2 text-center text-xs font-semibold text-white/85">
          {daily.notice ? d.notices[daily.notice] : c.staleNotes[note!]}
        </p>
      )}
      onStop={() => { if (busy || daily.busy()) return; inputRef.current += 1; void daily.answer("", { move: "stop", input: inputRef.current }); }} onResult={() => daily.setView("end")} onExit={exit} />
  ) : null;
  const end = solo && state?.done && day ? (
    <CodenamesEndView locale={locale} number={number} state={solo} guestOnPastBoard={daily.guestOnPastBoard} onArchive={() => daily.setView("archive")} onExit={onExit}
      leaderboard={<WordDailyLeaderboard game={game} locale={locale} load={loadCodenamesBoard} pointsLabel={c.foundLabel} day={isLiveDay(CODENAMES_CALENDAR, day, daily.today) ? day : undefined} refreshKey={daily.boardRefresh} placement="end" className="mt-6" />}
      onPractice={openPractice} meanings={hasBoard && <CodenamesMeanings cards={meaningsOf(state)} />} />
  ) : null;
  return (
    <WordDailyScreen game={game} locale={locale} daily={daily} status={status} onStart={() => void daily.play()} onExit={onExit} play={play} end={end} wide
      secondary={
        <button type="button" data-codenames-practice onClick={openPractice} className="min-h-12 w-full rounded-full bg-white/10 px-4 py-2 text-sm font-bold uppercase tracking-wide text-white hover:bg-white/15" style={poppins}>
          {c.words.practiceTag}
        </button>
      } />
  );
}

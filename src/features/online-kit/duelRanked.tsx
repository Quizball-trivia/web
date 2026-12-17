"use client";

import { useEffect, useState, type ReactNode } from "react";
import type { AvatarCustomization } from "@/types/game";
import { duelCopy, type DuelCopy } from "@/features/duel/duel.copy";
import type { Seat } from "@/features/duel/duel.views";
import { wordSharedCopy } from "@/features/wordgames/copy";
import { wordSeats, type RoomConnection, type RoomGameScreens } from "@/features/wordgames/RoomGameShell";
import { Frame, GreenButton, QuietButton, Sheet, TopBar, poppins, useResendRetained } from "@/features/wordgames/ui";
import type { Locale } from "@/lib/i18n/locale";
import type { RoomStatePayload } from "@/lib/realtime/socket.types";
import type { RoomCue } from "@/features/wordgames/RoomStage";
import type { RoomSetSpec } from "@/features/stage/set/show";
import { onlineCopy } from "./copy";
import { duelRankedStage, type DuelMoments } from "./duelRanked.cues";
import { forfeitLine, RankResultPanel } from "./RankResultPanel";
import { endedEarly } from "./endedEarly";
import type { ReviewRow } from "./reviewRows";
import { MatchReview } from "./MatchReview";
import { ResultSeats } from "./ResultSeats";
import { useRankResult } from "./useRankResult";

/**
 * The room screens of a "duel" game's ranked table (Season 3): the rules and the board are the friend duel's; the match
 * runs on the room runtime, whose view is the duel view plus the clock and the seats. A game gives its brand, its
 * board and which phases show the clock; the top bar, the leave sheet and the result with the rank panel are shared.
 */
export interface DuelRankedView {
  phase: string;
  scores: [number, number];
  seatStatus: string[];
  over: boolean;
  standings: Array<{ seat: number; points: number; place: number }> | null;
  deadline: string | null;
}

export interface DuelBoardProps<V, C> {
  view: V; mySeat: Seat; names: [string, string]; avatars: [AvatarCustomization, AvatarCustomization]; copy: DuelCopy; locale: Locale;
  finished: boolean; busy: boolean; send: (command: C) => void;
  /** Seconds left on the open clock (null in phases that show none). */
  secondsLeft: number | null;
}

function useSecondsLeft(deadlineIso: string | null, nowMs: () => number): number | null {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    if (!deadlineIso) return;
    const tick = () => setNow(nowMs());
    const first = window.setTimeout(tick, 0);
    const id = window.setInterval(tick, 250);
    return () => { window.clearTimeout(first); window.clearInterval(id); };
  }, [deadlineIso, nowMs]);
  return deadlineIso && now !== null ? Math.max(0, Math.ceil((Date.parse(deadlineIso) - now) / 1000)) : null;
}

export function duelRankedScreens<V extends DuelRankedView, C>(game: {
  id: string;
  brand: (locale: string) => readonly [string, string];
  home: string;
  /** The clock is drawn in these phases (a reveal shows none). */
  clock: (view: V) => boolean;
  board: (props: DuelBoardProps<V, C>) => ReactNode;
  wide?: boolean;
  /** What only this game knows, for the match stage (a mine, a wrong name); the points and the result are played for every duel. */
  moments?: DuelMoments<V>;
  /** The result screen's rounds, from what the server sends with a finished match. */
  review?: (view: V, me: Seat, locale: string) => ReviewRow[];
  /** The game's centre piece on the shared show set. */
  set?: RoomSetSpec<V>;
}): RoomGameScreens<V, C> {
  const seatsOf = (snapshot: RoomStatePayload, view: V) =>
    wordSeats(snapshot, [0, 1].map((seat) => ({ seat, status: (view.seatStatus[seat] ?? "in") as "in" | "away" | "withdrawn", score: view.scores[seat] })));

  function Board({ view, snapshot, room, locale }: { view: V; snapshot: RoomStatePayload; room: RoomConnection<C>; locale: string; error: string | null }) {
    const shared = wordSharedCopy(locale);
    const seats = seatsOf(snapshot, view);
    const mySeat = (snapshot.me.seat ?? 0) as Seat;
    const seconds = useSecondsLeft(game.clock(view) ? view.deadline : null, room.nowMs);
    const unconfirmed = useResendRetained(room);
    const [leaving, setLeaving] = useState(false);
    return (
      <>
        <TopBar brand={game.brand(locale)} seconds={seconds} exitLabel={shared.leave} onExit={() => setLeaving(true)}
          right={<span className="shrink-0 text-[11px] font-black uppercase tracking-wide text-white/55 tabular-nums">{view.scores[mySeat]} – {view.scores[mySeat === 0 ? 1 : 0]}</span>} />
        <div className="mt-3 flex flex-1 flex-col" data-duel-ranked={game.id} data-duel-phase={view.phase}>
          {game.board({
            view, mySeat, names: [seats[0]?.name ?? "—", seats[1]?.name ?? "—"], avatars: [seats[0].avatar, seats[1].avatar],
            copy: duelCopy(locale as Locale), locale: locale as Locale, finished: view.over, busy: room.inFlight > 0 || unconfirmed, send: (command) => room.send(command), secondsLeft: seconds,
          })}
        </div>
        {leaving && (
          <Sheet label={shared.leave} asks>
            <p className="text-lg font-black" style={poppins}>{shared.leaveConfirm}</p>
            <GreenButton className="mt-5" onClick={() => setLeaving(false)}>{shared.leaveNo}</GreenButton>
            <QuietButton className="mt-3" onClick={() => { setLeaving(false); room.leave(); }}>{shared.leaveYes}</QuietButton>
          </Sheet>
        )}
      </>
    );
  }

  function Results({ view, snapshot, locale, onRoom, onExit }: { view: V; snapshot: RoomStatePayload; locale: string; onRoom: () => void; onExit: () => void }) {
    const shared = wordSharedCopy(locale);
    const seats = seatsOf(snapshot, view);
    const me = snapshot.me.seat ?? 0;
    const rival = me === 0 ? 1 : 0;
    const table = view.standings ?? [];
    const own = table.find((r) => r.seat === me);
    const firsts = table.filter((r) => r.place === 1);
    const rank = useRankResult(snapshot.matchId, true);
    const won = own?.place === 1 && firsts.length === 1;
    return (
      <Frame lang={locale}>
        <div className="flex flex-1 flex-col px-4 pb-6 pt-4">
          <div className={`mt-4 rounded-3xl px-5 pb-5 pt-4 text-center ${won ? "bg-brand-green text-black" : "bg-brand-blue"}`}>
            <p className="text-xs font-black uppercase tracking-[0.2em] opacity-75">{game.brand(locale).join(" ")}</p>
            <p className="mt-2 text-3xl font-black" style={poppins}>{firsts.length > 1 ? shared.draw : won ? shared.won : shared.lost}</p>
            <p className="mt-1 text-5xl font-black tabular-nums" style={poppins}>{view.scores[me]} – {view.scores[rival]}</p>
            <ResultSeats seats={seats} me={me} rival={rival} youLabel={shared.you} />
            {seats[rival]?.status === "withdrawn" && <p className="mt-2 text-sm opacity-80">{shared.rivalLeft}</p>}
            {forfeitLine(rank, locale) && <p className="mt-2 text-sm opacity-80">{forfeitLine(rank, locale)}</p>}
          </div>
          <RankResultPanel className="mt-4" result={rank} locale={locale} returnTo="/play" />
          {game.review && <MatchReview rows={game.review(view, me as Seat, locale)} locale={locale} rivalName={seats[rival]?.name ?? shared.rival} early={endedEarly(view)} />}
          <div className="flex-1" />
          <GreenButton className="mt-6" onClick={onRoom}>{onlineCopy(locale).result.findNew}</GreenButton>
          <QuietButton className="mt-3" onClick={onExit}>{shared.exit}</QuietButton>
        </div>
      </Frame>
    );
  }

  return { brand: game.brand, Board, Results, wide: () => game.wide === true, stage: duelRankedStage<V>(game.moments, game.set) };
}

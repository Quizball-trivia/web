"use client";

import { useEffect, useState } from "react";
import { duelCopy } from "@/features/duel/duel.copy";
import type { MinutoDuelView, Seat } from "@/features/duel/duel.views";
import { MinutoDuelBoard } from "@/features/duel/MinutoDuelBoard";
import { onlineCopy } from "@/features/online-kit/copy";
import { forfeitLine, RankResultPanel } from "@/features/online-kit/RankResultPanel";
import { minutoReview } from "@/features/online-kit/reviewRows";
import { MatchReview } from "@/features/online-kit/MatchReview";
import { ResultSeats } from "@/features/online-kit/ResultSeats";
import { useRankResult } from "@/features/online-kit/useRankResult";
import type { RoomClientRules } from "@/features/room/useRoomConnection";
import { wordSharedCopy } from "@/features/wordgames/copy";
import { wordSeats, type RoomConnection, type RoomGameScreens } from "@/features/wordgames/RoomGameShell";
import { Frame, GreenButton, QuietButton, Sheet, TopBar, poppins, useResendRetained } from "@/features/wordgames/ui";
import type { Locale } from "@/lib/i18n/locale";
import type { RoomStatePayload } from "@/lib/realtime/socket.types";
import { minutoCopy } from "./minuto.copy";
import { minutoStage } from "./minuto.stage";

/**
 * "What Minute?" as a ranked 1v1 table (Season 3). The rules and the board are the friend duel's; the match runs on
 * the room runtime (queue, rank), so this file is only the bridge: the room's view is the duel view plus the clock and
 * the seats, and a guess goes out as a room command.
 */
export interface MinutoRankedView extends MinutoDuelView {
  seatStatus: string[];
  over: boolean;
  standings: Array<{ seat: number; points: number; place: number }> | null;
  deadline: string | null;
}
export type MinutoRankedCommand = { type: "guess"; round: number; minute: number };

/** One guess per goal, settled once the server shows it stored (or the goal is no longer open). */
export const minutoRoomRules: RoomClientRules<MinutoRankedCommand> = {
  slot: (command) => `guess:${command.round}`,
  settled: (raw, command) => {
    const view = raw as Partial<MinutoRankedView>;
    return view.round !== command.round || view.phase !== "guess" || view.me?.answered === true;
  },
};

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

const seatsOf = (snapshot: RoomStatePayload, view: MinutoRankedView) => wordSeats(snapshot, [0, 1].map((seat) => ({ seat, status: (view.seatStatus[seat] ?? "in") as "in" | "away" | "withdrawn", score: view.scores[seat] })));

function Board({ view, snapshot, room, locale }: { view: MinutoRankedView; snapshot: RoomStatePayload; room: RoomConnection<MinutoRankedCommand>; locale: string; error: string | null }) {
  const shared = wordSharedCopy(locale);
  const brand = minutoCopy(locale as Locale);
  const seats = seatsOf(snapshot, view);
  const mySeat = (snapshot.me.seat ?? 0) as Seat;
  const seconds = useSecondsLeft(view.phase === "guess" ? view.deadline : null, room.nowMs);
  const unconfirmed = useResendRetained(room);
  const [leaving, setLeaving] = useState(false);
  return (
    <>
      <TopBar brand={[brand.brandA, brand.brandB]} seconds={seconds} exitLabel={shared.leave} onExit={() => setLeaving(true)}
        right={<span className="shrink-0 text-[11px] font-black uppercase tracking-wide text-white/55 tabular-nums">{view.scores[mySeat]} – {view.scores[mySeat === 0 ? 1 : 0]}</span>} />
      <div className="mt-3 flex flex-1 flex-col" data-minuto-ranked={view.phase}>
        <MinutoDuelBoard key={view.round} view={view} mySeat={mySeat} names={[seats[0]?.name ?? "—", seats[1]?.name ?? "—"]} avatars={[seats[0].avatar, seats[1].avatar]}
          copy={duelCopy(locale as Locale)} locale={locale as Locale} finished={view.over} busy={room.inFlight > 0 || unconfirmed}
          onGuess={(minute) => room.send({ type: "guess", round: view.round, minute })} />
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

function Results({ view, snapshot, locale, onRoom, onExit }: { view: MinutoRankedView; snapshot: RoomStatePayload; locale: string; onRoom: () => void; onExit: () => void }) {
  const shared = wordSharedCopy(locale);
  const brand = minutoCopy(locale as Locale);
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
          <p className="text-xs font-black uppercase tracking-[0.2em] opacity-75">{brand.brandA} {brand.brandB}</p>
          <p className="mt-2 text-3xl font-black" style={poppins}>{firsts.length > 1 ? shared.draw : won ? shared.won : shared.lost}</p>
          <p className="mt-1 text-5xl font-black tabular-nums" style={poppins}>{view.scores[me]} – {view.scores[rival]}</p>
          <ResultSeats seats={seats} me={me} rival={rival} youLabel={shared.you} />
          {seats[rival]?.status === "withdrawn" && <p className="mt-2 text-sm opacity-80">{shared.rivalLeft}</p>}
          {forfeitLine(rank, locale) && <p className="mt-2 text-sm opacity-80">{forfeitLine(rank, locale)}</p>}
        </div>
        <RankResultPanel className="mt-4" result={rank} locale={locale} returnTo="/minuto" />
        <MatchReview rows={minutoReview(view.review ?? [], { me, locale })} locale={locale} rivalName={seats[rival]?.name ?? shared.rival} />
        <div className="flex-1" />
        <GreenButton className="mt-6" onClick={onRoom}>{onlineCopy(locale).result.findNew}</GreenButton>
        <QuietButton className="mt-3" onClick={onExit}>{shared.exit}</QuietButton>
      </div>
    </Frame>
  );
}

export const minutoRankedScreens: RoomGameScreens<MinutoRankedView, MinutoRankedCommand> = {
  brand: (locale) => { const c = minutoCopy(locale as Locale); return [c.brandA, c.brandB]; },
  Board,
  Results,
  wide: () => true,
  stage: minutoStage,
};

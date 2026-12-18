"use client";

/** What the Countdown and Career Path duels' screens share: the seats, the leave question, the result. */

import { ResultSeats } from "@/features/online-kit/ResultSeats";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Check, WifiOff } from "lucide-react";
import { onlineCopy } from "@/features/online-kit/copy";
import { onlineGameById } from "@/features/online-kit/onlineGames";
import { forfeitLine, RankResultPanel } from "@/features/online-kit/RankResultPanel";
import type { ReviewRow } from "@/features/online-kit/reviewRows";
import { MatchReview } from "@/features/online-kit/MatchReview";
import { useRankResult } from "@/features/online-kit/useRankResult";
import { wordSharedCopy } from "@/features/wordgames/copy";
import { wordSeats } from "@/features/wordgames/RoomGameShell";
import { Frame, GreenButton, QuietButton, SeatCard, Sheet, poppins } from "@/features/wordgames/ui";
import type { RoomStatePayload } from "@/lib/realtime/socket.types";
import type { ClaimStanding } from "./countdownDuel.view";

interface SeatRow { seat: number; status: "in" | "away" | "withdrawn"; score: number; out?: boolean }

/** Milliseconds until `deadlineIso` on the server's clock. */
export function useMsLeft(deadlineIso: string | null, nowMs: () => number): number {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    if (!deadlineIso) return;
    const tick = () => setNow(nowMs());
    const first = window.setTimeout(tick, 0);
    const id = window.setInterval(tick, 100);
    return () => { window.clearTimeout(first); window.clearInterval(id); };
  }, [deadlineIso, nowMs]);
  return deadlineIso && now !== null ? Math.max(0, Date.parse(deadlineIso) - now) : 0;
}

export function DuelSeats({ snapshot, seats: rows, me, locale, outLabel }: { snapshot: RoomStatePayload; seats: readonly SeatRow[]; me: number; locale: string; outLabel?: string }) {
  const c = wordSharedCopy(locale);
  const seats = useMemo(() => wordSeats(snapshot, rows), [snapshot, rows]);
  const ordered = [...seats].sort((a, b) => Number(b.seat === me) - Number(a.seat === me));
  return (
    <div className="mt-3 flex gap-2">
      {ordered.map((s) => (
        <SeatCard key={s.seat} name={s.seat === me ? c.you : s.name} avatar={s.avatar} flair={s.flair} tone={s.seat === me ? "you" : "rival"} active={false} score={s.score}
          marks={s.status === "away" ? <span role="img" aria-label={c.away} className="grid size-6 shrink-0 place-items-center rounded-full bg-brand-red-soft/80"><WifiOff className="size-3.5" aria-hidden /></span>
            : outLabel && s.seat !== me && rows.find((r) => r.seat === s.seat)?.out ? <span role="img" aria-label={outLabel} className="grid size-6 shrink-0 place-items-center rounded-full bg-white/15"><Check className="size-3.5" aria-hidden /></span> : undefined} />
      ))}
    </div>
  );
}

export function LeaveSheet({ open, onStay, onLeave, locale }: { open: boolean; onStay: () => void; onLeave: () => void; locale: string }) {
  const c = wordSharedCopy(locale);
  if (!open) return null;
  return (
    <Sheet label={c.leave} asks>
      <p className="text-lg font-black" style={poppins}>{c.leaveConfirm}</p>
      <GreenButton className="mt-5" onClick={onStay}>{c.leaveNo}</GreenButton>
      <QuietButton className="mt-3" onClick={onLeave}>{c.leaveYes}</QuietButton>
    </Sheet>
  );
}

/** The finished match's rounds under the result. */
export function DuelReview({ rows, snapshot, seats, me, locale }: { rows: readonly ReviewRow[]; snapshot: RoomStatePayload; seats: readonly SeatRow[]; me: number; locale: string }) {
  const rival = wordSeats(snapshot, seats).find((s) => s.seat !== me)?.name ?? wordSharedCopy(locale).rival;
  return <MatchReview rows={rows} locale={locale} rivalName={rival} />;
}

interface ResultsProps {
  view: { seats: readonly SeatRow[]; mySeat: number; standings: ClaimStanding[] | null };
  snapshot: RoomStatePayload; locale: string; onRoom: () => void; onExit: () => void;
  game: string; brand: readonly string[]; stat: string; children?: ReactNode;
}

export function ClaimResults({ view, snapshot, locale, onRoom, onExit, game, brand, stat, children }: ResultsProps) {
  const c = wordSharedCopy(locale);
  const me = view.mySeat;
  const rival = me === 0 ? 1 : 0;
  const firsts = (view.standings ?? []).filter((r) => r.place === 1);
  const score = (seat: number) => view.seats.find((s) => s.seat === seat)?.score ?? 0;
  // A ranked table of the online queue (no lobby): its rank change, and the next search instead of a room.
  const ranked = snapshot.lobbyId === null && onlineGameById(snapshot.game) !== null;
  const rank = useRankResult(snapshot.matchId, ranked);
  return (
    <Frame lang={locale}>
      <div className="flex flex-1 flex-col" data-claim-result={game}>
        <div className={`mt-4 rounded-3xl ${firsts.length === 1 && firsts[0].seat === me ? "bg-brand-green text-black" : "bg-brand-blue"} px-5 pb-5 pt-4 text-center`}>
          <p className="text-xs font-black uppercase tracking-[0.2em] opacity-75">{brand.join(" ")}</p>
          <p className="mt-2 text-3xl font-black" style={poppins}>{firsts.length > 1 ? c.draw : firsts[0]?.seat === me ? c.won : c.lost}</p>
          <p className="mt-1 text-5xl font-black tabular-nums" style={poppins}>{score(me)} – {score(rival)}</p>
          <p className="mt-1 text-[11px] font-bold uppercase tracking-wide opacity-65">{stat}</p>
          {view.seats.find((s) => s.seat === rival)?.status === "withdrawn" && <p className="mt-2 text-sm opacity-80">{c.rivalLeft}</p>}
          {forfeitLine(rank, locale) && <p className="mt-2 text-sm opacity-80">{forfeitLine(rank, locale)}</p>}
          <ResultSeats seats={wordSeats(snapshot, view.seats)} me={me} rival={rival} youLabel={c.you} />
        </div>
        {ranked && <RankResultPanel className="mt-4" result={rank} locale={locale} returnTo="/play" />}
        {children}
        <div className="flex-1" />
        <GreenButton className="mt-6" onClick={onRoom}>{ranked ? onlineCopy(locale).result.findNew : c.backToRoom}</GreenButton>
        <QuietButton className="mt-3" onClick={onExit}>{c.exit}</QuietButton>
      </div>
    </Frame>
  );
}

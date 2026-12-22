"use client";

import { GAME_DISCONNECT_NOTICE_MS, useLongDisconnect } from "@/lib/realtime/use-long-disconnect";
import { LeaveMatchModal } from "@/features/room/LeaveMatchModal";
import { ResultSeats } from "@/features/online-kit/ResultSeats";
import { seatFriendId } from "@/features/online-kit/SeatFriendButton";
import { useEffect, useMemo, useState } from "react";
import { seatAvatar } from "@/features/duel/DuelAvatar";
import { useSecondsLeft } from "@/features/duel/useDuel";
import { wordSharedCopy } from "@/features/wordgames/copy";
import type { RoomConnection, RoomGameScreens } from "@/features/wordgames/RoomGameShell";
import { Frame, GreenButton, QuietButton, poppins, useResendRetained } from "@/features/wordgames/ui";
import { onlineCopy } from "@/features/online-kit/copy";
import { onlineGameById } from "@/features/online-kit/onlineGames";
import { forfeitLine, RankResultPanel } from "@/features/online-kit/RankResultPanel";
import { useRankResult } from "@/features/online-kit/useRankResult";
import type { RoomStatePayload } from "@/lib/realtime/socket.types";
import { raceCopy } from "./race.copy";
import { toServerDraft, toServerRaceView, toServerWording, type FootballRaceCommand, type FootballRaceServerView } from "./race.server";
import { RaceBoard, RaceDraft, RaceIntro, RaceResults, RaceTrack, RevealCard } from "./RaceRoom";

/** How long the pick that crossed the line stays on screen before the result table. */
const FINALE_MS = 3_500;

/** Each seat's name and face from the room's seat rows, indexed by seat. */
function usePeople(snapshot: RoomStatePayload, seats: number) {
  return useMemo(() => {
    const bySeat = new Map(snapshot.seats.filter((s) => s.seat !== null).map((s) => [s.seat!, s]));
    return Array.from({ length: seats }, (_, seat) => {
      const who = bySeat.get(seat);
      return { seat, flair: who?.flair, friendId: seatFriendId(who, snapshot.me.userId), name: who?.username ?? "—", avatar: seatAvatar(who ?? { userId: String(seat), avatarCustomization: null, avatarUrl: null, isGuest: true }) };
    });
  }, [snapshot.seats, snapshot.me.userId, seats]);
}

function Board({ view, snapshot, room, locale, error }: { view: FootballRaceServerView; snapshot: RoomStatePayload; room: RoomConnection<FootballRaceCommand>; locale: string; error: string | null }) {
  const c = wordSharedCopy(locale);
  const people = usePeople(snapshot, view.seats.length);
  const wording = toServerWording(view);
  const race = toServerRaceView(view, people);
  const secondsLeft = useSecondsLeft(view.deadline, room.nowMs);
  const unconfirmed = useResendRetained(room);
  const offline = useLongDisconnect(room.connected, GAME_DISCONNECT_NOTICE_MS);
  const busy = room.inFlight > 0 || unconfirmed || !room.connected;
  const [leaving, setLeaving] = useState(false);

  let body: React.ReactNode;
  if (view.phase === "draft") {
    body = (
      <RaceDraft nations={wording.nations} seats={people} mySeat={view.mySeat} draft={toServerDraft(view, 0)} tournament={race.tournament} locale={locale}
        secondsLeft={secondsLeft} busy={busy} onPick={(nation) => view.draft.turn !== null && room.send({ type: "draft", turn: view.draft.turn, nation })} />
    );
  } else if (view.phase === "intro") {
    body = <RaceIntro view={race} wording={wording} locale={locale} secondsLeft={secondsLeft} />;
  } else {
    body = (
      <RaceBoard view={race} wording={wording} locale={locale} secondsLeft={secondsLeft} busy={busy} error={error} onLeave={() => setLeaving(true)}
        onPick={(stat) => room.send({ type: "pick", round: view.round, stat })} />
    );
  }
  return (
    <>
      {body}
      {offline && <p role="status" className="mt-3 text-center text-xs font-semibold text-white/60">{c.offline}</p>}
      <LeaveMatchModal open={leaving} onStay={() => setLeaving(false)} onForfeit={() => room.leave()} />
    </>
  );
}

/** A race won on the line first replays the pick that got there, then the table. */
function Results({ view, snapshot, locale, onRoom, onExit }: { view: FootballRaceServerView; snapshot: RoomStatePayload; locale: string; onRoom: () => void; onExit: () => void }) {
  const people = usePeople(snapshot, view.seats.length);
  const race = toServerRaceView(view, people);
  const [finale, setFinale] = useState(view.finale !== null);
  const shared = wordSharedCopy(locale);
  const ranked = snapshot.lobbyId === null && onlineGameById(snapshot.game) !== null;
  const rank = useRankResult(snapshot.matchId, ranked);
  useEffect(() => {
    if (!finale) return;
    const id = window.setTimeout(() => setFinale(false), FINALE_MS);
    return () => window.clearTimeout(id);
  }, [finale]);
  if (finale && view.finale) {
    const copy = raceCopy(locale);
    const wording = toServerWording(view);
    const shown = toServerRaceView({ ...view, phase: "reveal", reveal: { item: view.finale, index: 0, total: 1, open: true } }, people);
    return (
      <div className="fixed inset-0 z-40 overflow-y-auto bg-surface-page-alt text-white">
        <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-3 px-4 pb-6 pt-4 lg:max-w-3xl">
          <p className="text-center text-sm font-black uppercase tracking-[0.2em] text-brand-yellow" style={poppins}>{copy.finalTitle}</p>
          <RaceTrack view={shown} copy={copy} locale={locale} />
          <RevealCard view={shown} wording={wording} copy={copy} locale={locale} />
          <QuietButton className="mt-2" onClick={() => setFinale(false)}>{copy.next}</QuietButton>
        </div>
      </div>
    );
  }
  if (ranked) {
    // A ranked 1v1 of the online queue: the result with its rank change, and the next search instead of a room.
    const table = race.standings ?? [];
    const firsts = table.filter((r) => r.place === 1);
    const won = firsts.length === 1 && firsts[0].seat === race.mySeat;
    const brand = raceCopy(locale);
    return (
      <Frame lang={locale}>
        <div className="flex flex-1 flex-col px-4 pb-6 pt-4">
          <div className="mt-4 text-center">
            <p className="text-xs font-black uppercase tracking-[0.2em] opacity-75">{brand.brandA} {brand.brandB}</p>
            <ResultSeats seats={people} me={race.mySeat} rival={1 - race.mySeat} youLabel={shared.you}
              heading={firsts.length > 1 ? shared.draw : won ? shared.won : shared.lost}
              outcome={firsts.length > 1 ? "draw" : won ? "win" : "loss"}
              scores={[table.find(r => r.seat === race.mySeat)?.position, table.find(r => r.seat !== race.mySeat)?.position]}>
              <p className="text-xs font-bold">{brand.spaces}</p>
            </ResultSeats>
            {forfeitLine(rank, locale) && <p className="mt-2 text-sm opacity-80">{forfeitLine(rank, locale)}</p>}
          </div>
          <RankResultPanel className="mt-4" result={rank} locale={locale} returnTo="/horserace" />
          <div className="flex-1" />
          <GreenButton className="mt-6" onClick={onRoom}>{onlineCopy(locale).result.findNew}</GreenButton>
          <QuietButton className="mt-3" onClick={onExit}>{shared.exit}</QuietButton>
        </div>
      </Frame>
    );
  }
  return <RaceResults view={race} locale={locale} onRoom={onRoom} onExit={onExit} />;
}

export const footballRaceScreens: RoomGameScreens<FootballRaceServerView, FootballRaceCommand> = {
  brand: (locale) => { const copy = raceCopy(locale); return [copy.brandA, copy.brandB] as const; },
  Board,
  Results,
  wide: (view) => view.phase === "pick" || view.phase === "reveal",
};

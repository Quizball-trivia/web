"use client";

import { seatFriendId } from "@/features/online-kit/SeatFriendButton";
import { useEffect, useMemo, useState } from "react";
import { seatAvatar } from "@/features/duel/DuelAvatar";
import { onlineCopy } from "@/features/online-kit/copy";
import { ReportFoot } from "@/features/report";
import type { RoomClientRules } from "@/features/room/useRoomConnection";
import type { RoomConnection, RoomGameScreens } from "@/features/wordgames/RoomGameShell";
import type { RoomStatePayload } from "@/lib/realtime/socket.types";
import type { AvatarCustomization } from "@/types/game";
import { BoardScreen } from "./BoardScreen";
import { boardCopy } from "./board.copy";
import { IDLE_LIMIT, normalize, type Action } from "./board.rules";
import { fromView, type BoardView } from "./board.view";

/** A move as the room sends it: the board's action and the decision window it answers (a stale one is refused). */
export type TrebleCommand = Exclude<Action, { k: "guess" }> & { window: number } | { k: "guess"; text: string; window: number };

const listOf = (view: BoardView) => (view.phase.k === "challenge" || view.phase.k === "scout" ? view.phase.list : null);

export const trebleRoomRules: RoomClientRules<TrebleCommand> = {
  // Each window takes one move, except a list card: one guess per name.
  slot: (c) => (c.k === "guess" ? `g:${c.window}:${normalize(c.text)}` : `w:${c.window}`),
  settled: (view, c) => {
    const v = view as BoardView | null;
    if (!v || v.window !== c.window) return true;
    return c.k === "guess" && (listOf(v)?.tried.includes(normalize(c.text).slice(0, 60)) ?? false);
  },
  acceptSettles: true,
};

/** The server's clock, ticking on screen (the board counts its own deadlines down from it). */
function useServerNow(nowMs: () => number): number {
  const [now, setNow] = useState(() => nowMs());
  useEffect(() => {
    const id = window.setInterval(() => setNow(nowMs()), 250);
    return () => window.clearInterval(id);
  }, [nowMs]);
  return now;
}

/** Names and faces per board seat, from the room's seats (the seat number is the board's). */
function useSeats(view: BoardView, snapshot: RoomStatePayload, locale: string) {
  const you = boardCopy(locale).online.you;
  return useMemo(() => {
    const bySeat = new Map(snapshot.seats.filter((s) => s.seat !== null).map((s) => [s.seat!, s]));
    const names: string[] = [];
    const avatars: AvatarCustomization[] = [];
    view.seats.forEach((_, seat) => {
      const who = bySeat.get(seat);
      // The log speaks of every seat by name ("X signs…"); lists and banners say "You" themselves.
      names.push(who?.username?.trim() || (who?.userId === snapshot.me.userId ? you : "—"));
      avatars.push(seatAvatar(who ?? { userId: String(seat), avatarCustomization: null, avatarUrl: null, isGuest: true }));
    });
    const friendIds = view.seats.map((_, seat) => seatFriendId(bySeat.get(seat), snapshot.me.userId));
    return { names, avatars, friendIds };
  }, [view.seats, snapshot.seats, snapshot.me.userId, you]);
}

function TrebleBoard({ view, snapshot, room, locale }: { view: BoardView; snapshot: RoomStatePayload; room: RoomConnection<TrebleCommand>; locale: string; error: string | null }) {
  const mySeat = snapshot.me.seat ?? 0;
  const { names, avatars } = useSeats(view, snapshot, locale);
  const shown = useMemo(() => fromView(view, names, mySeat, locale), [view, names, mySeat, locale]);
  const now = useServerNow(room.nowMs);
  // Every refusal unlocks the question card again (the answer did not count).
  const [refusals, setRefusals] = useState(0);
  const [seenRefused, setSeenRefused] = useState(room.refused);
  if (room.refused !== seenRefused) {
    setSeenRefused(room.refused);
    if (room.refused) setRefusals((n) => n + 1);
  }
  const onAction = (action: Action) => room.send({ ...action, window: view.window } as TrebleCommand);
  return (
    <BoardScreen bare state={shown.state} idx={shown.idx} mySeat={mySeat} locale={locale} now={now} avatars={avatars}
      onAction={onAction} refusals={refusals} online onLeave={() => room.leave()} />
  );
}

function TrebleResults({ view, snapshot, locale, onRoom, onExit }: { view: BoardView; snapshot: RoomStatePayload; locale: string; onRoom: () => void; onExit: () => void }) {
  const mySeat = snapshot.me.seat ?? 0;
  const { names, avatars, friendIds } = useSeats(view, snapshot, locale);
  const shown = useMemo(() => fromView(view, names, mySeat, locale), [view, names, mySeat, locale]);
  const [now] = useState(() => Date.now());
  const table = snapshot.lobbyId === null;
  const mine = table ? snapshot.result?.standings.find((s) => s.userId === snapshot.me.userId) ?? null : null;
  const coins = mine?.coins ?? null;
  const copy = boardCopy(locale);
  // A paying place (1st or 2nd) that paid nothing says why, so the payout never looks broken.
  const guest = snapshot.seats.find((s) => s.userId === snapshot.me.userId)?.isGuest === true;
  const coinsNote = mine && coins === 0 && mine.place <= 2 && !view.seats[mySeat]?.left
    ? guest ? copy.end.noCoins.guest : view.phase.k === "over" && view.phase.reason === "alone" ? copy.end.noCoins.alone : copy.end.noCoins.limit
    : null;
  return (
    <div className="fixed inset-0 z-40 overflow-y-auto bg-surface-page text-white">
      <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-2 pb-6 pt-3 sm:px-4 lg:max-w-6xl lg:px-8">
        <BoardScreen bare state={shown.state} idx={shown.idx} mySeat={mySeat} locale={locale} now={now} avatars={avatars}
          onAction={() => undefined} onPlayAgain={onRoom} coins={coins} coinsNote={coinsNote} audio={false} friendIds={friendIds}
          exit={table ? { label: onlineCopy(locale).back, onExit } : undefined} />
        <ReportFoot />
      </div>
    </div>
  );
}

/** Why this seat is out of the game: taken out for missed turns, or left. */
function outNotice(view: BoardView, locale: string, snapshot: RoomStatePayload): readonly [string, string] {
  const copy = boardCopy(locale);
  const seat = snapshot.me.seat === null ? null : view.seats[snapshot.me.seat];
  return [seat && !snapshot.me.left && seat.idle >= IDLE_LIMIT ? copy.end.droppedIdle : copy.end.youLeft, copy.leave.text] as const;
}

export const trebleScreens: RoomGameScreens<BoardView, TrebleCommand> = {
  brand: (locale) => {
    const copy = boardCopy(locale);
    return [copy.brandA, copy.brandB] as const;
  },
  Board: TrebleBoard as RoomGameScreens<BoardView, TrebleCommand>["Board"],
  Results: TrebleResults,
  wide: () => true,
  // Mid-game a table is cancelled only when no person is left at it: the one who walked out (or was taken out) sees
  // this. A friend room's cancellation is the generic notice.
  cancelled: (view, locale, snapshot) => (snapshot.lobbyId === null ? outNotice(view, locale, snapshot) : null),
  // At an online table the board's taken-out seat is given up at once (the server frees it for a new search).
  removed: (view, locale, snapshot) => outNotice(view, locale, snapshot),
};

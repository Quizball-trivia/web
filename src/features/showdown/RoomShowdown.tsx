'use client';

/** The showdown of a 1v1 room game with server-confirmed per-game ranks. */

import { seatAvatar } from '@/features/duel/DuelAvatar';
import { useMemo } from 'react';
import type { AvatarCustomization } from '@/types/game';
import { useFlairCopy } from '@/features/flair/copy';
import { useMyLoadout } from '@/features/stage/myLoadout';
import type { RoomStatePayload } from '@/lib/realtime/socket.types';
import { MatchShowdown } from './MatchShowdown';

type Seat = RoomStatePayload['seats'][number];

const NOOP = () => {};
const EMPTY_LOOK = {};

export function RoomShowdown({ snapshot, fallbackName }: { snapshot: RoomStatePayload; fallbackName: string }) {
  const { copy } = useFlairCopy();
  const gear = useMyLoadout(EMPTY_LOOK);
  const seats = snapshot.seats.filter((s) => s.active);
  const mine = seats.find((s) => s.userId === snapshot.me.userId) ?? seats[0];
  const theirs = seats.find((s) => s !== mine) ?? seats[1];
  const games = copy.games as Record<string, string | undefined>;
  const gameName = games[snapshot.game] ?? fallbackName;
  const myLook = useMemo(() => seatAvatar(mine), [mine]);
  const theirLook = useMemo(() => seatAvatar(theirs), [theirs]);
  const info = (seat: Seat, customization: AvatarCustomization) => ({
    userId: seat.userId, name: seat.username, customization, flair: seat.flair,
    country: seat.country, clubId: seat.clubId, form: seat.form,
  });
  return (
    <MatchShowdown source="room" matchId={snapshot.matchId} rated={snapshot.lobbyId === null}
      gameName={gameName} onComplete={NOOP} wrapperClassName="fixed inset-0 z-40 h-dvh"
      you={{ ...info(mine, myLook), ball: gear.ball, tifo: gear.tifo }} them={info(theirs, theirLook)} />
  );
}

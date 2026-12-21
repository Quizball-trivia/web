'use client';

/** The showdown of a 1v1 room game without ranks (every game but Kick Off and Tic Tac Toe): design F, no tier or Elo. */

import { seatAvatar } from '@/features/duel/DuelAvatar';
import { useMemo } from 'react';
import type { AvatarCustomization } from '@/types/game';
import { useFlairCopy } from '@/features/flair/copy';
import { useMyLoadout } from '@/features/stage/myLoadout';
import type { RoomStatePayload } from '@/lib/realtime/socket.types';
import { useSeatLoadout } from './seatLoadout';
import { ShowdownV2 } from './ShowdownV2';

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
  const yourLoadout = useSeatLoadout({ customization: myLook, flair: mine.flair, ball: gear.ball, tifo: gear.tifo });
  const theirLoadout = useSeatLoadout({ customization: theirLook, flair: theirs.flair });
  const info = (seat: Seat, look: AvatarCustomization) => ({
    username: seat.username, avatar: 'avatar-1', avatarCustomization: look,
    countryCode: seat.country ?? undefined, favoriteClub: seat.clubId ?? null, recentForm: seat.form,
  });
  return (
    <ShowdownV2 design="f" rankless matchType="friendly" gameMode={gameName} onComplete={NOOP} wrapperClassName="fixed inset-0 z-40 h-dvh"
      playerUsername={mine.username} playerAvatar="avatar-1" opponentUsername={theirs.username} opponentAvatar="avatar-1"
      playerInfo={info(mine, myLook)} opponentInfo={info(theirs, theirLook)} playerLoadout={yourLoadout} opponentLoadout={theirLoadout} />
  );
}

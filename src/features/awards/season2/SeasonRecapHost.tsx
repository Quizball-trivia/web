'use client';

/**
 * The season recap (docs/season3/SEASON2-AWARDS-BUILD-PLAN.md v2), never on its own (owner 2026-12-20: no login
 * pop-ups): it plays when the member taps the Play page card (RecapPlayCard) or "Watch again" on the profile while its
 * window is open. Everything is per account and season: a switch to another account never inherits a dismissal or a replay,
 * and the acknowledgement names the account it is for. This host is light; the screens load only when they play.
 */
import { useEffect, useMemo, useRef } from 'react';
import dynamic from 'next/dynamic';
import { recapKey, useAckSeasonRecap, useMySeasonRecap, useNow, useRecapState } from '@/lib/queries/seasonRecap.queries';
import { useAuthStore } from '@/stores/auth.store';
import type { AvatarCustomization } from '@/types/game';

const SeasonRecapPresenter = dynamic(() => import('./SeasonRecapPresenter'), { ssr: false });

/** "Watch again" from the profile (only while the window is open, checked at the tap). */
export function useRecapReplay(): { play: (season: number, closesAt: string | null) => void } {
  const viewer = useAuthStore((s) => (s.status === 'authenticated' ? s.user?.id ?? null : null));
  const play = useRecapState((s) => s.play);
  return {
    play: (season, closesAt) => {
      if (!viewer || (closesAt && Date.now() >= Date.parse(closesAt))) return;
      play(recapKey(viewer, season));
    },
  };
}

/** Acknowledgements sent per `<viewer>:<season>` this page session (the first one plus resends). */
export const MAX_ACK_SENDS = 4;
/** One send with its own retries (1 + 2 + 4 s) is over well before this; a send that never settles stops blocking. */
const ACK_IN_FLIGHT_MS = 30_000;
const ackSends = new Map<string, number>();
const ackStartedAt = new Map<string, number>();

/** False when nothing was sent (one is in flight, or this session's sends are used up). */
function sendAck(key: string, send: () => Promise<unknown>): boolean {
  const started = ackStartedAt.get(key);
  if ((started !== undefined && Date.now() - started < ACK_IN_FLIGHT_MS) || (ackSends.get(key) ?? 0) >= MAX_ACK_SENDS) return false;
  ackSends.set(key, (ackSends.get(key) ?? 0) + 1);
  const at = Date.now();
  ackStartedAt.set(key, at);
  send().catch(() => undefined).finally(() => {
    if (ackStartedAt.get(key) === at) ackStartedAt.delete(key);
  });
  return true;
}

/** Tests only: a fresh page session. */
export function resetRecapAcks() {
  ackSends.clear();
  ackStartedAt.clear();
}

export function SeasonRecapHost() {
  const user = useAuthStore((s) => (s.status === 'authenticated' ? s.user : null));
  const viewer = user?.id ?? null;
  const { data, dataUpdatedAt } = useMySeasonRecap();
  const ack = useAckSeasonRecap();
  const { dismissed, replay, dismiss, stop } = useRecapState();
  const now = useNow();
  const recap = data?.recap ?? null;
  const key = viewer && recap ? recapKey(viewer, recap.season) : null;

  const me = useMemo(() => user && {
    nick: user.nickname ?? 'You',
    look: (user.avatar_customization as AvatarCustomization | null) ?? null,
    country: user.country,
    club: user.favorite_club,
  }, [user]);

  const trophyIds = useMemo(() => (recap?.boardTrophies ?? []).map((t) => t.id), [recap]);
  // Dismissed here but a fresh server answer still says "show": the acknowledgement was lost; send it again, once per
  // answer, a few times at most this session, and never while one is in flight (counted per account and season outside
  // this host, so a remount does not start over).
  const resent = useRef<string | null>(null);
  useEffect(() => {
    if (!key || !recap || !viewer || !recap.shouldShow || !dismissed[key]) return;
    const attempt = `${key}:${dataUpdatedAt}`;
    if (resent.current === attempt) return;
    if (sendAck(key, () => ack.mutateAsync({ season: recap.season, owner: viewer, trophyIds }))) resent.current = attempt;
  }, [ack, dataUpdatedAt, dismissed, key, recap, trophyIds, viewer]);

  if (!recap || !me || !viewer || !key || replay !== key) return null;
  const firstTime = recap.shouldShow && !dismissed[key];
  const replaying = !firstTime && recap.open && !!recap.story && (!recap.closesAt || now < Date.parse(recap.closesAt));
  if (!replaying && !firstTime) return null;

  const finish = () => {
    if (firstTime) {
      // The answer this dismissal is based on counts as already tried (the call below is that attempt).
      resent.current = `${key}:${dataUpdatedAt}`;
      dismiss(key, trophyIds);
      sendAck(key, () => ack.mutateAsync({ season: recap.season, owner: viewer, trophyIds }));
    } else stop(key);
  };
  return <SeasonRecapPresenter key={key} recap={recap} viewer={viewer} me={me} replay={replaying && !firstTime} onDone={finish} />;
}

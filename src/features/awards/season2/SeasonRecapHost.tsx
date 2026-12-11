'use client';

/**
 * The season recap on login (docs/season3/SEASON2-AWARDS-BUILD-PLAN.md v2): once per member and season, the first
 * time they open Quizball after the season's results are published — the Wrapped story while its window is open
 * (active players only), then their rewards; acknowledged when it ends or is skipped. Watched again from the profile
 * (useRecapReplay) while the window is open. Real data only: no recap, no screen (never the prototype's sample).
 */
import { useCallback, useMemo, useState } from 'react';
import { create } from 'zustand';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api/client';
import { useAckSeasonRecap, useMySeasonRecap } from '@/lib/queries/seasonRecap.queries';
import { useAuthStore } from '@/stores/auth.store';
import { useSetIdentityLoadout } from '@/features/flair/api';
import type { AvatarCustomization } from '@/types/game';
import { LoginMoment } from './Season2Lab';
import { Season2Wrapped } from './Season2Wrapped';
import { packFromRecap } from './fromApi';
import { useSeasonText } from './copy';
import { hasWrapped } from './pack';

/** "Watch again" from the profile opens the story here. */
export const useRecapReplay = create<{ open: boolean; play: () => void; close: () => void }>((set) => ({
  open: false,
  play: () => set({ open: true }),
  close: () => set({ open: false }),
}));

const SEAL_RANK: Record<string, number> = { animated: 4, gold: 3, silver: 2, bronze: 1 };

export function SeasonRecapHost() {
  const user = useAuthStore((s) => (s.status === 'authenticated' ? s.user : null));
  const { data } = useMySeasonRecap();
  const ack = useAckSeasonRecap();
  const replay = useRecapReplay();
  const [closed, setClosed] = useState(false);
  const router = useRouter();
  const queryClient = useQueryClient();
  const { set: setLoadout } = useSetIdentityLoadout();
  const recap = data?.recap ?? null;

  const me = useMemo(() => user && {
    nick: user.nickname ?? 'You',
    look: (user.avatar_customization as AvatarCustomization | null) ?? null,
    country: user.country,
    club: user.favorite_club,
  }, [user]);
  const T = useSeasonText();
  const pack = useMemo(() => (recap && me ? packFromRecap(recap, me, T) : null), [recap, me, T]);

  const finish = useCallback(() => {
    setClosed(true);
    replay.close();
    if (recap?.shouldShow) ack.mutate(recap.season);
  }, [ack, recap, replay]);

  /** Wears the season's best title the member owns (the one the last screen names), then opens the profile. */
  const wear = useCallback(async () => {
    if (!recap || !user) return;
    try {
      const loadout = await apiFetch('get', '/api/v1/profile-items/loadout');
      const best = loadout.title.owned
        .filter((t) => t.id.startsWith('season_award') && t.params.season === String(recap.season))
        .sort((x, y) => (SEAL_RANK[y.seal] ?? 0) - (SEAL_RANK[x.seal] ?? 0))[0];
      if (best) await setLoadout({ title: { id: best.id, ref: best.ref } }, user.id);
    } catch {
      // Wearing is a convenience: the recap still ends, the title stays in the Collection.
    }
    void queryClient.invalidateQueries({ queryKey: ['profile-items'] });
    router.push('/profile');
  }, [queryClient, recap, router, setLoadout, user]);

  if (!recap || !pack || !me) return null;
  const replaying = replay.open && recap.open && !!recap.story;
  if (!replaying && (closed || !recap.shouldShow)) return null;

  const rewards = (play?: Parameters<typeof LoginMoment>[0]['play'], done: () => void = finish) => (
    <LoginMoment key={`rewards-${recap.season}`} pack={pack} nick={me.nick} onDone={done} skipIntro={!!play} {...(play ? { play } : {})} onWear={wear} />
  );
  if (recap.open && hasWrapped(pack.players[me.nick])) {
    return <Season2Wrapped key={`story-${recap.season}`} pack={pack} nick={me.nick} replay={replaying} onDone={finish} rewards={(sound, done) => rewards(sound.play, done)} />;
  }
  return rewards();
}

'use client';

/**
 * The recap's screens (loaded only when a recap plays): the Wrapped story while its window is open, then the rewards,
 * and "Wear" equips exactly the title the last screen names. Everything else (when to show it, acknowledging it)
 * is the host's.
 */
import { useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { apiFetch } from '@/lib/api/client';
import { expectedUserHeaders } from '@/lib/auth/expectedUser';
import type { SeasonRecapResponse } from '@/lib/repositories/seasonRecap.repo';
import { useSetIdentityLoadout } from '@/features/flair/api';
import type { AvatarCustomization } from '@/types/game';
import { LoginMoment } from './Season2Lab';
import { Season2Wrapped } from './Season2Wrapped';
import { awardKeyOf, packFromRecap } from './fromApi';
import { useSeasonText } from './copy';
import { hasWrapped } from './pack';

type Recap = NonNullable<SeasonRecapResponse['recap']>;

export default function SeasonRecapPresenter({ recap, viewer, me, replay, onDone }: {
  recap: Recap;
  viewer: string;
  me: { nick: string; look: AvatarCustomization | null; country: string | null; club: string | null };
  replay: boolean;
  onDone: () => void;
}) {
  const T = useSeasonText();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { set: setLoadout } = useSetIdentityLoadout();
  const pack = useMemo(() => packFromRecap(recap, me, T), [recap, me, T]);

  /** Wears the title the last screen showed (that award and scope, this season), then opens the profile. */
  const wear = useCallback(async (titleAwardId: string) => {
    const { award, scope } = awardKeyOf(titleAwardId);
    const country = award === 'ambassador' ? pack.wins.find((w) => w.award === titleAwardId)?.country ?? '' : scope;
    try {
      const loadout = await apiFetch('get', '/api/v1/profile-items/loadout', { headers: expectedUserHeaders(viewer) });
      const title = loadout.title.owned.find((t) => t.id.startsWith('season_award') && t.params.season === String(recap.season)
        && t.params.award === award && (t.params.scope ?? '') === (country ?? ''));
      if (!title) throw new Error('title not owned');
      const result = await setLoadout({ title: { id: title.id, ref: title.ref } }, viewer);
      if (!result.ok) throw new Error(result.reason);
      void queryClient.invalidateQueries({ queryKey: ['profile-items'] });
      router.push('/profile');
    } catch {
      toast.error(T.c.moment.wearFailed);
    }
  }, [T, pack.wins, queryClient, recap.season, router, setLoadout, viewer]);

  const rewards = (play: Parameters<typeof LoginMoment>[0]['play'] | undefined, done: () => void) => (
    <LoginMoment key={`rewards-${recap.season}`} pack={pack} nick={me.nick} onDone={done} skipIntro={!!play} {...(play ? { play } : {})} onWear={wear} />
  );
  if (recap.open && hasWrapped(pack.players[me.nick])) {
    return <Season2Wrapped key={`story-${recap.season}`} pack={pack} nick={me.nick} replay={replay} onDone={onDone} rewards={(sound, done) => rewards(sound.play, done)} />;
  }
  return rewards(undefined, onDone);
}

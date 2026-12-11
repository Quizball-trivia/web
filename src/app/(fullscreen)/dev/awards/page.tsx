'use client';

/**
 * Dev: season honours (docs/season3/STICKERS-AND-HONOURS.md §4): the moment you get one, your profile, and how others
 * see it in games. `?tab=ceremony|profile|ingame`. Invented player and content only. Guarded by NODE_ENV.
 */

import { notFound, useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { CeremonyTab } from '@/features/awards/ceremony';
import { InGameTab } from '@/features/awards/ingame';
import { ProfileTab } from '@/features/awards/profile';
import { EverywhereTab } from '@/features/awards/everywhere';
import { RewardsTab } from '@/features/awards/rewards';
import { UnlocksTab } from '@/features/awards/unlocks';
import { StudioTab } from '@/features/awards/studio';
import { cn } from '@/lib/utils';
import { GoldenBallPreview } from '@/features/awards/art/GoldenBallPreview';
import { TrophiesPreview } from '@/features/awards/art/TrophiesPreview';
import { CompletionPreview } from '@/features/awards/art/completion/CompletionPreview';

const TABS = [
  { id: 'ceremony', label: 'You get it', Body: CeremonyTab },
  { id: 'profile', label: 'Your profile', Body: ProfileTab },
  { id: 'ingame', label: 'In games', Body: InGameTab },
  { id: 'everywhere', label: 'Frames on every screen', Body: EverywhereTab },
  { id: 'rewards', label: 'Season rewards', Body: RewardsTab },
  { id: 'unlocks', label: 'Unlock coverage', Body: UnlocksTab },
  { id: 'studio', label: 'Reward Studio', Body: StudioTab },
] as const;

export default function DevAwardsPage() {
  if (process.env.NODE_ENV !== 'development') notFound();
  return (
    <Suspense>
      <Awards />
    </Suspense>
  );
}

function Awards() {
  const q = useSearchParams();
  const [tab, setTab] = useState(() => TABS.find((t) => t.id === q.get('tab'))?.id ?? 'ceremony');
  const pick = (id: (typeof TABS)[number]['id']) => {
    setTab(id);
    const url = new URL(window.location.href);
    url.searchParams.set('tab', id);
    window.history.replaceState(null, '', url);
  };
  if (q.get('tab') === 'ball') return <GoldenBallPreview />;
  if (q.get('tab') === 'trophies') return <TrophiesPreview />;
  if (q.get('tab') === 'completion') return <CompletionPreview />;
  const Body = TABS.find((t) => t.id === tab)!.Body;
  return (
    <div className="min-h-dvh bg-surface-page font-poppins text-white">
      <nav className="sticky top-0 z-50 flex gap-1 overflow-x-auto border-b border-white/10 bg-surface-page/95 px-3 py-2 backdrop-blur" data-awards-tabs>
        {TABS.map((t) => (
          <button key={t.id} type="button" onClick={() => pick(t.id)} className={cn('shrink-0 whitespace-nowrap rounded-full px-4 py-1.5 text-xs font-extrabold uppercase', tab === t.id ? 'bg-white text-surface-page' : 'bg-white/10 text-white/75 hover:bg-white/15')} data-tab={t.id}>
            {t.label}
          </button>
        ))}
      </nav>
      <Body />
    </div>
  );
}

'use client';

/** Dev: the games with their new 3D stages, playable against a scripted rival. `?game=ttt|ttt-daily|darts|draft|clues|both|chain|odd|tenable|mines|minute|closest|closest-daily|countdown|career|countdown-duel|career-duel&demo=1|win|lose&tier=&reduced=1`. */

import dynamic from 'next/dynamic';
import { notFound, useSearchParams } from 'next/navigation';
import { Suspense, type ComponentType } from 'react';
import { useLocale } from '@/contexts/LocaleContext';
import type { DemoProps } from '@/features/five-demo/demo';
import type { DailyChallengeType } from '@/lib/domain/dailyChallenge';
import type { Locale } from '@/lib/i18n/messages';
import type { StageTierChoice } from '@/features/stage/stageTier';

const TttDemo = dynamic(() => import('@/features/five-demo/TttDemo').then((m) => m.TttDemo), { ssr: false });
const GAMES: Record<string, ComponentType<DemoProps>> = {
  darts: dynamic(() => import('@/features/five-demo/DartsDemo').then((m) => m.DartsDemo), { ssr: false }),
  draft: dynamic(() => import('@/features/five-demo/DraftDemo').then((m) => m.DraftDemo), { ssr: false }),
  clues: dynamic(() => import('@/features/five-demo/CluesDemo').then((m) => m.CluesDemo), { ssr: false }),
  both: dynamic(() => import('@/features/five-demo/BothDemo').then((m) => m.BothDemo), { ssr: false }),
  chain: dynamic(() => import('@/features/five-demo/RivalDemos').then((m) => m.ChainDemo), { ssr: false }),
  odd: dynamic(() => import('@/features/five-demo/RivalDemos').then((m) => m.OddDemo), { ssr: false }),
  tenable: dynamic(() => import('@/features/five-demo/RivalDemos').then((m) => m.TenableDemo), { ssr: false }),
  mines: dynamic(() => import('@/features/five-demo/RivalDemos').then((m) => m.MineDemo), { ssr: false }),
  minute: dynamic(() => import('@/features/five-demo/RivalDemos').then((m) => m.MinuteDemo), { ssr: false }),
  'countdown-duel': dynamic(() => import('@/features/five-demo/RivalDemos').then((m) => m.CountdownDuelDemo), { ssr: false }),
  'career-duel': dynamic(() => import('@/features/five-demo/RivalDemos').then((m) => m.CareerDuelDemo), { ssr: false }),
  closest: dynamic(() => import('@/features/five-demo/RivalDemos').then((m) => m.ClosestDemo), { ssr: false }),
};

const GridDailyDemo = dynamic(() => import('@/features/five-demo/GridDailyDemo').then((m) => m.GridDailyDemo), { ssr: false });
const DailyDemo = dynamic(() => import('@/features/five-demo/DailyDemo').then((m) => m.DailyDemo), { ssr: false });
const DAILIES: Record<string, DailyChallengeType> = { 'closest-daily': 'statSniper', countdown: 'countdown', career: 'careerPath' };

export default function DevFivePage() {
  if (process.env.NODE_ENV !== 'development') notFound();
  return <Suspense><Demo /></Suspense>;
}

function Demo() {
  const q = useSearchParams();
  const demo = q.get('demo');
  const tier = (q.get('tier') ?? 'auto') as StageTierChoice;
  const { locale } = useLocale();
  const Game = GAMES[q.get('game') ?? ''];
  if (Game) return <Game auto={demo !== null} tier={tier} locale={q.get('lang') ?? locale} />;
  if (q.get('game') === 'ttt-daily') return <GridDailyDemo tier={tier} locale={q.get('lang') as Locale | null ?? undefined} />;
  const daily = DAILIES[q.get('game') ?? ''];
  if (daily) return <DailyDemo type={daily} />;
  return <TttDemo auto={demo === '1' ? 'auto' : demo === 'win' || demo === 'lose' ? demo : false} tier={tier} reduced={q.get('reduced') === '1'} />;
}

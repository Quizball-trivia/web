'use client';

/** Dev: the games with their new 3D stages, playable against a scripted rival. `?game=ttt|ttt-daily|darts|draft|clues|both|chain|odd|tenable|mines|minute|closest|closest-daily|countdown|career|countdown-duel|career-duel&demo=1|win|lose&tier=&reduced=1`. /dev/game-lab adds the tools to set off each move by hand. */

import { notFound, useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { useLocale } from '@/contexts/LocaleContext';
import { FiveGame } from '@/features/five-demo/fiveGames';
import type { StageTierChoice } from '@/features/stage/stageTier';

export default function DevFivePage() {
  if (process.env.NODE_ENV !== 'development') notFound();
  return <Suspense><Demo /></Suspense>;
}

function Demo() {
  const q = useSearchParams();
  const d = q.get('demo');
  const { locale } = useLocale();
  return <FiveGame game={q.get('game') ?? 'ttt'} demo={d === 'win' || d === 'lose' ? d : d !== null ? '1' : null} tier={(q.get('tier') ?? 'auto') as StageTierChoice} locale={q.get('lang') ?? locale} reduced={q.get('reduced') === '1'} />;
}

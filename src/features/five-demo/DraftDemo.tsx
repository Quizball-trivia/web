'use client';

/** Dev: the daily Football Draft from the first spin to the season's result, on the playground's squads, no server. */

import { useState } from 'react';
import { DraftSim, type DraftSimConfig } from '@/features/playground/DraftSim';
import type { DemoProps } from './demo';

export function DraftDemo({ locale }: DemoProps) {
  const [config] = useState<DraftSimConfig>(() => ({ data: 'real', mode: 'daily', seats: 1, variant: 'budget', leagueId: 'pl', era: 'all', formation: '4-3-3', botSkill: 0.8, speed: 1, coins: 1000, intro: false, seed: `five-${Math.random()}` }));
  return <DraftSim config={config} locale={locale} log={() => undefined} />;
}

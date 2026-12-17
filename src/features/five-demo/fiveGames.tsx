'use client';

/** Dev: the games of /dev/five (each on its 3D stage against a scripted rival), for that page and /dev/game-lab. */

import dynamic from 'next/dynamic';
import type { ComponentType } from 'react';
import type { DailyChallengeType } from '@/lib/domain/dailyChallenge';
import type { Locale } from '@/lib/i18n/messages';
import type { StageTierChoice } from '@/features/stage/stageTier';
import type { DemoProps } from './demo';

const TttDemo = dynamic(() => import('./TttDemo').then((m) => m.TttDemo), { ssr: false });
const GridDailyDemo = dynamic(() => import('./GridDailyDemo').then((m) => m.GridDailyDemo), { ssr: false });
const DailyDemo = dynamic(() => import('./DailyDemo').then((m) => m.DailyDemo), { ssr: false });

const ROOMS: Record<string, ComponentType<DemoProps>> = {
  darts: dynamic(() => import('./DartsDemo').then((m) => m.DartsDemo), { ssr: false }),
  draft: dynamic(() => import('./DraftDemo').then((m) => m.DraftDemo), { ssr: false }),
  clues: dynamic(() => import('./CluesDemo').then((m) => m.CluesDemo), { ssr: false }),
  both: dynamic(() => import('./BothDemo').then((m) => m.BothDemo), { ssr: false }),
  chain: dynamic(() => import('./RivalDemos').then((m) => m.ChainDemo), { ssr: false }),
  odd: dynamic(() => import('./RivalDemos').then((m) => m.OddDemo), { ssr: false }),
  tenable: dynamic(() => import('./RivalDemos').then((m) => m.TenableDemo), { ssr: false }),
  mines: dynamic(() => import('./RivalDemos').then((m) => m.MineDemo), { ssr: false }),
  minute: dynamic(() => import('./RivalDemos').then((m) => m.MinuteDemo), { ssr: false }),
  'countdown-duel': dynamic(() => import('./RivalDemos').then((m) => m.CountdownDuelDemo), { ssr: false }),
  'career-duel': dynamic(() => import('./RivalDemos').then((m) => m.CareerDuelDemo), { ssr: false }),
  closest: dynamic(() => import('./RivalDemos').then((m) => m.ClosestDemo), { ssr: false }),
};
const DAILIES: Record<string, DailyChallengeType> = { 'closest-daily': 'statSniper', countdown: 'countdown', career: 'careerPath' };

export const FIVE_GAMES: ReadonlyArray<{ id: string; name: string; solo?: boolean }> = [
  { id: 'ttt', name: 'Tic Tac Toe' },
  { id: 'ttt-daily', name: 'Daily Grid', solo: true },
  { id: 'darts', name: 'Darts 501' },
  { id: 'draft', name: 'Football Draft (no 3D)', solo: true },
  { id: 'clues', name: 'Clues' },
  { id: 'both', name: 'Played for Both' },
  { id: 'chain', name: 'Name Chain' },
  { id: 'odd', name: 'Odd One Out' },
  { id: 'tenable', name: 'Tenable' },
  { id: 'mines', name: 'Minesweeper' },
  { id: 'minute', name: 'What Minute' },
  { id: 'closest', name: 'Closest Wins' },
  { id: 'countdown-duel', name: 'Countdown duel' },
  { id: 'career-duel', name: 'Career Path duel' },
  { id: 'closest-daily', name: 'Closest daily', solo: true },
  { id: 'countdown', name: 'Countdown daily', solo: true },
  { id: 'career', name: 'Career Path daily', solo: true },
];

/** What the lab's setup can change for a game: the dailies run their own stage (no quality pick, nobody plays them). */
export function labOptions(game: string): { tier: boolean; auto: boolean } {
  const own = !!DAILIES[game] || game === 'draft';
  return { tier: !own, auto: !own && game !== 'ttt-daily' };
}

/** `demo`: your side plays itself ('win' / 'lose': Tic Tac Toe's scripted endings). */
export function FiveGame({ game, demo, tier, locale, reduced = false }: { game: string; demo: '1' | 'win' | 'lose' | null; tier: StageTierChoice; locale: string; reduced?: boolean }) {
  const Room = ROOMS[game];
  if (Room) return <Room auto={demo !== null} tier={tier} locale={locale} />;
  if (game === 'ttt-daily') return <GridDailyDemo tier={tier} locale={locale as Locale} />;
  const daily = DAILIES[game];
  if (daily) return <DailyDemo type={daily} />;
  return <TttDemo auto={demo === '1' ? 'auto' : demo ?? false} tier={tier} reduced={reduced} />;
}

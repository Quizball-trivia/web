'use client';

import { useCallback, useMemo, useState } from 'react';

import { FixedLocaleProvider } from '@/contexts/LocaleContext';

import type { ProfileRecentMatch } from '@/features/profile/ProfileWeb';
import { RecentMatchesSection, StatGrid, StreakCard } from '@/features/profile/season3/sections';
import { cn } from '@/lib/utils';
import { AwardSheet, AlbumStrip, Cabinet, Header, HoldPicker, HonoursBySeason, Ranks, TabStrip, type Ctx } from './profile';
import { FALLBACK as INVENTED_ALBUM } from '@/features/flair/proto/panini/data';
import { useAlbumPages, useCompletedPage } from '../ceremony/album';
import { PAGES, STATS, STREAK, type Loadout, type Mode, type Phase, type View } from './data';
import { earnedFor, loadoutFor, updateLoadout, useDemoState } from './store';

const MODES: { id: Mode; label: string }[] = [
  { id: 'demo', label: 'Demo season' },
  { id: 'all', label: 'Everything' },
  { id: 'new', label: 'New player' },
];
const PHASES: { id: Phase; label: string }[] = [
  { id: 'running', label: 'Season running' },
  { id: 'over', label: 'Season over' },
];
const VIEWS: { id: View; label: string }[] = [
  { id: 'self', label: 'My view' },
  { id: 'other', label: 'What others see' },
];

function Seg<T extends string>({ value, options, onChange, name }: { value: T; options: { id: T; label: string }[]; onChange: (v: T) => void; name: string }) {
  return (
    <div role="radiogroup" aria-label={name} className="inline-flex rounded-full bg-white/[0.06] p-0.5">
      {options.map((o) => (
        <button key={o.id} type="button" role="radio" aria-checked={value === o.id} onClick={() => onChange(o.id)}
          className={cn('h-8 rounded-full px-3 font-poppins text-[11px] font-bold uppercase tracking-wide transition-colors', value === o.id ? 'bg-white text-[#0E1B3D]' : 'text-white/60 hover:text-white')}
          data-control={o.id}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Honours on the Season 3 profile (/dev/awards?tab=profile): an invented player, three seasons' worth of states. */
export function ProfileTab() {
  const [mode, setMode] = useState<Mode>('demo');
  const [view, setView] = useState<View>('self');
  const [phase, setPhase] = useState<Phase>('running');
  return (
    // The prototype's copy is English, so the real sections it reuses speak English too.
    <FixedLocaleProvider locale="en">
    <div data-awards-profile={mode}>
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-2 px-4 pt-3 md:px-6" data-awards-controls>
        <Seg name="Player" value={mode} options={MODES} onChange={setMode} />
        <Seg name="Season" value={phase} options={PHASES} onChange={setPhase} />
        <Seg name="Viewer" value={view} options={VIEWS} onChange={setView} />
      </div>
      <DemoProfile mode={mode} phase={phase} view={view} />
    </div>
    </FixedLocaleProvider>
  );
}

const score = (s: string) => ({ score: s, suffix: null, badge: null, badgeI18nKey: null, badgeVariant: null });
const match = (id: number, result: ProfileRecentMatch['result'], opponent: string, s: string, rp: number, time: string): ProfileRecentMatch => ({
  id, mode: 'ranked', competition: 'ranked', result, time, rpDelta: rp, opponent, opponentId: null, opponentIsAi: true,
  opponentAvatarUrl: null, opponentAvatarCustomization: null, opponentTier: null, scoreFormatted: score(s),
} as unknown as ProfileRecentMatch);
const MATCHES = [
  match(1, 'Win', 'Rival Inventado', '3-1', 21, '2h'),
  match(2, 'Win', 'Nube 77', '2-0', 18, '5h'),
  match(3, 'Loss', 'Lola Brisa', '1-2', -14, '1d'),
];

function DemoProfile({ mode, phase, view }: { mode: Mode; phase: Phase; view: View }) {
  // Shared with "You get it": what the demo player unlocked and wears there shows here.
  const demo = useDemoState();
  const earned = useMemo(() => earnedFor(mode, phase, demo), [mode, phase, demo]);
  const loadout = loadoutFor(mode, phase, demo);
  const [openId, setOpenId] = useState<string | null>(null);
  const setLoadout = useCallback((fn: (l: Loadout) => Loadout) => updateLoadout(mode, phase, fn), [mode, phase]);
  const close = useCallback(() => setOpenId(null), []);
  // The completed page: the album's first page as the album loads it (the same page the unlock shows).
  const first = useCompletedPage();
  const page = first ? { code: first.code, name: first.name, color: first.accent, hem: PAGES[0]!.hem } : { ...PAGES[0]!, name: INVENTED_ALBUM.pages[0]!.name };
  const album = useAlbumPages();
  const pages = useMemo(() => (album ?? INVENTED_ALBUM.pages).slice(0, 12).map((p) => ({ code: p.code, name: p.name, color: p.accent })), [album]);
  const c: Ctx = { mode, view, phase, earned, loadout, setLoadout, open: setOpenId, page, pages };
  const self = view === 'self';
  return (
    <div className="mx-auto max-w-6xl px-4 pb-10 pt-3 font-poppins md:px-6 lg:pt-6" data-profile-s3={view}>
      <Header c={c} />
      <HoldPicker c={c} />
      <TabStrip />
      <div className="mt-5 grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:grid-rows-[auto_1fr] lg:items-start lg:gap-x-8">
        <div className="space-y-6 lg:col-start-1 lg:row-start-1">
          <Ranks c={c} />
          <Cabinet c={c} />
          <HonoursBySeason c={c} />
        </div>
        <aside className="space-y-4 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:pt-[27.5px]">
          {self && <StreakCard days={STREAK[mode]} />}
          <StatGrid items={STATS[mode]} />
        </aside>
        <div className="space-y-6 lg:col-start-1 lg:row-start-2">
          <RecentMatchesSection matches={mode === 'new' ? MATCHES.slice(0, 2) : MATCHES} loading={false} error={null} isSelf={self} />
          <AlbumStrip c={c} />
        </div>
      </div>
      <AwardSheet id={openId} c={c} onClose={close} />
    </div>
  );
}

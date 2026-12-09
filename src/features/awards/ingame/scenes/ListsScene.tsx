'use client';

import { Bot } from 'lucide-react';
import { TierFrameAvatar } from '@/components/TierFrameAvatar';
import { DuelAvatar } from '@/features/duel/DuelAvatar';
import type { FrameRef } from '@/features/flair/FlairFrame';
import { PlayerTitle } from '@/features/flair/PlayerTitle';
import { useMyLoadout } from '@/features/stage/myLoadout';
import { Brand, poppins } from '@/features/wordgames/ui';
import { cn } from '@/lib/utils';
import { getTierAccent } from '@/utils/tierVisuals';
import { BOT, CHAMP, LOLA, MAR, PAMPA, PLAIN, SELVA, YOU_FALLBACK, type Person } from '../fixtures';
import { HonourIcons, Reveal } from '../honours';
import { FramedFigure, Phone } from '../shared';

/** The frame each holder wears with honours on (the engraved Golden Ball frame, the Team of the Season frame…). */
function honourFrame(p: Person): FrameRef | null {
  const ids = p.honours.map((h) => h.id);
  if (ids.includes('golden-ball')) return { kind: 'season', tier: 'GOAT', season: 3, stamp: { top: 'Golden Ball · S3', bottom: p.name } };
  if (ids.includes('silver-ball')) return { kind: 'season', tier: 'Captain', season: 3, stamp: { top: 'Silver Ball · S3', bottom: p.name } };
  if (ids.includes('grand-slam')) return { kind: 'season', tier: 'GOAT', season: 3, stamp: { top: 'Grand Slam', bottom: p.name } };
  if (ids.includes('team-of-season')) return { kind: 'season', tier: 'Legend', season: 3, stamp: { top: 'Team of the Season', bottom: 'S3' } };
  return null;
}

const STORE_FRAME: FrameRef = { kind: 'store', id: 'frame_chalk' };

/** The name, then its marks; where the column is too narrow for both (phones), the marks wrap under the name. */
function NameWithIcons({ person, on, className, size = 14 }: { person: Person; on: boolean; className?: string; size?: number }) {
  return (
    <span className={cn('flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-0.5', className)}>
      <span className="min-w-0 max-w-full truncate">{person.name}</span>
      <Reveal on={on && !person.bot}><HonourIcons honours={person.honours} size={size} /></Reveal>
    </span>
  );
}

/** The ranked 1v1 search, opponent found (OnlineQueueScreen): the opponent's marks after their name. */
function FoundCard({ on }: { on: boolean }) {
  const { look } = useMyLoadout(YOU_FALLBACK);
  return (
    <Phone height={470} className="bg-surface-page-alt">
      <div className="flex h-full flex-col items-center gap-6 px-4 pt-8 text-center">
        <div>
          <Brand words={['Football Darts', '501']} className="text-3xl leading-none" />
          <p className="mt-2 text-xs font-black uppercase tracking-[0.2em] text-brand-yellow" style={poppins}>Ranked · 1v1</p>
        </div>
        <div className="grid w-full grid-cols-[1fr_auto_1fr] items-start gap-3">
          <div className="flex min-w-0 flex-col items-center gap-2">
            <FramedFigure frame={{ kind: 'store', id: 'frame_club_stripes' }} look={look} width={68} feet={0.82} />
            <span className="w-full truncate text-sm font-black text-brand-green-light" style={poppins}>You</span>
          </div>
          <span className="mt-12 text-lg font-black uppercase text-white/50" style={poppins}>vs</span>
          <div className="flex min-w-0 flex-col items-center gap-2">
            <FramedFigure frame={on ? honourFrame(CHAMP)! : STORE_FRAME} look={CHAMP.look} width={68} feet={0.82} goldBoots={false} />
            <span className="flex w-full justify-center text-center text-sm font-black" style={poppins}>
              <NameWithIcons person={CHAMP} on={on} className="justify-center" />
            </span>
            {on && <PlayerTitle title={{ text: 'Golden Ball S3', seal: 'gold' }} size="sm" className="-mt-1 justify-center" />}
          </div>
        </div>
        <p className="text-2xl font-black uppercase text-brand-green-light" style={poppins}>Opponent found</p>
        <div className="flex w-full items-center gap-2 rounded-2xl bg-white/[0.05] px-3 py-2 text-left">
          <DuelAvatar customization={BOT.look} size="xs" />
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-1 truncate text-xs font-bold"><Bot className="size-3.5 shrink-0 text-white/55" />{BOT.name}</p>
            <p className="text-[11px] text-white/55">A computer seat: never any honour marks.</p>
          </div>
        </div>
      </div>
    </Phone>
  );
}

const ROWS: { rank: number; p: Person; title?: string }[] = [
  { rank: 1, p: CHAMP, title: 'Golden Ball S3' },
  { rank: 2, p: SELVA, title: 'Playmaker S3' },
  { rank: 3, p: PAMPA },
  { rank: 4, p: MAR },
  { rank: 5, p: LOLA },
  { rank: 6, p: PLAIN },
];

/** The leaderboard (LeaderboardTable rows, Season 3): marks after the name, the frame on the figure. */
function Board({ on }: { on: boolean }) {
  const { look } = useMyLoadout(YOU_FALLBACK);
  const you: Person = { name: 'You', look, country: 'GE', rp: 1720, tier: 'Key Player', honours: [] };
  const row = (rank: number, p: Person, me: boolean, title?: string) => (
    <div key={p.name} className={cn('grid grid-cols-12 items-center gap-2 px-3 py-2.5', me && 'bg-brand-green')} data-lb-row={p.name}>
      <div className="col-span-2 text-center text-lg font-black tabular-nums" style={poppins}>#{rank}</div>
      <div className="col-span-6 flex min-w-0 items-center gap-2">
        <div className="h-[62px] w-[44px] shrink-0">
          <TierFrameAvatar tier={p.tier} avatarCustomization={p.look} countryCode={p.country} size="md" flairFrame={on ? honourFrame(p) : null} className="origin-top-left scale-[0.76]" />
        </div>
        <span className="flex min-w-0 flex-col">
          <NameWithIcons person={p} on={on} className="font-fun text-sm font-black uppercase" />
          {on && title && <PlayerTitle title={{ text: title, seal: 'gold' }} size="sm" className="mt-0.5" />}
        </span>
      </div>
      <div className="col-span-2 min-w-0 truncate text-center text-[10px] font-black uppercase" style={{ color: me ? '#fff' : getTierAccent(p.tier) }}>{p.tier}</div>
      <div className="col-span-2 text-center text-sm font-black tabular-nums" style={poppins}>{p.rp.toLocaleString('en')}</div>
    </div>
  );
  return (
    <Phone height={700}>
      <div className="px-3 pt-4">
        <p className="text-xl font-black uppercase">Leaderboard</p>
        <p className="mb-3 text-xs font-semibold text-white/55">Quiz Match · Season 4 · World</p>
        <div className="grid grid-cols-12 gap-2 px-3 pb-2 text-[10px] font-black uppercase tracking-[0.12em] text-white/45">
          <div className="col-span-2 text-center">Rank</div>
          <div className="col-span-6">Player</div>
          <div className="col-span-2 text-center">Tier</div>
          <div className="col-span-2 text-center">RP</div>
        </div>
        <div className="divide-y divide-brand-green/25 overflow-hidden rounded-[10px] border-2 border-[#38B60E]">
          {ROWS.map((r) => row(r.rank, r.p, false, r.title))}
          {row(48, you, true)}
        </div>
      </div>
    </Phone>
  );
}

export function ListsScene({ on }: { on: boolean }) {
  return (
    <div className="flex flex-col gap-4">
      <FoundCard on={on} />
      <Board on={on} />
    </div>
  );
}

export { honourFrame };

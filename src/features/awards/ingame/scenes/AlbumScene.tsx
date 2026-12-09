'use client';

import { BookOpen, ChevronLeft, ChevronRight } from 'lucide-react';
import { AvatarPreview } from '@/components/AvatarPreview';
import { HoldingGoldenBall } from '@/features/awards/art/HoldingTrophy';
import { cn } from '@/lib/utils';
import { CHAMP, KEVO, LUZ, PAMPA, SELVA, VARELO, VELA, type Person } from '../fixtures';
import { GOLD, HonourIcon, type HonourId } from '../honours';
import { Phone } from '../shared';

interface Legend {
  num: string;
  award: string;
  icon: HonourId;
  person: Person;
  /** The stripe colour behind the figure. */
  tone: string;
  got: boolean;
}

/** Page 1 of the Legends of Season 3 (page 2: the Team of the Season). The viewer has 6 of 9. */
const LEGENDS: Legend[] = [
  { num: 'LEG 01', award: 'Golden Ball', icon: 'golden-ball', person: CHAMP, tone: GOLD.base, got: true },
  { num: 'LEG 02', award: 'Silver Ball', icon: 'silver-ball', person: PAMPA, tone: '#9AA3AF', got: false },
  { num: 'LEG 03', award: 'Bronze Ball', icon: 'bronze-ball', person: LUZ, tone: '#B8702E', got: true },
  { num: 'LEG 04', award: 'Golden Boot', icon: 'golden-boot', person: VARELO, tone: GOLD.base, got: true },
  { num: 'LEG 05', award: 'Golden Glove', icon: 'golden-glove', person: KEVO, tone: GOLD.base, got: true },
  { num: 'LEG 06', award: 'Breakthrough', icon: 'breakthrough', person: VELA, tone: '#1CB0F6', got: false },
  { num: 'LEG 07', award: 'Playmaker', icon: 'playmaker', person: SELVA, tone: '#14213D', got: true },
  { num: 'LEG 08', award: 'Team of the Season', icon: 'team-of-season', person: SELVA, tone: '#38B60E', got: false },
  { num: 'LEG 09', award: 'Golden Ball', icon: 'golden-ball', person: CHAMP, tone: GOLD.base, got: true },
];

/** A Legends sticker: the winner's avatar in the album's style, nickname, award and season (gold-edged, like the Extras). */
function LegendSticker({ l, foil = false }: { l: Legend; foil?: boolean }) {
  return (
    <span className="@container relative block aspect-[5/7] overflow-hidden rounded-[5px] border-2 border-[#E2B53A] bg-[#0d1b21]" data-legend-sticker={l.num}>
      <span className="absolute inset-0" style={{ background: `repeating-linear-gradient(135deg, ${l.tone} 0 10px, ${l.tone}d9 10px 20px)` }} />
      {foil && <span className="absolute inset-0" style={{ background: 'linear-gradient(115deg, transparent 30%, rgba(255,255,255,0.28) 45%, transparent 60%)' }} />}
      {l.icon === 'golden-ball' ? (
        // The winner holding the trophy; the name band covers the legs, as the stickers show the upper body.
        <span className="absolute inset-x-[6%] top-[10%] bottom-0 flex justify-center overflow-hidden">
          <HoldingGoldenBall look={l.person.look} mode="chest" metal="gold" className="w-[88%]" />
        </span>
      ) : (
        <span className="absolute inset-x-[8%] bottom-[25%] top-[12%] flex items-end justify-center">
          <AvatarPreview customization={l.person.look} width="92%" />
        </span>
      )}
      <span className="absolute left-[5%] top-[4%] rounded-[3px] bg-black/55 px-1 py-px text-[8px] font-bold leading-none text-white/90">{l.num}</span>
      <span className="absolute right-[5%] top-[4%] grid size-5 place-items-center rounded-full bg-[#0d1b21]"><HonourIcon honour={{ id: l.icon }} size={14} /></span>
      <span className="absolute inset-x-0 bottom-0 bg-[#0d1b21] px-1 pb-1 pt-0.5 text-center leading-tight">
        <span className="block truncate text-[11cqw] font-black uppercase text-white">{l.person.name}</span>
        <span className="block truncate text-[8.5cqw] font-bold uppercase" style={{ color: GOLD.light }}>{l.award} · S3</span>
      </span>
    </span>
  );
}

export function AlbumScene({ on }: { on: boolean }) {
  return (
    <Phone height={720} className="bg-surface-page-alt">
      <div className="flex h-full flex-col px-4 pt-4">
        <header className="flex items-center gap-2">
          <BookOpen className="size-5 text-brand-yellow" />
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-black uppercase tracking-[0.16em] text-white/55">Shmanini album · Season 4</p>
            <p className="truncate text-lg font-black leading-tight">{on ? 'Legends of Season 3' : 'Your country'}</p>
          </div>
          <span className="rounded-full bg-white/10 px-2.5 py-1 text-xs font-black tabular-nums">{on ? '6 / 9' : '4 / 9'}</span>
        </header>
        {on ? (
          <>
            <p className="mt-1 text-xs text-white/60">Last season&rsquo;s winners, as stickers. Everyone collects them: page 1 of 2 (page 2 is the Team of the Season).</p>
            <div className="mt-3 grid grid-cols-3 gap-2" data-album-page="legends">
              {LEGENDS.map((l, i) =>
                l.got ? (
                  <LegendSticker key={l.num} l={i === 8 ? { ...l, num: 'LEG ★', award: 'Golden Ball · shiny' } : l} foil={i === 8} />
                ) : (
                  <span key={l.num} className="flex aspect-[5/7] flex-col items-center justify-center gap-1 rounded-[5px] border-2 border-dashed border-[#E2B53A]/45 text-center" data-sticker-empty={l.num}>
                    <span className="text-lg font-extrabold text-white/30">{l.num.split(' ')[1]}</span>
                    <span className="px-1 text-[9px] font-bold uppercase leading-tight text-white/35">{l.award}</span>
                  </span>
                ),
              )}
            </div>
          </>
        ) : (
          <>
            <p className="mt-1 text-xs text-white/60">Without honours the album opens straight on the regions: no page for last season&rsquo;s winners.</p>
            <div className="mt-3 grid grid-cols-3 gap-2" data-album-page="region">
              {Array.from({ length: 9 }, (_, i) => (
                <span key={i} className={cn('flex aspect-[5/7] items-center justify-center rounded-[5px] border-2 text-lg font-extrabold', i % 2 === 0 ? 'border-white bg-[linear-gradient(165deg,#1645FF,#0d1b21)] text-white/25' : 'border-dashed border-white/25 text-white/30')}>
                  {i + 1}
                </span>
              ))}
            </div>
          </>
        )}
        <div className="mt-auto flex items-center justify-between pb-4 pt-3 text-xs font-bold text-white/60">
          <span className="flex items-center gap-1"><ChevronLeft className="size-4" /> Cover</span>
          <span>Page 1</span>
          <span className="flex items-center gap-1">Next <ChevronRight className="size-4" /></span>
        </div>
      </div>
    </Phone>
  );
}

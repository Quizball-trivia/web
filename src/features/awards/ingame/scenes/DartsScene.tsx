'use client';

import { Target } from 'lucide-react';
import { HoldingTrophy } from '@/features/awards/art/HoldingTrophy';
import { Dartboard, DartLog } from '@/features/darts501/D501Board';
import { CategoryCard } from '@/features/darts501/D501Solo';
import { DuelAvatar } from '@/features/duel/DuelAvatar';
import { FIXTURE_CATEGORY, throws } from '@/features/playground/fixtures/darts501';
import { useMyLoadout } from '@/features/stage/myLoadout';
import { TopBar, poppins } from '@/features/wordgames/ui';
import { cn } from '@/lib/utils';
import type { AvatarCustomization } from '@/types/game';
import { LOLA, VARELO, YOU_FALLBACK } from '../fixtures';
import { GOLD, GoatStamp, Reveal } from '../honours';
import { Phone } from '../shared';

const NOOP = () => {};
/** Lola's leg (seat 1): 501 → 341 → 214 → 108 → 63 → out. Invented names and numbers. */
const DARTS = throws([[0, 160, 1], [1, 127, 1], [2, 106, 1], [3, 45, 1], [4, 63, 1]]);
/** Where her last three darts stuck (board units, -4…104). */
const STUCK = [{ x: 47, y: 52 }, { x: 30, y: 40 }, { x: 58, y: 68 }];

/** A dart stuck in the board: the tip at (x, y), barrel and flights up and to the right. */
function StuckDart({ x, y, gold }: { x: number; y: number; gold: boolean }) {
  const barrel = gold ? GOLD.base : '#FFFFFF';
  const flight = gold ? GOLD.base : '#1645FF';
  const edge = gold ? GOLD.dark : '#0B1E8C';
  return (
    <g data-dart={gold ? 'golden' : 'plain'}>
      <line x1={x} y1={y} x2={x + 10} y2={y - 11.5} stroke={barrel} strokeWidth="2.4" strokeLinecap="round" />
      <line x1={x + 3} y1={y - 3.4} x2={x + 7} y2={y - 8} stroke={gold ? GOLD.dark : '#9AA6B2'} strokeWidth="3.6" strokeLinecap="round" />
      <path d={`M${x + 10} ${y - 11.5} l8 -1.6 l-3.8 5.2 z`} fill={flight} stroke={edge} strokeWidth="0.7" />
      <path d={`M${x + 10} ${y - 11.5} l1.6 -8 l-5.2 3.8 z`} fill={flight} stroke={edge} strokeWidth="0.7" />
      <circle cx={x} cy={y} r="1.6" fill={gold ? GOLD.light : '#FFE500'} />
    </g>
  );
}

function SeatRow({ name, look, remaining, legs, me, done }: { name: string; look: AvatarCustomization; remaining: number; legs: number; me: boolean; done: boolean }) {
  return (
    <li className={cn('relative flex items-center gap-2.5 rounded-2xl px-3 py-2', done ? 'bg-brand-blue ring-2 ring-brand-yellow' : 'bg-white/[0.05]')}>
      <DuelAvatar customization={look} size="xs" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-xs font-bold text-white/80">{name}</p>
        <div className="mt-1 flex items-center gap-2">
          <span className="flex gap-1">{[0, 1].map((i) => <span key={i} className={cn('size-2 rounded-full', i < legs ? 'bg-brand-yellow' : 'bg-white/20')} />)}</span>
          <span className="flex items-center gap-0.5 text-[10px] font-bold tabular-nums text-white/45"><Target className="size-3" />{me ? 4 : 1}</span>
        </div>
      </div>
      <span className="text-3xl font-black tabular-nums leading-none" style={poppins}>{remaining}</span>
    </li>
  );
}

export function DartsScene({ on }: { on: boolean }) {
  const { look } = useMyLoadout(YOU_FALLBACK);
  const nameOf = (seat: number) => (seat === 0 ? 'You' : LOLA.name);
  return (
    <Phone height={720} className="bg-surface-page-alt">
      <div className="flex h-full flex-col px-4 pt-3">
        <TopBar wrap brand={['Football Darts', '501']} exitLabel="Leave" onExit={NOOP} right={<span className="shrink-0 text-[11px] font-black uppercase tracking-wide text-white/55">Leg 2/3</span>} />
        <CategoryCard className="mt-3" locale="en" category={FIXTURE_CATEGORY} />
        <ol className="mt-3 space-y-1.5">
          <SeatRow name="You" look={look} remaining={118} legs={1} me done={false} />
          <SeatRow name={LOLA.name} look={LOLA.look} remaining={0} legs={2} me={false} done />
        </ol>
        {/* The leg-end card in the winner's seat colour; the stamp rides on it, the colour stays theirs. */}
        <section className="relative mt-3 rounded-2xl bg-brand-blue px-4 py-3" data-leg-end>
          <div className="flex items-baseline justify-between gap-3">
            <p className="text-xl font-black" style={poppins}>{LOLA.name} wins the leg</p>
            <p className="shrink-0 text-xs font-bold uppercase tracking-wide opacity-75">Leg 2/3</p>
          </div>
          <p className="mt-2 text-sm opacity-80">Next leg in a moment…</p>
          <Reveal on={on} className="absolute -bottom-3 right-3">
            <GoatStamp game="Darts 501" />
          </Reveal>
        </section>
        <div className="mt-5 flex items-start gap-3">
          <div className="relative size-32 shrink-0">
            <Dartboard darts={[]} className="size-32" />
            <svg viewBox="-4 -4 108 108" className="absolute inset-0 size-full overflow-visible" aria-label={on ? 'Golden darts in the board' : 'Darts in the board'}>
              {STUCK.map((p, i) => <StuckDart key={i} x={p.x} y={p.y} gold={on} />)}
            </svg>
          </div>
          <DartLog className="min-w-0 flex-1" locale="en" darts={DARTS} who={nameOf} limit={3} />
        </div>
        <div className="mt-2 h-4">
          <Reveal on={on}>
            <span className="text-[11px] font-bold uppercase tracking-[0.12em]" style={{ color: GOLD.light }}>Golden Darts · {LOLA.name} · GOAT</span>
          </Reveal>
        </div>
        {/* Last season's result: the game's Season Cup holder, shown in the game's own room (a trophy, so engraved S3). */}
        {on && (
          <div className="mt-4 flex items-center gap-3 rounded-2xl border px-3 py-2" style={{ borderColor: `${GOLD.base}66` }} data-darts-cup-holder>
            <HoldingTrophy look={VARELO.look} trophy="season-cup" plate="Darts 501" mode="chest" className="w-[52px] shrink-0" />
            <div className="min-w-0">
              <p className="text-[10px] font-black uppercase tracking-[0.14em]" style={{ color: GOLD.light }}>Darts 501 Season Cup · S3</p>
              <p className="truncate text-sm font-extrabold">{VARELO.name}</p>
              <p className="text-[11px] text-white/55">No. 1 in last season&rsquo;s final table</p>
            </div>
          </div>
        )}
      </div>
    </Phone>
  );
}

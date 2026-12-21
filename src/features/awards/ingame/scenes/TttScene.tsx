'use client';

import { Flag, SkipForward } from 'lucide-react';
import { AvatarDisplay } from '@/components/AvatarDisplay';
import { PLAYERS } from '@/features/playground/fixtures/universe';
import { useMyLoadout } from '@/features/stage/myLoadout';
import { TTT_BOARDS } from '@/features/ttt-3d/ttt3d.fixtures';
import { ballImage, type BallStyle } from '@/features/zone-match/zoneMatch.ballSkin';
import { cn } from '@/lib/utils';
import type { AvatarCustomization } from '@/types/game';
import { MAR, YOU_FALLBACK } from '../fixtures';
import { GOLD, GoatStamp, Reveal } from '../honours';
import { Phone } from '../shared';

const COLORS = { you: '#38B60E', rival: '#1CB0F6' } as const;
const BALLS: Record<'you' | 'rival', BallStyle> = { you: 'classic', rival: 'classicblue' };
/** Board 1, five squares claimed (invented names). */
const CLAIMS: (null | { by: 'you' | 'rival'; name: string })[] = [
  { by: 'rival', name: PLAYERS[0] }, null, { by: 'you', name: PLAYERS[5] },
  null, { by: 'rival', name: PLAYERS[8] }, null,
  { by: 'you', name: PLAYERS[3] }, null, null,
];
const GAP = 8;

/** The seat chip of the TTT top bar (Ttt3DHud SeatChip). */
function SeatChip({ name, look, color, wins, active, align }: { name: string; look: AvatarCustomization; color: string; wins: number; active: boolean; align: 'left' | 'right' }) {
  return (
    <div className={cn('flex min-w-0 flex-1 basis-0 items-center gap-2', align === 'right' && 'flex-row-reverse text-right')}>
      <span className={cn('grid size-9 shrink-0 place-items-center overflow-hidden rounded-full border-[3px] bg-black/30', active && 'shadow-[0_0_0_3px_rgba(255,255,255,0.35)]')} style={{ borderColor: color }}>
        <AvatarDisplay customization={look} size="xs" className="size-8" />
      </span>
      <span className="min-w-0">
        <span className="block truncate text-xs font-extrabold uppercase leading-tight text-white">{name}</span>
        <span className={cn('mt-0.5 flex gap-1', align === 'right' && 'justify-end')}>
          {[0, 1].map((i) => <span key={i} className="block size-2 rounded-full border border-white/60" style={{ background: i < wins ? color : 'transparent' }} />)}
        </span>
      </span>
    </div>
  );
}

export function TttScene({ on }: { on: boolean }) {
  const { look } = useMyLoadout(YOU_FALLBACK);
  const board = TTT_BOARDS[0];
  const line = (i: 1 | 2) => `calc((100% - ${2 * GAP}px) * ${i} / 3 + ${GAP * (i - 0.5)}px - 1.5px)`;
  return (
    <Phone height={680} style={{ background: 'radial-gradient(120% 80% at 50% 40%, #1d5c45 0%, #0d2a22 55%, #07111d 100%)' }}>
      <div className="relative z-20 px-3 pt-3">
        <div className="relative flex items-center justify-between gap-2 rounded-2xl border border-white/10 bg-surface-page/75 px-3 py-2">
          <SeatChip name="You" look={look} color={COLORS.you} wins={0} active={false} align="left" />
          <div className="flex shrink-0 flex-col items-center gap-0.5">
            <span className="text-[10px] font-bold uppercase tracking-wide text-brand-slate-light">Game 1 · best of 3</span>
            <span className="flex items-center gap-2">
              <span className="text-lg font-black tabular-nums">0–0</span>
              <span className="grid size-9 place-items-center rounded-full border-[3px] text-sm font-black tabular-nums" style={{ borderColor: COLORS.rival }}>17</span>
            </span>
            <span className="text-[10px] font-extrabold uppercase">Rival&rsquo;s turn</span>
          </div>
          <SeatChip name={MAR.name} look={MAR.look} color={COLORS.rival} wins={0} active align="right" />
          {/* The GOAT stamp hangs off their seat card, under the bar. */}
          <Reveal on={on} className="absolute -bottom-6 right-2">
            <GoatStamp game="Tic Tac Toe" size="sm" />
          </Reveal>
        </div>
      </div>
      <div className="flex flex-col items-center px-3 pt-10">
        <div className="grid w-full grid-cols-[0.8fr_3fr] gap-1.5">
          <div />
          <div className="grid grid-cols-3" style={{ gap: GAP }}>
            {board.cols.map((c) => (
              <div key={c.id} className="flex min-h-[44px] items-center justify-center rounded-lg bg-surface-page/80 px-1 text-center text-[11px] font-extrabold uppercase leading-tight" style={{ borderBottom: `3px solid ${c.color}` }}>{c.label}</div>
            ))}
          </div>
          <div className="grid grid-rows-3" style={{ gap: GAP }}>
            {board.rows.map((r) => (
              <div key={r.id} className="flex items-center justify-center rounded-lg bg-surface-page/80 px-1 text-center text-[11px] font-extrabold uppercase leading-tight" style={{ borderRight: `3px solid ${r.color}` }}>{r.label}</div>
            ))}
          </div>
          <div className="relative grid grid-cols-3" style={{ gap: GAP }} data-ttt-grid={on ? 'golden' : 'plain'}>
            {CLAIMS.map((claim, i) => (
              <div key={i} className={cn('relative flex aspect-square flex-col items-center justify-center gap-1 overflow-hidden rounded-xl border-2 p-1', claim ? 'border-white/60' : 'border-white/25 bg-white/5')} style={claim ? { background: COLORS[claim.by] } : undefined}>
                {claim && (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element -- tiny local art */}
                    <img src={ballImage(BALLS[claim.by])} alt="" className="size-[38%]" />
                    <span className="line-clamp-2 text-center text-[10px] font-bold leading-tight">{claim.name}</span>
                  </>
                )}
              </div>
            ))}
            {/* The Golden Grid: the board's own lines in the GOAT's gold, between the squares (never on them). */}
            <Reveal on={on} className="pointer-events-none absolute inset-0">
              {([1, 2] as const).map((k) => (
                <span key={`v${k}`} className="absolute -bottom-1 -top-1 w-[3px] rounded-full" style={{ left: line(k), background: GOLD.base }} />
              ))}
              {([1, 2] as const).map((k) => (
                <span key={`h${k}`} className="absolute -left-1 -right-1 h-[3px] rounded-full" style={{ top: line(k), background: GOLD.base }} />
              ))}
            </Reveal>
          </div>
        </div>
        <div className="mt-3 h-5">
          <Reveal on={on}>
            <span className="text-[11px] font-bold uppercase tracking-[0.12em]" style={{ color: GOLD.light }}>Golden Grid · {MAR.name}&rsquo;s · GOAT</span>
          </Reveal>
        </div>
      </div>
      <div className="absolute inset-x-0 bottom-0 px-3 pb-3">
        <div className="flex items-center justify-between gap-2 rounded-2xl border border-white/10 bg-surface-page/80 p-3">
          <p className="min-w-0 text-sm font-bold">Rival is thinking…</p>
          <div className="flex shrink-0 gap-2 opacity-35">
            <span className="flex h-10 items-center gap-1 rounded-xl bg-white/10 px-3 text-xs font-extrabold uppercase"><SkipForward className="size-4" /> Skip</span>
            <span className="flex h-10 items-center gap-1 rounded-xl bg-white/10 px-3 text-xs font-extrabold uppercase"><Flag className="size-4" /> Draw</span>
          </div>
        </div>
      </div>
    </Phone>
  );
}

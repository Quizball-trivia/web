'use client';

/**
 * The 2D board: what shows instantly while the 3D stage loads, on the '2d' tier, and whenever WebGL is missing or the
 * scene fails. The same game, the same buttons: a claimed square shows its claimer's colour, their ball skin and the
 * name; the winning line is ringed.
 */

import { StageLabel } from '@/features/stage/StageLabel';
import { ballImage, type BallStyle } from '@/features/zone-match/zoneMatch.ballSkin';
import { cn } from '@/lib/utils';
import type { TttBoard } from './ttt3d.fixtures';
import type { Claim, Seat } from './ttt3d.game';

export function Ttt3DBoard2D({
  board,
  cells,
  line,
  selected,
  picking,
  colors,
  balls,
  onCell,
  insets,
}: {
  board: TttBoard;
  cells: readonly (Claim | null)[];
  line: readonly number[] | null;
  selected: number | null;
  picking: boolean;
  colors: Record<Seat, string>;
  balls: Record<Seat, BallStyle>;
  onCell: (cell: number) => void;
  insets: { top: number; bottom: number; left: number; right: number };
}) {
  return (
    <div
      className="absolute inset-0 flex items-center justify-center px-3 font-poppins"
      style={{ paddingTop: insets.top + 8, paddingBottom: insets.bottom + 8, paddingLeft: insets.left + 12, paddingRight: insets.right + 12, background: 'radial-gradient(120% 80% at 50% 40%, #1d5c45 0%, #0d2a22 55%, #07111d 100%)' }}
      data-ttt-board2d
    >
      <div className="grid w-full max-w-[min(520px,calc((100dvh-260px)*1.05))] grid-cols-[0.8fr_1fr_1fr_1fr] gap-1.5">
        <div />
        {board.cols.map((c) => (
          <div key={c.id} className="flex min-w-0 [overflow-wrap:anywhere] min-h-[44px] items-center justify-center rounded-lg bg-surface-page/80 px-1 text-center text-[11px] font-extrabold uppercase leading-tight text-white sm:text-xs" style={{ borderBottom: `3px solid ${c.color}` }}>
            {c.label}
          </div>
        ))}
        {board.rows.map((r, row) => (
          <div key={r.id} className="contents">
            <div className="flex min-w-0 [overflow-wrap:anywhere] items-center justify-center rounded-lg bg-surface-page/80 px-1 text-center text-[11px] font-extrabold uppercase leading-tight text-white sm:text-xs" style={{ borderRight: `3px solid ${r.color}` }}>
              {r.label}
            </div>
            {[0, 1, 2].map((col) => {
              const i = row * 3 + col;
              const claim = cells[i];
              const open = picking && !claim;
              const inLine = line?.includes(i) ?? false;
              return (
                <button
                  key={i}
                  type="button"
                  disabled={!open}
                  onClick={() => onCell(i)}
                  aria-label={`${r.label} × ${board.cols[col].label}${claim ? `: ${claim.name}` : ''}`}
                  title={claim?.name}
                  data-ttt-cell2d={i}
                  className={cn(
                    'relative flex aspect-square flex-col items-center justify-center gap-1 overflow-hidden rounded-xl border-2 p-1 text-white transition-colors',
                    claim ? 'border-white/60' : 'border-white/25 bg-white/5',
                    open && 'hover:bg-white/15 focus-visible:bg-white/20',
                    selected === i && 'ring-4 ring-white',
                    inLine && 'ring-4 ring-brand-yellow',
                  )}
                  style={claim ? { background: colors[claim.by] } : undefined}
                >
                  {claim && (
                    <>
                      {/* eslint-disable-next-line @next/next/no-img-element -- tiny local art */}
                      <img src={ballImage(balls[claim.by])} alt="" className="size-[38%] drop-shadow-[0_3px_4px_rgba(0,0,0,0.4)]" />
                      <StageLabel className="w-full flex-1 text-[10px] font-bold leading-tight sm:text-xs">{claim.name}</StageLabel>
                    </>
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

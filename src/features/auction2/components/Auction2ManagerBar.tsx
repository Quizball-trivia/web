'use client';

import type { Ref } from 'react';
import { Bot, Crown, WifiOff } from 'lucide-react';
import { useLocale } from '@/contexts/LocaleContext';
import { formatMoney } from '@/features/auction/data';
import { POS_COLORS, poppins } from '@/features/auction/constants/auction.constants';
import { lineFilled, squadCount } from '../logic';
import { tallRows } from '../roomLayout';
import type { Auction2Lot, Auction2State } from '../types';
import { TEAM_COLORS } from './MatchPitch';

const heavy = { ...poppins, fontWeight: 700 } as const;

/** The space under the bar, over what comes next. */
export const MANAGER_BAR_GAP = 6;

/**
 * The managers on an upright phone: what hangs under each one's feet on a wide screen, in one row over the controls,
 * where nothing covers it and nothing has to be left out. In the order they stand in the room (the gallery's row on
 * top), each with the number on his paddle: his name, what he can still spend, and how much of the line being bought
 * he has filled.
 */
export function Auction2ManagerBar({ state, lot, selfSeatId, viewSeatId, onView, ref }: {
  state: Auction2State;
  lot: Auction2Lot | null;
  selfSeatId: string | null;
  viewSeatId: string | null;
  onView: (seatId: string) => void;
  ref?: Ref<HTMLDivElement>;
}) {
  const { t } = useLocale();
  const { seats } = state;
  const bidding = lot !== null && lot.resolution === null;
  const ahead = lot ? (bidding ? lot.deal?.seatId ?? lot.highestBidderSeatId : lot.resolution === 'unsold' ? null : lot.winnerSeatId) : null;
  return (
    <div ref={ref} data-manager-bar="" className="mx-auto flex w-full max-w-3xl flex-col gap-1" style={{ marginBottom: MANAGER_BAR_GAP }}>
      {tallRows(seats.length).map((row) => (
        <div key={row[0]} className="flex gap-1">
          {row.map((index) => {
            const seat = seats[index];
            const mine = seat.seatId === selfSeatId;
            const leading = ahead === seat.seatId;
            const line = lot ? lineFilled(seat, lot.positionGroup, state.required) : null;
            const full = line !== null && line.have >= line.need;
            const penalised = lot?.resolution === 'unsold' && lot.penalties.some((penalty) => penalty.seatId === seat.seatId);
            return (
              <button
                key={seat.seatId}
                type="button"
                data-manager={seat.seatId}
                onClick={() => onView(seat.seatId)}
                aria-pressed={viewSeatId === seat.seatId}
                className={`flex min-w-0 flex-1 basis-0 flex-col items-center gap-0.5 rounded-xl border-2 bg-surface-page-alt/95 px-1 py-1 text-xs leading-tight ${leading ? 'border-brand-yellow' : viewSeatId === seat.seatId ? 'border-white/60' : 'border-line'}`}
                style={poppins}
              >
                <span className={`flex w-full items-center justify-center gap-1 ${mine ? 'text-brand-yellow' : 'text-white'}`} style={heavy}>
                  {leading
                    ? <><Crown className="size-3.5 shrink-0 text-brand-yellow" aria-hidden="true" />{bidding && <span className="sr-only">{t('auction2.leading')}</span>}</>
                    // The number on his paddle, in its colour: which of the figures above this is.
                    : <span className={`grid size-4 shrink-0 place-items-center rounded-full text-xs leading-none ${index === 9 ? 'text-white' : 'text-black'}`} style={{ backgroundColor: TEAM_COLORS[index % TEAM_COLORS.length] }} aria-hidden="true">{index + 1}</span>}
                  {seat.botTakeover && <Bot className="size-3 shrink-0 text-brand-yellow" aria-label={t('auction2.botPlays')} />}
                  <span dir="auto" className="min-w-0 truncate">{seat.displayName}</span>
                </span>
                {seat.forfeited && !seat.botTakeover ? (
                  <span className="grid flex-1 place-items-center text-white/70">{t('auction2.left')}</span>
                ) : (
                  <>
                    {seat.away ? (
                      // His connection is gone: his seat folds for him until he is back.
                      <span className="flex max-w-full items-center gap-1 text-brand-yellow">
                        <WifiOff className="size-3 shrink-0" aria-hidden="true" /><span className="truncate">{t('auction2.away')}</span>
                      </span>
                    ) : (
                      <span className={`text-sm leading-tight tabular-nums ${penalised ? 'text-brand-red-light' : 'text-brand-yellow'}`} style={heavy}>{formatMoney(seat.budget)}</span>
                    )}
                    {/* How many of the line being bought he has, out of how many his formation needs. Filled in once it is full. */}
                    <span
                      className={`whitespace-nowrap rounded-md px-1 tabular-nums ${full ? 'text-black' : 'bg-line/50 text-white'}`}
                      style={full && lot ? { backgroundColor: lot.positionGroup === 'MGR' ? '#FFE500' : POS_COLORS[lot.positionGroup] } : undefined}
                      data-line-filled=""
                    >
                      {line && lot ? `${lot.positionGroup} ${line.have}/${line.need}` : `${squadCount(seat)}/11`}
                    </span>
                  </>
                )}
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}

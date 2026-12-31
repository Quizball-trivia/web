'use client';

import { useLocale } from '@/contexts/LocaleContext';
import { poppins } from '@/features/auction/constants/auction.constants';
import { seatOf } from '../logic';
import type { Auction2Fixture, Auction2State, Auction2Tactic } from '../types';
import { colorOfSeat, minuteText, StatsSheet, tacticsOf } from './Auction2MatchView';
import { TacticsStrip } from './Auction2MatchTactics';
import { TacticPicker } from './Auction2SetupScreens';

const heavy = { ...poppins, fontWeight: 700 } as const;

/**
 * Half-time in a semi-final or the final: how the first half went, and for the two managers in it a last chance to
 * change their tactic. The second half is played with what they choose here. Everybody else sees the score and waits.
 */
export function Auction2HalfTime({ state, fixture, selfSeatId, tactic, onTactic }: {
  state: Auction2State;
  fixture: Auction2Fixture;
  selfSeatId: string | null;
  /** What this manager has chosen for the second half so far. */
  tactic: Auction2Tactic | null;
  /** Set only for a manager who plays this match. */
  onTactic?: (tactic: Auction2Tactic) => void;
}) {
  const { t } = useLocale();
  const home = seatOf(state, fixture.homeSeatId);
  const away = seatOf(state, fixture.awaySeatId);
  const colors: [string, string] = [colorOfSeat(state, fixture.homeSeatId), colorOfSeat(state, fixture.awaySeatId)];
  const events = (fixture.events ?? []).filter((event) => event.minute <= 45);
  const goals = events.filter((event) => event.type === 'goal');
  const score = fixture.atBreak ?? { home: goals.filter((event) => event.seatId === fixture.homeSeatId).length, away: goals.filter((event) => event.seatId === fixture.awaySeatId).length };
  const played = tacticsOf(fixture, home, away);
  const self = selfSeatId === fixture.homeSeatId ? home : selfSeatId === fixture.awaySeatId ? away : null;
  const name = (seat: typeof home, index: 0 | 1) => (
    <span className={`flex min-w-0 flex-1 items-center gap-2 ${index === 0 ? 'flex-row-reverse text-right' : ''}`}>
      <span className="size-3 shrink-0 rounded-full ring-2 ring-white/80" style={{ backgroundColor: colors[index] }} aria-hidden="true" />
      <span className={`truncate text-sm sm:text-lg ${seat && seat.seatId === selfSeatId ? 'text-brand-yellow' : 'text-white'}`}>{seat?.displayName ?? ''}</span>
    </span>
  );
  return (
    <section className="grid min-w-0 items-start gap-3 md:grid-cols-2" style={poppins} data-half-time={fixture.fixtureId}>
      <div className="flex min-w-0 flex-col gap-3">
        <div className="rounded-2xl bg-black/50 px-3 py-3">
          <div className="flex items-center gap-3">
            {name(home, 0)}
            <span className="scoreline shrink-0 rounded-xl bg-line/50 px-4 py-1 text-3xl tabular-nums text-white sm:text-4xl" style={heavy}>{score.home} – {score.away}</span>
            {name(away, 1)}
          </div>
          {goals.length > 0 && (
            <ul className="mt-2 flex flex-wrap justify-center gap-x-3 gap-y-0.5 text-xs text-white/70">
              {goals.map((event, index) => (
                <li key={index} className="flex items-center gap-1.5">
                  <span className="size-2 rounded-full" style={{ backgroundColor: event.seatId === fixture.homeSeatId ? colors[0] : colors[1] }} aria-hidden="true" />
                  <span className="tabular-nums">{minuteText(event)}</span>{event.playerName}
                </li>
              ))}
            </ul>
          )}
          {played && (
            <TacticsStrip sides={[
              { seat: home, tactic: played.home, color: colors[0], self: home?.seatId === selfSeatId },
              { seat: away, tactic: played.away, color: colors[1], self: away?.seatId === selfSeatId },
            ]} />
          )}
        </div>
        {self && onTactic ? (
          <>
            <p className="text-center text-sm text-white">{t('auction2.halfTimeHint')}</p>
            <TacticPicker value={tactic ?? self.tactic ?? 'balanced'} manager={self.manager ?? null} onPick={onTactic} />
          </>
        ) : (
          <p className="rounded-2xl bg-black/30 px-4 py-3 text-center text-sm text-white/70" role="status">{t('auction2.halfTimeWatch')}</p>
        )}
      </div>
      {fixture.atBreak && (
        <StatsSheet home={fixture.atBreak.stats.home} away={fixture.atBreak.stats.away} atBreak={fixture.atBreak.stats} minute={45} fullTime={false} colors={colors} shown={events} fixture={fixture} />
      )}
    </section>
  );
}

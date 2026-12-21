'use client';

import { useLocale } from '@/contexts/LocaleContext';
import { poppins } from '@/features/auction/constants/auction.constants';
import type { AvatarCustomization } from '@/types/game';
import { formAfter, lastMatchOf, leagueMatchdays, leagueRounds, meetingsSoFar, roundOfMatchday, seatOf, type FormResult } from '../logic';
import type { Auction2Fixture, Auction2State, Auction2Tournament } from '../types';
import { SeatAvatar } from './Auction2Bits';
import { tacticLabel } from './Auction2SetupScreens';

const heavy = { ...poppins, fontWeight: 900 } as const;

/**
 * Where the league is: "Round 1 · Matchday 2 of 6" and how many matchdays are left before the final.
 * `matchday` is the one on screen (being played, or just finished); `upcoming` reads it as the next one, for the talk.
 */
export function RoundLine({ tournament, matchday, upcoming = false }: { tournament: Auction2Tournament; matchday: number; upcoming?: boolean }) {
  const { t } = useLocale();
  const total = leagueMatchdays(tournament);
  const { rounds, perRound } = leagueRounds(tournament);
  if (upcoming && matchday > total) {
    return <p className="text-center text-xs uppercase tracking-wide text-brand-yellow" style={poppins}>{t('auction2.nextFinal')}</p>;
  }
  const where = rounds === 2
    ? t('auction2.roundMatchday', { round: roundOfMatchday(matchday, perRound), n: matchday, total })
    : t('auction2.matchdayOf', { n: matchday, total });
  // Left after the one on screen (a talk counts the coming one as still to play).
  const left = total - matchday + (upcoming ? 1 : 0);
  return (
    <p className="flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 text-center text-xs uppercase tracking-wide text-white/70" style={poppins}>
      {upcoming && <span className="text-brand-yellow">{t('auction2.nextUp')}</span>}
      <span>{where}</span>
      <span className="text-white/45">·</span>
      <span>{left > 0 ? t('auction2.matchdaysLeft', { count: left }) : t('auction2.leagueOverFinalNext')}</span>
    </p>
  );
}

/** Round 1 is over and round 2 comes next: said on the table after the last matchday of the first round. */
export function RoundOverBanner({ tournament, matchday }: { tournament: Auction2Tournament; matchday: number }) {
  const { t } = useLocale();
  const { rounds, perRound } = leagueRounds(tournament);
  if (rounds !== 2 || matchday !== perRound) return null;
  return (
    <p className="mx-auto rounded-full border-2 border-brand-yellow/50 bg-brand-yellow/10 px-4 py-1.5 text-center text-sm uppercase text-brand-yellow" style={heavy} role="status">
      {t('auction2.roundOver', { round: 1 })}
    </p>
  );
}

function FormDots({ results }: { results: FormResult[] }) {
  const { t } = useLocale();
  // Read out in the player's language, with the same letters the result chips show.
  const label = results.map((result) => t(result === 'W' ? 'auction2.formWin' : result === 'D' ? 'auction2.formDraw' : 'auction2.formLoss')).join(' ');
  return (
    <span className="flex h-[18px] w-fit items-center gap-1 rounded-full bg-black/75 px-1.5" role={results.length ? 'img' : undefined} aria-label={label || undefined}>
      {results.map((result, index) => (
        <span key={index} className={`size-2.5 shrink-0 rounded-full ${result === 'W' ? 'bg-brand-green' : result === 'D' ? 'bg-white/45' : 'bg-brand-red'}`} />
      ))}
    </span>
  );
}

/**
 * What to know before choosing a tactic: who is next, his form, the tactic he played last time and how the two sides
 * have done against each other. Only matchdays already shown count: the rest of the league is played but not seen.
 */
export function OpponentScout({ state, tournament, fixture, selfSeatId, completed, selfCustomization = null }: {
  state: Auction2State;
  tournament: Auction2Tournament;
  /** The manager's next game. */
  fixture: Auction2Fixture;
  selfSeatId: string;
  /** Matchdays already shown. */
  completed: number;
  selfCustomization?: AvatarCustomization | null;
}) {
  const { t } = useLocale();
  const opponentId = fixture.homeSeatId === selfSeatId ? fixture.awaySeatId : fixture.homeSeatId;
  const opponent = seatOf(state, opponentId);
  if (!opponent) return null;
  const name = (seatId: string) => seatOf(state, seatId)?.displayName ?? '';
  const form = (formAfter(tournament, completed)[opponentId] ?? []).slice(-5);
  const last = lastMatchOf(tournament, opponentId, completed);
  const meetings = meetingsSoFar(tournament, selfSeatId, opponentId, completed);
  const line = (match: Auction2Fixture) => `${name(match.homeSeatId)} ${match.homeGoals}–${match.awayGoals} ${name(match.awaySeatId)}`;
  const resultFor = (match: Auction2Fixture, seatId: string): FormResult => (match.winnerSeatId === null ? 'D' : match.winnerSeatId === seatId ? 'W' : 'L');
  const chip = (result: FormResult) => (
    <span className={`grid size-5 shrink-0 place-items-center rounded-md text-[10px] text-white ${result === 'W' ? 'bg-brand-green' : result === 'D' ? 'bg-white/25' : 'bg-brand-red'}`} style={heavy}>
      {t(result === 'W' ? 'auction2.formWin' : result === 'D' ? 'auction2.formDraw' : 'auction2.formLoss')}
    </span>
  );
  return (
    <section className="flex flex-col gap-2.5 rounded-[20px] border-2 border-white/10 bg-surface-page-alt/95 p-3" aria-label={t('auction2.scoutTitle')}>
      <p className="text-[10px] uppercase tracking-wide text-brand-yellow" style={poppins}>{t('auction2.scoutTitle')}</p>
      <div className="flex items-center gap-3">
        <SeatAvatar seat={opponent} size={44} selfCustomization={opponent.seatId === selfSeatId ? selfCustomization : null} />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="truncate text-base uppercase text-white" style={heavy}>{opponent.displayName}</span>
          {form.length > 0 && <FormDots results={form} />}
        </div>
      </div>
      <dl className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-1.5 text-xs text-white" style={poppins}>
        {opponent.tactic && (
          <>
            <dt className="text-white/55">{t('auction2.scoutLastTactic')}</dt>
            <dd className="truncate text-brand-yellow">{tacticLabel(t, opponent.tactic, opponent.manager)}</dd>
          </>
        )}
        {last && (
          <>
            <dt className="text-white/55">{t('auction2.scoutLastResult')}</dt>
            <dd className="flex min-w-0 items-center gap-1.5">{chip(resultFor(last, opponentId))}<span className="truncate tabular-nums">{line(last)}</span></dd>
          </>
        )}
        <dt className="self-start text-white/55">{t('auction2.scoutHeadToHead')}</dt>
        <dd className="flex min-w-0 flex-col gap-1">
          {meetings.length === 0
            ? <span className="text-white/70">{t('auction2.scoutNotMetYet')}</span>
            : meetings.map((match) => (
              <span key={match.fixtureId} className="flex min-w-0 items-center gap-1.5">{chip(resultFor(match, selfSeatId))}<span className="truncate tabular-nums">{line(match)}</span></span>
            ))}
        </dd>
      </dl>
    </section>
  );
}

/** Before the final, for a manager who is not in it: nothing to choose, the final is next. */
/** After the league, for a manager who did not make the semi-finals: the two ties he is about to watch. */
export function WatchSemisNote({ state, semis }: { state: Auction2State; semis: readonly Auction2Fixture[] }) {
  const { t } = useLocale();
  const name = (seatId: string) => seatOf(state, seatId)?.displayName ?? '';
  const tie = (fixture: Auction2Fixture) => `${name(fixture.homeSeatId)} v ${name(fixture.awaySeatId)}`;
  return (
    <p className="rounded-2xl border border-white/10 bg-black/30 px-4 py-3 text-center text-sm text-white/80" style={poppins} role="status">
      {t('auction2.watchSemisHint', { a: semis[0] ? tie(semis[0]) : '', b: semis[1] ? tie(semis[1]) : '' })}
    </p>
  );
}

export function WatchFinalNote({ state, tournament }: { state: Auction2State; tournament: Auction2Tournament }) {
  const { t } = useLocale();
  const name = (seatId: string) => seatOf(state, seatId)?.displayName ?? '';
  return (
    <p className="rounded-2xl border border-white/10 bg-black/30 px-4 py-3 text-center text-sm text-white/80" style={poppins} role="status">
      {t('auction2.watchFinalHint', { home: name(tournament.final.homeSeatId), away: name(tournament.final.awaySeatId) })}
    </p>
  );
}

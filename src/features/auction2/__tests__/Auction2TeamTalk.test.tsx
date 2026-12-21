import { render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { Auction2Seat, Auction2State, Auction2Tactic } from '../types';

vi.mock('@/contexts/LocaleContext', () => ({
  useLocale: () => ({
    locale: 'en',
    t: (key: string, params?: Record<string, unknown>) => (params ? `${key} ${JSON.stringify(params)}` : key),
  }),
}));
vi.mock('@/components/AvatarPreview', () => ({ AvatarPreview: () => null }));
vi.mock('@/features/zone-match/AvatarFullBody', () => ({ AvatarFullBody: () => null, applyFullBodyPose: () => {} }));
vi.mock('@/features/auction/components/shared/ScreenBackdrop', () => ({ ScreenBackdrop: () => null, SCREEN_GLOW: { bidding: '', win: '' } }));
vi.mock('../components/MatchPitch', async (original) => ({ ...(await original<typeof import('../components/MatchPitch')>()), MatchPitch: () => <div data-testid="pitch" /> }));

import { Auction2TournamentScreen } from '../components/Auction2TournamentScreen';
import { sampleTable } from '../dev/sampleTable';
import { lastMatchOf, leagueMatchdays, leagueRounds, meetingsSoFar, nextMatchOf, roundOfMatchday } from '../logic';

// A talk after every matchday, as on a ranked table.
const TIMELINE = { introMs: 1000, matchdayMs: 40_000, tableMs: 5000, finalMs: 14_000, changeAfterMatchday: 1, changeEvery: true, changeMs: 7000 };

function tableOf(count: number, tactics: Record<string, Auction2Tactic> = {}) {
  const { seats, tournament } = sampleTable(count);
  const state: Auction2State = {
    matchId: 'm1', version: 1, phase: 'tournament', formation: '4-3-3', required: { GK: 1, DEF: 4, MID: 3, FWD: 3 }, category: null,
    rules: { minBid: 0, bidStep: 0, bidClockMs: 15_000 },
    seats: seats.map((seat): Auction2Seat => ({
      seatId: seat.seatId, userId: seat.seatId, displayName: seat.displayName, avatarUrl: null, avatarCustomization: null, tier: null, rp: null,
      budget: 0, maxBid: 0, emptySlots: 0, forfeited: false, formation: '4-3-3', squad: seat.squad, paid: {}, tactic: tactics[seat.seatId] ?? 'balanced',
    })),
    currentLot: null, lotsPlayed: 0, lotsRemaining: 0, firstLotAt: null,
    tournament, tournamentStartedAt: null, tournamentTimeline: TIMELINE,
    rankings: null, createdAt: '', updatedAt: '',
  };
  return { state, tournament };
}

/** Milliseconds into the replay that fall inside the talk after `matchday`. */
const inTalkAfter = (matchday: number) => TIMELINE.introMs + matchday * (TIMELINE.matchdayMs + TIMELINE.tableMs) + (matchday - 1) * TIMELINE.changeMs + 500;

function show(count: number, selfSeatId: string, elapsedMs: number, tactics: Record<string, Auction2Tactic> = {}) {
  const { state, tournament } = tableOf(count, tactics);
  state.tournamentStartedAt = new Date(Date.now() - elapsedMs).toISOString();
  render(
    <Auction2TournamentScreen
      state={state}
      tournament={tournament}
      selfSeat={state.seats.find((seat) => seat.seatId === selfSeatId) ?? null}
      serverOffsetMs={0}
      finished={null}
      onTactic={vi.fn()}
      onPlayAgain={vi.fn()}
      onExit={vi.fn()}
    />,
  );
  return { state, tournament };
}

describe('the league in rounds', () => {
  it('reads a table of up to six as two rounds, a big friendly table as one', () => {
    expect(leagueRounds(sampleTable(4).tournament)).toEqual({ rounds: 2, perRound: 3 });
    expect(leagueRounds(sampleTable(6).tournament)).toEqual({ rounds: 2, perRound: 5 });
    const big = sampleTable(8).tournament;
    expect(leagueRounds(big)).toEqual({ rounds: 1, perRound: leagueMatchdays(big) });
    expect([1, 3, 4, 6].map((matchday) => roundOfMatchday(matchday, 3))).toEqual([1, 1, 2, 2]);
  });

  it('labels a matchday with its round, its place and the matchdays left', () => {
    const { tournament } = tableOf(4);
    show(4, tournament.league[0].homeSeatId, TIMELINE.introMs + TIMELINE.matchdayMs + 1000);
    expect(screen.getByText(`auction2.roundMatchday ${JSON.stringify({ round: 1, n: 1, total: 6 })}`)).toBeTruthy();
    expect(screen.getByText(`auction2.matchdaysLeft ${JSON.stringify({ count: 5 })}`)).toBeTruthy();
  });

  it('says round 1 is over on the table after its last matchday', () => {
    const { tournament } = tableOf(4);
    const after3 = TIMELINE.introMs + 2 * (TIMELINE.matchdayMs + TIMELINE.tableMs) + 2 * TIMELINE.changeMs + TIMELINE.matchdayMs + 1000;
    show(4, tournament.league[0].homeSeatId, after3);
    expect(screen.getByText(`auction2.roundOver ${JSON.stringify({ round: 1 })}`)).toBeTruthy();
  });
});

describe('the team talk', () => {
  it('scouts the next opponent from what has been shown: form, last tactic, last result, head to head', () => {
    const { tournament } = tableOf(4);
    const self = tournament.league[0].homeSeatId;
    // After matchday 4 the next game is a return match: the first meeting is in the head to head.
    const next = nextMatchOf(tournament, self, 4)!;
    const opponent = next.homeSeatId === self ? next.awaySeatId : next.homeSeatId;
    show(4, self, inTalkAfter(4), { [opponent]: 'counter' });
    const scout = screen.getByRole('region', { name: 'auction2.scoutTitle' });
    expect(within(scout).getByText('auction2.tacticCounter')).toBeTruthy();
    expect(within(scout).queryByText('auction2.scoutNotMetYet')).toBeNull();
    expect(meetingsSoFar(tournament, self, opponent, 4)).toHaveLength(1);
    expect(screen.queryByText('auction2.scoutNotMetYet')).toBeNull();
    expect(lastMatchOf(tournament, opponent, 4)?.matchday).toBe(4);
    expect(screen.getByText(`auction2.roundMatchday ${JSON.stringify({ round: 2, n: 5, total: 6 })}`)).toBeTruthy();
  });

  it('never counts a matchday that has not been shown', () => {
    const { tournament } = tableOf(4);
    const self = tournament.league[0].homeSeatId;
    const next = nextMatchOf(tournament, self, 1)!;
    const opponent = next.homeSeatId === self ? next.awaySeatId : next.homeSeatId;
    expect(meetingsSoFar(tournament, self, opponent, 1)).toEqual([]);
    expect(lastMatchOf(tournament, opponent, 1)?.matchday).toBe(1);
  });

  it('gives a manager who is not in the final no talk before it, only the final to watch', () => {
    const { tournament } = tableOf(4);
    const out = tournament.table.find((row) => row.seatId !== tournament.final.homeSeatId && row.seatId !== tournament.final.awaySeatId)!.seatId;
    show(4, out, inTalkAfter(6));
    expect(screen.getByText('auction2.watchFinalTitle')).toBeTruthy();
    expect(screen.queryByText('auction2.changeTitle')).toBeNull();
    expect(screen.queryByText('auction2.changeHint')).toBeNull();
    expect(screen.queryByText('auction2.scoutTitle')).toBeNull();
    expect(screen.queryByRole('radiogroup')).toBeNull();
  });

  it('gives a finalist the talk and scouts the other finalist', () => {
    const { tournament } = tableOf(4);
    show(4, tournament.final.homeSeatId, inTalkAfter(6));
    expect(screen.getByText('auction2.changeTitle')).toBeTruthy();
    expect(screen.getByText('auction2.nextFinal')).toBeTruthy();
    expect(screen.getByText('auction2.scoutTitle')).toBeTruthy();
  });
});

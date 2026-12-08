'use client';

/**
 * Dev harness: every Auction 2.0 screen in order (formation, a frozen moment
 * of bidding, tactics, then the league and final replayed from a canned
 * tournament with invented players), with buttons to jump to any of them.
 * Guarded by NODE_ENV.
 */

import { useEffect, useMemo, useState } from 'react';
import { setPitchLimbs } from '@/features/auction2/components/MatchPitch';
import { Auction2SearchDemo } from '@/features/auction2/components/Auction2Search';
import { Auction2BiddingScreen } from '@/features/auction2/components/Auction2BiddingScreen';
import { Auction2FormationScreen, Auction2TacticsScreen } from '@/features/auction2/components/Auction2SetupScreens';
import { Auction2TournamentScreen } from '@/features/auction2/components/Auction2TournamentScreen';
import sample from '@/features/auction2/dev/sampleTournament.json';
import { leagueMatchdays } from '@/features/auction2/logic';
import type { Auction2Seat, Auction2State, Auction2Tournament } from '@/features/auction2/types';
import type { Auction2Position } from '@/features/auction2/positions';
import { useAuction2Audio } from '@/features/auction2/useAuction2Audio';

/** The same sound a real match has: bids, folds, the last seconds, the hammer. */
function PreviewAudio({ state }: { state: Auction2State }) {
  useAuction2Audio(state, state.seats[0].seatId, 0);
  return null;
}


/** Exact positions for the sample squads, as the server would send them. One forward has no slot of his own. */
const DEV_POSITIONS: Record<string, { position: Auction2Position; altPositions?: Auction2Position[]; slotIndex: number; slot: Auction2Position; outOfPosition?: boolean }[]> = {
  GK: [{ position: 'GK', slotIndex: 0, slot: 'GK' }],
  DEF: [
    { position: 'CB', altPositions: ['LB'], slotIndex: 1, slot: 'CB' },
    { position: 'RB', slotIndex: 3, slot: 'RB' },
    { position: 'CB', slotIndex: 2, slot: 'CB' },
    { position: 'LB', slotIndex: 0, slot: 'LB' },
  ],
  MID: [
    { position: 'CDM', altPositions: ['CM'], slotIndex: 1, slot: 'CM' },
    { position: 'CM', slotIndex: 0, slot: 'CM' },
    { position: 'CAM', altPositions: ['LW'], slotIndex: 2, slot: 'CM' },
  ],
  FWD: [
    { position: 'ST', slotIndex: 1, slot: 'ST' },
    { position: 'LW', altPositions: ['RW'], slotIndex: 0, slot: 'LW' },
    { position: 'ST', slotIndex: 2, slot: 'RW', outOfPosition: true },
  ],
};

const DEV_COUNTRIES = ['Brazil', 'Argentina', 'France', 'Spain', 'England', 'Germany', 'Italy', 'Netherlands', 'Portugal', 'Croatia', 'Georgia', 'Nigeria'];

function withPositions(squad: Auction2Seat['squad']): Auction2Seat['squad'] {
  // The sample has no countries; give it some so the kit artwork has something to wear.
  const countryOf = (name: string) => DEV_COUNTRIES[[...name].reduce((sum, letter) => sum + letter.charCodeAt(0), 0) % DEV_COUNTRIES.length];
  const line = (key: keyof Auction2Seat['squad']) => squad[key].map((footballer, at) => ({ ...footballer, nationality: countryOf(footballer.name), ...(DEV_POSITIONS[key][at] ?? {}) }));
  return { GK: line('GK'), DEF: line('DEF'), MID: line('MID'), FWD: line('FWD') };
}

const DEV_MANAGER = { id: 'dev', name: 'Dev Manager', style: 'gegenpress' };
const TIMELINE = { introMs: 8000, matchdayMs: 48000, tableMs: 7000, changeAfterMatchday: 1, changeMs: 25000, finalMs: 60000, shootoutMs: 40000, awardsMs: 14000 };

export default function DevAuction2MatchPage() {
  const [penalties, setPenalties] = useState(false);
  const [managerLot, setManagerLot] = useState(false);
  const [screen, setScreen] = useState<'search' | 'formation' | 'bidding' | 'tactics' | 'league'>('formation');
  // `?screen=bidding` opens straight on that screen.
  useEffect(() => {
    const wanted = new URLSearchParams(window.location.search).get('screen');
    // Read after mount so the server and the first client render agree.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (wanted === 'search' || wanted === 'bidding' || wanted === 'tactics' || wanted === 'league') setScreen(wanted);
    // `?lot=manager` puts a manager up instead of a player.
    setManagerLot(new URLSearchParams(window.location.search).get('lot') === 'manager');
  }, []);
  // The setup screens run on a clock; restart it every time one is opened, and keep the frozen lot's clock alive.
  const [openedAt, setOpenedAt] = useState(() => Date.now());
  // In the preview any bid wins the lot, so the signing can be watched: sold, into the squad, then the next lot.
  const [sold, setSold] = useState(false);
  const [lotNumber, setLotNumber] = useState(0);
  const [phone, setPhone] = useState(false);
  const [limbs, setLimbs] = useState(true);
  // Rival managers keep bidding in the preview, so their paddles can be seen going up.
  const [rivalBids, setRivalBids] = useState(1);
  useEffect(() => {
    if (screen !== 'bidding' || sold) return;
    const id = window.setInterval(() => { setRivalBids((value) => (value >= 6 ? 1 : value + 1)); setOpenedAt(Date.now()); }, 2600);
    return () => window.clearInterval(id);
  }, [screen, sold, lotNumber]);
  useEffect(() => {
    if (!sold) return;
    const id = window.setTimeout(() => { setSold(false); setRivalBids(1); setLotNumber((value) => value + 1); setOpenedAt(Date.now()); }, 3500);
    return () => window.clearTimeout(id);
  }, [sold]);
  useEffect(() => {
    if (screen !== 'bidding' || sold) return;
    const id = window.setInterval(() => setOpenedAt(Date.now()), 9000);
    return () => window.clearInterval(id);
  }, [screen, sold]);
  const [startedAt, setStartedAt] = useState(() => Date.now() - TIMELINE.introMs);
  const tournament = (penalties ? sample.penalties : sample.normal) as unknown as Auction2Tournament;
  const matchdays = leagueMatchdays(tournament);
  const league = TIMELINE.introMs + matchdays * (TIMELINE.matchdayMs + TIMELINE.tableMs) + TIMELINE.changeMs;

  const state = useMemo<Auction2State>(() => ({
    matchId: 'dev', version: 1, phase: 'tournament', formation: '4-3-3',
    required: sample.required as Auction2State['required'],
    category: null,
    rules: { minBid: 0, bidStep: 0, bidClockMs: 0 },
    seats: sample.seats.map((seat): Auction2Seat => ({
      seatId: seat.seatId, userId: seat.seatId, displayName: seat.displayName, avatarUrl: null, avatarCustomization: null,
      tier: null, rp: null, budget: 0, maxBid: 0, emptySlots: 0, forfeited: false,
      formation: '4-3-3',
      squad: withPositions(seat.squad as unknown as Auction2Seat['squad']), paid: {},
    })),
    currentLot: null, lotsPlayed: 0, lotsRemaining: 0, firstLotAt: null,
    tournament, tournamentStartedAt: new Date(startedAt).toISOString(), tournamentTimeline: TIMELINE,
    rankings: null, createdAt: '', updatedAt: '',
  }), [startedAt, tournament]);

  if (process.env.NODE_ENV !== 'development') {
    return <div className="flex min-h-dvh items-center justify-center bg-surface-page font-poppins text-white">Dev only</div>;
  }

  const jump = (offsetMs: number) => { setScreen('league'); setStartedAt(Date.now() - offsetMs); };
  const M = 1_000_000;
  // Each preview lot is the next gap in my own eleven.
  const mine = state.seats[0].squad;
  const order = [...mine.FWD.slice(1), ...mine.MID.slice(2), ...mine.DEF.slice(3)];
  const bought = order.slice(0, lotNumber % order.length);
  const striker = order[lotNumber % order.length];
  const rivalOrder = [2, 1, 3, 1, 2, 3];
  const bids = Array.from({ length: rivalBids }, (_, at) => ({ seatId: state.seats[rivalOrder[at % rivalOrder.length]].seatId, amount: (12 + at * 2) * M }));
  const top = bids[bids.length - 1];
  const has = (id: string) => bought.some((footballer) => footballer.id === id) || (sold && id === striker.id);
  const bidding: Auction2State = {
    ...state,
    phase: sold ? 'lot_result' : 'bidding',
    tournament: null,
    tournamentStartedAt: null,
    rules: { minBid: 3 * M, bidStep: M, bidClockMs: 10_000 },
    seats: state.seats.map((seat, index) => ({
      ...seat,
      budget: (212 - index * 23) * M,
      maxBid: (190 - index * 23) * M,
      emptySlots: 4,
      squad: {
        GK: seat.squad.GK.slice(0, 1),
        DEF: seat.squad.DEF.filter((footballer, at) => at < 3 || (index === 0 && has(footballer.id))),
        MID: seat.squad.MID.filter((footballer, at) => at < 2 || (index === 0 && has(footballer.id))),
        FWD: seat.squad.FWD.filter((footballer, at) => at < 1 || (index === 0 && has(footballer.id))),
      },
      managerNeeded: managerLot,
      manager: managerLot && index === 1 ? { id: 'dev-2', name: 'Dev Rival', style: 'gegenpress' } : null,
      paid: Object.fromEntries(Object.values(seat.squad).flat().map((footballer, at) => [footballer.id, (6 + ((at * 7 + index * 3) % 30)) * M])),
    })),
    currentLot: {
      lotId: `dev-lot-${lotNumber}`, lotIndex: 28, positionGroup: managerLot ? 'MGR' : striker.positionGroup,
      manager: managerLot ? DEV_MANAGER : null,
      footballer: managerLot
        ? { id: 'manager:dev', name: DEV_MANAGER.name, positionGroup: 'FWD', imageUrl: null, currentClub: null, nationality: null, league: null }
        : { ...striker, rating: sold ? striker.rating : undefined, version: 'prime' },
      eligibleSeatIds: state.seats.map((seat) => seat.seatId), outSeatIds: [],
      bids,
      highestBidderSeatId: top.seatId, highestBid: top.amount, minBid: top.amount + M,
      clockEndsAt: sold ? null : new Date(openedAt + 10_000).toISOString(),
      resolution: sold ? 'sold' : null, winnerSeatId: sold ? state.seats[0].seatId : null, winningBid: sold ? top.amount + M : 0, penalties: [],
    },
    lotsPlayed: 29, lotsRemaining: 16,
  };
  const stops: [string, number][] = [
    ['Squads', 0],
    ...Array.from({ length: matchdays }, (_, index): [string, number] => [`Matchday ${index + 1}`, TIMELINE.introMs + index * (TIMELINE.matchdayMs + TIMELINE.tableMs) + (index >= TIMELINE.changeAfterMatchday ? TIMELINE.changeMs : 0)]),
    ['Team talk', TIMELINE.introMs + TIMELINE.changeAfterMatchday * (TIMELINE.matchdayMs + TIMELINE.tableMs)],
    ['Table', league - TIMELINE.tableMs],
    ['Final', league],
    ...(penalties ? [['Shootout', league + TIMELINE.finalMs] as [string, number]] : []),
    ['Awards', league + TIMELINE.finalMs + (penalties ? TIMELINE.shootoutMs : 0)],
  ];

  return (
    <div className="relative min-h-dvh">
      {screen === 'search' && (phone ? (
        <div className="mx-auto w-[390px] overflow-hidden border-x border-white/30" style={{ ['--auction-h' as string]: '780px' }}>
          <Auction2SearchDemo />
        </div>
      ) : <Auction2SearchDemo />)}
      {screen === 'formation' && (
        <Auction2FormationScreen key={openedAt} endsAtMs={openedAt + 15_000} serverOffsetMs={0} packTitle="World Cup" drawKey="dev" onPick={() => {}} />
      )}
      {screen === 'bidding' && <PreviewAudio state={bidding} />}
      {screen === 'bidding' && (
        phone ? (
          // A phone-sized frame, to look at the narrow layout on a desktop.
          <div className="mx-auto w-[390px] overflow-hidden border-x border-white/30" style={{ ['--auction-h' as string]: '780px' }}>
        <Auction2BiddingScreen
          state={bidding}
          selfSeat={bidding.seats[0]}
          serverOffsetMs={0}
          errorMessage={null}
          onBid={() => setSold(true)}
          onOut={() => {}}
        />
          </div>
        ) : (
          <>
        <Auction2BiddingScreen
          state={bidding}
          selfSeat={bidding.seats[0]}
          serverOffsetMs={0}
          errorMessage={null}
          onBid={() => setSold(true)}
          onOut={() => {}}
        />
          </>
        )
      )}
      {screen === 'tactics' && (
        <Auction2TacticsScreen
          key={openedAt}
          seat={state.seats[0]}
          rivals={state.seats.slice(1)}
          required={state.required}
          endsAtMs={openedAt + 45_000}
          serverOffsetMs={0}
          onTactic={() => {}}
        />
      )}
      {screen === 'league' && (
        <Auction2TournamentScreen
          state={state}
          tournament={tournament}
          selfSeat={state.seats[0]}
          serverOffsetMs={0}
          finished={null}
          onTactic={() => {}}
          onPlayAgain={() => jump(0)}
          onExit={() => jump(0)}
        />
      )}
      {/* On the bidding screen the bar moves out of the way of the controls. */}
      <div className={`fixed z-50 flex flex-wrap gap-1 bg-black/80 p-2 font-poppins text-[11px] text-white ${screen === 'bidding' ? 'left-2 top-16 w-48 rounded-xl opacity-70 hover:opacity-100' : 'inset-x-0 bottom-0 justify-center'}`}>
        {(['search', 'formation', 'bidding', 'tactics'] as const).map((name) => (
          <button key={name} type="button" onClick={() => { setOpenedAt(Date.now()); setScreen(name); }} className={`rounded-md px-2 py-1 capitalize ${screen === name ? 'bg-white text-black' : 'bg-white/15 hover:bg-white/25'}`}>{name}</button>
        ))}
        <button type="button" onClick={() => { setPitchLimbs(!limbs); setLimbs(!limbs); }} className={`rounded-md px-2 py-1 ${limbs ? 'bg-white text-black' : 'bg-white/15 hover:bg-white/25'}`}>Limbs</button>
        <button type="button" onClick={() => setPhone((value) => !value)} className={`rounded-md px-2 py-1 ${phone ? 'bg-white text-black' : 'bg-white/15 hover:bg-white/25'}`}>Phone</button>
        <span className="px-1 text-white/40">|</span>
        {stops.map(([label, offset]) => (
          <button key={label} type="button" onClick={() => jump(offset)} className="rounded-md bg-white/15 px-2 py-1 hover:bg-white/25">{label}</button>
        ))}
        <button type="button" onClick={() => { setPenalties((value) => !value); jump(league); }} className="rounded-md bg-brand-yellow px-2 py-1 text-black">
          {penalties ? 'Final decided in 90' : 'Final on penalties'}
        </button>
      </div>
    </div>
  );
}

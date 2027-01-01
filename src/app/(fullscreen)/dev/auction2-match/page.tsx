'use client';

/**
 * Dev harness: every Auction 2.0 screen in order (formation, a frozen moment
 * of bidding, tactics, then the league and final replayed from a canned
 * tournament with invented players), with buttons to jump to any of them.
 * `?seats=7` previews a friendly table of that size (2 to 10; an odd one has a
 * squad resting each matchday), `?self=3` sits the viewer in that seat, and
 * `?phone=1` opens the bidding room in a phone-sized frame.
 * `?emotes=1` owns every Dark Arts emote: what is sent shows in the room, and two rivals answer it.
 * `?screen=draft` blocks the packs (`&blocked=2`: opens with that many blocked; `&hold=1`: nobody else plays; `&turn=1`: his place in the order).
 * `?screen=bidding&lot=deal` is the last deal (`&who=2`: that manager chooses, not the viewer; `&line=GK`).
 * Guarded by NODE_ENV.
 */

import { useDevMoments } from '@/features/zone-match/dark-arts/devMoments';
import { useEffect, useMemo, useState } from 'react';
import { setPitchLimbs } from '@/features/auction2/components/MatchPitch';
import { Auction2SearchDemo, Auction2SearchShowdownDemo } from '@/features/auction2/components/Auction2Search';
import { DEFAULT_FX, SEARCH_FX_KEYS, type SearchFx } from '@/features/auction2/components/searchFx';
import { DEFAULT_WALL, WALL_STYLES, type WallStyle } from '@/features/auction2/components/roomWalls';
import { Auction2BiddingScreen } from '@/features/auction2/components/Auction2BiddingScreen';
import { Auction2PackDraft } from '@/features/auction2/components/Auction2PackDraft';
import { Auction2FormationScreen, Auction2TacticsScreen } from '@/features/auction2/components/Auction2SetupScreens';
import { Auction2TournamentScreen } from '@/features/auction2/components/Auction2TournamentScreen';
import sample from '@/features/auction2/dev/sampleTournament.json';
import { sampleTable } from '@/features/auction2/dev/sampleTable';
import { changeMsAfter, leagueMatchdays } from '@/features/auction2/logic';
import { AUCTION2_REACTIONS, type Auction2Fixture, type Auction2MatchStats, type Auction2ReactionKind, type Auction2ReactionPayload, type Auction2Seat, type Auction2State, type Auction2Tournament, type Auction2TransferOffer } from '@/features/auction2/types';
import type { Auction2Position } from '@/features/auction2/positions';
import { useAuction2Audio } from '@/features/auction2/useAuction2Audio';

/** The same sound a real match has: bids, folds, the last seconds and the hammer. */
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

function withPositions(squad: Auction2Seat['squad']): Auction2Seat['squad'] {
  const line = (key: keyof Auction2Seat['squad']) => squad[key].map((footballer, at) => ({ ...footballer, ...(DEV_POSITIONS[key][at] ?? {}) }));
  return { GK: line('GK'), DEF: line('DEF'), MID: line('MID'), FWD: line('FWD') };
}

const FX_LABELS: Record<(typeof SEARCH_FX_KEYS)[number], string> = {
  fidget: 'Paddle fidgets',
  juggle: 'Keepy-uppies',
  walkIn: 'Walk in',
  pass: 'Passing',
};
const WALL_LABELS: Record<WallStyle, string> = {
  quizball: 'Quizball blue',
  pitch: 'E Pitch lines',
  studio: 'F TV studio',
  doodles: 'G Doodles',
  bokeh: 'H Stadium bokeh',
  trophies: 'I Trophy room',
  wood: 'Wood (bidding)',
  plain: 'Original green',
  brown: 'Plain brown',
  panelled: 'A Auction house',
  curtain: 'B Velvet curtain',
  lounge: 'C Stadium window',
  gallery: 'Wall: Shirts',
};

const DEV_MANAGER = { id: 'dev', name: 'Dev Manager', style: 'gegenpress' };
/** A January window spin for the preview: invented footballers only. */
const devOffer = (index: number): Auction2TransferOffer => ({
  clubId: `dev-club-${index}`, club: ['Northbay United', 'Real Corvalia', 'FC Lindmark', 'Sporting Aldera'][index % 4], season: '2015/16', leagueId: 'dev',
  players: [
    { id: `dev-in-${index}-1`, name: 'Teo Marlin', lines: ['FWD'], position: 'ST', rating: 88, fee: 28_000_000, apps: 34, goals: 21 },
    { id: `dev-in-${index}-2`, name: 'Ivo Castel', lines: ['MID', 'FWD'], position: 'CAM', rating: 84, fee: 19_000_000, apps: 31, goals: 9 },
    { id: `dev-in-${index}-3`, name: 'Rui Damaso', lines: ['DEF'], position: 'CB', rating: 81, fee: 16_000_000, apps: 36, goals: 2 },
    { id: `dev-in-${index}-4`, name: 'Ken Ostrava', lines: ['GK'], position: 'GK', rating: 78, fee: 13_000_000, apps: 38, goals: 0 },
    { id: `dev-in-${index}-5`, name: 'Ali Sorel', lines: ['MID'], position: 'CM', rating: 72, fee: 10_000_000, apps: 22, goals: 1 },
  ],
});

const DRAFT_PACKS: [string, string][] = [['premier-league', 'Premier League'], ['la-liga', 'La Liga'], ['legends', 'The Classics'], ['world-cup', 'World Cup'], ['serie-a', 'Serie A']];
const DRAFT_TURN_MS = 10_000;

/** The pack draft, played by the page: the three others block one after a few seconds, the viewer when he does (or time runs out). */
function DraftDemo({ state, onDone }: { state: Auction2State; onDone: (pack: (typeof DRAFT_PACKS)[number]) => void }) {
  const [setup] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    const turn = Math.min(state.seats.length, Math.max(1, Number(params.get('turn')) || 2)) - 1;
    const others = [2, 1, 3].map((at) => state.seats[at]?.seatId).filter(Boolean);
    const order = [...others.slice(0, turn), state.seats[0].seatId, ...others.slice(turn)];
    const blocked = Math.min(order.length, Math.max(0, Number(params.get('blocked')) || 0));
    return { order, hold: params.get('hold') === '1', bans: Array.from({ length: blocked }, (_, at) => ({ seatId: order[at], slug: DRAFT_PACKS[(at * 2 + 1) % 5][0] })) };
  });
  const [bans, setBans] = useState(setup.bans);
  const [turnAt, setTurnAt] = useState(() => Date.now() + 1_200);
  const turnSeatId = setup.order[bans.length] ?? null;
  const ban = (slug: string) => { setBans((now) => [...now, { seatId: setup.order[now.length], slug }]); setTurnAt(Date.now() + 900); };
  useEffect(() => {
    if (!turnSeatId || setup.hold) return;
    const open = DRAFT_PACKS.filter(([slug]) => !bans.some((entry) => entry.slug === slug));
    const id = window.setTimeout(() => ban(open[(bans.length * 2) % open.length][0]), (turnSeatId === state.seats[0].seatId ? DRAFT_TURN_MS : 2_600) + turnAt - Date.now());
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- one timer a turn
  }, [bans.length]);
  return (
    <Auction2PackDraft
      state={{ ...state, phase: 'created', tournament: null }}
      draft={{ packs: DRAFT_PACKS.map(([slug, en]) => ({ slug, title: { en } })), order: setup.order, bans, turnSeatId, turnStartsAt: new Date(turnAt).toISOString(), turnEndsAt: new Date(turnAt + DRAFT_TURN_MS).toISOString() }}
      selfSeatId={state.seats[0].seatId}
      serverOffsetMs={0}
      onBan={ban}
      onDone={setup.hold ? () => {} : () => onDone(DRAFT_PACKS.find(([slug]) => !bans.some((entry) => entry.slug === slug)) ?? DRAFT_PACKS[0])}
    />
  );
}

const DEAL_CLOCK_MS = 12_000;
/** The last deal, played by the page: the viewer chooses (or `?who=2` does after a few seconds), both cards open, and it starts again. */
function DealDemo({ state, emotes }: { state: Auction2State; emotes: Record<string, unknown> }) {
  const [setup] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    const picks = params.get('picks');
    return { at: Math.max(0, (Number(params.get('who')) || 1) - 1), line: (params.get('line') ?? 'DEF') as 'GK' | 'DEF' | 'MID' | 'FWD', picks: (picks === 'named' || picks === 'mystery' ? picks : null) as 'named' | 'mystery' | null };
  });
  const [round, setRound] = useState(0);
  const [startedAt, setStartedAt] = useState(() => Date.now());
  const [pick, setPick] = useState<'named' | 'mystery' | null>(null);
  useEffect(() => {
    const id = pick
      ? window.setTimeout(() => { setPick(null); setRound((value) => value + 1); setStartedAt(Date.now()); }, 5_000)
      : window.setTimeout(() => setPick(setup.picks ?? 'mystery'), setup.at > 0 || setup.picks ? 3_000 : DEAL_CLOCK_MS);
    return () => window.clearTimeout(id);
  }, [pick, round, setup]);
  const M = 1_000_000;
  const spot = { GK: ['GK', 'GK'], DEF: ['LB', 'CB'], MID: ['CDM', 'CAM'], FWD: ['LW', 'ST'] }[setup.line] as [Auction2Position, Auction2Position];
  const named = { id: `deal-a-${round}`, name: 'Alessandro Montefiori', positionGroup: setup.line, position: spot[0], altPositions: [], imageUrl: null, currentClub: 'Example City FC', nationality: 'Italy', league: null, version: 'prime' as const };
  const mystery = { id: `deal-b-${round}`, name: 'Teo Marlin', positionGroup: setup.line, position: spot[1], altPositions: [], imageUrl: null, currentClub: null, nationality: 'Brazil', league: null, version: 'prime' as const, rating: 81 };
  const taken = pick === 'mystery' ? mystery : { ...named, rating: 87 };
  const price = pick === 'mystery' ? 3 * M : 34 * M;
  const chooser = state.seats[setup.at % state.seats.length].seatId;
  const seats = state.seats.map((seat, index): Auction2Seat => {
    const need = state.required[setup.line];
    const line = seat.squad[setup.line].slice(0, seat.seatId === chooser ? need - 1 : need);
    return {
      ...seat, budget: (112 - index * 14) * M - (pick && seat.seatId === chooser ? price : 0), maxBid: 90 * M, emptySlots: 7 - (pick && seat.seatId === chooser ? 1 : 0),
      squad: { GK: seat.squad.GK.slice(0, 1), DEF: seat.squad.DEF, MID: [], FWD: [], [setup.line]: pick && seat.seatId === chooser ? [...line, taken] : line },
    };
  });
  const deal: Auction2State = {
    ...state, phase: pick ? 'lot_result' : 'bidding', tournament: null, tournamentStartedAt: null, seats, lotsPlayed: 17, lotsRemaining: 28,
    rules: { ...state.rules, minBid: 3 * M, bidStep: M, bidClockMs: 10_000, duelClockMs: 4_000 },
    currentLot: {
      lotId: `dev-deal-${round}`, lotIndex: 17, positionGroup: setup.line, footballer: taken, eligibleSeatIds: [chooser], outSeatIds: [], bids: [], highestBidderSeatId: null, highestBid: 0, minBid: 3 * M,
      clockEndsAt: pick ? null : new Date(startedAt + DEAL_CLOCK_MS).toISOString(), clockMs: DEAL_CLOCK_MS,
      resolution: pick ? 'assigned' : null, winnerSeatId: pick ? chooser : null, winningBid: pick ? price : 0, penalties: [],
      deal: {
        seatId: chooser, pick, named: { footballer: pick ? { ...named, rating: 87 } : named, price: 34 * M },
        mystery: { footballer: pick ? mystery : null, price: 3 * M, clues: [{ kind: 'region', value: 'south_america' }, setup.line === 'GK' ? { kind: 'career', value: 'retired' } : { kind: 'born', value: 1980 }] },
      },
    },
  };
  return (
    <>
      <PreviewAudio state={deal} />
      <Auction2BiddingScreen state={deal} selfSeat={deal.seats[0]} serverOffsetMs={0} errorMessage={null} onBid={() => {}} onOut={() => {}} onDeal={setPick} {...emotes} />
    </>
  );
}

const TIMELINE = { introMs: 20000, marketMs: 12000, matchdayMs: 42000, tableMs: 7000, changeAfterMatchday: 1, changeEvery: true, changeMs: 7000, transferAfterMatchday: 3, transferMs: 30000, semiMs: 44000, finalMs: 64000, shootoutMs: 40000, awardsMs: 14000, halfTimeMs: 12000 };

/** The sample's knockouts have no break of their own: their numbers at half-time are made up from the full match. */
const withBreak = (fixture: Auction2Fixture): Auction2Fixture => {
  const goals = (seatId: string) => fixture.goals.filter((goal) => goal.seatId === seatId && goal.minute <= 45).length;
  const half = (stats: Auction2MatchStats): Auction2MatchStats => Object.fromEntries(Object.entries(stats).map(([key, value]) => [key, key === 'possession' || key === 'passAccuracy' ? value : key === 'expectedGoals' ? value / 2 : Math.floor(value / 2)])) as unknown as Auction2MatchStats;
  return fixture.stats ? { ...fixture, atBreak: { home: goals(fixture.homeSeatId), away: goals(fixture.awaySeatId), stats: { home: half(fixture.stats.home), away: half(fixture.stats.away) } } } : fixture;
};

export default function DevAuction2MatchPage() {
  if (process.env.NODE_ENV !== 'development') {
    return <div className="flex min-h-dvh items-center justify-center bg-surface-page font-poppins text-white">Dev only</div>;
  }
  return <Stages />;
}

function Stages() {
  const [penalties, setPenalties] = useState(false);
  // The formation screen as it opens after the pack draft (`?settled=1`).
  const [settled, setSettled] = useState(false);
  const [[packSlug, packTitle], setPack] = useState<readonly [string, string]>(['la-liga', 'La Liga']);
  useEffect(() => { setSettled(new URLSearchParams(window.location.search).get('settled') === '1'); }, []);
  const [managerLot, setManagerLot] = useState(false);
  const [dealLot, setDealLot] = useState(false);
  const [screen, setScreen] = useState<'search' | 'showdown' | 'draft' | 'formation' | 'bidding' | 'tactics' | 'league'>('formation');
  const [openedAt, setOpenedAt] = useState(() => Date.now());
  // `?screen=bidding` opens straight on that screen.
  useEffect(() => {
    const wanted = new URLSearchParams(window.location.search).get('screen');
    // Read after mount so the server and the first client render agree.
     
    if (wanted === 'showdown') { setOpenedAt(Date.now()); setScreen('showdown'); }
    else if (wanted === 'search' || wanted === 'bidding' || wanted === 'tactics' || wanted === 'league') setScreen(wanted);
    // `?lot=manager` puts a manager up instead of a player.
    setManagerLot(new URLSearchParams(window.location.search).get('lot') === 'manager');
    setDealLot(new URLSearchParams(window.location.search).get('lot') === 'deal');
  }, []);
  // The table on show: the ranked four of the canned sample, or a friendly table of another size built from it.
  const [seatCount, setSeatCount] = useState(4);
  // The search room's animations (all on, as in the game), each switched off here; `?fx=fidget,pass` opens with only those.
  const [fx, setFx] = useState<SearchFx>(DEFAULT_FX);
  // `?wall=curtain`: the back wall to try; `?wait=2`: the search stops filling at that many managers.
  const [wall, setWall] = useState<WallStyle>(DEFAULT_WALL);
  const [holdAt, setHoldAt] = useState(0);
  // `?hold=1`: the showdown stays on its close-up instead of moving on to the formation.
  const [holdShowdown, setHoldShowdown] = useState(false);
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const wanted = params.get('wall');
     
    if (wanted && (WALL_STYLES as readonly string[]).includes(wanted)) setWall(wanted as WallStyle);
    setHoldAt(Number(params.get('wait')) || 0);
    setHoldShowdown(params.get('hold') === '1');
  }, []);
  const setParam = (key: string, value: string | null) => {
    const url = new URL(window.location.href);
    if (value) url.searchParams.set(key, value);
    else url.searchParams.delete(key);
    window.history.replaceState(null, '', url);
  };
  useEffect(() => {
    const wanted = new URLSearchParams(window.location.search).get('fx');
    if (!wanted) return;
    const on = wanted === 'all' ? [...SEARCH_FX_KEYS] : wanted.split(',');
     
    setFx(Object.fromEntries(SEARCH_FX_KEYS.map((key) => [key, on.includes(key)])));
  }, []);
  const setFxParam = (next: SearchFx) => {
    setFx(next);
    const url = new URL(window.location.href);
    const on = SEARCH_FX_KEYS.filter((key) => next[key]);
    url.searchParams.set('fx', on.length === 0 ? 'none' : on.length === SEARCH_FX_KEYS.length ? 'all' : on.join(','));
    window.history.replaceState(null, '', url);
  };
  const [selfIndex, setSelfIndex] = useState(0);
  // The setup screens run on a clock; restart it every time one is opened, and keep the frozen lot's clock alive.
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
  // `?seats=7&self=3&phone=1&at=30`: the table's size, the viewer's seat, the phone frame, and how many seconds into the league replay to open.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const seats = Number(params.get('seats'));
    const self = Number(params.get('self'));
    const at = Number(params.get('at'));
    // Read after mount so the server and the first client render agree.
     
    if (Number.isInteger(seats) && seats >= 2 && seats <= 10) setSeatCount(seats);
    if (Number.isInteger(self) && self >= 1 && self <= 10) setSelfIndex(self - 1);
    if (params.get('phone') === '1') setPhone(true);
    if (params.get('at') !== null && Number.isFinite(at)) setStartedAt(Date.now() - at * 1000);
     
  }, []);
  const table = useMemo(() => (seatCount === 4
    ? { seats: sample.seats, tournament: (penalties ? sample.penalties : sample.normal) as unknown as Auction2Tournament }
    : sampleTable(seatCount, penalties)), [penalties, seatCount]);
  const tournament = useMemo(() => ({ ...table.tournament, final: withBreak(table.tournament.final), ...(table.tournament.semis ? { semis: table.tournament.semis.map(withBreak) } : {}) }), [table]);
  const me = Math.min(selfIndex, seatCount - 1);
  const matchdays = leagueMatchdays(tournament);
  // A team talk follows every matchday's table.
  // The January window opens only in a home-and-away league (up to six managers), after its first round; elsewhere every talk is a plain one.
  const hasWindow = table.seats.length <= 6;
  const windowAfter = table.seats.length % 2 === 0 ? table.seats.length - 1 : table.seats.length;
  // (The breaks of the knockouts are part of how long they take.)
  const semiMs = tournament.semis?.length ? TIMELINE.semiMs + TIMELINE.halfTimeMs : 0;
  const finalMs = TIMELINE.finalMs + TIMELINE.halfTimeMs;
  // The semi-finals, and their shootout when one of them ended level.
  const knockoutMs = semiMs + (semiMs && tournament.semis?.some((tie) => tie.penalties) ? TIMELINE.shootoutMs : 0);
  const timeline = useMemo(() => {
    if (hasWindow) return { ...TIMELINE, transferAfterMatchday: windowAfter };
    return { ...TIMELINE, transferAfterMatchday: undefined, transferMs: undefined };
  }, [hasWindow, windowAfter]);
  // Where matchday `n` starts: every earlier matchday and table, and the talk (or the January window) after each.
  const startOf = (n: number) => timeline.introMs + (n - 1) * (timeline.matchdayMs + timeline.tableMs)
    + Array.from({ length: n - 1 }, (_, index) => changeMsAfter(timeline, index + 1, matchdays)).reduce((sum, ms) => sum + ms, 0);
  const league = startOf(matchdays + 1);

  const [withEmotes, setWithEmotes] = useState(false);
  // `?art=stamp,clown`: the celebrations every manager has here; `?art=all` for all of them.
  const arts = useDevMoments();
  const state = useMemo<Auction2State>(() => ({
    matchId: 'dev', version: 1, phase: 'tournament', formation: '4-3-3',
    required: sample.required as Auction2State['required'],
    category: null,
    rules: { minBid: 0, bidStep: 0, bidClockMs: 0, ...(withEmotes ? { duelClockMs: 4_000 } : {}) },
    seats: table.seats.map((seat, index): Auction2Seat => ({
      seatId: seat.seatId, userId: seat.seatId, displayName: seat.displayName, avatarUrl: null, avatarCustomization: null,
      tier: null, rp: null, budget: [24, 6, 41, 0][index % 4] * 1_000_000, maxBid: 0, emptySlots: 0, forfeited: false,
      formation: '4-3-3', moments: arts, tactic: (['counter', 'aggressive', 'balanced'] as const)[index % 3],
      squad: withPositions(seat.squad as unknown as Auction2Seat['squad']),
      // Invented fees for the market report: roughly by rating, with some over- and under-payment.
      paid: Object.fromEntries(Object.values(seat.squad as unknown as Auction2Seat['squad']).flat().map((player, at) => [
        player.id, Math.max(1, Math.round(((player.rating ?? 70) - 62) * 1.6 + ((at * 37 + index * 11) % 29) - 9)) * 1_000_000,
      ])),
    })),
    currentLot: null, lotsPlayed: 0, lotsRemaining: 0, firstLotAt: null,
    tournament: {
      ...tournament,
      // A preview of the title chances shown when the squads are done: falling with the squad's overall.
      titleChances: Object.fromEntries(table.seats.map((seat, index, all) => [seat.seatId, Math.round((100 * 2 ** (all.length - index - 1)) / (2 ** all.length - 1))])),
    },
    transferWindow: hasWindow ? { matchday: windowAfter, offers: Object.fromEntries(table.seats.map((seat, index) => [seat.seatId, devOffer(index)])), deals: null } : null,
    tournamentStartedAt: new Date(startedAt).toISOString(), tournamentTimeline: timeline,
    rankings: null, createdAt: '', updatedAt: '',
  }), [startedAt, table, tournament, hasWindow, timeline, windowAfter, withEmotes, arts]);

  const [reactions, setReactions] = useState<Auction2ReactionPayload[]>([]);
   
  useEffect(() => { setWithEmotes(new URLSearchParams(window.location.search).get('emotes') === '1'); }, []);
  const react = (kind: Auction2ReactionKind) => {
    const say = (at: number, said: Auction2ReactionKind) => setReactions((now) => [...now.slice(-11), { matchId: 'dev', seatId: state.seats[at].seatId, kind: said, at: new Date().toISOString() }]);
    say(0, kind);
    window.setTimeout(() => say(1, kind), 900);
    window.setTimeout(() => say(state.seats.length - 1, 'popcorn'), 1_600);
    // `?talk=6`: that many managers say something, one after the other.
    const talk = Math.min(Number(new URLSearchParams(window.location.search).get('talk')) || 0, state.seats.length);
    for (let at = 2; at < talk; at += 1) window.setTimeout(() => say(at, AUCTION2_REACTIONS[5 + at]), 900 + at * 250);
    return true;
  };
  const emoteProps = withEmotes ? { onReact: react, reactions, emotes: AUCTION2_REACTIONS } : {};

  const jump = (offsetMs: number) => { setScreen('league'); setStartedAt(Date.now() - offsetMs); };
  const M = 1_000_000;
  // Each preview lot is the next gap in my own eleven.
  const mine = state.seats[0].squad;
  const order = [...mine.FWD.slice(1), ...mine.MID.slice(2), ...mine.DEF.slice(3)];
  const bought = order.slice(0, lotNumber % order.length);
  const striker = order[lotNumber % order.length];
  const rivalOrder = [2, 1, 3, 1, 2, 3];
  // At a table of another size the bids go round every rival in turn.
  const rivalAt = (at: number) => (state.seats.length === 4 ? rivalOrder[at % rivalOrder.length] : 1 + ((at * 3) % (state.seats.length - 1)));
  const bids = Array.from({ length: rivalBids }, (_, at) => ({ seatId: state.seats[rivalAt(at)].seatId, amount: (12 + at * 2) * M }));
  const top = bids[bids.length - 1];
  const has = (id: string) => bought.some((footballer) => footballer.id === id) || (sold && !managerLot && id === striker.id);
  const bidding: Auction2State = {
    ...state,
    phase: sold ? 'lot_result' : 'bidding',
    tournament: null,
    tournamentStartedAt: null,
    rules: { minBid: 3 * M, bidStep: M, bidClockMs: 10_000, ...(withEmotes ? { duelClockMs: 4_000 } : {}) },
    seats: state.seats.map((seat, index) => ({
      ...seat,
      budget: Math.max(5, 212 - index * 23) * M,
      maxBid: Math.max(0, 190 - index * 23) * M,
      emptySlots: 4,
      squad: {
        GK: seat.squad.GK.slice(0, 1),
        DEF: seat.squad.DEF.filter((footballer, at) => at < 3 || (index === 0 && has(footballer.id))),
        MID: seat.squad.MID.filter((footballer, at) => at < 2 || (index === 0 && has(footballer.id))),
        FWD: seat.squad.FWD.filter((footballer, at) => at < 1 || (index === 0 && has(footballer.id))),
      },
      managerNeeded: managerLot,
      // A sold manager lot goes to the winner (seat 0 in this preview), not into his eleven.
      manager: managerLot && index === 1 ? { id: 'dev-2', name: 'Dev Rival', style: 'gegenpress' } : managerLot && sold && index === 0 ? DEV_MANAGER : null,
      paid: Object.fromEntries(Object.values(seat.squad).flat().map((footballer, at) => [footballer.id, (6 + ((at * 7 + index * 3) % 30)) * M])),
    })),
    currentLot: {
      lotId: `dev-lot-${lotNumber}`, lotIndex: 28, positionGroup: managerLot ? 'MGR' : striker.positionGroup,
      manager: managerLot ? DEV_MANAGER : null,
      footballer: managerLot
        ? { id: 'manager:dev', name: DEV_MANAGER.name, positionGroup: 'FWD', imageUrl: null, currentClub: null, nationality: null, league: null }
        : { ...striker, rating: sold ? striker.rating : undefined, version: 'prime', playerType: ['poacher', 'inside_forward', 'speedster', 'target_man', 'creator'][lotNumber % 5], currentClub: 'Example City FC', nationality: 'Netherlands' },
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
    ...Array.from({ length: matchdays }, (_, index): [string, number] => [`Matchday ${index + 1}`, startOf(index + 1)]),
    ['Team talk', startOf(1) + TIMELINE.matchdayMs + TIMELINE.tableMs],
    ...(hasWindow ? [['Transfer window', startOf(windowAfter) + TIMELINE.matchdayMs + TIMELINE.tableMs] as [string, number]] : []),
    ['Table', league - TIMELINE.changeMs - TIMELINE.tableMs],
    [semiMs ? 'Semis talk' : 'Final talk', league - TIMELINE.changeMs],
    ['Market report', TIMELINE.introMs - TIMELINE.marketMs],
    ...(semiMs ? [['Semi-finals', league] as [string, number]] : []),
    ...(semiMs && penalties ? [['Semi pens', league + semiMs] as [string, number]] : []),
    ['Final', league + knockoutMs],
    ['Half-time', league + knockoutMs + TIMELINE.finalMs / 2],
    ...(penalties ? [['Shootout', league + knockoutMs + finalMs] as [string, number]] : []),
    ['Awards', league + knockoutMs + finalMs + (penalties ? TIMELINE.shootoutMs : 0)],
  ];

  // Game Studio opens one screen: `?screen=bidding`, or a moment of the tournament by its button's name (`?stop=Final`). `?bar=0` leaves the buttons out.
  const [bar, setBar] = useState(true);
  useEffect(() => {
    const wanted = new URLSearchParams(window.location.search);
    const stop = stops.find(([label]) => label === wanted.get('stop'));
    setBar(wanted.get('bar') !== '0');
    if (stop) jump(stop[1]);
    else if (['search', 'showdown', 'draft', 'formation', 'bidding', 'tactics'].includes(wanted.get('screen') ?? '')) setScreen(wanted.get('screen') as typeof screen);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- on arrival, and once more when the table has the size asked for
  }, [seatCount]);

  return (
    <div className="relative min-h-dvh">
      {screen === 'search' && (phone ? (
        <div className="mx-auto w-[390px] overflow-hidden border-x border-white/30" style={{ ['--auction-h' as string]: '780px' }}>
          <Auction2SearchDemo fx={fx} wall={wall} holdAt={holdAt} />
        </div>
      ) : <Auction2SearchDemo fx={fx} wall={wall} holdAt={holdAt} />)}
      {screen === 'showdown' && (phone ? (
        <div className="mx-auto w-[390px] overflow-hidden border-x border-white/30" style={{ ['--auction-h' as string]: '780px' }}>
          <Auction2SearchShowdownDemo key={openedAt} wall={wall} onDone={holdShowdown ? undefined : () => { setOpenedAt(Date.now()); setScreen('formation'); }} />
        </div>
      ) : <Auction2SearchShowdownDemo key={openedAt} wall={wall} onDone={holdShowdown ? undefined : () => { setOpenedAt(Date.now()); setScreen('formation'); }} />)}
      {screen === 'draft' && <DraftDemo key={openedAt} state={state} onDone={([slug, title]) => { setPack([slug, title]); setSettled(true); setOpenedAt(Date.now()); setScreen('formation'); }} />}
      {screen === 'formation' && (
        <Auction2FormationScreen key={openedAt} endsAtMs={openedAt + 15_000} serverOffsetMs={0} packTitle={packTitle} packSlug={packSlug} settled={settled} drawnFrom={["all-stars", "premier-league", "la-liga", "serie-a", "bundesliga", "ligue-1", "legends", "todays-stars", "the-2010s", "the-2000s"]} drawKey={`dev-${openedAt}`} onPick={() => {}} />
      )}
      {screen === 'bidding' && dealLot && (phone ? (
        <div className="mx-auto w-[390px] overflow-hidden border-x border-white/30" style={{ ['--auction-h' as string]: '780px' }}>
          <DealDemo state={state} emotes={emoteProps} />
        </div>
      ) : <DealDemo state={state} emotes={emoteProps} />)}
      {screen === 'bidding' && !dealLot && <PreviewAudio state={bidding} />}
      {screen === 'bidding' && !dealLot && (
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
          {...emoteProps}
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
          {...emoteProps}
        />
          </>
        )
      )}
      {screen === 'tactics' && (
        <Auction2TacticsScreen
          key={openedAt}
          seat={state.seats[0]}
          rivals={state.seats.slice(1)}
          onLineup={() => {}}
          required={state.required}
          endsAtMs={openedAt + 45_000}
          serverOffsetMs={0}
          onTactic={() => {}}
        />
      )}
      {screen === 'league' && (
        <Auction2TournamentScreen
          state={state}
          tournament={state.tournament!}
          selfSeat={state.seats[me]}
          serverOffsetMs={0}
          finished={null}
          onTactic={() => {}}
          onTransfer={() => {}}
          onPlayAgain={() => jump(0)}
          onExit={() => jump(0)}
          {...emoteProps}
        />
      )}
      {/* On the bidding screen the bar moves out of the way of the controls. */}
      {bar && <div className={`fixed z-50 flex flex-wrap gap-1 bg-black/80 p-2 font-poppins text-[11px] text-white ${screen === 'bidding' ? 'left-2 top-16 w-48 rounded-xl opacity-70 hover:opacity-100' : 'inset-x-0 bottom-0 justify-center'}`}>
        {(['search', 'showdown', 'draft', 'formation', 'bidding', 'tactics'] as const).map((name) => (
          <button key={name} type="button" onClick={() => { setOpenedAt(Date.now()); setScreen(name); }} className={`rounded-md px-2 py-1 capitalize ${screen === name ? 'bg-white text-black' : 'bg-white/15 hover:bg-white/25'}`}>{name}</button>
        ))}
        <button type="button" onClick={() => { setPitchLimbs(!limbs); setLimbs(!limbs); }} className={`rounded-md px-2 py-1 ${limbs ? 'bg-white text-black' : 'bg-white/15 hover:bg-white/25'}`}>Limbs</button>
        <button type="button" onClick={() => setPhone((value) => !value)} className={`rounded-md px-2 py-1 ${phone ? 'bg-white text-black' : 'bg-white/15 hover:bg-white/25'}`}>Phone</button>
        <label className="flex items-center gap-1 rounded-md bg-white/15 px-2 py-1">
          Seats
          <select value={seatCount} onChange={(event) => setSeatCount(Number(event.target.value))} className="bg-transparent text-white">
            {[2, 3, 4, 5, 6, 7, 8, 9, 10].map((size) => <option key={size} value={size} className="text-black">{size}</option>)}
          </select>
        </label>
        {screen === 'search' && (
          <>
            <span className="px-1 text-white/40">|</span>
            {SEARCH_FX_KEYS.map((key) => (
              <button key={key} type="button" onClick={() => setFxParam({ ...fx, [key]: !fx[key] })} className={`rounded-md px-2 py-1 ${fx[key] ? 'bg-brand-yellow text-black' : 'bg-white/15 hover:bg-white/25'}`}>{FX_LABELS[key]}</button>
            ))}
            <label className="flex items-center gap-1 rounded-md bg-white/15 px-2 py-1">
              Stop at
              <select value={holdAt} onChange={(event) => { const next = Number(event.target.value); setHoldAt(next); setParam('wait', next ? String(next) : null); }} className="bg-transparent text-white">
                {[0, 1, 2, 3].map((count) => <option key={count} value={count} className="text-black">{count ? `${count} joined` : 'full'}</option>)}
              </select>
            </label>
            <span className="px-1 text-white/40">|</span>
            {WALL_STYLES.map((style) => (
              <button key={style} type="button" onClick={() => { setWall(style); setParam('wall', style === DEFAULT_WALL ? null : style); }} className={`rounded-md px-2 py-1 ${wall === style ? 'bg-white text-black' : 'bg-white/15 hover:bg-white/25'}`}>{WALL_LABELS[style]}</button>
            ))}
          </>
        )}
        <span className="px-1 text-white/40">|</span>
        {stops.map(([label, offset]) => (
          <button key={label} type="button" onClick={() => jump(offset)} className="rounded-md bg-white/15 px-2 py-1 hover:bg-white/25">{label}</button>
        ))}
        <button type="button" onClick={() => { setPenalties((value) => !value); jump(league); }} className="rounded-md bg-brand-yellow px-2 py-1 text-black">
          {penalties ? 'Final decided in 90' : 'Final on penalties'}
        </button>
      </div>}
    </div>
  );
}

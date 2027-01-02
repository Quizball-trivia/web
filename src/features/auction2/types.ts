import type { SeatMoments } from '@/features/zone-match/dark-arts/moments';
import { EMOTES } from '@/features/emotes/emotes';
import type { Flair } from '@/features/flair/api';
import type { Auction2Manager } from './managers';
import type { Auction2Position } from './positions';
/**
 * Auction 2.0 wire types. They mirror the backend's public projection
 * (quizball-backend: src/modules/auction/v2/auction2.public.ts) one to one.
 *
 * Two things are never on the wire by design: a footballer's rating before he
 * is sold, and anything that would tell a bot seat from a human one.
 */

export type PositionGroup = 'GK' | 'DEF' | 'MID' | 'FWD';
export type Auction2Phase = 'created' | 'bidding' | 'lot_result' | 'tactics' | 'tournament' | 'finished';
export type Auction2FormationName = '4-3-3' | '4-4-2' | '3-5-2';
/** 'manager': the style of the manager the seat bought. */
export type Auction2Tactic = 'balanced' | 'counter' | 'aggressive' | 'manager';
export type Auction2LotResolution = 'sold' | 'assigned' | 'unsold';

export interface Auction2Footballer {
  id: string;
  name: string;
  positionGroup: PositionGroup;
  imageUrl: string | null;
  currentClub: string | null;
  nationality: string | null;
  league: string | null;
  /** Which version of the player the card is: at his peak, or as he is today. */
  version?: 'prime' | 'today' | null;
  /** Present only once the player is sold. */
  rating?: number;
  academy?: boolean;
  /** The exact position he is known for, and others he also plays. Missing: at home anywhere in his line. */
  position?: Auction2Position | null;
  altPositions?: Auction2Position[];
  /** For a squad member: the slot of his line he stands in (left to right), and whether he plays there. */
  slotIndex?: number;
  slot?: Auction2Position;
  outOfPosition?: boolean;
  /** In a lineup the manager set himself: the rating points his slot costs him. */
  penalty?: number;
  /** What kind of player he is: a poacher, a playmaker. Missing: all-round, or an older server. A newer server may name a kind this page does not know. */
  playerType?: string;
}

export interface Auction2Seat {
  canAddFriend?: true;
  seatId: string;
  userId: string | null;
  displayName: string;
  avatarUrl: string | null;
  ballId?: string | null;
  avatarCustomization: unknown | null;
  country?: string | null;
  favoriteClub?: string | null;
  tier: string | null;
  rp: number | null;
  /** Season 3, for the versus screen (absent: switched off, a guest, or not read). */
  card?: { country: string | null; clubId: string | null; flair: Flair | null };
  /** The celebrations he plays when he wins a player, scores or takes the title (absent: none). */
  moments?: SeatMoments;
  budget: number;
  maxBid: number;
  emptySlots: number;
  forfeited: boolean;
  /** Its manager left and a bot plays the seat on (it still finishes last). */
  botTakeover?: true;
  /** His connection is gone for now: his seat folds for him until he is back. Older servers send none. */
  away?: true;
  /** He has left the league replay for his result: his squad plays on. */
  left?: true;
  /** The manager this seat bought, and whether this match auctions managers at all. */
  manager?: Auction2Manager | null;
  managerNeeded?: boolean;
  /** The shape this manager is buying for; the default for everyone until the first lot opens. */
  formation?: string;
  required?: Record<PositionGroup, number>;
  /** Null until the league starts. */
  tactic?: Auction2Tactic | null;
  tacticReady?: boolean;
  squad: Record<PositionGroup, Auction2Footballer[]>;
  paid: Record<string, number>;
}

/** One very general thing about the mystery player. */
export type Auction2DealClue =
  | { kind: 'region'; value: 'europe' | 'south_america' | 'north_america' | 'africa' | 'asia' | 'oceania' }
  /** The decade he was born in: 1980. */
  | { kind: 'born'; value: number }
  | { kind: 'position'; value: NonNullable<Auction2Footballer['position']> }
  | { kind: 'career'; value: 'playing' | 'retired' };
export type Auction2DealPick = 'named' | 'mystery';
export interface Auction2LastDeal {
  seatId: string;
  named: { footballer: Auction2Footballer; price: number };
  /** `footballer` is null until he has chosen. */
  mystery: { footballer: Auction2Footballer | null; price: number; clues: Auction2DealClue[] };
  pick: Auction2DealPick | null;
}

export interface Auction2Lot {
  lotId: string;
  lotIndex: number;
  /** A line of the squad, or 'MGR' for a manager lot. */
  positionGroup: PositionGroup | 'MGR';
  /** Set on a manager lot. */
  manager?: Auction2Manager | null;
  footballer: Auction2Footballer;
  eligibleSeatIds: string[];
  outSeatIds: string[];
  bids: { seatId: string; amount: number }[];
  highestBidderSeatId: string | null;
  highestBid: number;
  minBid: number;
  clockEndsAt: string | null;
  /** How long the clock now running was when it started. Older servers send none. */
  clockMs?: number;
  /** Seats out of the lot because the price passed what they may bid (the rest of `outSeatIds` folded). */
  pricedOutSeatIds?: string[];
  resolution: Auction2LotResolution | null;
  winnerSeatId: string | null;
  winningBid: number;
  penalties: { seatId: string; amount: number }[];
  /** The silent auction: when the numbers can be written, and who has written one. How much is in `bids`, once it is settled. */
  silent?: { from: string; seatIds: string[] };
  /** The last deal: the only manager who still needs a player here chooses between two cards. */
  deal?: Auction2LastDeal;
}

/** What the table can see of the pack while it is being bought. */
export interface Auction2Market {
  left: Record<PositionGroup, number>;
  nextUp: { name: string; positionGroup: PositionGroup; position: string | null; imageUrl: string | null }[];
  nextLine: PositionGroup | 'MGR' | null;
}

/** The row of reactions everybody has: three faces, then the two words about a price (only during the bidding). */
export const ROW_REACTIONS = ['applause', 'laugh', 'shock', 'overpaid', 'steal'] as const;
/** Everything a manager can send: the row, and the Toxic Cards (features/emotes) he has bought. */
export const AUCTION2_REACTIONS = [...ROW_REACTIONS, ...EMOTES] as const;
/** The faces: at home on every screen. */
export const FACE_REACTIONS = ['applause', 'laugh', 'shock'] as const;
export type Auction2ReactionKind = (typeof AUCTION2_REACTIONS)[number];
/** A reaction sent to the room, shown at the sender's seat. */
export interface Auction2ReactionPayload { matchId: string; seatId: string; kind: Auction2ReactionKind; at: string }

export interface Auction2Goal {
  minute: number;
  seatId: string;
  footballerId: string | null;
  scorerName: string;
  how?: 'open_play' | 'penalty' | 'free_kick' | 'corner' | 'long_shot';
  /** The tactic that beat the other side's and made this chance. */
  tactic?: Auction2Tactic;
  assistId?: string | null;
  assistName?: string | null;
}

export type Auction2GoalStyle = 'bicycle' | 'solo' | 'chip' | 'screamer' | 'volley' | 'curler' | 'panenka' | 'top_corner' | 'header' | 'keeper_error' | 'scramble';

export interface Auction2MatchEvent {
  minute: number;
  seatId: string;
  /** 'disallowed': the ball went in and the video review ruled it out; it never counts. */
  type: 'goal' | 'save' | 'miss' | 'block' | 'woodwork' | 'corner' | 'offside' | 'yellow' | 'disallowed' | 'red';
  /** A red card that was a second yellow. */
  second?: boolean;
  /** Minutes into added time, when `minute` is 45 or 90. */
  extra?: number;
  /** Put in by a player of the conceding side; `seatId` is still the side that gets the goal. */
  ownGoal?: boolean;
  deflected?: boolean;
  style?: Auction2GoalStyle;
  reason?: 'offside' | 'handball' | 'foul';
  /** A goal that went to a video review and stood. */
  var?: boolean;
  /** A goalkeeper who came up late and scored. */
  keeperUp?: boolean;
  /** What kind of open-play chance the engine made it, and the attacking side's flank it came down (none: the middle). */
  kind?: 'through_ball' | 'box' | 'cutback' | 'cross';
  channel?: 'left' | 'right';
  /** The tactic that beat the other side's and made this chance. */
  tactic?: Auction2Tactic;
  how?: 'open_play' | 'penalty' | 'free_kick' | 'corner' | 'long_shot';
  playerId: string | null;
  playerName: string;
  /** The assist for a goal; the goalkeeper for a save. */
  otherId?: string | null;
  otherName?: string;
}

export interface Auction2MatchStats {
  possession: number;
  shots: number;
  shotsOnTarget: number;
  corners: number;
  fouls: number;
  yellowCards: number;
  offsides: number;
  saves: number;
  expectedGoals?: number;
  bigChances?: number;
  passes?: number;
  passAccuracy?: number;
  tackles?: number;
  redCards?: number;
}

/** Bookmaker-style decimal prices worked out before the match: for show only. */
export interface Auction2Odds {
  home: number;
  draw: number;
  away: number;
  bothScore: number;
  bothScoreNo: number;
}

export interface Auction2PlayerMatch {
  seatId: string;
  footballerId: string;
  name: string;
  positionGroup: PositionGroup;
  rating: number;
  goals: number;
  assists: number;
  saves: number;
  cleanSheet: boolean;
}

export interface Auction2ShootoutKick {
  round: number;
  seatId: string;
  playerId: string | null;
  playerName: string;
  scored: boolean;
}

export interface Auction2AwardRow {
  seatId: string;
  footballerId: string;
  name: string;
  positionGroup: PositionGroup;
  games: number;
  goals: number;
  assists: number;
  saves: number;
  cleanSheets: number;
  averageRating: number;
}

export interface Auction2Awards {
  mvp: Auction2AwardRow | null;
  topScorer: Auction2AwardRow | null;
  topAssister: Auction2AwardRow | null;
  goldenGlove: Auction2AwardRow | null;
  players: Auction2AwardRow[];
}

export interface Auction2Fixture {
  fixtureId: string;
  stage: 'league' | 'semi' | 'final';
  matchday: number;
  homeSeatId: string;
  awaySeatId: string;
  homeGoals: number;
  awayGoals: number;
  goals: Auction2Goal[];
  penalties: { home: number; away: number } | null;
  winnerSeatId: string | null;
  /** What each side played in this match. */
  tactics?: { home: Auction2Tactic; away: Auction2Tactic };
  events?: Auction2MatchEvent[];
  stats?: { home: Auction2MatchStats; away: Auction2MatchStats };
  odds?: Auction2Odds;
  /** Added time shown at the end of each half. */
  addedTime?: [number, number];
  /** Footballers who scored in their side's previous match. */
  inForm?: string[];
  players?: Auction2PlayerMatch[];
  manOfTheMatchId?: string | null;
  shootout?: Auction2ShootoutKick[];
  /** A knockout with a half-time break: the score and the numbers when it was reached. */
  atBreak?: { home: number; away: number; stats: { home: Auction2MatchStats; away: Auction2MatchStats } };
  /** What each side played after the break, once the second half has been played. */
  secondHalfTactics?: { home: Auction2Tactic; away: Auction2Tactic };
  /** The managers have still to choose for the second half: only the first is told here. */
  firstHalfOnly?: true;
}

export interface Auction2TableRow {
  seatId: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  points: number;
  position: number;
}

export interface Auction2TeamStrength {
  seatId: string;
  gk: number;
  def: number;
  mid: number;
  att: number;
  overall: number;
}

export interface Auction2Tournament {
  seed: string;
  teams: Auction2TeamStrength[];
  league: Auction2Fixture[];
  table: Auction2TableRow[];
  /** Five or six managers: 1st v 4th and 2nd v 3rd after the league, the winners to the final. */
  semis?: Auction2Fixture[];
  final: Auction2Fixture;
  championSeatId: string;
  awards?: Auction2Awards;
  /** Each manager's chance to win the title, in whole percent, simulated when the league started. */
  titleChances?: Record<string, number>;
}

export interface Auction2Ranking {
  seatId: string;
  userId: string | null;
  displayName: string;
  rank: number;
  leaguePosition: number;
  points: number;
  teamOverall: number;
  budgetRemaining: number;
  forfeited: boolean;
}

export interface Auction2Timeline {
  introMs: number;
  /** The last part of the intro: the market report (steals and flops) once the squads have been shown. */
  marketMs?: number;
  matchdayMs: number;
  tableMs: number;
  /** After this matchday's table the managers may change their tactic… */
  changeAfterMatchday?: number;
  /** …and after every later matchday's table too: a team talk before each match, the final included. */
  changeEvery?: boolean;
  /** …for this long. */
  changeMs?: number;
  /** The talk after this matchday is the January transfer window, `transferMs` long (home-and-away leagues). */
  transferAfterMatchday?: number;
  transferMs?: number;
  /** Both semi-finals at once, when the tournament has them. */
  semiMs?: number;
  finalMs: number;
  /** Added only when the final goes to penalties. */
  shootoutMs?: number;
  awardsMs?: number;
  /** The break in the middle of a semi-final and of the final, on top of their length: the two managers may change their tactic in it. Absent: no break. */
  halfTimeMs?: number;
  /** A friendly table's host has set the league to play this many times faster: the lengths above are already shorter. */
  speed?: number;
}

/** January transfer window: one player of the spun club and season (Football Draft's squads and season ratings). */
export interface Auction2TransferPlayer {
  id: string;
  name: string;
  /** The line he plays, then the others he covers. */
  lines: PositionGroup[];
  position: Auction2Position | null;
  rating: number;
  fee: number;
  apps: number;
  goals: number;
}

export interface Auction2TransferOffer {
  clubId: string;
  club: string;
  season: string;
  leagueId: string;
  players: Auction2TransferPlayer[];
}

export interface Auction2TransferDeal {
  seatId: string;
  club: string;
  season: string;
  in: { id: string; name: string; rating: number };
  out: { id: string; name: string; rating: number | null };
  fee: number;
}

/** Every manager's spin is public; what each picks stays his until the window closes, then the deals are public. */
export interface Auction2TransferWindow {
  matchday: number;
  offers: Record<string, Auction2TransferOffer> | null;
  deals: Auction2TransferDeal[] | null;
}

/**
 * Ranked: the table settles its pack before the formations. One pack more than managers; each blocks one in `order`,
 * and the one left is played (`category`, null until then). Absent: the host chose the pack, or an older server drew it.
 */
export interface Auction2PackDraft {
  packs: { slug: string; title: Record<string, string> }[];
  order: string[];
  bans: { seatId: string; slug: string }[];
  /** Whose turn it is; null once the pack is settled. */
  turnSeatId: string | null;
  turnStartsAt: string;
  turnEndsAt: string;
}

export interface Auction2State {
  matchId: string;
  version: number;
  phase: Auction2Phase;
  formation: string;
  required: Record<PositionGroup, number>;
  /** `drawnFrom`: on a drawn pack (ranked, practice), the slugs of every pack the draw was made from, this one included. */
  category: { id: string; slug: string; title: Record<string, string>; drawnFrom?: string[] } | null;
  packDraft?: Auction2PackDraft;
  /** Started from a friendly room: "play again" opens a new room, not the ranked queue. */
  friendly?: true;
  /** A friendly table: whether money left over pays for a signing in the January window. Older servers send nothing and always have one. */
  transfers?: boolean;
  /** A friendly table of up to four: the managers are introduced until then (server time). */
  introEndsAt?: string;
  /** `raiseClockMs`: the clock every bid restarts once a lot has a bid (ranked: shorter). Older servers send none. */
  /** `duelClockMs`: the clock once two managers are left in a lot. Sent by servers that know the 2026-12-24 rules (reactions). */
  rules: { minBid: number; bidStep: number; bidClockMs: number; raiseClockMs?: number; duelClockMs?: number };
  market?: Auction2Market;
  /** A friendly table: the seat that may set how fast the league plays. */
  hostSeatId?: string;
  seats: Auction2Seat[];
  currentLot: Auction2Lot | null;
  lotsPlayed: number;
  lotsRemaining: number;
  firstLotAt: string | null;
  /** While `phase` is 'tactics': when the league starts regardless. */
  tacticsEndsAt?: string | null;
  tournament: Auction2Tournament | null;
  tournamentStartedAt: string | null;
  tournamentTimeline: Auction2Timeline;
  /** True once the team talk has closed and the rest of the league was replayed with the new tactics. */
  tournamentRevised?: boolean;
  /** How many team talks have closed: after each one the matches still to come are new. */
  tournamentRevisions?: number;
  rankings: Auction2Ranking[] | null;
  createdAt: string;
  updatedAt: string;
  /** The January transfer window, when this league has one. Absent from older servers. */
  transferWindow?: Auction2TransferWindow | null;
}

export type Auction2StateEvent =
  | { type: 'match_started' }
  | { type: 'sync' }
  | { type: 'lot_opened' }
  | { type: 'bid'; seatId: string; amount: number }
  | { type: 'out'; seatId: string }
  | { type: 'lot_settled'; resolution: Auction2LotResolution }
  | { type: 'forfeit'; seatId: string }
  | { type: 'away'; seatId: string }
  | { type: 'back'; seatId: string }
  | { type: 'sealed'; seatId: string }
  | { type: 'speed'; speed: number }
  | { type: 'tournament_started' }
  | { type: 'finished' };

/** What changed since `fromVersion`, for a page that synced with `patches` (`lib/realtime/auction2-patches`). An op without a `value` removes the key. */
export interface Auction2PatchPayload {
  matchId: string;
  fromVersion: number;
  stateVersion: number;
  serverNow: string;
  event: Auction2StateEvent;
  ops: Array<{ path: Array<string | number>; value?: unknown }>;
}

export interface Auction2StatePayload {
  matchId: string;
  state: Auction2State;
  stateVersion: number;
  serverNow: string;
  event: Auction2StateEvent;
  /** Only when the server answers this screen's own sync: this manager's choices, hidden from the table until revealed. */
  own?: {
    formation: string; tactic: Auction2Tactic | null; tacticReady: boolean; formationReady?: boolean; nextTactic?: Auction2Tactic | null; lineup?: { formation: string; order: string[] } | null;
    /** His pick in the January window: absent = none yet, null = he signs nobody. */
    transfer?: { inId: string; outId: string } | null;
    /** The number he wrote in the silent auction now open (0: he passed). */
    sealed?: { lotId: string; amount: number };
    /** Everything he may send to the room, once he has bought more than the free faces. */
    emotes?: Auction2ReactionKind[];
  };
}

export interface Auction2FinishedPayload {
  matchId: string;
  rank: number;
  coins: number;
  auctionPoints: number | null;
  /** What it paid is not known yet: sent again once it is. */
  payoutPending?: boolean;
  /** Why it paid no coins, when the server knows. */
  coinsReason?: 'guest' | 'friendly' | 'left' | 'daily_limit';
}

export const POSITIONS: PositionGroup[] = ['GK', 'DEF', 'MID', 'FWD'];

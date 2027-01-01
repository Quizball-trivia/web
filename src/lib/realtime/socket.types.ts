import type { AnswerCheck } from '@/features/zone-match/zoneMatch.instant';
import type { AvatarCustomization } from "@/types/game";
import type { Flair } from '@/features/flair/api';
import type { components } from "@/types/api.generated";

/** Localized text map (e.g. { en, ka }) as served by the API/socket. */
export type I18nField = components["schemas"]["I18nField"];

export type MatchMode = 'friendly' | 'ranked';
/**
 * The game the sender's screen showed when they pressed Ready or Start. The server refuses the command
 * (`LOBBY_SETTINGS_CHANGED`) when the room is on another game by the time it arrives.
 */
export interface LobbySeenGame {
  gameMode: LobbyGameMode;
  duelGame?: DuelGameId | null;
  roomGame?: RoomGameId | null;
  /** The room options the screen showed (`roomOptionsKey`). */
  roomOptions?: string | null;
}

export type LobbyGameMode = 'friendly_possession' | 'friendly_party_quiz' | 'football_grid' | 'ranked_sim' | 'auction' | 'duel' | 'room_game';
/** Games for 2–6 players in one friend room (lobby game mode 'room_game'). */
export type RoomGameId = 'aproximado' | 'shared_player' | 'name_chain' | 'tenable' | 'football_race' | 'codenames' | 'dato_falso' | 'conexiones' | 'darts501' | 'draft' | 'zone_match' | 'countdown' | 'career_path' | 'football_treble';
/** Daily mini-games that can be played as a friend duel (lobby game mode 'duel'). */
export type DuelGameId = 'buscaminas' | 'pistas' | 'ultimo' | 'minuto';
/**
 * Variant of a possession/quiz match handled by the `/game` realtime layer.
 * Deliberately excludes 'auction': auction matches run on their own socket
 * protocol and route (`/auction`), never through the possession reducers.
 */
export type MatchVariant = Exclude<LobbyGameMode, 'auction' | 'football_grid' | 'duel' | 'room_game'>;
export type LobbyChallengeGameMode = Extract<
  LobbyGameMode,
  'friendly_possession' | 'friendly_party_quiz' | 'football_grid'
>;
export type LobbyStatus = 'waiting' | 'active' | 'closed';
export type MatchPhase =
  | 'NORMAL_PLAY'
  | 'LAST_ATTACK'
  /** @deprecated Kept for compatibility with historical data only. */
  | 'SHOT_ON_GOAL'
  | 'HALFTIME'
  | 'PENALTY_SHOOTOUT'
  | 'COMPLETED';
export type MatchPhaseKind =
  | 'normal'
  | 'last_attack'
  /** @deprecated Kept for compatibility with historical data only. */
  | 'shot'
  | 'penalty';
export type TacticalCard = 'press-high' | 'play-safe' | 'all-in';

export type { GameStage } from '@/types/game.runtime';

export interface LobbyMember {
  userId: string;
  username: string;
  avatarUrl: string | null;
  avatarCustomization?: AvatarCustomization | null;
  rankPoints?: number;
  isReady: boolean;
  isHost: boolean;
  /** Account-less guest (friend rooms only). */
  isGuest?: boolean;
  /** Season 3: frame + stamp, earned title, pin 1 (absent: switched off). */
  flair?: Flair | null;
}

export interface MatchParticipant {
  userId: string;
  username: string;
  avatarUrl: string | null;
  avatarCustomization?: AvatarCustomization | null;
  seat: number;
  rankPoints?: number;
  country?: string;
  countryCode?: string;
  /** Season 3 room games: frame + stamp, earned title, pin 1. */
  flair?: Flair | null;
}

export interface LobbyState {
  lobbyId: string;
  /** Server ms when a broadcast read the room (absent on snapshots from acks and older servers). */
  snapshotAtMs?: number;
  mode: MatchMode;
  status: LobbyStatus;
  inviteCode: string | null;
  displayName: string;
  isPublic: boolean;
  hostUserId: string;
  settings: LobbySettings;
  members: LobbyMember[];
}

export type LobbyTransferHostResult =
  | { ok: true }
  | { ok: false; code: 'NOT_IN_LOBBY' | 'NOT_HOST' | 'LOBBY_NOT_WAITING' | 'NOT_FRIENDLY' | 'NOT_MEMBER' | 'MEMBER_AWAY' | 'SAME_USER' | 'RATE_LIMITED' | 'LOBBY_BUSY' | 'TRANSFER_FAILED' | 'EXPIRED'; message: string };

export type LobbyKickResult =
  | { ok: true }
  | { ok: false; code: 'NOT_IN_LOBBY' | 'NOT_HOST' | 'LOBBY_NOT_WAITING' | 'NOT_FRIENDLY' | 'NOT_MEMBER' | 'SAME_USER' | 'RATE_LIMITED' | 'LOBBY_BUSY' | 'KICK_FAILED'; message: string };

export interface LobbySettings {
  gameMode: LobbyGameMode;
  /** The game of a duel room; null for every other mode. */
  duelGame: DuelGameId | null;
  /** The game of a room-game room; null (or absent on older servers) for every other mode. */
  roomGame?: RoomGameId | null;
  /** The host's choices for the room game (as the server validated them); absent or null = the game's defaults. */
  roomOptions?: Record<string, unknown> | null;
  /** This backend lets a Tic Tac Toe room set its own rules; absent on an older backend. */
  gridRules?: boolean;
  /** Auction rooms with paid packs on: the paid packs the host holds. */
  auctionPacksUnlocked?: string[];
  friendlyRandom: boolean;
  friendlyCategoryAId: string | null;
  friendlyCategoryBId: string | null;
}

export interface DraftCategory {
  id: string;
  /** Full i18n object ({ en, ka }); localize client-side per the viewer's locale. */
  name: I18nField;
  icon: string | null;
  imageUrl?: string | null;
}

export interface DraftState {
  lobbyId: string;
  categories: DraftCategory[];
  turnUserId: string;
  /**
   * Info flag from the backend: the candidates were selected with
   * recent-category filtering (recently played categories of the matched
   * players were excluded server-side). Display the categories as-is — the
   * client performs no filtering.
   */
  recentFilterApplied?: boolean;
}

export interface DraftOpponentDisconnectedPayload {
  lobbyId: string;
  opponentId: string;
  graceMs: number;
}

export interface DraftResumePayload {
  lobbyId: string;
}

/** Season 3: the bought ball, celebration and tifo a player wears on a 3D set (a missing slot: the free one). */
export interface StageItemsPayload {
  ball?: string;
  celebration?: string;
  tifo?: string;
  /** What they play at each moment (features/zone-match/dark-arts/moments). */
  moments?: Record<string, string[]>;
}

export interface OpponentInfo {
  ballId?: string;
  items?: StageItemsPayload;
  /** Season 3 Tic Tac Toe: frame, title, badges and home stadium. */
  flair?: Flair | null;
  id: string;
  username: string;
  avatarUrl: string | null;
  avatarCustomization?: AvatarCustomization | null;
  isAiOpponent?: boolean;
  pingMs?: number | null;
  rp?: number;
  country?: string;
  countryCode?: string;
  city?: string;
  flag?: string;
  /** Opponent's favorite club (display name). Used by the showdown screen to render the club logo + primary-color chip. */
  favoriteClub?: string | null;
  /** Last few completed-match results (most recent first), e.g. ['W','L','W']. Used by the showdown form-strip. */
  recentForm?: Array<'W' | 'L' | 'D'>;
  lat?: number | string;
  lon?: number | string;
  lng?: number | string;
  long?: number | string;
  latitude?: number | string;
  longitude?: number | string;
  x?: number | string;
  y?: number | string;
  location?: OpponentGeoPayload | string;
  geo?: OpponentGeoPayload | string;
}

export interface OpponentGeoPayload {
  country?: string;
  countryCode?: string;
  country_code?: string;
  countryName?: string;
  country_name?: string;
  city?: string;
  cityName?: string;
  region?: string;
  regionName?: string;
  flag?: string;
  lat?: number | string;
  lon?: number | string;
  lng?: number | string;
  long?: number | string;
  latitude?: number | string;
  longitude?: number | string;
  x?: number | string;
  y?: number | string;
}

/** Wire format — i18n objects sent from backend. Resolved to strings in socket-handlers. */
export type MatchQuestionKind =
  | 'multipleChoice'
  | 'countdown'
  | 'putInOrder'
  | 'clues';

/** Image attached to an image-MCQ. Mirrors backend `QuestionImageDTO`.
 *  width/height let the client reserve space and avoid layout shift. */
export interface QuestionImageDTO {
  url: string;
  width: number;
  height: number;
  aspectRatio?: string;
}

export interface MultipleChoiceQuestionDTO {
  kind: 'multipleChoice';
  id: string;
  prompt: Record<string, string>;
  options: Array<Record<string, string>>;
  image?: QuestionImageDTO;
  categoryId?: string;
  categoryName?: Record<string, string>;
  difficulty?: string;
  explanation?: string | null;
}

export interface CountdownQuestionDTO {
  kind: 'countdown';
  id: string;
  prompt: Record<string, string>;
  answerSlotCount: number;
  categoryId?: string;
  categoryName?: Record<string, string>;
  difficulty?: string;
}

export interface PutInOrderQuestionItemDTO {
  id: string;
  label: Record<string, string>;
  details?: Record<string, string> | null;
  emoji?: string | null;
}

export interface PutInOrderQuestionDTO {
  kind: 'putInOrder';
  id: string;
  prompt: Record<string, string>;
  instruction: Record<string, string>;
  direction: 'asc' | 'desc';
  items: PutInOrderQuestionItemDTO[];
  categoryId?: string;
  categoryName?: Record<string, string>;
  difficulty?: string;
}

export interface ClueItemDTO {
  type: 'text' | 'emoji';
  content: Record<string, string>;
}

export interface CluesQuestionDTO {
  kind: 'clues';
  id: string;
  prompt: Record<string, string>;
  clues: ClueItemDTO[];
  categoryId?: string;
  categoryName?: Record<string, string>;
  difficulty?: string;
}

export type GameQuestionDTO =
  | MultipleChoiceQuestionDTO
  | CountdownQuestionDTO
  | PutInOrderQuestionDTO
  | CluesQuestionDTO;

/** Locale-resolved question stored in the Zustand store and consumed by components. */
export interface ResolvedMultipleChoiceQuestion {
  kind: 'multipleChoice';
  id: string;
  resolvedLocale?: string;
  prompt: string;
  options: string[];
  image?: QuestionImageDTO;
  categoryId?: string;
  categoryName?: string;
  difficulty?: string;
  explanation?: string | null;
}

export interface ResolvedCountdownQuestion {
  kind: 'countdown';
  id: string;
  resolvedLocale?: string;
  prompt: string;
  answerSlotCount: number;
  categoryId?: string;
  categoryName?: string;
  difficulty?: string;
}

export interface ResolvedPutInOrderQuestionItem {
  id: string;
  label: string;
  details?: string | null;
  emoji?: string | null;
}

export interface ResolvedPutInOrderQuestion {
  kind: 'putInOrder';
  id: string;
  resolvedLocale?: string;
  prompt: string;
  instruction: string;
  direction: 'asc' | 'desc';
  items: ResolvedPutInOrderQuestionItem[];
  categoryId?: string;
  categoryName?: string;
  difficulty?: string;
}

export interface ResolvedClueItem {
  type: 'text' | 'emoji';
  content: string;
}

export interface ResolvedCluesQuestion {
  kind: 'clues';
  id: string;
  resolvedLocale?: string;
  prompt: string;
  clues: ResolvedClueItem[];
  categoryId?: string;
  categoryName?: string;
  difficulty?: string;
}

export type ResolvedGameQuestion =
  | ResolvedMultipleChoiceQuestion
  | ResolvedCountdownQuestion
  | ResolvedPutInOrderQuestion
  | ResolvedCluesQuestion;

export interface MatchStartPayload {
  matchId: string;
  mode: MatchMode;
  variant: MatchVariant;
  mySeat?: number;
  opponent: OpponentInfo;
  /** Recipient's own last 3 match results (most recent first). Used by the showdown form-strip. */
  myRecentForm?: Array<'W' | 'L' | 'D'>;
  participants: MatchParticipant[];
  /** Resolved first-half category name (i18n). Lets the client skip the placeholder/flicker on the round-1 intro. */
  categoryName?: Record<string, string>;
}

export interface MatchCountdownPayload {
  matchId: string;
  seconds: number;
  startsAt: string;
  serverNow?: string;
  /** Client-computed offset from local Date.now() to server time. Not sent over the socket. */
  serverTimeOffsetMs?: number;
  reason?: 'kickoff' | 'resume';
}

export type MatchUiReadyPhase = 'kickoff' | 'resume';

export type MatchStagePresencePayload = {
  matchId: string;
  stageKey: string;
};

export type MatchVisibilitySignal = 'hidden' | 'visible' | 'blur' | 'focus' | 'pagehide';

export type MatchVisibilitySignalPayload = {
  matchId: string;
  signal: MatchVisibilitySignal;
};

export interface MatchWaitingForReadyPayload {
  matchId: string;
  phase: MatchUiReadyPhase;
  readyCount: number;
  totalCount: number;
  readyUserIds?: string[];
  waitingUserIds?: string[];
  forceStartsAt: string;
  serverNow?: string;
  /** Client-computed offset from local Date.now() to server time. Not sent over the socket. */
  serverTimeOffsetMs?: number;
}

export interface MatchQuestionPayload {
  matchId: string;
  qIndex: number;
  total: number;
  question: GameQuestionDTO;
  playableAt?: string;
  deadlineAt: string;
  serverNow?: string;
  /** MCQ correct index sent ahead so the client can show instant tap feedback. Server validates independently. */
  correctIndex?: number;
  /** Party Quiz sends this in its place: what a tap is held against for an instant right or wrong. */
  tapCheck?: AnswerCheck;
  phaseKind?: MatchPhaseKind;
  phaseRound?: number | null;
  shooterSeat?: 1 | 2 | null;
  attackerSeat?: 1 | 2 | null;
}

export interface MatchPlayAgainPayload {
  matchId: string;
}

/** Locale-resolved version of MatchQuestionPayload for use in the store & components. */
export type ResolvedMatchQuestionPayload = Omit<MatchQuestionPayload, 'question'> & {
  question: ResolvedGameQuestion;
  /** Client-computed offset from local Date.now() to server time. Not sent over the socket. */
  serverTimeOffsetMs?: number;
};

export interface MatchOpponentAnsweredPayload {
  matchId: string;
  qIndex: number;
  questionKind: MatchQuestionKind;
  opponentTotalPoints: number;
  pointsEarned: number;
  isCorrect: boolean;
  selectedIndex: number | null;
}

export interface MatchAnswerAckPayload {
  matchId: string;
  qIndex: number;
  questionKind: MatchQuestionKind;
  selectedIndex: number | null;
  isCorrect: boolean;
  correctIndex?: number;
  myTotalPoints: number;
  oppAnswered: boolean;
  /**
   * Opponent outcome, present only when `oppAnswered` is true AND the backend
   * already resolved it. Lets the client show the opponent's real points even
   * when this ack beats `match:opponent_answered` (both answered at the same
   * moment). Older backends omit these; the client then waits for the event.
   */
  opponentPointsEarned?: number;
  opponentTotalPoints?: number;
  opponentIsCorrect?: boolean;
  opponentSelectedIndex?: number | null;
  pointsEarned: number;
  phaseKind?: MatchPhaseKind;
  phaseRound?: number | null;
  shooterSeat?: 1 | 2 | null;
  foundCount?: number;
  clueIndex?: number | null;
  cluesDisplayAnswer?: Record<string, string>;
  submittedOrderIds?: string[];
}

export interface MatchCountdownGuessAckPayload {
  matchId: string;
  qIndex: number;
  accepted: boolean;
  duplicate: boolean;
  foundCount: number;
  acceptedDisplay?: Record<string, string>;
  acceptedDisplays?: Array<Record<string, string>>;
}

export interface MatchOpponentCountdownProgressPayload {
  matchId: string;
  qIndex: number;
  opponentUserId: string;
  foundCount: number;
}

export interface MatchCluesGuessAckPayload {
  matchId: string;
  qIndex: number;
  clueIndex: number;
  revealCount: number;
}

export interface MatchRoundResultPlayer {
  selectedIndex: number | null;
  isCorrect: boolean;
  timeMs: number;
  pointsEarned: number;
  /** Points used for possession movement after applying any current-round 2x boost. */
  possessionPointsEarned?: number;
  totalPoints: number;
  foundCount?: number;
  foundAnswerIds?: string[];
  submittedOrderIds: string[];
  clueIndex?: number | null;
}

export interface MatchRoundResultDeltas {
  possessionDelta: number;
  penaltyOutcome: 'goal' | 'saved' | null;
  goalScoredBySeat: 1 | 2 | null;
  /** Seat holding the 2× speed streak AFTER this round (carries into next). */
  speedStreakHolderSeat?: 1 | 2 | null;
  /** Seat that had the 2× boost APPLIED this round (for a "boost fired" flourish). */
  speedStreakBoostedSeat?: 1 | 2 | null;
}

export interface MultipleChoiceRoundReveal {
  kind: 'multipleChoice';
  correctIndex: number;
}

export interface CountdownRoundReveal {
  kind: 'countdown';
  answerGroups: Array<{
    id: string;
    display: Record<string, string>;
  }>;
}

export interface PutInOrderRoundReveal {
  kind: 'putInOrder';
  correctOrder: Array<{
    id: string;
    label: Record<string, string>;
    details?: Record<string, string> | null;
    emoji?: string | null;
    sortValue: number;
  }>;
}

export interface CluesRoundReveal {
  kind: 'clues';
  displayAnswer: Record<string, string>;
}

export type MatchRoundReveal =
  | MultipleChoiceRoundReveal
  | CountdownRoundReveal
  | PutInOrderRoundReveal
  | CluesRoundReveal;

export interface MatchRoundResultPayload {
  matchId: string;
  qIndex: number;
  questionKind: MatchQuestionKind;
  reveal: MatchRoundReveal;
  players: Record<string, MatchRoundResultPlayer>;
  rankingOrder?: string[];
  phaseKind?: MatchPhaseKind;
  phaseRound?: number | null;
  shooterSeat?: 1 | 2 | null;
  attackerSeat?: 1 | 2 | null;
  deltas?: MatchRoundResultDeltas;
}

export interface MatchFinalResultPlayer {
  totalPoints: number;
  correctAnswers: number;
  avgTimeMs: number | null;
  goals?: number;
  penaltyGoals?: number;
}

export interface MatchStandingPayload {
  userId: string;
  rank: number;
  totalPoints: number;
  correctAnswers: number;
  avgTimeMs: number | null;
}

/**
 * Sent to the client when an achievement unlocks during a match.
 * `title` and `description` are I18nField objects (`{ en, ka, ... }`)
 * — resolve via the current locale before rendering.
 */
export interface AchievementUnlockPayload {
  id: string;
  title: Record<string, string>;
  description: Record<string, string>;
  icon: string;
  unlocked: boolean;
  progress: number;
  target: number;
  unlockedAt: string | null;
}

export interface RankedUserOutcomePayload {
  userId: string;
  oldRp: number;
  newRp: number;
  deltaRp: number;
  /** Coin participation reward granted with the ranked settlement (win/loss). */
  coinsAwarded?: number;
  /** Weekend League qualification points earned by this match (win/loss). */
  qpAwarded?: number;
  /** Running QP balance after this match (resets when an entry is claimed). */
  qpWeekTotal?: number;
  oldTier: string;
  newTier: string;
  placementStatus: 'unplaced' | 'in_progress' | 'placed';
  placementPlayed: number;
  placementRequired: number;
  isPlacement: boolean;
}

export interface RankedMatchOutcomePayload {
  isPlacement: boolean;
  byUserId: Record<string, RankedUserOutcomePayload>;
}

export interface MatchFinalResultsPayload {
  matchId: string;
  variant?: 'friendly_possession' | 'friendly_party_quiz' | 'ranked_sim';
  winnerId: string | null;
  players: Record<string, MatchFinalResultPlayer>;
  participants?: MatchParticipant[];
  standings?: MatchStandingPayload[];
  totalQuestions?: number;
  questionResults?: Record<string, Array<'correct' | 'wrong' | null>>;
  unlockedAchievements?: Record<string, AchievementUnlockPayload[]>;
  durationMs: number;
  resultVersion: number;
  winnerDecisionMethod?: 'goals' | 'penalty_goals' | 'total_points' | 'total_points_fallback' | 'forfeit' | 'draw' | null;
  /** True when a ranked penalty shootout ended level (`winnerId` is null, decision `'draw'`). */
  isDraw?: boolean;
  cancelledNoContest?: boolean;
  totalPointsFallbackUsed?: boolean;
  rankedOutcome?: RankedMatchOutcomePayload | null;
}

export interface MatchForfeitPendingPayload {
  matchId: string;
  reason: 'self_forfeit' | 'reconnect_limit' | 'opponent_forfeit' | 'opponent_reconnect_limit';
  message: string;
}

export interface MatchStatePayload {
  matchId: string;
  phase: MatchPhase;
  half: 1 | 2;
  possessionDiff: number;
  /** Live 2× speed-streak holder (drives the sticky HUD badge). null = none. */
  speedStreakHolderSeat?: 1 | 2 | null;
  normalQuestionsAnsweredInHalf: number;
  attackerSeat: 1 | 2 | null;
  kickOffSeat: 1 | 2;
  goals: {
    seat1: number;
    seat2: number;
  };
  penaltyGoals: {
    seat1: number;
    seat2: number;
  };
  penaltyAttempts?: {
    seat1: Array<'goal' | 'miss'>;
    seat2: Array<'goal' | 'miss'>;
  };
  phaseKind: MatchPhaseKind;
  phaseRound: number;
  shooterSeat: 1 | 2 | null;
  halftime: {
    deadlineAt: string | null;
    uiReadyAt?: string | null;
    categoryOptions: DraftCategory[];
    firstBanSeat: 1 | 2 | null;
    bans: {
      seat1: string | null;
      seat2: string | null;
    };
    /**
     * Whether this ban interlude is the second-half pick or the pre-penalty
     * pick. 'second_half_preset' means the lobby host already chose the
     * second-half category: there is no ban, `categoryOptions` holds that single
     * category, and the client shows a short reveal instead of ban cards.
     */
    purpose?: 'second_half' | 'second_half_preset' | 'penalty';
  };
  penaltySuddenDeath?: boolean;
  stateVersion?: number;
  /**
   * Raw image URLs the server wants preloaded for upcoming questions in the
   * current half (e.g. the reserved image-MCQ picture, sent from the half's
   * first question). Optimize client-side before warming — preload the SAME
   * transformed URL the question card will render.
   */
  preloadImageUrls?: string[];
}

export interface MatchPartyPlayerState {
  userId: string;
  totalPoints: number;
  correctAnswers: number;
  answered: boolean;
  rank: number;
  avgTimeMs: number | null;
  status?: 'active' | 'dropped';
}

export interface MatchPartyStatePayload {
  matchId: string;
  totalQuestions: number;
  currentQuestionIndex: number;
  leaderUserId: string | null;
  rankingOrder: string[];
  players: MatchPartyPlayerState[];
  stateVersion: number;
}

export interface MatchOpponentDisconnectedPayload {
  matchId: string;
  opponentId: string;
  graceMs: number;
  remainingReconnects: number;
}

export interface MatchResumePayload {
  matchId: string;
  nextQIndex: number;
}

export interface MatchRejoinAvailablePayload {
  matchId: string;
  mode: MatchMode;
  variant: MatchVariant;
  opponent: OpponentInfo;
  participants: MatchParticipant[];
  graceMs: number;
  remainingReconnects: number;
}

export interface MatchPartyDropoutPayload {
  matchId: string;
  reason: 'disconnect_timeout' | 'self_forfeit';
  message: string;
}

export interface RankedSearchStartedPayload {
  durationMs: number;
}

export interface RankedMatchFoundPayload {
  lobbyId: string;
  opponent: OpponentInfo;
  /** Recipient's own last 3 match results (most recent first). */
  myRecentForm?: Array<'W' | 'L' | 'D'>;
}

export interface RankedQueueJoinPayload {
  searchMode?: 'human_first';
  source?: 'mode_select' | 'play_again' | 'retry' | 'recovery' | 'unknown';
  reason?: 'initial' | 'retry' | 'recovery_retry';
  clientRequestId?: string;
  geoHint?: {
    ip?: string;
    city?: string;
    region?: string;
    country?: string;
    latitude?: number;
    longitude?: number;
    countryCode?: string;
    timezone?: string;
    locale?: string;
    source?: 'ip_lookup' | 'browser_geolocation' | 'client_locale' | 'unknown';
  };
}

export interface WarmupTapPayload {
  tapX: number;
  tapY: number;
  tapSeq: number;
}

export interface WarmupDroppedPayload {
  clientTs: number;
  y: number;
}

export interface WarmupStatePayload {
  active: boolean;
  bounceCount: number;
  nextTurnUserId: string;
  lastTapperId: string | null;
  startedAt: number;
}

export interface WarmupTappedPayload {
  tapperId: string;
  tapX: number;
  tapY: number;
  bounceCount: number;
  nextTurnUserId: string;
}

export interface WarmupOverPayload {
  finalScore: number;
  playerBests: Record<string, number>;
  pairBest: number;
  isNewPlayerBest: Record<string, boolean>;
  isNewPairBest: boolean;
}

export interface WarmupRestartedPayload {
  firstTurnUserId: string;
}

export interface WarmupScoresPayload {
  playerBest: number;
  pairBest: number;
}

export type AuctionPositionGroup = 'GK' | 'DEF' | 'MID' | 'FWD';
export type AuctionFormationName = '2-2-2';
export type AuctionMatchPhase =
  | 'created'
  | 'clue_reveal'
  | 'bidding'
  | 'reveal'
  | 'solo_pick'
  | 'finished';

export interface PublicAuctionFormationRow {
  pos: AuctionPositionGroup;
  count: number;
}

export interface PublicAuctionFormation {
  name: AuctionFormationName;
  required: Record<AuctionPositionGroup, number>;
  rows: PublicAuctionFormationRow[];
}

export interface PublicAuctionFootballer {
  id?: string;
  clueCardId?: string;
  name?: string;
  positionGroup: AuctionPositionGroup;
  trueValue?: number;
  startingPrice: number;
  clues?: readonly string[];
  /** Same steps as `clues` per content locale; the client shows its own language. */
  cluesByLocale?: Partial<Record<'en' | 'ka' | 'es' | 'tr' | 'ru' | 'pt' | 'de' | 'fr' | 'el' | 'it' | 'id' | 'ar', readonly string[]>>;
  imageUrl?: string | null;
  currentClub?: string | null;
  nationality?: string | null;
  league?: string | null;
  /**
   * Career seasons for scouting-snapshot lots, chronological. Pre-reveal the
   * final (scoring) season arrives with valueEur 0 — the server withholds the
   * answer to the price gamble until the reveal.
   */
  snapshots?: AuctionSeasonSnapshotPayload[];
  /** Where startingPrice came from. Sent only once the player is revealed. */
  startingPriceOrigin?: {
    source: 'scout_season' | 'market_history' | 'estimate';
    season: string | null;
    valuationDate?: string | null;
  };
}

export interface AuctionSeasonSnapshotPayload {
  season: string;
  league: string;
  age: number | null;
  apps: number;
  goals: number;
  assists?: number;
  cleanSheets?: number;
  conceded?: number;
  valueEur: number;
}

export interface PublicAuctionTeam {
  formation: PublicAuctionFormation;
  slots: Record<AuctionPositionGroup, PublicAuctionFootballer[]>;
}

export interface PublicAuctionPlayer {
  ballId?: string;
  canAddFriend?: true;
  seatId: string;
  userId?: string | null;
  displayName: string;
  /** Real user's layered avatar (opponents). Null for bots → client randomizes. */
  avatarCustomization?: AvatarCustomization | null;
  /** Ranked identity for the showdown/lineup cards (tier frame + RP). */
  tier?: string | null;
  rp?: number | null;
  /** Server-only since the bot-concealment pass — never sent to clients. Kept
   *  optional so older cached payloads still parse. */
  isBot?: boolean;
  budget: number;
  /** Budget the seat started with. Absent on legacy payloads → assume the
   *  current constant; spend/profit math must use this, not the constant. */
  startingBudget?: number | null;
  team: PublicAuctionTeam;
  isEliminated: boolean;
  /** Quit / disconnect-forfeited (ranks below everyone; no coins). */
  forfeited?: boolean;
}

export interface PublicAuctionBidState {
  seatId: string;
  amount: number;
  placedAt: string;
}

export interface PublicAuctionRoundState {
  roundId: string;
  roundIndex: number;
  positionGroup: AuctionPositionGroup;
  footballer: PublicAuctionFootballer;
  clueRevealIndex: number;
  bids: PublicAuctionBidState[];
  highestBidderSeatId: string | null;
  highestBid: number;
  startingPrice: number;
  winnerSeatId: string | null;
  winningBid: number;
  revealed: boolean;
  turnOrder: string[];
  currentTurnSeatId: string | null;
  foldedSeatIds: string[];
  turnEndsAt: string | null;
  /** Deadline of the post-clue study window; null outside it. */
  biddingStartsAt: string | null;
  startedAt: string;
  updatedAt: string;
  revealedClues: readonly string[];
}

export interface PublicAuctionSoloPickOptionState {
  type: 'revealed' | 'mystery';
  footballer: PublicAuctionFootballer;
  clues?: readonly string[];
}

export interface PublicAuctionSoloPickState {
  playerSeatId: string;
  positionGroup: AuctionPositionGroup;
  optionA: PublicAuctionSoloPickOptionState;
  optionB: PublicAuctionSoloPickOptionState;
  selectedOption: 'A' | 'B' | null;
  startedAt: string;
}

export interface PublicAuctionPlayerRanking {
  seatId: string;
  userId?: string | null;
  displayName: string;
  rank: number;
  isComplete: boolean;
  totalTrueValue: number;
  budgetRemaining: number;
  /** Absent on rankings computed by legacy server states. */
  player?: PublicAuctionPlayer;
}

export interface PublicAuctionMatchState {
  matchId: string;
  version: number;
  locale?: 'en' | 'ka' | 'es' | 'tr' | 'ru' | 'pt' | 'de' | 'fr' | 'el' | 'it' | 'id' | 'ar';
  phase: AuctionMatchPhase;
  formation: AuctionFormationName;
  seats: PublicAuctionPlayer[];
  currentRound: PublicAuctionRoundState | null;
  completedRounds: PublicAuctionRoundState[];
  soloPick: PublicAuctionSoloPickState | null;
  usedClueCardIds: string[];
  rankings: PublicAuctionPlayerRanking[] | null;
  createdAt: string;
  updatedAt: string;
}

export interface AuctionStartAiMatchPayload {
  formation?: AuctionFormationName;
  locale?: 'en' | 'ka' | 'es' | 'tr' | 'ru' | 'pt' | 'de' | 'fr' | 'el' | 'it' | 'id' | 'ar';
  /** Sent again by the page on a reconnect, not pressed: it never takes the player out of a room joined meanwhile. */
  resume?: boolean;
  /** With `resume`: the search it shows, which another tab may have cancelled meanwhile. */
  searchId?: string;
}

export interface AuctionSearchStartPayload {
  formation?: AuctionFormationName;
  locale?: 'en' | 'ka' | 'es' | 'tr' | 'ru' | 'pt' | 'de' | 'fr' | 'el' | 'it' | 'id' | 'ar';
  /** Sent again by the page on a reconnect, not pressed: it never takes the player out of a room joined meanwhile. */
  resume?: boolean;
  /** With `resume`: the search it shows, which another tab may have cancelled meanwhile. */
  searchId?: string;
}

export type FootballGridDifficulty = 'easy' | 'normal' | 'hard';
export type FootballGridStatus =
  | 'handoff'
  | 'loading'
  | 'countdown'
  | 'active'
  | 'paused'
  | 'completed'
  | 'forfeited'
  | 'cancelled';
export type FootballGridPhase =
  | 'handoff'
  | 'loading'
  | 'countdown'
  | 'turn'
  | 'paused'
  | 'service_interruption'
  | 'terminal';
export type FootballGridCompletionReason =
  | 'line'
  | 'board_full'
  | 'board_dead'
  | 'draw_agreed'
  | 'turn_limit'
  | 'forfeit'
  | 'no_action_timeouts'
  | 'disconnect_timeout'
  | 'loading_no_show'
  | 'simultaneous_disconnect'
  | 'administrative_cancel';

export interface FootballGridCriterionView {
  id: string;
  key: string;
  family: 'club' | 'country' | 'league' | 'manager' | 'teammate' | 'trophy_award' | 'wildcard';
  labelEn: string;
  labelKa: string;
  labelEs?: string | null;
  labelTr?: string | null;
  labelRu?: string | null;
  labelPt?: string | null;
  labelDe?: string | null;
  labelFr?: string | null;
  labelIt?: string | null;
  labelId?: string | null;
  labelAr?: string | null;
  labelEl?: string | null;
  assetKey: string | null;
  difficulty: FootballGridDifficulty;
}

export interface FootballGridBoardView {
  boardId: string;
  boardVersion: number;
  checksum: string;
  rows: [FootballGridCriterionView, FootballGridCriterionView, FootballGridCriterionView];
  columns: [FootballGridCriterionView, FootballGridCriterionView, FootballGridCriterionView];
}

export interface FootballGridPlayerState {
  userId: string;
  seat: 1 | 2;
  isBot: boolean;
  handoffAcknowledged: boolean;
  ready: boolean;
  noActionTimeouts: number;
  pauseBudgetRemainingMs: number;
  /** A declined draw offer locks the offerer out until this turn number. */
  drawOfferLockedUntilTurn?: number;
  /** "Prove it": this player still has their one challenge of the series. Absent when the idea is switched off. */
  challengeAvailable?: boolean;
}

export type FootballGridChallengeQuestionKind = 'nationality' | 'position' | 'birth_decade';

export interface FootballGridChallengeQuestion {
  kind: FootballGridChallengeQuestionKind;
  /** Nationality: country names. Position: GK | DEF | MID | FWD. Birth decade: the decade's first year. */
  options: string[];
}

/**
 * "Prove it": one player doubts the other really knew the footballer they just named.
 * 'window' — the answer would win the board and `byUserId` may still challenge it; 'quiz' — `targetUserId` is
 * answering quick questions about the footballer; 'resolved' — the last challenge's outcome, kept for display.
 * The clock for 'window' and 'quiz' is the state's turnDeadlineAt.
 */
export interface FootballGridChallenge {
  status: 'window' | 'quiz' | 'resolved';
  byUserId: string;
  targetUserId: string;
  cellIndex: number;
  playerName: string;
  /** The challenged answer completes a line: the board is decided once the challenge is. */
  pendingWin: boolean;
  questions?: FootballGridChallengeQuestion[];
  outcome?: 'passed' | 'failed' | 'timeout';
  picks?: Array<number | null> | null;
  correct?: number[];
}

export interface FootballGridDrawOffer {
  byUserId: string;
  turnNumber: number;
  offeredAt: string;
}

/** Best-of-N progress, attached to state and completion payloads. */
export interface FootballGridSeriesInfo {
  seriesId: string;
  format: 'single' | 'bo3' | 'bo5' | 'bo7';
  gameIndex: number;
  targetWins: number;
  wins: Record<string, number>;
  draws: number;
  winnerUserId: string | null;
  finished: boolean;
}

export interface FootballGridClaimState {
  /** False when the clues and player record leave fewer than two quiz questions. */
  challengeable?: boolean;
  cellIndex: number;
  footballPlayerId: string;
  displayName?: string;
  nameKa?: string;
  nameRu?: string;
  nameEl?: string;
  nameAr?: string;
  imageUrl?: string | null;
  claimantUserId: string;
  turnNumber: number;
}

export interface FootballGridState {
  matchId: string;
  /** Orders this player's matches; absent on an older backend. */
  createdAt?: string;
  status: FootballGridStatus;
  phase: FootballGridPhase;
  board: FootballGridBoardView;
  players: [FootballGridPlayerState, FootballGridPlayerState];
  openerUserId: string;
  currentPlayerUserId: string | null;
  winnerUserId: string | null;
  turnNumber: number;
  stateVersion: number;
  wrongAnswerVisibility?: boolean;
  claims: FootballGridClaimState[];
  phaseDeadlineAt: string | null;
  turnDeadlineAt: string | null;
  turnRemainingMs: number | null;
  pausedAt: string | null;
  pausedFromPhase?: 'countdown' | 'turn' | null;
  reconnectDeadlineAt: string | null;
  completionReason: FootballGridCompletionReason | null;
  drawOffer?: FootballGridDrawOffer | null;
  challenge?: FootballGridChallenge | null;
  /** The rules this series plays by; absent on an older backend, which plays the standard game. */
  settings?: FootballGridSettings;
}

export interface FootballGridSettings {
  turnMs: number;
  /** 'choice': the player to move may ask for four footballers to pick from. */
  answerMode: 'type' | 'choice';
  boardDifficulty: FootballGridDifficulty | null;
}

export interface FootballGridOption {
  playerId: string;
  name: string;
  nameKa: string | null;
  nameRu?: string | null;
  nameEl?: string | null;
  nameAr?: string | null;
  imageUrl: string | null;
}

/** Four footballers to pick from for one cell this turn; null when the cell cannot offer four. */
export interface FootballGridOptionsPayload {
  matchId: string;
  cellIndex: number;
  turnNumber: number;
  stateVersion: number;
  options: FootballGridOption[] | null;
}

/** Accepted answers of one cell of a finished board, best known first (`total` can exceed the list); null: not available. */
export interface FootballGridAnswersPayload {
  matchId: string;
  cellIndex: number;
  total: number;
  players: FootballGridOption[] | null;
}

/** The finished boards of a series, in order; null: not available. */
export interface FootballGridReviewPayload {
  matchId: string;
  boards: FootballGridState[] | null;
}

export interface FootballGridSearchStartPayload {
  locale?: 'en' | 'ka' | 'es' | 'tr' | 'ru' | 'pt' | 'de' | 'fr' | 'el' | 'it' | 'id' | 'ar';
  /** League pack to queue for; server defaults to 'european'. */
  theme?: string;
  /** Sent again by the page on a reconnect, not pressed: it never takes the player out of a room joined meanwhile. */
  resume?: boolean;
  /** With `resume`: the search it shows, which another tab may have cancelled meanwhile. */
  searchId?: string;
}

export interface FootballGridVersionedCommandPayload {
  matchId: string;
  commandId: string;
  expectedStateVersion: number;
}

export interface FootballGridSubmitAnswerPayload extends FootballGridVersionedCommandPayload {
  cellIndex: number;
  text: string;
  locale: 'en' | 'ka' | 'es' | 'tr' | 'ru' | 'pt' | 'de' | 'fr' | 'el' | 'it' | 'id' | 'ar';
  /** Pick-from-four: the footballer picked. */
  optionPlayerId?: string;
  /** The footballer whose suggestion line was tapped: which of two of one name is meant. An older server ignores it. */
  suggestedPlayerId?: string;
}

/** The ranked 1v1 queue of a room game: where this player's search stands. Never says what kind of player the opponent is. */
export interface RoomSearchStatePayload {
  state: 'idle' | 'searching' | 'found';
  searchId: string | null;
  game?: string;
  createdAt?: string;
  serverNow: string;
  matchId?: string;
  /** The other seat, for the found moment (Season 3: with its flair, absent when switched off or not read in time). */
  opponent?: { userId: string; username: string; avatarUrl: string | null; avatarCustomization: AvatarCustomization | null; country: string | null; isGuest: boolean; flair?: Flair | null };
  /** An online table (several seats): every other seat, in seat order (`opponent` is the first of them). */
  opponents?: Array<NonNullable<RoomSearchStatePayload['opponent']>>;
  /** Season 3, with `opponent`: the searcher's own flair, from the same read. */
  selfFlair?: Flair | null;
  /** An online table while searching: how many people (this player included) would sit at its table now. A count only. */
  seated?: number;
  reason?: 'expired' | 'cancelled' | 'unavailable' | 'no_opponent' | 'offline' | 'claimed' | 'other_queue';
}

export type RatedSource = 'room' | 'grid' | 'zone' | 'auction';

/** What a rated match is worth to the player asking, fixed when the table formed. Nothing here tells what the others stand to win or lose. */
export interface RankStakesPayload {
  source: RatedSource;
  matchId: string;
  game: string;
  state: 'rated' | 'unrated';
  /** In placement: no Elo and no stakes yet. */
  placement?: { played: number; needed: number };
  elo?: number;
  tier?: string;
  /** One value per finishing place, first to last. */
  stakes?: number[];
  draw?: number;
  /** Meeting the same player again and again: worth half. */
  half?: boolean;
  rivals: Array<{ userId: string; elo?: number; tier?: string }>;
}

export type KarmaBand = 'good' | 'yellow' | 'red';

/** Karma in one ranked match, for the player asking. The others are shown by colour only. */
export interface KarmaStatePayload {
  source: 'room' | 'grid' | 'auction';
  matchId: string;
  /** Null: karma isn't kept in this match. */
  me: { score: number; band: KarmaBand } | null;
  /** What pressing Leave now would do. Null once the table voted karma off. */
  leave: { score: number; band: KarmaBand } | null;
  rivals: Array<{ userId: string; band: KarmaBand }>;
  off: boolean;
  /** `id`: which of the match's votes this is. */
  vote: { id: number; state: 'open' | 'passed' | 'rejected'; yes: number; seats: number; mine: boolean | null; startedByMe: boolean; endsInMs: number } | null;
  canStartVote: boolean;
}

/** A rated match's result for the player asking: still being worked out, no contest, or the player's own change. */
export interface RankResultPayload {
  source: RatedSource;
  matchId: string;
  game: string;
  state: 'pending' | 'no_contest' | 'settled' | 'unrated';
  cause?: string;
  result?: 'win' | 'loss' | 'draw';
  forfeit?: boolean;
  /** `waiting`: other placement matches still being played (one left early that plays on). */
  placement?: { played: number; needed: number; waiting?: number };
  placed?: boolean;
  rp?: number;
  deltaRp?: number;
  tier?: string;
  previousTier?: string;
  coins?: number;
  /** Why the result paid no coins ('daily_limit': the day's ranked coins are used up; the rank still counts). */
  coinsNote?: 'daily_limit' | 'participation' | 'forfeit' | 'held' | 'voided' | 'refused';
  /** With coinsNote 'held': coins decided and waiting for a check. */
  pendingCoins?: number;
  provisional?: boolean;
  /** A guest: the coins signing up would pay (held from its ranked matches, capped). */
  guestCoins?: number;
  /** What the match did to the player's karma (absent: nothing, or karma is off). */
  karma?: { delta: number; score: number };
  bands?: Array<{ tier: string; minRp: number }>;
  /** Everybody's change at a table of more than two (Auction), best place first; `rp` once their placement games are played. */
  table?: Array<{ userId: string; place: number; deltaRp: number; rp?: number; tier?: string }>;
}

/** Zone match (Ranked 2.0 beta) queue: searching -> matched (the match itself arrives as room:found). */
/**
 * A rematch after `matchId`, from this player's seat: `open` (nobody has asked), `asked` (the rival has), `waiting` (this
 * player has), `closed` (not any more, whatever the reason), `matched` (both did: `nextMatchId`).
 */
export interface ZoneMatchRematchPayload {
  matchId: string;
  state: 'open' | 'asked' | 'waiting' | 'closed' | 'matched';
  nextMatchId?: string;
}

export interface ZoneMatchSearchStatePayload {
  state: 'idle' | 'searching' | 'matched';
  searchId: string | null;
  queuedAt?: string;
  fallbackAt?: string;
  /** The start attempt this answers (a newer screen's own id): a screen acts only on its own attempt or search. */
  attemptId?: string;
  matchId?: string;
  lobbyId?: string;
  /** 'searching' only: the searcher's last Quiz Match results (W/D/L, newest first; up to 3). */
  form?: Array<'W' | 'D' | 'L'>;
  /** 'searching' only: the searcher's favourite club (catalogue id), null when none. */
  clubId?: string | null;
}

export interface FootballGridSearchStatePayload {
  state: 'idle' | 'searching' | 'pairing' | 'matched';
  searchId: string | null;
  queuedAt?: string;
  fallbackAt?: string;
  /** With 'idle': why the search ended by itself. 'expired' = nobody was found in time. Absent from an older server. */
  reason?: 'expired';
}

export interface FootballGridMatchFoundPayload {
  matchId: string;
  state: FootballGridState;
  series?: FootballGridSeriesInfo | null;
  opponent: OpponentInfo;
  capabilities: {
    canAddFriend: boolean;
    /** The server left guests out of canAddFriend (absent: an older server, which offers a guest too). */
    guestsChecked?: boolean;
    canChallenge: boolean;
  };
  /** What the player himself plays when he takes a square, his rival misses or he wins the board (absent: none). */
  moments?: Record<string, string[]>;
  serverNow: string;
}

export interface FootballGridStatePayload {
  matchId: string;
  state: FootballGridState;
  serverNow: string;
  series?: FootballGridSeriesInfo | null;
}

export interface FootballGridCommandResultPayload {
  matchId: string;
  commandId: string;
  outcome: 'correct' | 'wrong' | 'ambiguous' | 'already_used' | 'pass' | 'draw_offered' | 'draw_accepted' | 'draw_declined'
    | 'challenge_called' | 'challenge_answered' | 'challenge_picked' | 'challenge_waived';
  stateVersion: number;
  resolvedPlayerId: string | null;
  attemptId: string | null;
  duplicate: boolean;
  /**
   * With 'wrong': 'unknown_name' = the game knows no footballer by that name, 'no_fit' = one it knows who does not
   * match both clues. Absent from an older server, or when it cannot be told.
   */
  reason?: 'unknown_name' | 'no_fit';
}

/** The footballer a refused answer named, as the game writes his name. */
export interface FootballGridAttemptedName {
  name: string;
  nameKa?: string;
  nameRu?: string;
  nameEl?: string;
  nameAr?: string;
}

export interface FootballGridTurnResolvedPayload extends FootballGridStatePayload {
  actorUserId: string;
  outcome: 'correct' | 'wrong' | 'already_used' | 'pass' | 'timeout';
  cellIndex: number | null;
  resolvedPlayerId: string | null;
  /** With 'wrong': whom the answer named, when the game knows that footballer. Absent from an older server. */
  attempted?: FootballGridAttemptedName;
}

export interface FootballGridCompletedPayload extends FootballGridStatePayload {
  terminalStateVersion: number;
  ackToken: string;
  samples: Array<{
    cellIndex: number;
    players: Array<{
      playerId: string;
      name: string;
      nameKa?: string | null;
      nameRu?: string | null;
      nameEl?: string | null;
      nameAr?: string | null;
      imageUrl: string | null;
      imageAssetKey: string | null;
    }>;
  }>;
  /**
   * `tp` = Tic Tac Toe Points (mode leaderboard currency); optional so older backends stay compatible. The reasons
   * say why a value is what it is ('eligible', or why nothing was paid).
   */
  rewards?: { xp: number; coins: number; tp?: number; eligibilityReason?: string; coinEligibilityReason?: string; tpEligibilityReason?: string };
  rematch?: {
    seriesId: string;
    seriesVersion: number;
    eligible: boolean;
    expiresAt: string | null;
    acceptedUserIds: string[];
  } | null;
}

export interface FootballGridRematchStatePayload {
  seriesId: string;
  seriesVersion: number;
  status: 'pending' | 'started' | 'declined' | 'expired';
  acceptedUserIds: string[];
  expiresAt: string | null;
}

export interface AuctionBidPayload {
  matchId: string;
  amount: number;
}

export interface AuctionFoldPayload {
  matchId: string;
}

export interface AuctionSoloPickSelectPayload {
  matchId: string;
  option: 'A' | 'B';
}

export type AuctionUiReadyPhase = 'round' | 'bidding' | 'reveal';

export interface AuctionUiReadyPayload {
  matchId: string;
  phase: AuctionUiReadyPhase;
  roundId: string;
  stateVersion: number;
}

export interface AuctionSearchStartedPayload {
  searchId: string;
  locale: 'en' | 'ka' | 'es' | 'tr' | 'ru' | 'pt' | 'de' | 'fr' | 'el' | 'it' | 'id' | 'ar';
  queuedUserCount: number;
  seatsNeeded: number;
  fallbackAt: string;
  /** Present on roster-aware servers. Optional for a safe rolling deploy. */
  queuedPlayers?: AuctionQueuedPlayerSummary[];
  botCount?: number;
}

export interface AuctionSearchStatusPayload {
  searchId: string;
  locale: 'en' | 'ka' | 'es' | 'tr' | 'ru' | 'pt' | 'de' | 'fr' | 'el' | 'it' | 'id' | 'ar';
  queuedUserCount: number;
  seatsNeeded: number;
  fallbackAt: string;
  /** Present on roster-aware servers. Optional for a safe rolling deploy. */
  queuedPlayers?: AuctionQueuedPlayerSummary[];
  botCount?: number;
}

export interface AuctionQueuedPlayerSummary {
  userId: string;
  displayName: string;
  /** Saved layered avatar so every waiting-room client renders the same outfit. */
  avatarCustomization?: AvatarCustomization | null;
  /** The match-day ball they equipped (the free one when missing). */
  ballId?: string | null;
  /** What the card over his head says; missing from an older server. */
  country?: string | null;
  favoriteClub?: string | null;
  tier?: string | null;
  rp?: number | null;
}

export interface AuctionSearchCancelledPayload {
  searchId: string | null;
  reason: 'cancelled' | 'disconnect';
}

export interface AuctionMatchFoundPayload {
  matchId: string;
  humanUserIds: string[];
  botCount: number;
  /** Assigned bot personas. Optional while older backend deployments are
   * still in rotation; the UI falls back to the generic translated label. */
  /** joinDelayMs: ms after receipt when each bot pops into the lineup —
   *  bots arrive staggered like a real queue (absent = show immediately). */
  botPlayers?: Array<{ seatId: string; displayName: string; joinDelayMs?: number }>;
  locale: 'en' | 'ka' | 'es' | 'tr' | 'ru' | 'pt' | 'de' | 'fr' | 'el' | 'it' | 'id' | 'ar';
  formation: AuctionFormationName;
  /** Server clock used to compensate for local clock skew. Optional during a
   * rolling deploy; older backends only sent countdownEndsAt. */
  serverNow?: string;
  /** Absolute server time when the filled lineup hands over to showdown. */
  lineupEndsAt?: string;
  /** Absolute server time when showdown hands over to the countdown. */
  showdownEndsAt?: string;
  /** Absolute server time (ISO) the pre-match countdown ends — all clients
   *  count down to this same instant so they start in sync. */
  countdownEndsAt?: string;
}

export interface AuctionMatchStartedPayload {
  matchId: string;
  locale: 'en' | 'ka' | 'es' | 'tr' | 'ru' | 'pt' | 'de' | 'fr' | 'el' | 'it' | 'id' | 'ar';
  state: PublicAuctionMatchState;
  serverNow?: string;
}

export interface AuctionStatePayload {
  matchId: string;
  state: PublicAuctionMatchState;
  stateVersion: number;
  serverNow?: string;
}

export interface AuctionRoundStartedPayload {
  matchId: string;
  round: PublicAuctionRoundState;
  stateVersion: number;
  serverNow?: string;
}

export interface AuctionWaitingForReadyPayload {
  matchId: string;
  phase: AuctionUiReadyPhase;
  roundId: string;
  stateVersion: number;
  readyCount: number;
  totalCount: number;
  readyUserIds?: string[];
  waitingUserIds?: string[];
  forceStartsAt: string;
  serverNow?: string;
}

export interface AuctionClueRevealedPayload {
  matchId: string;
  roundId: string;
  clueIndex: number;
  clue: string;
  round: PublicAuctionRoundState;
  stateVersion: number;
  serverNow?: string;
}

export interface AuctionBiddingStartedPayload {
  matchId: string;
  roundId: string;
  round: PublicAuctionRoundState;
  currentTurnSeatId: string | null;
  turnEndsAt: string | null;
  stateVersion: number;
  serverNow?: string;
}

export interface AuctionTurnStartedPayload {
  matchId: string;
  roundId: string;
  currentTurnSeatId: string;
  minBid: number;
  maxBid: number;
  turnEndsAt: string | null;
  round: PublicAuctionRoundState;
  stateVersion: number;
  serverNow?: string;
}

export interface AuctionBidAcceptedPayload {
  matchId: string;
  roundId: string;
  seatId: string;
  amount: number;
  round: PublicAuctionRoundState;
  stateVersion: number;
}

export interface AuctionFoldAcceptedPayload {
  matchId: string;
  roundId: string;
  seatId: string;
  round: PublicAuctionRoundState;
  stateVersion: number;
}

export interface AuctionTurnTimeoutPayload {
  matchId: string;
  roundId: string;
  seatId: string;
  /** A timeout is always a pass — the opener auto-buy no longer exists. */
  action: 'fold';
  round: PublicAuctionRoundState;
  stateVersion: number;
}

export interface AuctionOpponentDisconnectedPayload {
  matchId: string;
  seatId: string;
  userId: string;
  pauseUntil: string;
  graceMs: number;
  remainingReconnects: number;
  reason: 'disconnect' | 'reconnect_limit';
  serverNow?: string;
}

export interface AuctionPausedPayload {
  matchId: string;
  seatId: string;
  userId: string;
  pauseUntil: string;
  graceMs: number;
  remainingReconnects: number;
  reason: 'disconnect' | 'reconnect_limit';
  state: PublicAuctionMatchState;
  stateVersion: number;
  serverNow?: string;
}

export interface AuctionResumePayload {
  matchId: string;
  seatId: string;
  userId: string;
  reason: 'reconnected';
  state: PublicAuctionMatchState;
  stateVersion: number;
  serverNow?: string;
}

export interface AuctionRejoinAvailablePayload {
  matchId: string;
  seatId: string;
  graceMs: number;
  remainingReconnects: number;
  serverNow: string;
}

export interface AuctionResumeCountdownPayload {
  matchId: string;
  countdownEndsAt: string;
  serverNow: string;
}

export interface AuctionPlayerForfeitedPayload {
  matchId: string;
  seatId: string;
  userId: string;
  reason: 'disconnect_timeout' | 'reconnect_limit';
  state: PublicAuctionMatchState;
  stateVersion: number;
  serverNow?: string;
}

export interface AuctionRoundRevealedPayload {
  matchId: string;
  roundId: string;
  winnerSeatId: string | null;
  winningBid: number;
  round: PublicAuctionRoundState;
  stateVersion: number;
}

export interface AuctionSquadUpdatedPayload {
  matchId: string;
  seatId: string;
  player: PublicAuctionPlayer;
  stateVersion: number;
}

export interface AuctionMatchFinishedPayload {
  matchId: string;
  rankings: PublicAuctionPlayerRanking[];
  winnerSeatId: string | null;
  state: PublicAuctionMatchState;
  stateVersion: number;
  /**
   * Coin reward granted per real-human userId for this match (win = 500, any
   * other finish = 300). Empty for AI seats / forfeiters. Each client reads its
   * own entry to show the reward animation.
   */
  coinsByUserId?: Record<string, number>;
  /**
   * Auction Points granted per real-human userId for this match (1st = 50,
   * 2nd = 30, 3rd = 10; 0 for forfeiters). Absent entirely for friendly-lobby
   * matches, which award no AP. Each client reads its own entry.
   */
  apByUserId?: Record<string, number>;
}

export interface AuctionSoloPickStartedPayload {
  matchId: string;
  soloPick: PublicAuctionSoloPickState;
  stateVersion: number;
}

export interface AuctionSoloPickSelectedPayload {
  matchId: string;
  seatId: string;
  option: 'A' | 'B';
  player: PublicAuctionPlayer;
  stateVersion: number;
}

export interface AuctionErrorPayload {
  code: string;
  message: string;
  meta?: Record<string, unknown>;
}

export interface PresenceOnlineCountPayload {
  onlineUsers: number;
}

export type SessionStateKind =
  | "IDLE"
  | "IN_QUEUE"
  | "IN_WAITING_LOBBY"
  | "IN_ACTIVE_MATCH"
  | "CORRUPT_MULTI_STATE";

export interface SessionStatePayload {
  state: SessionStateKind;
  /** A `matches` row only; a live friend duel is `activeDuel`. */
  activeMatchId: string | null;
  waitingLobbyId: string | null;
  /** 'active': `waitingLobbyId` is a room whose game is running, not one to wait in. */
  primaryLobbyStatus?: 'waiting' | 'active' | null;
  /** The live duel of the player's active duel room (absent on older servers). */
  activeDuel?: { matchId: string; lobbyId: string; game: DuelGameId } | null;
  queueSearchId: string | null;
  openLobbyIds: string[];
  resolvedAt: string;
}

export interface SessionBlockedPayload {
  reason:
    | "ACTIVE_MATCH"
    | "TRANSITION_IN_PROGRESS"
    | "INVALID_INVITE"
    | "LOBBY_NOT_FOUND"
    | "LOBBY_GAME_STARTED"
    | "LOBBY_ENDED"
    | "QUEUE_UNAVAILABLE";
  message: string;
  operation?: string;
  /** Not refused over another game: this player's match is being set up right now. Ask again in a moment. */
  matchStarting?: boolean;
  stateSnapshot: SessionStatePayload;
}

export type LobbyCreateResult =
  | {
      ok: true;
      lobbyId: string | null;
      inviteCode: string | null;
      correlationId: string;
    }
  | {
      ok: false;
      code: "CAPABILITY_REQUIRED" | "GAME_NEEDS_RELOAD" | "RATE_LIMITED" | "ALREADY_IN_LOBBY" | "TRANSITION_IN_PROGRESS" | "INVALID_LOBBY_CREATE" | "LOBBY_CREATE_ERROR" | "DUEL_UNAVAILABLE";
      message: string;
      retryable: boolean;
      correlationId: string;
      stateSnapshot?: SessionStatePayload;
    };

export type LobbyJoinByCodeResult =
  | {
      ok: true;
      lobbyId: string;
      inviteCode: string;
      alreadyMember: boolean;
      correlationId: string;
    }
  | {
      ok: false;
      code:
        | "CAPABILITY_REQUIRED"
        | "GAME_NEEDS_RELOAD"
        | "LOBBY_GUEST_LIMIT"
        | "LOBBY_MODE_REQUIRES_ACCOUNT"
        | "RATE_LIMITED"
        | "ALREADY_IN_LOBBY"
        | "LOBBY_NOT_FOUND"
        | "LOBBY_GAME_STARTED"
        | "LOBBY_ENDED"
        | "LOBBY_FULL"
        | "LOBBY_KICKED"
        | "TRANSITION_IN_PROGRESS"
        | "INVALID_INVITE"
        | "LOBBY_JOIN_ERROR";
      message: string;
      retryable: boolean;
      correlationId: string;
      stateSnapshot?: SessionStatePayload;
      /** Why the room could not be used (newer servers): open but refused, mid-game, ended, or no such room. */
      room?: LobbyJoinRoomInfo;
    };

export interface LobbyJoinRoomInfo {
  roomState: "open" | "in_progress" | "ended" | "unknown";
  gameMode: string | null;
  duelGame: string | null;
  /** The room game of a room-game room (absent from servers that predate it). */
  roomGame?: string | null;
  hostNickname: string | null;
}

export type LobbyLeaveResult =
  | {
      ok: true;
      lobbyId: string | null;
      closed: boolean;
      correlationId: string;
    }
  | {
      ok: false;
      code: "LOBBY_BUSY" | "LOBBY_ACTIVE" | "TRANSITION_IN_PROGRESS" | "LOBBY_LEAVE_ERROR";
      message: string;
      retryable: boolean;
      correlationId: string;
      stateSnapshot?: SessionStatePayload;
    };

export interface ErrorPayload {
  code: string;
  message: string;
  meta?: Record<string, unknown>;
}

/**
 * Server read-only DB breaker status (INC-2026-07-29). Broadcast on state edges
 * and sent to each socket on connect. Mirrors the backend SystemStatusPayload.
 */
export interface SystemStatusPayload {
  degraded: boolean;
  reason: 'db_write_outage' | null;
  matchmaking: 'available' | 'paused';
  sinceMs: number | null;
  serverTimeMs: number;
}

export interface LobbyChallengeUser {
  id: string;
  username: string;
  avatarUrl: string | null;
  avatarCustomization?: AvatarCustomization | null;
}

export interface LobbyChallengeInvitePayload {
  invitationId: string;
  lobbyId: string;
  inviteCode: string;
  fromUser: LobbyChallengeUser;
  expiresAt: string;
  gameMode: LobbyGameMode;
}

export interface LobbyChallengeCreatedPayload {
  invitationId: string;
  lobbyId: string;
  inviteCode: string;
  toUserId: string;
  gameMode: LobbyGameMode;
}

export interface LobbyChallengeStatusPayload {
  invitationId: string;
  status: "accepted" | "declined" | "canceled" | "expired";
  toUserId: string;
  lobbyId?: string;
  inviteCode?: string;
}

export interface MatchCluesAnswerGuessPayload {
  kind: 'guess';
  matchId: string;
  qIndex: number;
  guess: string;
  timeMs: number;
}

export interface MatchCluesAnswerGiveUpPayload {
  kind: 'giveUp';
  matchId: string;
  qIndex: number;
  giveUp: true;
  timeMs: number;
}

export type MatchCluesAnswerPayload =
  | MatchCluesAnswerGuessPayload
  | MatchCluesAnswerGiveUpPayload;

export interface DuelSeatPayload {
  items?: StageItemsPayload;
  flair?: Flair | null;
  seat: 0 | 1;
  userId: string;
  username: string;
  avatarUrl: string | null;
  avatarCustomization: AvatarCustomization | null;
  isGuest: boolean;
  ready: boolean;
  /** False while the seat has no socket (after the server's disconnect debounce). */
  connected: boolean;
  absenceBudgetMs: number;
}

export type DuelStatus = 'ready' | 'countdown' | 'active' | 'paused' | 'completed' | 'cancelled';

export interface DuelResultPayload {
  scores: [number, number];
  winnerSeat: 0 | 1 | null;
  reason: 'score' | 'forfeit' | 'idle' | 'disconnect' | 'cancelled';
  leftSeat: 0 | 1 | null;
}

/** Full snapshot of a duel for one seat; `view` is game-specific (see features/duel). */
export interface DuelStatePayload {
  matchId: string;
  lobbyId: string | null;
  game: DuelGameId;
  stateVersion: number;
  status: DuelStatus;
  phaseToken: number;
  phaseDeadlineAt: string | null;
  serverNow: string;
  mySeat: 0 | 1;
  seats: DuelSeatPayload[];
  view: unknown;
  /** While paused: the phase that resumes when every seat is back; phaseDeadlineAt is then the reconnect deadline. */
  pausedFrom: 'countdown' | 'active' | null;
  result: DuelResultPayload | null;
}

export interface DuelFoundPayload {
  matchId: string;
  game: DuelGameId;
  lobbyId: string | null;
}

export type RoomStatus = 'ready' | 'active' | 'completed' | 'cancelled';

export interface RoomSeatPayload {
  /** The admitted seat (0..n-1), null until the ready gate closes (and for a player left out). */
  seat: number | null;
  /** Join order in the room. */
  slot: number;
  userId: string;
  username: string;
  avatarUrl: string | null;
  avatarCustomization: AvatarCustomization | null;
  isGuest: boolean;
  ready: boolean;
  connected: boolean;
  admitted: boolean;
  /** False once the player left (at the gate or mid-match) or was withdrawn. */
  active: boolean;
  /** Quiz Match only: the seat's last results (W/D/L, newest first; up to 3). */
  form?: Array<'W' | 'D' | 'L'>;
  /** Quiz Match only: the seat's favourite club (catalogue id, see getClub), null when none. */
  clubId?: string | null;
  /** Quiz Match only: the seat's country (two letters), null when none. */
  country?: string | null;
  /** Season 3: frame + stamp, earned title, pin 1 (absent: not read yet, or switched off). */
  flair?: Flair | null;
  /** Season 3: what the seat wears on a 3D set (absent: not read yet, switched off, or only free items). */
  items?: StageItemsPayload;
}

export interface RoomStandingPayload { seat: number; userId: string; points: number; roundWins: number; place: number; withdrawn: boolean; /** An online table: the coins this seat won. */ coins?: number }

/** Full snapshot of a room match for one player; `view` is game-specific (null until admitted and started). */
export interface RoomStatePayload {
  matchId: string;
  lobbyId: string | null;
  game: RoomGameId;
  stateVersion: number;
  status: RoomStatus;
  phaseToken: number;
  phaseDeadlineAt: string | null;
  serverNow: string;
  /** `left`: left on purpose (at the gate or mid-match), as opposed to withdrawn by absence or left out at the gate. */
  me: { userId: string; admitted: boolean; active: boolean; left?: boolean; seat: number | null; slot: number; ready: boolean };
  seats: RoomSeatPayload[];
  view: unknown;
  result: { reason: 'score' | 'cancelled'; standings: RoomStandingPayload[] } | null;
}

export interface RoomSittingOutPayload {
  matchId: string;
  lobbyId: string;
  reason: 'left' | 'out';
}

export interface RoomFoundPayload {
  matchId: string;
  game: RoomGameId;
  lobbyId: string | null;
  /** On a start: database time just before the match was created (a "no live seat" read older than this is stale). */
  startedAt?: number;
}

/** `key`: the round of the category pick, or the question. An answer comes as right or wrong and its time (absent from older servers), never which option; a guess only as made. */
export type RoomSignalSent = { kind: 'touch'; key: number; categoryId: string | null } | { kind: 'typing'; key: number };
export type RoomSignal = RoomSignalSent | { kind: 'answered'; key: number; right?: boolean; ms?: number } | { kind: 'guessed'; key: number };

/** Database time of the read behind a room:active / room:sitting_out answer (absent from older servers). */
export interface RoomPointerMeta {
  asOf: number;
}

export interface DuelCommandResultPayload {
  matchId: string;
  commandId: string;
  ok: boolean;
  code?: string;
}

export interface ClientToServerEvents {
  'presence:idle': (data: { idle: boolean }) => void;
  'friends:command': (command: import('./friend-chat.types').FriendsCommand, ack: (result: import('./friend-chat.types').FriendsResult) => void) => void;
  'wl:subscribe': (
    data: { tournament_id: string; role: 'player' | 'spectator'; last_seq?: number },
    ack?: (result: WlSubscribeAck) => void
  ) => void;
  'wl:unsubscribe': () => void;
  'wl:answer': (
    data: { tournament_id: string; attempt_id: string; answer: unknown },
    ack?: (result: WlAnswerAck) => void
  ) => void;
  'lobby:resync': () => void;
  'lobby:auction_rematch': (matchId: string, ack: (inviteCode: string | null) => void) => void;
  'lobby:create': (
    data: {
      mode: MatchMode;
      isPublic?: boolean;
      gameMode?: 'football_grid' | 'auction' | 'duel' | 'room_game';
      /** Required with gameMode 'duel'. */
      duelGame?: DuelGameId;
      /** Required with gameMode 'room_game'. */
      roomGame?: RoomGameId;
      automatic?: boolean;
      correlationId?: string;
    },
    ack?: (result: LobbyCreateResult) => void
  ) => void;
  'lobby:invite_friend': (data: { toUserId: string; existingLobbyId: string }) => void;
  'lobby:challenge': (data: { toUserId: string; requireIdle?: boolean; gameMode?: LobbyChallengeGameMode }) => void;
  'lobby:challenge_accept': (data: { invitationId: string }) => void;
  'lobby:challenge_decline': (data: { invitationId: string }) => void;
  'lobby:join_by_code': (
    data: { inviteCode: string; automatic?: boolean; correlationId?: string },
    ack?: (result: LobbyJoinByCodeResult) => void
  ) => void;
  'lobby:leave': (data?: { correlationId?: string; lobbyId?: string }, ack?: (result: LobbyLeaveResult) => void) => void;
  'lobby:ready': (data: { ready: boolean; seen?: LobbySeenGame; locale?: string }) => void;
  /** Host only, room-game rooms: the game's options (null = back to its defaults). Changing them un-readies everyone. */
  'lobby:room_options': (data: { lobbyId?: string; options: Record<string, unknown> | null }) => void;
  'lobby:update_settings': (data: {
    lobbyId?: string;
    gameMode: LobbyGameMode;
    /** Required with gameMode 'duel'; omitted or null otherwise. */
    duelGame?: DuelGameId | null;
    /** Required with gameMode 'room_game'; omitted or null otherwise. */
    roomGame?: RoomGameId | null;
    friendlyRandom?: boolean;
    friendlyCategoryAId?: string | null;
    friendlyCategoryBId?: string | null;
    isPublic?: boolean;
  }) => void;
  /** Host only, waiting friend rooms: hand the host role to another member who is here. */
  'lobby:transfer_host': (data: { lobbyId?: string; toUserId: string; deadlineAt?: number }, ack?: (result: LobbyTransferHostResult) => void) => void;
  /** The host removes another member of a waiting friend room. */
  'lobby:kick': (data: { lobbyId?: string; userId: string }, ack?: (result: LobbyKickResult) => void) => void;
  /** A member (not the host) of an Auction room asks the host to unlock a paid pack. */
  'lobby:auction_pack_ask': (data: { lobbyId?: string; pack: string }, ack?: (reply: { result: 'sent' | 'wait' | 'refused' }) => void) => void;
  'lobby:start': (data?: { lobbyId?: string; seen?: LobbySeenGame; locale?: 'en' | 'ka' | 'es' | 'tr' | 'ru' | 'pt' | 'de' | 'fr' | 'el' | 'it' | 'id' | 'ar' }) => void;
  'ranked:queue_join': (data?: RankedQueueJoinPayload) => void;
  'ranked:queue_leave': () => void;
  'auction:start_ai_match': (data?: AuctionStartAiMatchPayload) => void;
  /** Guest "Play now" (public Auction page): anonymous table against bots, no rewards. */
  'auction:practice_bot_start': (data?: AuctionStartAiMatchPayload) => void;
  'auction:search_start': (data?: AuctionSearchStartPayload) => void;
  'auction:search_cancel': (data?: { searchId: string }) => void;
  'auction:bid': (data: AuctionBidPayload) => void;
  'auction2:bid': (data: { matchId: string; lotId: string; amount: number; sealed?: true }) => void;
  'auction2:out': (data: { matchId: string; lotId: string }) => void;
  'auction2:deal': (data: { matchId: string; lotId: string; pick: 'named' | 'mystery' }) => void;
  'auction2:ban_pack': (data: { matchId: string; slug: string }) => void;
  'auction2:formation': (data: { matchId: string; formation: '4-3-3' | '4-4-2' | '3-5-2'; ready?: boolean }) => void;
  'auction2:tactic': (data: { matchId: string; tactic: 'balanced' | 'counter' | 'aggressive' | 'manager'; ready: boolean }) => void;
  'auction2:transfer': (data: { matchId: string; choice: { inId: string; outId: string } | null }) => void;
  'auction2:lineup': (data: { matchId: string; formation: string; order: string[] }) => void;
  'auction2:sync': (data: { matchId?: string; patches?: true }) => void;
  'auction2:forfeit': (data: { matchId: string }) => void;
  'auction2:react': (data: { matchId: string; kind: import('@/features/auction2/types').Auction2ReactionKind }) => void;
  'auction2:speed': (data: { matchId: string; speed: number }) => void;
  'auction:fold': (data: AuctionFoldPayload) => void;
  'auction:solo_pick_select': (data: AuctionSoloPickSelectPayload) => void;
  'auction:ui_ready': (data: AuctionUiReadyPayload) => void;
  'auction:forfeit': (data: { matchId: string }) => void;
  'auction:rejoin': (data: { matchId: string }) => void;
  'duel:ready': (data: { matchId: string; locale?: string }) => void;
  'duel:command': (data: { matchId: string; commandId: string; command: unknown }) => void;
  'duel:resync': (data: { matchId: string; locale?: string }) => void;
  'duel:forfeit': (data: { matchId: string; commandId: string }) => void;
  /** `games`: the room games this screen can draw; the server seats nobody in a game their client did not list. */
  'room:ready': (data: { matchId: string; locale?: string; games?: readonly string[] }) => void;
  'room:command': (data: { matchId: string; commandId: string; command: unknown }) => void;
  'room:resync': (data: { matchId: string; locale?: string; games?: readonly string[] }) => void;
  /** What this player is doing right now, for the rival's screen (a 1v1 match): nothing is kept. */
  'room:signal': (data: { matchId: string; signal: RoomSignalSent }) => void;
  'room:leave': (data: { matchId: string; commandId: string }) => void;
  /** A refused answer the player says was right (word games); stored for review, never answered. */
  'room:report': (data: { matchId: string; round: number; text: string }) => void;
  /** Where this player stands in their room's match: answered with room:active + room:sitting_out. */
  'room:pointer': () => void;
  'room:search_start': (data: { game: string; searchId: string; locale?: string; resume?: boolean }) => void;
  'room:search_cancel': (data: { searchId: string | null }) => void;
  'room:search_sync': () => void;
  'rank:preview_get': (data: { source: 'room' | 'grid'; matchId: string }) => void;
  'rank:result_get': (data: { source: 'room' | 'grid' | 'auction'; matchId: string }) => void;
  /** The emotes the player may send in this ranked match: answered with match:emotes. */
  'match:emotes_get': (data: { source: 'room' | 'grid'; matchId: string }) => void;
  'match:emote_send': (data: { source: 'room' | 'grid'; matchId: string; kind: import('@/features/emotes/emotes').MatchEmote }) => void;
  'karma:get': (data: { source: 'room' | 'grid' | 'auction'; matchId: string }) => void;
  'karma:vote_start': (data: { source: 'room' | 'grid' | 'auction'; matchId: string }) => void;
  'karma:vote': (data: { source: 'room' | 'grid' | 'auction'; matchId: string; yes: boolean }) => void;
  'rank:stakes_get': (data: { source: 'room' | 'grid' | 'auction'; matchId: string }) => void;
  'grid:search_start': (data?: FootballGridSearchStartPayload) => void;
  /** `attemptId`: the screen's id for this start (older screens send nothing). */
  'zone:search_start': (data?: { attemptId: string; resume?: boolean }) => void;
  /** Which zone match versions the server's queue deals (answered with one zone:queue_info). */
  'zone:queue_info': () => void;
  /** `searchId` '*': whatever search the user has — or, with `attemptId`, only that attempt's. */
  'zone:search_cancel': (data: { searchId: string; attemptId?: string }) => void;
  /** A searching screen that reconnected: where its search stands (answered with one zone:search_state). */
  'zone:search_sync': (data: { searchId?: string | null; attemptId?: string }) => void;
  /** Full time of a queue match: can the same two play again (`look`), I want to (`ask`), I'm off (`leave`). */
  'zone:rematch': (data: { matchId: string; action: 'look' | 'ask' | 'leave' }) => void;
  /** Guest "Play now" (public Tic Tac Toe page): immediate bot pairing, no queue, no rewards. */
  'grid:practice_bot_start': (data?: FootballGridSearchStartPayload) => void;
  'grid:search_cancel': (data: { searchId: string }) => void;
  'grid:match_found_ack': (data: FootballGridVersionedCommandPayload) => void;
  'grid:client_ready': (data: FootballGridVersionedCommandPayload) => void;
  'grid:submit_answer': (data: FootballGridSubmitAnswerPayload) => void;
  'grid:pass': (data: FootballGridVersionedCommandPayload) => void;
  'grid:draw_offer': (data: FootballGridVersionedCommandPayload) => void;
  'grid:draw_respond': (data: FootballGridVersionedCommandPayload & { accept: boolean }) => void;
  'grid:challenge_call': (data: FootballGridVersionedCommandPayload) => void;
  'grid:challenge_answer': (data: FootballGridVersionedCommandPayload & { picks: Array<number | null> }) => void;
  /** "Prove it", one answer at a time: `question` is the next one, `pick` its option index. */
  'grid:challenge_pick': (data: FootballGridVersionedCommandPayload & { question: number; pick: number }) => void;
  'grid:challenge_waive': (data: FootballGridVersionedCommandPayload) => void;
  'grid:resync': (data: { matchId: string }) => void;
  'grid:completed_ack': (data: { matchId: string; terminalStateVersion: number; ackToken: string }) => void;
  /** `onlyIfUnopened`: the leftover of a cancelled search; ends the match only if this player never opened it, and only that search's when `searchId` names it. */
  'grid:forfeit': (data: FootballGridVersionedCommandPayload & { onlyIfUnopened?: boolean; searchId?: string }) => void;
  'grid:options_request': (data: { matchId: string; cellIndex: number }) => void;
  'grid:answers_request': (data: { matchId: string; cellIndex: number }) => void;
  'grid:review_request': (data: { matchId: string }) => void;
  'grid:report_missing_answer': (data: { attemptId: string }) => void;
  'grid:rematch_accept': (data: { matchId: string; commandId: string; expectedSeriesVersion: number }) => void;
  'grid:rematch_decline': (data: { matchId: string; expectedSeriesVersion: number }) => void;
  'grid:presence_heartbeat': (data: { matchId: string }) => void;
  'draft:rejoin': (data?: { lobbyId?: string }) => void;
  'draft:ui_ready': (data: { lobbyId: string; turnUserId: string; banCount: number }) => void;
  'draft:ban': (data: { categoryId: string }) => void;
  'match:answer': (data: { matchId: string; qIndex: number; selectedIndex: number | null; timeMs: number }) => void;
  'match:question_revealed': (data: { matchId: string; qIndex: number }) => void;
  'match:countdown_guess': (data: { matchId: string; qIndex: number; guess: string }) => void;
  'match:put_in_order_answer': (data: { matchId: string; qIndex: number; orderedItemIds: string[]; timeMs: number }) => void;
  'match:clues_answer': (data: MatchCluesAnswerPayload) => void;
  'match:halftime_ban': (data: { matchId: string; categoryId: string }) => void;
  'match:halftime_ui_ready': (data: { matchId: string }) => void;
  'match:kickoff_ui_ready': (data: { matchId: string }) => void;
  'match:resume_ui_ready': (data: { matchId: string }) => void;
  'match:presence_heartbeat': (data: MatchStagePresencePayload) => void;
  'match:stage_ready': (data: MatchStagePresencePayload) => void;
  'match:visibility_signal': (data: MatchVisibilitySignalPayload) => void;
  'match:leave': (data?: { matchId?: string }) => void;
  'match:rejoin': (data?: { matchId?: string }) => void;
  'match:forfeit': (data?: { matchId?: string }) => void;
  'match:play_again': (data: MatchPlayAgainPayload) => void;
  'match:final_results_ack': (data: { matchId: string; resultVersion: number }) => void;
  'match:ready_for_next_question': (data: { matchId: string; qIndex: number }) => void;
  'connection:ping': (
    data: { sentAt: number },
    ack?: (result: { sentAt: number; serverNow: string; zoneLateMs?: number }) => void
  ) => void;
  // Report our measured RTT so the server can surface it to the opponent.
  'connection:rtt': (data: { rttMs: number }) => void;
  'warmup:tap': (data: WarmupTapPayload) => void;
  'warmup:dropped': (data: WarmupDroppedPayload) => void;
  'warmup:restart': () => void;
  'warmup:get_scores': () => void;
  'dev:quick_match': (data?: { skipTo?: 'halftime' | 'last_attack' | 'shot' | 'penalties' | 'penalty_ban' | 'second_half' }) => void;
  'dev:skip_to': (data: { matchId: string; target: 'halftime' | 'last_attack' | 'shot' | 'penalties' | 'penalty_ban' | 'second_half' }) => void;
  'dev:pause_match': (data: { matchId: string }) => void;
  'dev:resume_match': (data: { matchId: string }) => void;
}

export interface ForceLogoutPayload {
  reason: 'account_deleted' | 'admin_revoked';
}

export interface NotificationPayload {
  id: string;
  type: string;
  title: Record<string, string>;
  body: Record<string, string> | null;
  data: Record<string, unknown>;
  readAt: string | null;
  createdAt: string;
}

export interface NotificationUnreadCountPayload {
  unreadCount: number;
}

// ── Weekend League ──────────────────────────────────────────────────────────
// Mirrors backend src/realtime/socket.types.ts. Events carry (tournamentId,
// seq, serverNowAtEmit); seq is the tournament-scoped total order — clients
// dedup and order by it. The dispatch payload deliberately includes the
// evaluation (instant answer feedback is a product decision); scoring stays
// server-authoritative via the wl:answer ack.

export type WlRoundKind = 'true_false' | 'higher_lower' | 'mcq' | 'career_path' | 'who_am_i' | 'money_drop' | 'put_in_order' | 'sky_shot';

/** Localized text object from the question bank. */
export interface WlI18nText {
  en?: string;
  ka?: string;
  [locale: string]: string | undefined;
}

export interface WlBoardRow {
  user_id: string;
  /** Present on servers ≥ the nicknames-on-boards deploy; fall back to a
      placeholder when absent. */
  nickname?: string | null;
  points: number;
  time_ms_total: number;
  rank: number;
}

export interface WlEventBase {
  tournamentId: string;
  seq: number;
  serverNowAtEmit: number;
  spectator?: boolean;
}

export interface WlPhaseEventPayload extends WlEventBase {
  type: 'phase';
  from?: string | null;
  to?: string;
  game_index?: number;
  evicted_user_ids?: string[];
  /** The standings again, after points that came once their question was over (Sky Shot's background check). */
  board?: WlBoardRow[];
}

/** To one player: what became of a show answer that was checked in the background. */
export interface WlSkyLatePayload {
  tournamentId: string;
  attempt_id: string;
  typed: string;
  result: 'right' | 'wrong' | 'unsure';
  /** What the answer is worth, and how much of it is new (a better answer may have been counted already). */
  points: number;
  added: number;
  elapsedMs: number;
  answer_id?: string;
  sky?: { name: Record<string, string>; tier: number };
}

export interface WlDispatchEventPayload extends WlEventBase {
  type: 'dispatch';
  attempt_id: string;
  game_index: number;
  round_index: number;
  question_index: number;
  kind: WlRoundKind;
  /** Per-kind display payload (see WlQuestion* shapes). */
  question: Record<string, unknown>;
  /** Answer key (correct_id / accepted_answers / values) for instant feedback. */
  evaluation: Record<string, unknown>;
  /** Server-clock window stamped at first emission. */
  playableAt: number;
  deadlineAt: number;
}

export interface WlClueRevealEventPayload extends WlEventBase { type: 'clue_reveal' }

export interface WlRevealEventPayload extends WlEventBase {
  type: 'reveal';
  attempt_id: string;
  game_index: number;
  round_index: number;
  question_index: number;
  kind: WlRoundKind;
  evaluation: Record<string, unknown> | null;
  answered: number;
  distribution: Record<string, number>;
  board: WlBoardRow[];
}

export interface WlVoidEventPayload extends WlEventBase {
  type: 'void';
  attempt_id: string;
  game_index: number;
  round_index: number;
  question_index: number;
  reason?: string;
  covers_seq?: number | null;
}

export interface WlGameResultEventPayload extends WlEventBase {
  type: 'game_result';
  game_index: number;
  /** Absent on stub/walkover events — treat as empty/unknown. */
  board?: WlBoardRow[];
  field?: number;
  advanced?: number;
  eliminated_user_ids?: string[];
}

export interface WlFinalResultEventPayload extends WlEventBase {
  type: 'final_result';
  game_index?: number;
  /** Absent on walkover finals — treat as empty/unknown. */
  board?: WlBoardRow[];
  field?: number;
  advanced?: number;
  eliminated_user_ids?: string[];
  champion_user_id?: string | null;
  final_played?: boolean;
}

export interface WlCancellationEventPayload extends WlEventBase { type: 'cancellation' }

export type WlEventPayload =
  | WlPhaseEventPayload | WlDispatchEventPayload | WlClueRevealEventPayload
  | WlRevealEventPayload | WlVoidEventPayload | WlGameResultEventPayload
  | WlFinalResultEventPayload | WlCancellationEventPayload;

/** In-flight attempt restored by the subscribe snapshot (dispatch-shaped). */
export interface WlSnapshotAttempt {
  attempt_id: string;
  game_index: number;
  round_index: number;
  question_index: number;
  kind: WlRoundKind;
  question: Record<string, unknown>;
  evaluation: Record<string, unknown>;
  playableAt: number;
  deadlineAt: number;
}

/** Role-appropriate state in the wl:subscribe ack, for late joins/reconnects. */
export interface WlSubscribeSnapshot {
  status: string;
  /** Server clock at snapshot build — seeds the client's clock offset. */
  server_now: number;
  game_index: number;
  /** Players only; spectators never get the undelayed in-flight question. */
  attempt: WlSnapshotAttempt | null;
  your_answer: { correct: boolean; points: number; elapsedMs: number; carry?: number; answer_id?: string } | null;
  /** money_drop in-flight attempt only: the server-derived budget carried
      into it — reconnects must not reset the client's display chain. */
  money_budget?: number;
  /** Latest persisted answer this game, attempt-identified — survives freeze. */
  your_last_answer: { attempt_id: string; correct: boolean; points: number; elapsedMs: number; carry?: number } | null;
  score: number;
  board: WlBoardRow[];
}

export type WlSubscribeAck = {
  ok: boolean;
  reason?: 'not_entered' | 'not_found' | 'invalid';
  seq?: number;
  /** Snapshot boundary: events ≤ head are reflected in the snapshot. */
  head?: number;
  snapshot?: WlSubscribeSnapshot | null;
};

export type WlAnswerAck =
  /** carry: money-drop only — the amount that survived this question. */
  /** answer_id: the option the server accepted (one-tap kinds), which a retry or second tab may not have tapped. */
  | { accepted: true; correct: boolean; points: number; elapsedMs: number; carry?: number; answer_id?: string; correct_id?: string; sky?: { name: Record<string, string>; tier: number } }
  /** wrong / unsure (the live check could not confirm it) / later (still being checked: `wl:sky_late` follows) / locked: Sky Shot only — type again once lock_ms has passed. */
  | { accepted: false; reason: 'closed' | 'not_participant' | 'duplicate' | 'unknown_attempt' | 'invalid' | 'wrong' | 'unsure' | 'later' | 'locked'; lock_ms?: number };

/** A typed Tic Tac Toe answer is being live-checked. `typed` is null for a rival who may not see wrong answers. */
export interface GridCheckingPayload {
  startedAt?: string;
  matchId: string;
  actorUserId: string;
  cellIndex: number;
  typed: string | null;
  turnNumber: number;
  stateVersion: number;
  until: string;
}

export interface ServerToClientEvents {
  'friends:changed': (event: { friendId: string; read?: boolean }) => void;
  'error': (data: ErrorPayload) => void;
  /** Partner (Freecroco) socket: its partner session ended; the socket closes right after. */
  'partner:session_ended': (data: { reason: string }) => void;
  'wl:phase': (data: WlPhaseEventPayload) => void;
  'wl:dispatch': (data: WlDispatchEventPayload) => void;
  'wl:clue_reveal': (data: WlClueRevealEventPayload) => void;
  'wl:reveal': (data: WlRevealEventPayload) => void;
  'wl:void': (data: WlVoidEventPayload) => void;
  'wl:game_result': (data: WlGameResultEventPayload) => void;
  'wl:final_result': (data: WlFinalResultEventPayload) => void;
  'wl:cancellation': (data: WlCancellationEventPayload) => void;
  'wl:sky_late': (data: WlSkyLatePayload) => void;
  'presence:online_count': (data: PresenceOnlineCountPayload) => void;
  'notification:new': (data: NotificationPayload) => void;
  'notification:unread_count': (data: NotificationUnreadCountPayload) => void;
  'session:state': (data: SessionStatePayload) => void;
  'system:status': (data: SystemStatusPayload) => void;
  'session:blocked': (data: SessionBlockedPayload) => void;
  'auth:force_logout': (data: ForceLogoutPayload) => void;
  'lobby:state': (data: LobbyState) => void;
  /** The room has a new host (handed over by the old one). The room's state follows. */
  'lobby:host_changed': (data: { lobbyId: string; fromUserId: string; toUserId: string; username: string }) => void;
  /** The host removed this player from the room. */
  'lobby:kicked': (data: { lobbyId: string }) => void;
  'lobby:auction_pack_asked': (data: { lobbyId: string; pack: string; userId: string; username: string }) => void;
  /** This account's paid Auction packs changed (bought, refunded, restored). */
  'auction:packs_changed': (data: { packs: string[] }) => void;
  'lobby:challenge_created': (data: LobbyChallengeCreatedPayload) => void;
  'lobby:challenge_received': (data: LobbyChallengeInvitePayload) => void;
  'lobby:challenge_status': (data: LobbyChallengeStatusPayload) => void;
  'draft:start': (data: DraftState) => void;
  'draft:banned': (data: { actorId: string; categoryId: string }) => void;
  'draft:complete': (data: { halfOneCategoryId: string }) => void;
  'draft:opponent_disconnected': (data: DraftOpponentDisconnectedPayload) => void;
  'draft:resume': (data: DraftResumePayload) => void;
  'match:start': (data: MatchStartPayload) => void;
  'match:waiting_for_ready': (data: MatchWaitingForReadyPayload) => void;
  'match:countdown': (data: MatchCountdownPayload) => void;
  'match:state': (data: MatchStatePayload) => void;
  'match:party_state': (data: MatchPartyStatePayload) => void;
  'match:question': (data: MatchQuestionPayload) => void;
  'match:opponent_answered': (data: MatchOpponentAnsweredPayload) => void;
  'match:answer_ack': (data: MatchAnswerAckPayload) => void;
  'match:countdown_guess_ack': (data: MatchCountdownGuessAckPayload) => void;
  'match:opponent_countdown_progress': (data: MatchOpponentCountdownProgressPayload) => void;
  'match:clues_guess_ack': (data: MatchCluesGuessAckPayload) => void;
  'match:round_result': (data: MatchRoundResultPayload) => void;
  'match:final_results': (data: MatchFinalResultsPayload) => void;
  'match:forfeit_pending': (data: MatchForfeitPendingPayload) => void;
  'match:opponent_disconnected': (data: MatchOpponentDisconnectedPayload) => void;
  'match:party_dropout': (data: MatchPartyDropoutPayload) => void;
  'match:resume': (data: MatchResumePayload) => void;
  'match:rejoin_available': (data: MatchRejoinAvailablePayload) => void;
  'ranked:search_started': (data: RankedSearchStartedPayload) => void;
  'ranked:match_found': (data: RankedMatchFoundPayload) => void;
  'ranked:queue_left': () => void;
  'auction:error': (data: AuctionErrorPayload) => void;
  'auction2:state': (data: import('@/features/auction2/types').Auction2StatePayload) => void;
  'auction2:patch': (data: import('@/features/auction2/types').Auction2PatchPayload) => void;
  'auction2:finished': (data: import('@/features/auction2/types').Auction2FinishedPayload) => void;
  'auction2:reaction': (data: import('@/features/auction2/types').Auction2ReactionPayload) => void;
  /** A Toxic Cards emote at the table, under a name pages from before them do not listen to. */
  'auction2:emote': (data: import('@/features/auction2/types').Auction2ReactionPayload) => void;
  'auction2:error': (data: AuctionErrorPayload) => void;
  'auction:search_start': (data: AuctionSearchStartedPayload) => void;
  'auction:search_status': (data: AuctionSearchStatusPayload) => void;
  'auction:search_cancelled': (data: AuctionSearchCancelledPayload) => void;
  'auction:match_found': (data: AuctionMatchFoundPayload) => void;
  'auction:match_started': (data: AuctionMatchStartedPayload) => void;
  'auction:state': (data: AuctionStatePayload) => void;
  'auction:round_started': (data: AuctionRoundStartedPayload) => void;
  'auction:waiting_for_ready': (data: AuctionWaitingForReadyPayload) => void;
  'auction:clue_revealed': (data: AuctionClueRevealedPayload) => void;
  'auction:bidding_started': (data: AuctionBiddingStartedPayload) => void;
  'auction:turn_started': (data: AuctionTurnStartedPayload) => void;
  'auction:bid_accepted': (data: AuctionBidAcceptedPayload) => void;
  'auction:fold_accepted': (data: AuctionFoldAcceptedPayload) => void;
  'auction:turn_timeout': (data: AuctionTurnTimeoutPayload) => void;
  'auction:opponent_disconnected': (data: AuctionOpponentDisconnectedPayload) => void;
  'auction:paused': (data: AuctionPausedPayload) => void;
  'auction:resume': (data: AuctionResumePayload) => void;
  'auction:rejoin_available': (data: AuctionRejoinAvailablePayload) => void;
  'auction:resume_countdown': (data: AuctionResumeCountdownPayload) => void;
  'auction:player_forfeited': (data: AuctionPlayerForfeitedPayload) => void;
  'auction:round_revealed': (data: AuctionRoundRevealedPayload) => void;
  'auction:squad_updated': (data: AuctionSquadUpdatedPayload) => void;
  'auction:solo_pick_started': (data: AuctionSoloPickStartedPayload) => void;
  'auction:solo_pick_selected': (data: AuctionSoloPickSelectedPayload) => void;
  'auction:match_finished': (data: AuctionMatchFinishedPayload) => void;
  'grid:error': (data: ErrorPayload) => void;
  'grid:search_state': (data: FootballGridSearchStatePayload) => void;
  'zone:search_state': (data: ZoneMatchSearchStatePayload) => void;
  'zone:queue_info': (data: { versions: number[] }) => void;
  'zone:rematch': (data: ZoneMatchRematchPayload) => void;
  'duel:found': (data: DuelFoundPayload) => void;
  /** Sent on every connect: the player's live duel, or null (a remembered duel has ended). */
  'duel:active': (data: DuelFoundPayload | null) => void;
  'duel:state': (data: DuelStatePayload) => void;
  'duel:command_result': (data: DuelCommandResultPayload) => void;
  'duel:error': (data: ErrorPayload & { matchId?: string }) => void;
  'room:found': (data: RoomFoundPayload) => void;
  /** Sent on every connect: the player's live room match, or null. */
  'room:active': (data: RoomFoundPayload | null, meta?: RoomPointerMeta) => void;
  /** Sent on every connect: the live match of this player's room that they no longer play in, or null. */
  'room:sitting_out': (data: RoomSittingOutPayload | null, meta?: RoomPointerMeta) => void;
  'room:state': (data: RoomStatePayload) => void;
  /** What the rival is doing right now, ahead of the state (older servers send none). */
  'room:signal': (data: { matchId: string; signal: RoomSignal }) => void;
  'room:search_state': (data: RoomSearchStatePayload) => void;
  'rank:preview': (data: RankPreviewPayload) => void;
  'rank:result': (data: RankResultPayload) => void;
  'match:emotes': (data: { source: 'room' | 'grid'; matchId: string; owned: string[] }) => void;
  /** One player's emote, sent to both (the sender included). */
  'match:emote': (data: { source: 'room' | 'grid'; matchId: string; userId: string; kind: string; at: string }) => void;
  'karma:state': (data: KarmaStatePayload) => void;
  /** A vote moved: ask again. */
  'karma:changed': () => void;
  'rank:stakes': (data: RankStakesPayload) => void;
  'room:command_result': (data: DuelCommandResultPayload) => void;
  'room:error': (data: ErrorPayload & { matchId?: string }) => void;
  'grid:match_found': (data: FootballGridMatchFoundPayload) => void;
  'grid:loading_state': (data: FootballGridStatePayload) => void;
  'grid:countdown': (data: FootballGridStatePayload & { countdownEndsAt: string }) => void;
  'grid:state': (data: FootballGridStatePayload) => void;
  /** A typed answer is being live-checked; the next state ends it. */
  'grid:checking': (data: GridCheckingPayload) => void;
  /** No check is running for this state version (any shown one is over). */
  'grid:checking_ended': (data: { matchId: string; stateVersion: number }) => void;
  'grid:command_result': (data: FootballGridCommandResultPayload) => void;
  'grid:turn_resolved': (data: FootballGridTurnResolvedPayload) => void;
  'grid:paused': (data: FootballGridStatePayload) => void;
  'grid:resumed': (data: FootballGridStatePayload) => void;
  'grid:completed': (data: FootballGridCompletedPayload) => void;
  'grid:report_received': (data: { reportId: string; attemptId: string }) => void;
  'grid:options': (data: FootballGridOptionsPayload) => void;
  'grid:answers': (data: FootballGridAnswersPayload) => void;
  'grid:review': (data: FootballGridReviewPayload) => void;
  'grid:rematch_state': (data: FootballGridRematchStatePayload) => void;
  'warmup:state': (data: WarmupStatePayload) => void;
  'warmup:tapped': (data: WarmupTappedPayload) => void;
  'warmup:over': (data: WarmupOverPayload) => void;
  'warmup:restarted': (data: WarmupRestartedPayload) => void;
  'warmup:scores': (data: WarmupScoresPayload) => void;
}

export interface RankPreviewPayload {
  source: 'room' | 'grid';
  matchId: string;
  game: string;
  deltas?: { win: number; loss: number; draw?: number };
}

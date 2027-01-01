'use client';

/**
 * Zone match (Ranked 2.0 beta) as a room game: the server runs the match (backend games/zone-match) and sends each
 * seat its view, already turned round so this seat is always "player" and with what it can't know yet left out. The
 * screens are the prototype's own, drawn from that view; every action goes to the server as a command naming the
 * moment it is for (the duel, the question, the round).
 */

import { useLocale } from '@/contexts/LocaleContext';
import { cn } from '@/lib/utils';
import { RankResultPanel } from '@/features/online-kit/RankResultPanel';
import { useRankResult } from '@/features/online-kit/useRankResult';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { AnswerResult } from './zoneMatch.view';
import { fill, zoneMatchCopy } from './zoneMatch.copy';
import { useZoneCopy } from './useZoneCopy';
import { useRoomHost } from '@/features/wordgames/roomHost';
import type { RoomClientRules } from '@/features/room/useRoomConnection';
import type { RoomConnection, RoomGameScreens } from '@/features/wordgames/RoomGameShell';
import { GameConnectionIndicator } from '@/features/game/GameConnectionIndicator';
import { seatFriendId } from '@/features/online-kit/SeatFriendButton';
import { useRankStakes } from '@/features/online-kit/useRankStakes';
import type { RankStakesPayload, RoomStatePayload } from '@/lib/realtime/socket.types';
import { SEASON_3_ENABLED } from '@/lib/config';
import { ShowdownScreen } from '@/components/ShowdownScreen';
import { tierFromRp } from '@/utils/rankedTier';
import { ZoneLoadoutsContext, ZoneMatchSeedContext, type ZoneSeatLoadouts } from './zoneMatch.loadouts';
import { seedOf } from '@/features/locker-games/shuffle';
import { CoinToss } from './ZoneMatchCoinToss';
import { useHomeGround } from './useHomeGround';
import { DeckReveal } from './ZoneMatchCards';
import { CategoriesReveal } from './ZoneMatchCategories';
import { ZoneMatchDraft } from './ZoneMatchDraft';
import { KarmaVersus } from '@/features/karma/KarmaVersus';
import { KarmaVoteNotice } from '@/features/karma/KarmaParts';
import { useMatchKarma } from '@/features/karma/useMatchKarma';
import { MatchEmotes, useSeatEmotes } from '@/features/emotes/MatchEmotes';
import { useSideways } from '@/hooks/useSideways';
import { useDesktop } from './ZoneMatchCards';
import { emotePlaceOf, emoteSpot } from './emotePlace';
import { LeaveMatchModal } from '@/features/room/LeaveMatchModal';
import { isZoneQueuedMatch } from './queuedMatch';
import { ResultOffer } from '@/features/store/coins/ResultOffer';
import { SaveForShirt, WithoutShirt } from '@/features/store/shirts/SaveForShirt';
import { isToxicGoal } from '@/features/store/toxic/catalog';
import { FullTime, ScreenFrame, fullTimeWinner, showdownFullBody } from './ZoneMatchPrototype';
import { ZoneMatchShootout } from './ZoneMatchShootout';
import { ZoneMatchStage, type ZoneMatchSeat } from './ZoneMatchStage';
import { ZONE_3D_PAINTED } from './zoneMatch3d.clock';
import { GoalReplayGate, winningGoal } from './ZoneMatchGoalReplay';
import { preloadSceneKit } from './dark-arts/host/useSceneKit';
import { hasMoment } from './dark-arts/moments';
import { WinSceneGate } from './ZoneMatchWinScene';
import { goalsOf, noteGoal } from './zoneMatch.replay';
import { noteQuestion, questionsSeen } from './zoneMatch.seen';
import { ReportFlag } from '@/features/report';
import { Volume2, VolumeX } from 'lucide-react';
import { MatchHudIconButton } from '@/features/possession/components/MatchHudPrimitives';
import { getServerReach } from '@/lib/realtime/connection-health';
import { setConnectionQualityInMatch } from '@/lib/realtime/socket-client';
import { playSfx, toggleMute } from '@/lib/sounds/gameSounds';
import { useMuted } from '@/lib/sounds/useGameSounds';
import { instantResult, type AnswerCheck } from './zoneMatch.instant';
import { useWebGL } from './zoneMatch3d.webgl';
import { useSoundOn } from './useZoneSounds';
import { ZoneMatchReadyGate, ZoneMatchStadium, zoneStadiumShows } from './ZoneMatchReadyGate';
import { canAnswer } from './zoneMatch.answer';
import { useAnswerTrace } from './useAnswerTrace';
import { createZoneClock, useClockValue, useZoneTime, ZoneClockContext, ZoneNow, type ZoneClock } from './zoneMatch.clock';
import type { CardId } from './zoneMatch.cards';
import { DRAFT_BANS, draftBans, hasSkipped, roundOpening, skippable, type Category, type MatchState } from './zoneMatch.machine';
import { MATCH_ROUNDS } from './zoneMatch.rules';

/** The server's view of the match for this seat (backend zone-match.engine viewOf). */
export interface ZoneMatchServerView {
  phase: 'loadout' | 'match' | 'over' | 'cancelled';
  deadline: number;
  you: number;
  rounds: number;
  loadoutIn: { you: boolean; them: boolean };
  match: MatchState;
  opponentAnswered: boolean;
  /** Right or wrong and how long it took, while the question is open (absent on older servers: only that they answered). */
  opponentResult?: AnswerResult | null;
  opponentGuessed: boolean;
  question: { prompt: string; options: string[] } | null;
  categories: Category[];
  end: { winner: 'you' | 'them' | null; reason: 'score' | 'left' | 'idle' } | null;
  /** A cancelled match: 'idle' when both seats stayed silent too long (absent on older servers). */
  cancelReason?: 'idle' | 'players' | null;
  /** When you forfeit for sending nothing (the server's idle limit); null outside the match. */
  idleForfeitAt?: number | null;
  /** The players drafted their categories (engine version 4). */
  chosenCategories?: boolean;
  /** Holds a tap on the open question against the right option: right or wrong at once. */
  tapCheck?: AnswerCheck;
  /** The same, from servers without the reading time. */
  answerCheck?: AnswerCheck;
  /** Version 5: both seats' celebration, tifo (theirs from the coin toss on). */
  loadouts?: ZoneSeatLoadouts;
  /** This server takes a `skip`. */
  canSkip?: true;
  /** Full time: the category each side did best in (null: none stood out). */
  best?: { you: ZoneBestCategory | null; them: ZoneBestCategory | null };
}

export interface ZoneBestCategory {
  categoryId: string;
  answered: number;
  correct: number;
}

export type ZoneMatchCommand =
  /** Legacy: only a match stored before loadouts were removed still waits for one (its cards are ignored). */
  | { type: 'loadout'; cards: CardId[] }
  | { type: 'ban'; categoryId: string }
  | { type: 'category'; round: number; categoryId: string }
  | { type: 'card'; duel: number; card: CardId | null }
  | { type: 'reaction'; duel: number; card: CardId }
  | { type: 'live'; duel: number; key: number; card: CardId }
  | { type: 'home'; duel: number; categoryId: string }
  | { type: 'answer'; key: number; index: number }
  | { type: 'guess'; key: number; value: number }
  /** Seen enough of what is being shown (`seq`: the moment it is on). */
  | { type: 'skip'; seq: number };

const ANSWER_GIVE_UP_MS = 1_200;
const answerSlot = (a: { key: number; index: number }) => `answer:${a.key}:${a.index}`;

/**
 * One command per moment: settled once the view shows it or the moment has passed. An answer's slot carries the option,
 * so a Second Ball retry (a different option for the same question) is its own command.
 */
export const zoneMatchRoomRules: RoomClientRules<ZoneMatchCommand> = {
  slot: (c) => {
    switch (c.type) {
      case 'loadout':
        return 'loadout';
      case 'ban':
        // The category is part of the slot: each side makes several bans, each its own command.
        return `ban:${c.categoryId}`;
      case 'category':
        return `category:${c.round}`;
      case 'answer':
        return `answer:${c.key}:${c.index}`;
      case 'guess':
        // The value is part of the slot (like an answer's option): a guess re-entered after the optimistic window
        // is its own command, never a retry silently carrying the earlier number.
        return `guess:${c.key}:${c.value}`;
      case 'live':
        return `live:${c.key}:${c.card}`;
      case 'skip':
        return `skip:${c.seq}`;
      default:
        return `${c.type}:${c.duel}`;
    }
  },
  // A question is open for seven seconds: a lost answer must go out again well inside them.
  giveUpMs: (c) => (c.type === 'answer' ? ANSWER_GIVE_UP_MS : undefined),
  settled: (raw, c) => {
    const v = raw as Partial<ZoneMatchServerView>;
    const m = v.match;
    if (c.type === 'loadout') return v.phase !== 'loadout' || !!v.loadoutIn?.you;
    if (!m || v.phase !== 'match') return true;
    switch (c.type) {
      case 'ban':
        return m.stage !== 'draft' || m.draft?.step !== 'ban' || draftBans(m.draft, 'player').includes(c.categoryId);
      case 'category':
        return m.round !== c.round || m.battleStep !== 'category';
      case 'card':
        return m.duelNo !== c.duel || m.battleStep !== 'cards' || m.choice.player !== undefined;
      case 'reaction':
        return m.duelNo !== c.duel || m.battleStep !== 'reveal' || m.played.player.includes(c.card);
      case 'home':
        return m.duelNo !== c.duel || m.battleStep !== 'reveal' || m.homeCategoryId === c.categoryId;
      case 'live':
        return m.duelNo !== c.duel || m.battleStep !== 'mcq' || !m.mcq || m.mcq.key !== c.key || m.mcq.answers.player !== null || m.played.player.includes(c.card);
      case 'answer':
        return m.battleStep !== 'mcq' || !m.mcq || m.mcq.key !== c.key || m.mcq.answers.player !== null || m.mcq.firstMiss.player === c.index;
      case 'guess':
        return !m.numeric || m.numeric.key !== c.key || !!m.numeric.result || m.numeric.guesses.player.value !== null;
      case 'skip':
        return m.seq !== c.seq || !skippable(m) || hasSkipped(m, 'player');
    }
  },
};

/** At most this long the coin toss stays over round one while the match scene draws its first frame. */
const KICKOFF_COVER_MS = 2500;

/** How long before an idle forfeit the warning shows. */
const IDLE_WARNING_S = 45;

function seatsOf(snapshot: RoomStatePayload, you: number, stakes: RankStakesPayload | null): { player: ZoneMatchSeat; opponent: ZoneMatchSeat } {
  const at = (seat: number): ZoneMatchSeat => {
    const s = snapshot.seats.find((x) => x.seat === seat);
    // The server sends the form newest first; the card reads it oldest first.
    return {
      name: s?.username ?? '—', avatarCustomization: s?.avatarCustomization ?? null, rankPoints: null,
      tier: (seat === you ? stakes?.tier : stakes?.rivals.find((r) => r.userId === s?.userId)?.tier) ?? undefined, form: s?.form?.slice().reverse(), clubId: s?.clubId ?? null,
      ...(s?.flair !== undefined ? { flair: s.flair } : {}),
    };
  };
  return { player: at(you), opponent: at(you === 0 ? 1 : 0) };
}

/** The server's clock, ticking outside React state (the screens' countdowns subscribe to it: zoneMatch.clock). */
function useServerClock(room: RoomConnection<ZoneMatchCommand>): ZoneClock {
  const [clock] = useState(() => createZoneClock(room.nowMs));
  useLayoutEffect(() => clock.readFrom(room.nowMs), [clock, room.nowMs]);
  return clock;
}

/** What an answer is given to be judged when the connection, or what its server allows, isn't known yet. */
const UNKNOWN_TRAVEL_MS = 1_000;
/**
 * On top of the round trip: the server's work on the last snapshot (this page's clock is behind by that much; staging
 * 12-24: about 50 ms, nearly always under 200). Its wait for the match doesn't count: an answer is judged by when it arrived.
 */
const TRAVEL_SPARE_MS = 200;

/**
 * Whether an answer tapped now surely counts. The server takes one for a moment after the clock, but only when both the
 * question is still open then (`openMs`) and the server on this connection does so: during a release the two can differ.
 */
function surelyInTime(leftMs: number, openMs: number): boolean {
  const reach = getServerReach();
  if (!reach) return false;
  const lateMs = Math.max(0, Math.min(openMs, reach.zoneLateMs ?? 0));
  return leftMs + lateMs >= Math.max(reach.roundTripMs + TRAVEL_SPARE_MS, lateMs > 0 ? 0 : UNKNOWN_TRAVEL_MS);
}

/** Silent for a long time: say so before the server forfeits the match. */
function IdleWarning({ at, text }: { at: number | null | undefined; text: string }) {
  const left = useZoneTime((now) => {
    const s = at ? Math.ceil((at - now) / 1000) : null;
    return s !== null && s <= IDLE_WARNING_S && s > 0 ? s : null;
  });
  if (left === null) return null;
  return (
    <div className="rounded-full bg-brand-orange px-4 py-2 text-center text-sm font-black text-play-ink shadow-lg" style={{ fontFamily: "'Poppins', sans-serif" }} data-zm-idle-warning data-under-score>
      {fill(text, { s: left })}
    </div>
  );
}


/** Your stadium's code comes while the match is being set up, so the coin toss opens in it. */
function StadiumPreload() {
  useHomeGround();
  return null;
}

export function ZoneMatchBoard({ view, snapshot, room, error }: { view: ZoneMatchServerView; snapshot: RoomStatePayload; room: RoomConnection<ZoneMatchCommand>; error: string | null }) {
  const { locale } = useLocale();
  const { c } = useZoneCopy();
  const clock = useServerClock(room);
  // (Always asked: a match reopened in another tab is as rated as before, and the server says when nothing is at stake.)
  const host = useRoomHost();
  const stakes = useRankStakes('room', snapshot.matchId, !host);
  const karma = useMatchKarma('room', snapshot.matchId, !host);
  const seats = useMemo(() => seatsOf(snapshot, view.you, stakes), [snapshot, view.you, stakes]);
  const refused = error === 'rejected';
  useEffect(() => {
    setConnectionQualityInMatch(true, { report: false });
    return () => setConnectionQualityInMatch(false);
  }, []);
  // Optimistic input: a tap shows at once; the server's snapshot (which carries the right answer once this seat is
  // locked) takes over a round-trip later. Keyed to the question so a Substitution or the next duel drops it, and
  // time-bound: a command the server never confirmed must not pin the controls — after the window the player can
  // simply tap again (the connection's own retry keeps the first command safe from double counting).
  const OPTIMISTIC_MS = 4_000;
  /** A refused answer lets go of the board after this blink at the latest. */
  const REFUSAL_BLINK_MS = 600;
  /** An answer whose reply never came is sent again (the same command, counted once), never sooner than this after the last try. */
  const ANSWER_RETRY_MS = 1_500;
  /** With the question about to close, the tries come closer together: a server just back must still get it in time. */
  const LAST_TRIES_MS = 2_500;
  const LAST_RETRY_MS = 500;
  const [pendingAnswer, setPendingAnswer] = useState<{ key: number; index: number; at: number; instant: boolean } | null>(null);
  const [pendingGuess, setPendingGuess] = useState<{ key: number; value: number; at: number } | null>(null);
  // Every other button gets the same instant feedback: a tap patches the view the way the server is about to, and
  // the snapshot takes over a round-trip later. All keyed to their moment and time-bound like the answer overlay.
  const [pendingCategory, setPendingCategory] = useState<{ round: number; id: string; at: number } | null>(null);
  const [pendingCard, setPendingCard] = useState<{ duel: number; card: CardId | null; at: number } | null>(null);
  const [pendingPlay, setPendingPlay] = useState<{ duel: number; card: CardId; at: number } | null>(null);
  const [pendingHome, setPendingHome] = useState<{ duel: number; id: string; at: number } | null>(null);
  const [pendingBans, setPendingBans] = useState<Array<{ id: string; at: number }>>([]);
  const [pendingSkip, setPendingSkip] = useState<{ seq: number; at: number } | null>(null);
  const [seenRefused, setSeenRefused] = useState(false);
  if (refused !== seenRefused) {
    setSeenRefused(refused);
    if (refused) {
      setPendingPlay(null);
      setPendingBans([]);
    }
  }
  const [playAt, setPlayAt] = useState<number | null>(null);
  const desktop = useDesktop();
  const sideways = useSideways();
  // Every goal is noted as it plays, for the full-time replay of the winning one (the results screen reads them).
  useEffect(() => {
    if (view.match.stage === 'play' || view.match.stage === 'shootout') watched.add(snapshot.matchId);
    noteGoal(snapshot.matchId, view.match);
    noteQuestion(snapshot.matchId, view.match, locale);
  }, [snapshot.matchId, view.match, locale]);
  // (The soundtrack is the room shell's; the board's speaker button mutes it with every other sound.)
  const muted = useMuted();
  const countdownHere = view.match.stage === 'deckReveal' || view.match.stage === 'categories';
  // What the board itself reads from the clock, re-rendering only when one of these changes (never on a bare tick):
  // whether each optimistic tap is still inside its window, the connection's slots (held in refs, so re-read with the
  // clock as before), and the countdown of the screens drawn right here.
  const taps = [pendingGuess, pendingCategory, pendingCard, pendingPlay, pendingHome, pendingSkip, ...pendingBans];
  const tick = useClockValue(clock, (now) => {
    return {
      // Your first tap stands for as long as the connection holds it: a second one would show another result for an
      // answer the server may already have taken. Refused, it is let go.
      lost: pendingAnswer !== null && room.isSlotPending(answerSlot(pendingAnswer)) && !room.isSlotBusy(answerSlot(pendingAnswer)) ? Math.floor(now / 500) : null,
      answer: pendingAnswer !== null && (room.isSlotPending(answerSlot(pendingAnswer)) || now - pendingAnswer.at < REFUSAL_BLINK_MS),
      // The other taps' windows are read where the patched view below is derived, on the half second (as it always
      // was), and only while one of them can still be open.
      half: taps.some((tap) => tap !== null && now - tap.at < OPTIMISTIC_MS + 500) ? Math.floor(now / 500) : null,
      // The bans to show at once: out right now, or just tapped. One held by the connection but not out (its answer
      // never came, or a transient error) shows as not made: the card stays open, and a tap retries that same command.
      bans: pendingBans.filter((ban) => {
        const busy = room.isSlotBusy(`ban:${ban.id}`);
        return busy || (now - ban.at < OPTIMISTIC_MS && !room.isSlotPending(`ban:${ban.id}`));
      }).map((ban) => ban.id).join('|'),
      timeLeft: countdownHere && view.match.advanceAt !== null ? Math.max(0, Math.ceil((view.match.advanceAt - now) / 1000)) : null,
      cover: playAt !== null && now - playAt < KICKOFF_COVER_MS,
    };
  });
  const answerPending = !!(view.match.mcq && view.match.battleStep === 'mcq' && view.match.mcq.answers.player === null
    && pendingAnswer?.key === view.match.mcq.key && tick.answer
    && pendingAnswer.index !== view.match.mcq.firstMiss.player
    // An option a 50/50 hid after the tap can never lock: the remaining options must stay tappable.
    && !view.match.mcq.hidden.player.includes(pendingAnswer.index));
  const state = useMemo(() => {
    const now = clock.now();
    const open = (tap: { at: number } | null) => tap !== null && now - tap.at < OPTIMISTIC_MS;
    // Older replicas may still send a priced hand during rollout. Legacy playstyles use round windows.
    let m = view.match;
    if (m.windowMode === 'question' && (m.deck.player.length || m.deck.opponent.length)) {
      m = { ...m, deck: { player: [], opponent: [] }, played: { player: [], opponent: [] }, used: { player: [], opponent: [] }, cardEvents: [] };
    }
    if (m.mcq && answerPending && pendingAnswer && !m.mcq.hidden.player.includes(pendingAnswer.index)) {
      m = { ...m, mcq: { ...m.mcq, answers: { ...m.mcq.answers, player: pendingAnswer.index }, answeredAt: { ...m.mcq.answeredAt, player: pendingAnswer.at }, mine: pendingAnswer.instant ? instantResult(view.tapCheck ?? view.answerCheck, m.mcq.key, pendingAnswer.index) : undefined } };
    }
    if (m.numeric && !m.numeric.result && m.numeric.guesses.player.value === null && pendingGuess?.key === m.numeric.key
      && open(pendingGuess)) {
      m = { ...m, numeric: { ...m.numeric, guesses: { ...m.numeric.guesses, player: { value: pendingGuess.value, lockedAtMs: null } } } };
    }
    // The attacker's category tap: the picked category shows at once (the server's own "shown" step follows it).
    const tapped = m.battleStep === 'category' && pendingCategory?.round === m.round && open(pendingCategory)
      && !m.usedCategories.player.includes(pendingCategory.id)
      ? m.categories.player.find((category) => category.id === pendingCategory.id)
      : undefined;
    if (tapped) {
      m = { ...m, battleStep: 'categoryShown', roundCategory: tapped, usedCategories: { ...m.usedCategories, player: [...m.usedCategories.player, tapped.id] } };
    }
    // The blind pick: the hand closes at once (the hand shows while choice.player is undefined).
    if (m.battleStep === 'cards' && m.choice.player === undefined && pendingCard?.duel === m.duelNo && open(pendingCard)) {
      m = { ...m, choice: { ...m.choice, player: pendingCard.card } };
    }
    // A reaction or live card: played.player disables the hand at once (cardBlocker: one card per question).
    if ((m.battleStep === 'reveal' || m.battleStep === 'mcq') && pendingPlay?.duel === m.duelNo
      && open(pendingPlay) && !m.played.player.includes(pendingPlay.card)) {
      m = { ...m, played: { ...m.played, player: [...m.played.player, pendingPlay.card] } };
    }
    // A draft ban shows at once (the ✕ lands under the finger).
    const d = m.draft;
    if (m.stage === 'draft' && d?.step === 'ban' && tick.bans) {
      const mine = draftBans(d, 'player');
      const shown = [...mine, ...tick.bans.split('|').filter((id) => !mine.includes(id))].slice(0, DRAFT_BANS);
      if (shown.length > mine.length) m = { ...m, draft: { ...d, bans: { ...d.bans, player: shown } } };
    }
    // Asked to move on.
    if (pendingSkip?.seq === m.seq && open(pendingSkip) && skippable(m) && !hasSkipped(m, 'player')) {
      m = { ...m, skips: { seq: m.seq, by: { player: true, opponent: hasSkipped(m, 'opponent') } } };
    }
    // Home Advantage's category choice shows at once.
    if (m.battleStep === 'reveal' && pendingHome?.duel === m.duelNo && open(pendingHome) && m.homeCategoryId === null) {
      m = { ...m, homeCategoryId: pendingHome.id };
    }
    return m;
    // `tick.half` re-derives it on the half second while a tap's window can still close.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view.match, view.tapCheck, view.answerCheck, pendingAnswer, pendingGuess, pendingCategory, pendingCard, pendingPlay, pendingHome, pendingSkip, answerPending, clock, tick.half, tick.bans]);
  const timeLeft = tick.timeLeft;
  const send = room.send;
  // The board stays on your first tap, so a lost one is sent again without waiting for another tap.
  // The pause holds across errors: a busy or rate-limited server puts the answer straight back here, and an immediate
  // resend would turn that into a loop.
  const { resendRetained } = room;
  const answerSentAt = useRef(0);
  const trace = useAnswerTrace({ matchId: snapshot.matchId, match: view.match, nowMs: room.nowMs, error, refused: room.refused ?? null, resentOnConnect: room.resentOnConnect });
  const answersCloseAt = view.match.mcq && Math.max(view.match.mcq.deadline, view.match.advanceAt ?? 0);
  useEffect(() => {
    const left = (answersCloseAt ?? 0) - clock.now();
    if (tick.lost === null || !answerPending || left <= 0) return;
    if (performance.now() - answerSentAt.current < (left < LAST_TRIES_MS ? LAST_RETRY_MS : ANSWER_RETRY_MS)) return;
    answerSentAt.current = performance.now();
    if (room.connected) trace.resent();
    resendRetained();
  }, [tick.lost, answerPending, answersCloseAt, clock, resendRetained, trace, room.connected]);
  const answer = (index: number, questionId: string) => {
    if (state.mcq?.question.id !== questionId) return;
    // A second tap while the first is in flight or locked is ignored (the server would refuse it).
    if (answerPending || !canAnswer(state.mcq, index)) return;
    const { key, startedAt, deadline, squeeze } = state.mcq;
    // The server's time now, not the clock's last tick.
    const at = Math.max(room.nowMs(), startedAt);
    // An answer that may arrive too late shows no result before the server's own.
    const instant = surelyInTime(deadline - (squeeze?.player ?? 0) - at, (state.advanceAt ?? deadline) - deadline);
    setPendingAnswer({ key, index, at, instant });
    answerSentAt.current = performance.now();
    trace.sent();
    send({ type: 'answer', key, index });
  };
  // What the rival is doing right now, ahead of the state that will say so (hints named after the open question).
  const { rival, signal } = room;
  const opponentAnswered = view.opponentAnswered || (!!view.match.mcq && rival.answered === view.match.mcq.key);
  const opponentResult = view.opponentResult ?? (view.match.battleStep === 'mcq' && view.match.mcq && rival.result?.key === view.match.mcq.key ? rival.result : null);
  const opponentGuessed = view.opponentGuessed || (!!view.match.numeric && rival.guessed === view.match.numeric.key);
  const opponentTyping = !!view.match.numeric && rival.typing === view.match.numeric.key;
  const opponentTouch = view.match.battleStep === 'category' && view.match.possession.attacker === 'opponent' && rival.touch?.key === view.match.round
    ? rival.touch.categoryId
    : null;
  const { round } = view.match;
  const numericKey = view.match.numeric?.key ?? null;
  const touchCategory = useCallback((categoryId: string | null) => signal({ kind: 'touch', key: round, categoryId }), [signal, round]);
  const typing = useCallback(() => { if (numericKey !== null) signal({ kind: 'typing', key: numericKey }); }, [signal, numericKey]);
  const skipAhead = view.canSkip ? () => {
    if (!skippable(state) || hasSkipped(state, 'player')) return;
    if (room.isSlotPending(`skip:${state.seq}`)) { room.resendRetained(); return; }
    setPendingSkip({ seq: state.seq, at: clock.now() });
    send({ type: 'skip', seq: state.seq });
  } : undefined;
  // The leave question belongs to the stage it was asked in, and goes once the match is decided: a yes to it then would
  // turn a finished match into a forfeit.
  const [leaveAsked, setLeaveAsked] = useState<MatchState['stage'] | null>(null);
  const lastGoalIn = state.stage === 'play' && state.battleStep === 'outcome' && state.outcome?.roundOver === true
    && state.round + 1 >= MATCH_ROUNDS && state.score.player !== state.score.opponent;
  const decided = !!state.shootout?.winner || lastGoalIn;
  const leaving = leaveAsked === state.stage && !decided;
  const stage = state.stage;
  const askToLeave = useCallback(() => { if (!decided) setLeaveAsked(stage); }, [decided, stage]);

  // Round one opens on the 3D pitch, not on an empty field while its scene starts: after a coin toss seen here, the
  // toss stays up until the scene has drawn (capped), then the board shows.
  const [tossSeen, setTossSeen] = useState(false);
  if (state.stage === 'lineup' && !tossSeen) setTossSeen(true);
  if (state.stage === 'play' && playAt === null) setPlayAt(clock.now());
  const [scenePainted, setScenePainted] = useState(false);
  const playing = useRef(false);
  useEffect(() => {
    playing.current = state.stage === 'play';
  }, [state.stage]);
  useEffect(() => {
    const on = () => { if (playing.current) setScenePainted(true); };
    window.addEventListener(ZONE_3D_PAINTED, on);
    return () => window.removeEventListener(ZONE_3D_PAINTED, on);
  }, []);
  // Kick-off: heard only when it happens here, not on a page opened in the middle of a match.
  useSoundOn(tossSeen && state.stage === 'play' ? 'kick-off' : null, 'whistle');
  const webgl = useWebGL();
  const coverKickoff = tossSeen && webgl === true && state.stage === 'play' && state.round === 0 && roundOpening(state)
    && !scenePainted && playAt !== null && tick.cover;
  // The coin toss, in one place from its own stage through the cover (the same toss, not a second one starting over).
  const tossLayer = state.stage === 'lineup' || coverKickoff;
  // On the board the notices sit under its HUD, whose height changes with the playstyles and effects.
  const noticeInStage = state.stage === 'play' && !tossLayer;
  const notices = (
    <div className="flex flex-col items-center gap-2 px-4">
      <GameConnectionIndicator inline />
      <IdleWarning at={view.idleForfeitAt} text={c.room.idleWarning} />
    </div>
  );

  // The play screen has its own speaker button; every other screen with the soundtrack on shows this one (not the versus screen: the rival's flag is there).
  const speaker = state.stage !== 'fulltime' && !(SEASON_3_ENABLED && state.stage === 'showdown') && (
    <MatchHudIconButton onClick={() => toggleMute()} aria-label={muted ? c.stage.unmute : c.stage.mute} className="fixed left-3 top-3 z-[80] sm:left-4 sm:top-4" data-zm-mute>
      {muted ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
    </MatchHudIconButton>
  );

  // Full time may open with the winner's celebration: its stage is fetched during the match, not at the whistle.
  const winScene = hasMoment([view.loadouts?.you.moments, view.loadouts?.them.moments], 'kickoffWon');
  useEffect(() => { if (winScene) preloadSceneKit(); }, [winScene]);

  // A match stored before loadouts were removed still waits for one: send an empty one (the server ignores it).
  const legacyLoadoutSent = useRef(false);
  useEffect(() => {
    if (view.phase !== 'loadout' || view.loadoutIn.you || legacyLoadoutSent.current) return;
    legacyLoadoutSent.current = true;
    send({ type: 'loadout', cards: [] });
  }, [view.phase, view.loadoutIn.you, send]);

  if (view.phase === 'loadout') {
    return (
      <ScreenFrame wide>
        <div className="flex min-h-[calc(100dvh-1.5rem)] flex-col items-center justify-center gap-2 text-center" data-zm-room="loadout">
          <div className="text-2xl text-white" style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 700 }}>
            {view.loadoutIn.them ? c.room.kickOff : fill(c.room.waitingFor, { name: seats.opponent.name })}
          </div>
        </div>
        {speaker}
      </ScreenFrame>
    );
  }

  let body = null;
  // Season 3: the room's stadium (its backdrop, ZoneMatchStadium) plays the found → VS reveal behind a clear board.
  const sceneStage = SEASON_3_ENABLED && (state.stage === 'showdown' || state.stage === 'idle');
  if (sceneStage) {
    body = null;
  } else if (state.stage === 'showdown' || state.stage === 'idle') {
    body = (
      <ShowdownScreen
        playerUsername={seats.player.name}
        playerAvatar=""
        opponentUsername={seats.opponent.name}
        opponentAvatar=""
        matchType="ranked"
        onComplete={() => {}}
        renderCharacter={showdownFullBody}
        playerInfo={{ username: seats.player.name, avatar: '', avatarCustomization: seats.player.avatarCustomization, tier: tierFromRp(0) }}
        opponentInfo={{ username: seats.opponent.name, avatar: '', avatarCustomization: seats.opponent.avatarCustomization, tier: tierFromRp(0) }}
      />
    );
  } else if (state.stage === 'deckReveal') {
    // Only a match stored before helplines replaced loadouts is still at this step.
    body = (
      <ScreenFrame wide>
        <DeckReveal decks={state.deck} seats={seats} timeLeft={timeLeft} />
      </ScreenFrame>
    );
  } else if (state.stage === 'draft' && state.draft) {
    const draft = state.draft;
    body = (
      <ZoneNow>{(now) => (
        <ScreenFrame wide="full">
          <ZoneMatchDraft draft={draft} deadline={state.advanceAt} now={now} categories={view.categories} seats={seats}
            skip={skipAhead && skippable(state) ? { you: hasSkipped(state, 'player'), them: hasSkipped(state, 'opponent'), onSkip: skipAhead } : null}
            onBan={(categoryId) => {
              if (draft.step !== 'ban') return;
              // The connection still holds this ban (retained after a drop): retry that one, as itself.
              const slot = `ban:${categoryId}`;
              if (room.isSlotPending(slot)) {
                if (!room.isSlotBusy(slot)) room.resendRetained();
                return;
              }
              const mine = draftBans(draft, 'player');
              if (mine.length >= DRAFT_BANS || mine.includes(categoryId)) return;
              setPendingBans((bans) => [...bans.filter((ban) => ban.id !== categoryId), { id: categoryId, at: now }]);
              send({ type: 'ban', categoryId });
            }}
          />
        </ScreenFrame>
      )}</ZoneNow>
    );
  } else if (state.stage === 'categories') {
    body = (
      <ScreenFrame wide>
        <CategoriesReveal categories={state.categories} seats={seats} timeLeft={timeLeft} chosen={!!view.chosenCategories && !state.draft?.hands} />
      </ScreenFrame>
    );
  } else if (state.stage === 'lineup') {
    body = null;
  } else if (state.stage === 'shootout') {
    body = (
      <ZoneMatchShootout
        opponentAnswered={opponentAnswered}
        opponentResult={opponentResult}
        onSkip={skipAhead}
        state={state}
        player={seats.player}
        opponent={seats.opponent}
        onQuit={askToLeave}
        onAnswer={answer}
      />
    );
  } else if (state.stage === 'play') {
    body = (
      <>
      <ZoneMatchStage
        opponentAnswered={opponentAnswered}
        opponentResult={opponentResult}
        opponentGuessed={opponentGuessed}
        opponentTyping={opponentTyping}
        opponentTouch={opponentTouch}
        onTouchCategory={touchCategory}
        onTyping={typing}
        onSkip={skipAhead}
        notice={noticeInStage ? notices : null}
        state={state}
        player={seats.player}
        opponent={seats.opponent}
        muted={muted}
        onToggleMute={() => toggleMute()}
        onQuit={askToLeave}
        onAnswer={answer}
        onGuess={(value) => {
          if (!state.numeric || state.numeric.guesses.player.value !== null) return;
          setPendingGuess({ key: state.numeric.key, value, at: clock.now() });
          send({ type: 'guess', key: state.numeric.key, value });
        }}
        onChooseCard={(card) => {
          // One command per duel slot: while the connection holds it, a second tap must not re-show a different pick.
          if (state.choice.player !== undefined) return;
          if (room.isSlotPending(`card:${state.duelNo}`)) { room.resendRetained(); return; }
          setPendingCard({ duel: state.duelNo, card, at: clock.now() });
          send({ type: 'card', duel: state.duelNo, card });
        }}
        onLiveCard={(card) => {
          if (!state.mcq || state.played.player.length > 0) return;
          setPendingPlay({ duel: state.duelNo, card, at: clock.now() });
          send({ type: 'live', duel: state.duelNo, key: state.mcq.key, card });
        }}
        onReaction={(card) => {
          if (state.played.player.length > 0) return;
          if (room.isSlotPending(`reaction:${state.duelNo}`)) { room.resendRetained(); return; }
          setPendingPlay({ duel: state.duelNo, card, at: clock.now() });
          send({ type: 'reaction', duel: state.duelNo, card });
        }}
        onHomeCategory={(categoryId) => {
          if (room.isSlotPending(`home:${state.duelNo}`)) { room.resendRetained(); return; }
          setPendingHome({ duel: state.duelNo, id: categoryId, at: clock.now() });
          send({ type: 'home', duel: state.duelNo, categoryId });
        }}
        onPickCategory={(categoryId) => {
          // One pick per round: while the connection holds this round's command (unsettled, unrefused), a second
          // tap must not gray a tile the server will never receive — the connection is the truth, not a timer.
          if (state.usedCategories.player.includes(categoryId)) return;
          // A held slot means the first pick is still in flight (or retained after a drop): a re-tap nudges the
          // retained retry — same id, same payload — rather than vanishing.
          if (room.isSlotPending(`category:${state.round}`)) { room.resendRetained(); return; }
          setPendingCategory({ round: state.round, id: categoryId, at: clock.now() });
          send({ type: 'category', round: state.round, categoryId });
        }}
      />
      </>
    );
  }
  return (
    <ZoneClockContext.Provider value={clock}>
    <ZoneLoadoutsContext.Provider value={view.loadouts ?? null}>
    <ZoneMatchSeedContext.Provider value={seedOf(snapshot.matchId)}>
    <div className={sceneStage ? 'min-h-dvh text-white' : 'min-h-dvh bg-surface-page text-white'} data-zm-stage={state.stage} data-zm-step={state.battleStep}>
      {webgl && <StadiumPreload />}
      {body}
      {state.stage !== 'play' && speaker}
      {tossLayer && (
        // The whole screen, outside the room shell's column (owner 2026-12-21); the speaker stays above it.
        <div className={cn('fixed inset-0 z-[70] overflow-y-auto overflow-x-hidden', state.stage !== 'lineup' && 'bg-surface-page')} data-zm-kickoff-cover={state.stage === 'lineup' ? undefined : true}>
          <ZoneNow>{(now) => {
            const lineup = state.stage === 'lineup';
            const msLeft = state.advanceAt === null ? null : state.advanceAt - now;
            return (
              <CoinToss kickoff={state.kickoff} seats={seats} timeLeft={lineup ? (msLeft === null ? null : Math.max(0, Math.ceil(msLeft / 1000))) : 0}
                msLeft={lineup ? msLeft : 0} yourFace={view.you === 0 ? 'heads' : 'tails'} />
            );
          }}</ZoneNow>
        </div>
      )}
      {/* Above the coin toss, clear of the score and the clock. In penalties: under the pips and who shoots while a
          question is open, out of sight for the few seconds of the speed verdict, at the foot for the kick itself. */}
      {!noticeInStage && (
        <div className={cn('pointer-events-none fixed inset-x-0 z-[75]',
          state.stage !== 'shootout' ? 'top-[calc(env(safe-area-inset-top,0px)+76px)]'
            : state.shootout?.step === 'mcq' ? 'top-[calc(env(safe-area-inset-top,0px)+144px)]'
              : state.shootout?.step === 'battle' ? 'invisible top-0'
                : 'bottom-[calc(env(safe-area-inset-bottom,0px)+16px)]')}
        >
          {notices}
        </div>
      )}
      {/* Only while the two players are on the pitch: not over the bans, the categories or the coin toss. */}
      {!host && (state.stage === 'play' || state.stage === 'shootout') && !tossLayer && <MatchEmotes source="room" matchId={snapshot.matchId} place={emotePlaceOf(state)} selfUserId={snapshot.me.userId} covered={state.stage === 'shootout' && state.shootout?.step === 'intro'} spot={emoteSpot(!desktop && !sideways, sideways)} />}
      <LeaveMatchModal open={leaving} onStay={() => setLeaveAsked(null)} onForfeit={room.leave} karma={karma} />
      {(state.stage === 'showdown' || state.stage === 'idle') && <KarmaVersus karma={karma} you={seats.player.name} rival={seats.opponent.name} />}
      {state.stage !== 'fulltime' && <KarmaVoteNotice karma={karma} />}
    </div>
    </ZoneMatchSeedContext.Provider>
    </ZoneLoadoutsContext.Provider>
    </ZoneClockContext.Provider>
  );
}

/** Matches played out on this tab's board. */
const watched = new Set<string>();

function Results({ view, snapshot, onRoom, onExit }: { view: ZoneMatchServerView; snapshot: RoomStatePayload; onRoom: () => void; onExit: () => void }) {
  const router = useRouter();
  const [marked] = useState(() => isZoneQueuedMatch(snapshot.matchId));
  const host = useRoomHost();
  const stakes = useRankStakes('room', snapshot.matchId, !host);
  const seats = seatsOf(snapshot, view.you, stakes);
  const friendId = host ? undefined : seatFriendId(snapshot.seats.find((s) => s.seat === (view.you === 0 ? 1 : 0)), snapshot.me.userId);
  const verdict = view.end ? { winner: view.end.winner === 'you' ? ('player' as const) : view.end.winner === 'them' ? ('opponent' as const) : null, reason: view.end.reason } : undefined;
  // A queued match goes back into the queue; a friends room goes back to its room for a rematch.
  const toQueue = () => router.push('/ranked2');
  // Season 3: a queue match that was rated shows what it did to the player's Quiz Match rank. Nothing is drawn for an
  // unrated match (a friends room, or Quiz Match's ranked switch off: the server answers "unrated").
  const { locale } = useLocale();
  const rank = useRankResult(snapshot.matchId, SEASON_3_ENABLED && !host);
  // A friends room has its lobby to go back to; a queue match has none (also when reopened in another tab, with no mark there).
  const queued = snapshot.lobbyId === null || marked || !!stakes || (!!rank && rank.state !== 'unrated');
  const asked = useMemo(() => questionsSeen(snapshot.matchId).map((q) => ({ refId: q.id, label: q.prompt })), [snapshot.matchId]);
  // Undefined until the server has said so.
  const rated = !queued || rank?.state === 'unrated' ? false : rank ? true : undefined;
  const emotes = useSeatEmotes({ source: 'room', matchId: snapshot.matchId, place: (verdict ? verdict.winner === 'player' : view.match.score.player > view.match.score.opponent) ? 'won' : 'lost', selfUserId: snapshot.me.userId, enabled: !host });
  // Full time opens on the winning goal, replayed (a match decided on the score, whose goal was seen here).
  const winner = verdict ? verdict.winner : fullTimeWinner(view.match);
  const goals = goalsOf(snapshot.matchId);
  const bestRow = view.best?.you;
  const bestCategory = bestRow && [...view.match.categories.player, ...view.match.categories.opponent, ...view.categories].find((category) => category.id === bestRow.categoryId);
  const best = bestRow && bestCategory ? { category: bestCategory, answered: bestRow.answered, correct: bestRow.correct } : null;
  // The final whistle, once, for a match this tab was watching (not a result opened later).
  useEffect(() => { if (watched.delete(snapshot.matchId)) playSfx('whistle'); }, [snapshot.matchId]);
  const replayGoal = useMemo(() => {
    const { player: mine, opponent: theirs } = view.match.score;
    const winner = verdict ? verdict.winner : mine === theirs ? null : mine > theirs ? ('player' as const) : ('opponent' as const);
    return SEASON_3_ENABLED ? winningGoal(goalsOf(snapshot.matchId), view.match, winner, !verdict || verdict.reason === 'score') : null;
    // The verdict is derived from view.end.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [snapshot.matchId, view.match, view.end]);
  return (
    <ZoneLoadoutsContext.Provider value={view.loadouts ?? null}>
    <ZoneMatchSeedContext.Provider value={seedOf(snapshot.matchId)}>
    <GoalReplayGate moment={replayGoal} player={seats.player} opponent={seats.opponent}>
    <WinSceneGate winner={winner} player={seats.player} opponent={seats.opponent}>
    <FullTime
      rankResult={host ? host.result : <>
        {rank && rank.state !== 'unrated' ? (
          <div className="flex justify-center px-4" data-zm-rank-result={rank.state}>
            <RankResultPanel animateRank className="w-full max-w-md" result={rank} locale={locale} returnTo="/ranked2" />
          </div>
        ) : null}
        <ReportFlag target={{ game: 'zone-match', place: 'room', context: snapshot.matchId }} locale={locale} items={asked} className="mx-auto" />
      </>}
      shirt={host ? null : <SaveForShirt ranked={rated} paying={!rank || rank.state === 'pending'} className="mx-auto max-w-[498px]" />}
      offer={host ? null : <WithoutShirt ranked={rated}><ResultOffer rivalToxic={view.match.score.opponent > 0 && isToxicGoal(view.loadouts?.them?.celebration ?? '')} rivalLook={seats.opponent.avatarCustomization} /></WithoutShirt>}
      emotes={host ? undefined : emotes}
      state={view.match}
      player={seats.player}
      opponent={{ ...seats.opponent, friendId }}
      goals={goals}
      best={best}
      rematchOf={!host && queued && (verdict?.reason ?? 'score') === 'score' ? snapshot.matchId : null}
      onPlayAgain={host ? onExit : queued ? toQueue : onRoom}
      playAgainLabel={queued && !host ? 'findNew' : 'rematch'}
      nextLabel={host?.exitLabel}
      onExit={host ? undefined : onExit}
      verdict={verdict}
    />
    </WinSceneGate>
    </GoalReplayGate>
    </ZoneMatchSeedContext.Provider>
    </ZoneLoadoutsContext.Provider>
  );
}

export function zoneMatchCancelled(view: ZoneMatchServerView, locale: string): readonly [string, string] | null {
  if (view.cancelReason !== 'idle') return null;
  const { room } = zoneMatchCopy(locale);
  return [room.idleCancelledTitle, room.idleCancelledText];
}

export const zoneMatchScreens: RoomGameScreens<ZoneMatchServerView, ZoneMatchCommand> = {
  brand: (locale) => zoneMatchCopy(locale).brand,
  ...(SEASON_3_ENABLED ? { ReadyGate: ZoneMatchReadyGate, backdrop: { shows: zoneStadiumShows, Scene: ZoneMatchStadium } } : {}),
  Board: ({ view, snapshot, room, error }) => <ZoneMatchBoard view={view} snapshot={snapshot} room={room} error={error} />,
  Results: (props) => <Results {...props} />,
  wide: () => true,
  // The draft's pool of big cards fills a desktop (its ScreenFrame sets the width).
  full: (view) => view.phase === 'match' && view.match.stage === 'draft',
  cancelled: zoneMatchCancelled,
};

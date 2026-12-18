'use client';

/**
 * Zone match (Ranked 2.0 beta) as a room game: the server runs the match (backend games/zone-match) and sends each
 * seat its view, already turned round so this seat is always "player" and with what it can't know yet left out. The
 * screens are the prototype's own, drawn from that view; every action goes to the server as a command naming the
 * moment it is for (the duel, the question, the round).
 */

import { useLocale } from '@/contexts/LocaleContext';
import { RankResultChip } from '@/features/online-kit/RankResultPanel';
import { useRankResult } from '@/features/online-kit/useRankResult';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/lib/queries/queryKeys';
import { useStoreWallet } from '@/lib/queries/store.queries';
import { useAuthStore } from '@/stores/auth.store';
import { fill, zoneMatchCopy } from './zoneMatch.copy';
import { useZoneCopy } from './useZoneCopy';
import type { RoomClientRules } from '@/features/room/useRoomConnection';
import type { RoomConnection, RoomGameScreens } from '@/features/wordgames/RoomGameShell';
import type { RoomStatePayload } from '@/lib/realtime/socket.types';
import { SEASON_3_ENABLED } from '@/lib/config';
import { ShowdownScreen } from '@/components/ShowdownScreen';
import { tierFromRp } from '@/utils/rankedTier';
import { useZoneItemsSync } from './api/zoneItems';
import { ZoneLoadoutsContext, ZoneMatchSeedContext, type ZoneSeatLoadouts } from './zoneMatch.loadouts';
import { seedOf } from '@/features/locker-games/shuffle';
import { CoinToss } from './ZoneMatchCoinToss';
import { DeckReveal } from './ZoneMatchCards';
import { CategoriesReveal } from './ZoneMatchCategories';
import { ZoneMatchDraft } from './ZoneMatchDraft';
import { ZONE_QUEUED_MATCH_KEY } from './ZoneMatchQueueScreen';
import { FullTime, ScreenFrame, showdownFullBody } from './ZoneMatchPrototype';
import { ZoneMatchShootout } from './ZoneMatchShootout';
import { ZoneMatchStage, type ZoneMatchSeat } from './ZoneMatchStage';
import { ZONE_3D_PAINTED } from './zoneMatch3d.clock';
import { GoalReplayGate, winningGoal } from './ZoneMatchGoalReplay';
import { goalsOf, noteGoal } from './zoneMatch.replay';
import { Volume2, VolumeX } from 'lucide-react';
import { MatchHudIconButton } from '@/features/possession/components/MatchHudPrimitives';
import { isMuted, playBgm, stopBgm, toggleMute } from '@/lib/sounds/gameSounds';
import { useWebGL } from './zoneMatch3d.webgl';
import { ZoneMatchReadyGate, ZoneMatchStadium, zoneStadiumShows } from './ZoneMatchReadyGate';
import { canAnswer } from './zoneMatch.answer';
import { createZoneClock, useClockValue, useZoneTime, ZoneClockContext, ZoneNow, type ZoneClock } from './zoneMatch.clock';
import type { CardId } from './zoneMatch.cards';
import type { HelplineWallet } from './ZoneMatchHandUI';
import type { Category, MatchState } from './zoneMatch.machine';

/** The server's view of the match for this seat (backend zone-match.engine viewOf). */
export interface ZoneMatchServerView {
  phase: 'loadout' | 'match' | 'over' | 'cancelled';
  deadline: number;
  you: number;
  rounds: number;
  loadoutIn: { you: boolean; them: boolean };
  match: MatchState;
  opponentAnswered: boolean;
  opponentGuessed: boolean;
  question: { prompt: string; options: string[] } | null;
  categories: Category[];
  end: { winner: 'you' | 'them' | null; reason: 'score' | 'left' | 'idle' } | null;
  /** A cancelled match: 'idle' when both seats stayed silent too long (absent on older servers). */
  cancelReason?: 'idle' | 'players' | null;
  /** When you forfeit for sending nothing (the server's idle limit); null outside the match. */
  idleForfeitAt?: number | null;
  /** Helplines cost coins in this match (engine version 2); a match begun before that plays them free. */
  helplinesPaid?: boolean;
  /** The players drafted their categories (engine version 4). */
  chosenCategories?: boolean;
  /** Season 3 items (engine version 5): each seat plays its own owned picks (used up from its bag, no coins). */
  items?: boolean;
  /** Version 5: both seats' celebration, tifo and picks (theirs from the coin toss on). */
  loadouts?: ZoneSeatLoadouts;
}

export type ZoneMatchCommand =
  /** Legacy: only a match stored before loadouts were removed still waits for one (its cards are ignored). */
  | { type: 'loadout'; cards: CardId[] }
  | { type: 'ban'; categoryId: string }
  | { type: 'draftPick'; turn: number; categoryId: string }
  | { type: 'category'; round: number; categoryId: string }
  | { type: 'card'; duel: number; card: CardId | null }
  | { type: 'reaction'; duel: number; card: CardId }
  | { type: 'live'; duel: number; key: number; card: CardId }
  | { type: 'home'; duel: number; categoryId: string }
  | { type: 'answer'; key: number; index: number }
  | { type: 'guess'; key: number; value: number };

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
        return 'ban';
      case 'draftPick':
        return `draftPick:${c.turn}`;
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
      default:
        return `${c.type}:${c.duel}`;
    }
  },
  settled: (raw, c) => {
    const v = raw as Partial<ZoneMatchServerView>;
    const m = v.match;
    if (c.type === 'loadout') return v.phase !== 'loadout' || !!v.loadoutIn?.you;
    if (!m || v.phase !== 'match') return true;
    switch (c.type) {
      case 'ban':
        return m.stage !== 'draft' || m.draft?.step !== 'ban' || m.draft.bans.player !== null;
      case 'draftPick':
        return m.stage !== 'draft' || m.draft?.step !== 'pick' || m.draft.turn !== c.turn;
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
    }
  },
};

/** At most this long the coin toss stays over round one while the match scene draws its first frame. */
const KICKOFF_COVER_MS = 2500;

/** How long before an idle forfeit the warning shows. */
const IDLE_WARNING_S = 45;

function seatsOf(snapshot: RoomStatePayload, you: number): { player: ZoneMatchSeat; opponent: ZoneMatchSeat } {
  const at = (seat: number): ZoneMatchSeat => {
    const s = snapshot.seats.find((x) => x.seat === seat);
    // The server sends the form newest first; the card reads it oldest first.
    return {
      name: s?.username ?? '—', avatarCustomization: s?.avatarCustomization ?? null, rankPoints: null, form: s?.form?.slice().reverse(), clubId: s?.clubId ?? null,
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

/** Silent for a long time: say so before the server forfeits the match. */
function IdleWarning({ at, text, inline }: { at: number | null | undefined; text: string; inline?: boolean }) {
  const left = useZoneTime((now) => {
    const s = at ? Math.ceil((at - now) / 1000) : null;
    return s !== null && s <= IDLE_WARNING_S && s > 0 ? s : null;
  });
  if (left === null) return null;
  return (
    <div className={inline ? "pointer-events-none mt-2 flex justify-center px-2" : "pointer-events-none fixed inset-x-0 top-[calc(env(safe-area-inset-top,0px)+76px)] z-[60] flex justify-center px-4"} data-zm-idle-warning>
      <div className="rounded-2xl bg-brand-orange px-3 py-1 text-center text-xs font-black uppercase text-black sm:text-sm shadow-lg" style={{ fontFamily: "'Poppins', sans-serif" }}>
        {fill(text, { s: left })}
      </div>
    </div>
  );
}

/** Refreshes that land together (a spend and its refusal, a burst of them) go out as one, after this quiet spell. */
const ITEM_REFRESH_DEBOUNCE_MS = 800;

/**
 * Which refresh a change on the board calls for: a coin-priced match (v2/v4) re-reads the wallet when one of its
 * helplines was charged or refused for lack of coins; an items match (v5) re-reads the bag (here and in the other
 * tabs) when one was used up or refused as not owned. Nothing else — an answer refused, a stale command — touches them.
 */
export function itemRefreshFor(items: boolean, change: { spent: boolean; error: string | null }): 'wallet' | 'locker' | null {
  if (items) return change.spent || change.error === 'helpline_not_owned' ? 'locker' : null;
  return change.spent || change.error === 'insufficient_coins' ? 'wallet' : null;
}

/**
 * The seat's coins for the helpline prices, and the bag kept current while the match spends it. Only on a change that
 * matters (itemRefreshFor), never on the first render (a reload reads them fresh anyway), and debounced.
 */
export function useHelplineWallet(view: ZoneMatchServerView, error: string | null, matchId: string, enabled = true): HelplineWallet {
  const authenticated = useAuthStore((st) => st.status === 'authenticated');
  // v5 shows the server's own picks: the wallet is not needed on the board.
  const wallet = useStoreWallet({ enabled: enabled && !view.items });
  const queryClient = useQueryClient();
  const syncItems = useZoneItemsSync();
  const spent = view.match.used.player.length;
  const items = !!view.items;
  const seen = useRef({ matchId, spent });
  const timer = useRef<number | null>(null);
  useEffect(() => () => { if (timer.current !== null) window.clearTimeout(timer.current); }, []);
  useEffect(() => {
    const before = seen.current;
    seen.current = { matchId, spent };
    if (!authenticated || !enabled) return;
    const kind = itemRefreshFor(items, { spent: before.matchId === matchId && spent > before.spent, error });
    if (!kind) return;
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      timer.current = null;
      if (kind === 'locker') syncItems();
      else void queryClient.invalidateQueries({ queryKey: queryKeys.store.wallet() });
    }, ITEM_REFRESH_DEBOUNCE_MS);
  }, [authenticated, enabled, matchId, spent, error, items, queryClient, syncItems]);
  // A coin-priced match (v2/v4) deals every seat the server's helplines: the tray shows them all (the browser picks
  // of the old prototype no longer filter it). Version 5: the deck is the server's exact picks.
  if (view.items) return { coins: null, guest: !authenticated, opponentAnswered: view.opponentAnswered, allowed: null, items: true };
  return {
    coins: authenticated ? (wallet.data?.coins ?? null) : 0,
    guest: !authenticated,
    opponentAnswered: view.opponentAnswered,
    allowed: null,
  };
}

/**
 * The match board. `walletOverride` (dev storyboard only) stands in for the seat's coins, so a fixture can show the
 * priced, unaffordable and guest helpline chips without reading the store wallet.
 */
export function ZoneMatchBoard({ view, snapshot, room, error, walletOverride }: { view: ZoneMatchServerView; snapshot: RoomStatePayload; room: RoomConnection<ZoneMatchCommand>; error: string | null; walletOverride?: HelplineWallet }) {
  const { c } = useZoneCopy();
  const clock = useServerClock(room);
  const seats = useMemo(() => seatsOf(snapshot, view.you), [snapshot, view.you]);
  const liveWallet = useHelplineWallet(view, error, snapshot.matchId, !walletOverride);
  const helplineWallet = walletOverride ?? liveWallet;
  const noCoins = error === 'insufficient_coins';
  const notOwned = error === 'helpline_not_owned';
  // A helpline the server refused (no coins, not owned any more, or Fog after the other side answered) was never spent.
  const refused = noCoins || notOwned || error === 'rejected';
  // Optimistic input: a tap shows at once; the server's snapshot (which carries the right answer once this seat is
  // locked) takes over a round-trip later. Keyed to the question so a Substitution or the next duel drops it, and
  // time-bound: a command the server never confirmed must not pin the controls — after the window the player can
  // simply tap again (the connection's own retry keeps the first command safe from double counting).
  const OPTIMISTIC_MS = 4_000;
  const [pendingAnswer, setPendingAnswer] = useState<{ key: number; index: number; at: number } | null>(null);
  const [pendingGuess, setPendingGuess] = useState<{ key: number; value: number; at: number } | null>(null);
  // Every other button gets the same instant feedback: a tap patches the view the way the server is about to, and
  // the snapshot takes over a round-trip later. All keyed to their moment and time-bound like the answer overlay.
  const [pendingCategory, setPendingCategory] = useState<{ round: number; id: string; at: number } | null>(null);
  const [pendingCard, setPendingCard] = useState<{ duel: number; card: CardId | null; at: number } | null>(null);
  const [pendingPlay, setPendingPlay] = useState<{ duel: number; card: CardId; at: number } | null>(null);
  const [pendingHome, setPendingHome] = useState<{ duel: number; id: string; at: number } | null>(null);
  const [pendingBan, setPendingBan] = useState<{ id: string; at: number } | null>(null);
  const [pendingDraftPick, setPendingDraftPick] = useState<{ turn: number; id: string; at: number } | null>(null);
  // A helpline the server refused comes straight back to the hand (no optimistic "played" left hiding the chips).
  const [seenRefused, setSeenRefused] = useState(false);
  if (refused !== seenRefused) {
    setSeenRefused(refused);
    if (refused) {
      setPendingPlay(null);
      setPendingBan(null);
      setPendingDraftPick(null);
    }
  }
  const [playAt, setPlayAt] = useState<number | null>(null);
  const draftTurn = view.match.draft?.turn;
  // Every goal is noted as it plays, for the full-time replay of the winning one (the results screen reads them).
  useEffect(() => {
    noteGoal(snapshot.matchId, view.match);
  }, [snapshot.matchId, view.match]);
  // The match soundtrack plays from the first screen of the match to the final whistle, and the board's speaker button
  // mutes it with every other sound.
  const [muted, setMuted] = useState(() => isMuted());
  const musicOn = view.match.stage !== 'fulltime';
  useEffect(() => {
    if (musicOn) playBgm('kickoff');
    else stopBgm(600);
  }, [musicOn]);
  useEffect(() => () => stopBgm(400), []);
  const countdownHere = view.match.stage === 'deckReveal' || view.match.stage === 'categories';
  // What the board itself reads from the clock, re-rendering only when one of these changes (never on a bare tick):
  // whether each optimistic tap is still inside its window, the connection's slots (held in refs, so re-read with the
  // clock as before), and the countdown of the screens drawn right here.
  const taps = [pendingGuess, pendingCategory, pendingCard, pendingPlay, pendingHome, pendingBan, pendingDraftPick];
  const tick = useClockValue(clock, (now) => {
    const pickSlot = `draftPick:${draftTurn}`;
    return {
      answer: pendingAnswer !== null && now - pendingAnswer.at < OPTIMISTIC_MS,
      // The other taps' windows are read where the patched view below is derived, on the half second (as it always
      // was), and only while one of them can still be open.
      half: taps.some((tap) => tap !== null && now - tap.at < OPTIMISTIC_MS + 500) ? Math.floor(now / 500) : null,
      banHeld: room.isSlotPending('ban'),
      banBusy: room.isSlotBusy('ban'),
      pickHeld: draftTurn !== undefined && room.isSlotPending(pickSlot),
      pickBusy: draftTurn !== undefined && room.isSlotBusy(pickSlot),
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
    let m = view.match;
    if (m.mcq && answerPending && pendingAnswer && !m.mcq.hidden.player.includes(pendingAnswer.index)) {
      m = { ...m, mcq: { ...m.mcq, answers: { ...m.mcq.answers, player: pendingAnswer.index } } };
    }
    if (m.numeric && !m.numeric.result && m.numeric.guesses.player.value === null && pendingGuess?.key === m.numeric.key
      && open(pendingGuess)) {
      m = { ...m, numeric: { ...m.numeric, guesses: { ...m.numeric.guesses, player: { value: pendingGuess.value, lockedAtMs: null } } } };
    }
    // The attacker's category tap: the tile grays at once (the component derives tiles from usedCategories).
    if (m.battleStep === 'category' && pendingCategory?.round === m.round && open(pendingCategory)
      && !m.usedCategories.player.includes(pendingCategory.id)) {
      m = { ...m, usedCategories: { ...m.usedCategories, player: [...m.usedCategories.player, pendingCategory.id] } };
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
    // A draft ban or pick shows at once (a pick only on its own turn: the card flies to your row).
    const d = m.draft;
    // Held by the connection but not out (its answer never came, or a transient error): shown as not sent at once.
    // Shown while the command is out (a slow ack must not show a pick that isn't there). One whose answer never came
    // shows nothing: the cards stay open, and a tap retries that same command.
    if (m.stage === 'draft' && d?.step === 'ban' && d.bans.player === null && pendingBan && !(tick.banHeld && !tick.banBusy) && (open(pendingBan) || tick.banBusy)) {
      m = { ...m, draft: { ...d, bans: { ...d.bans, player: pendingBan.id } } };
    }
    if (m.stage === 'draft' && d?.step === 'pick' && pendingDraftPick?.turn === d.turn && !(tick.pickHeld && !tick.pickBusy) && (open(pendingDraftPick) || tick.pickBusy)
      && !d.picks.player.includes(pendingDraftPick.id) && !d.picks.opponent.includes(pendingDraftPick.id)) {
      m = { ...m, draft: { ...d, picks: { ...d.picks, player: [...d.picks.player, pendingDraftPick.id] } } };
    }
    // Home Advantage's category choice shows at once.
    if (m.battleStep === 'reveal' && pendingHome?.duel === m.duelNo && open(pendingHome) && m.homeCategoryId === null) {
      m = { ...m, homeCategoryId: pendingHome.id };
    }
    return m;
    // `tick.half` re-derives it on the half second while a tap's window can still close.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view.match, pendingAnswer, pendingGuess, pendingCategory, pendingCard, pendingPlay, pendingHome, pendingBan, pendingDraftPick, answerPending, clock, tick.half, tick.banHeld, tick.banBusy, tick.pickHeld, tick.pickBusy]);
  const timeLeft = tick.timeLeft;
  const send = room.send;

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
  const webgl = useWebGL();
  const coverKickoff = tossSeen && webgl === true && state.stage === 'play' && state.round === 0 && state.battleStep === 'category'
    && !scenePainted && playAt !== null && tick.cover;
  // The coin toss, in one place from its own stage through the cover (the same toss, not a second one starting over).
  const tossLayer = state.stage === 'lineup' || coverKickoff;

  // The play screen has its own speaker button; every other screen with the soundtrack on shows this one.
  const speaker = musicOn && (
    <MatchHudIconButton onClick={() => setMuted(toggleMute())} aria-label={muted ? c.stage.unmute : c.stage.mute} className="fixed left-3 top-3 z-[80] sm:left-4 sm:top-4" data-zm-mute>
      {muted ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
    </MatchHudIconButton>
  );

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
          <div className="text-2xl uppercase text-white" style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 800 }}>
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
      <ZoneNow>{(now) => {
        // This turn's pick is out: the next tap waits for the server. One whose answer never came (a dropped connection)
        // leaves the cards open once the turn shows still open: any tap then retries that pick, same command id.
        const pickSlot = `draftPick:${draft.turn}`;
        const pickRetained = room.isSlotPending(pickSlot) && !room.isSlotBusy(pickSlot);
        const picking = draft.step === 'pick' && (room.isSlotBusy(pickSlot)
          || (pendingDraftPick?.turn === draft.turn && now - pendingDraftPick.at < OPTIMISTIC_MS && !pickRetained));
        return (
          <ScreenFrame wide="full">
            <ZoneMatchDraft draft={draft} deadline={state.advanceAt} now={now} categories={view.categories} seats={seats} picking={picking}
              onBan={(categoryId) => {
                if (draft.step !== 'ban' || draft.bans.player !== null) return;
                if (room.isSlotPending('ban')) {
                  if (!room.isSlotBusy('ban')) room.resendRetained();
                  return;
                }
                setPendingBan({ id: categoryId, at: now });
                send({ type: 'ban', categoryId });
              }}
              onPick={(categoryId) => {
                // The connection still holds this turn's pick (retained after a drop): retry that one, as itself.
                if (room.isSlotPending(`draftPick:${draft.turn}`)) {
                  if (!room.isSlotBusy(`draftPick:${draft.turn}`)) room.resendRetained();
                  return;
                }
                if (draft.step !== 'pick' || picking) return;
                setPendingDraftPick({ turn: draft.turn, id: categoryId, at: now });
                send({ type: 'draftPick', turn: draft.turn, categoryId });
              }}
            />
          </ScreenFrame>
        );
      }}</ZoneNow>
    );
  } else if (state.stage === 'categories') {
    body = (
      <ScreenFrame wide>
        <CategoriesReveal categories={state.categories} seats={seats} timeLeft={timeLeft} chosen={!!view.chosenCategories} />
      </ScreenFrame>
    );
  } else if (state.stage === 'lineup') {
    body = null;
  } else if (state.stage === 'shootout') {
    body = (
      <ZoneMatchShootout
        opponentAnswered={view.opponentAnswered}
        state={state}
        player={seats.player}
        opponent={seats.opponent}
        onQuit={() => room.leave()}
        onAnswer={(index, questionId) => {
          if (state.mcq?.question.id !== questionId || answerPending || !canAnswer(state.mcq, index)) return;
          setPendingAnswer({ key: state.mcq.key, index, at: clock.now() });
          send({ type: 'answer', key: state.mcq.key, index });
        }}
      />
    );
  } else if (state.stage === 'play') {
    body = (
      <>
      <ZoneMatchStage
        idleWarning={<IdleWarning inline at={view.idleForfeitAt} text={c.room.idleWarning} />}
        opponentAnswered={view.opponentAnswered}
        state={state}
        player={seats.player}
        opponent={seats.opponent}
        muted={muted}
        onToggleMute={() => setMuted(toggleMute())}
        onQuit={() => room.leave()}
        helplineWallet={view.helplinesPaid || view.items ? helplineWallet : undefined}
        onAnswer={(index, questionId) => {
          // A second tap while the first is in flight or locked is ignored (the server would refuse it); a Second Ball
          // retry, or an unconfirmed tap past the window, goes through.
          if (state.mcq?.question.id !== questionId || answerPending || !canAnswer(state.mcq, index)) return;
          setPendingAnswer({ key: state.mcq.key, index, at: clock.now() });
          send({ type: 'answer', key: state.mcq.key, index });
        }}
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
    <div className={sceneStage ? 'min-h-dvh text-white' : 'min-h-dvh bg-surface-page text-white'} data-zm-stage={state.stage} data-zm-step={state.battleStep} data-zm-items={view.items || undefined}>
      {body}
      {state.stage !== 'play' && speaker}
      {tossLayer && (
        <div className={state.stage === 'lineup' ? undefined : 'fixed inset-0 z-[70] bg-surface-page'} data-zm-kickoff-cover={state.stage === 'lineup' ? undefined : true}>
          <ScreenFrame wide>
            <ZoneNow>{(now) => {
              const lineup = state.stage === 'lineup';
              const msLeft = state.advanceAt === null ? null : state.advanceAt - now;
              return (
                <CoinToss kickoff={state.kickoff} seats={seats} timeLeft={lineup ? (msLeft === null ? null : Math.max(0, Math.ceil(msLeft / 1000))) : 0}
                  msLeft={lineup ? msLeft : 0} yourFace={view.you === 0 ? 'heads' : 'tails'} />
              );
            }}</ZoneNow>
          </ScreenFrame>
        </div>
      )}
      {state.stage !== 'play' && <IdleWarning at={view.idleForfeitAt} text={c.room.idleWarning} />}
      {notOwned && (
        <div role="alert" className="pointer-events-none fixed inset-x-0 top-[calc(env(safe-area-inset-top,0px)+76px)] z-[60] flex justify-center px-4" data-zm-not-owned>
          <span className="rounded-full bg-brand-red px-4 py-2 text-sm font-black uppercase text-white shadow-lg" style={{ fontFamily: "'Poppins', sans-serif" }}>
            {c.hand.helplineNotOwned}
          </span>
        </div>
      )}
      {noCoins && (
        <div role="alert" className="pointer-events-none fixed inset-x-0 top-[calc(env(safe-area-inset-top,0px)+76px)] z-[60] flex justify-center px-4" data-zm-no-coins>
          <span className="rounded-full bg-brand-red px-4 py-2 text-sm font-black uppercase text-white shadow-lg" style={{ fontFamily: "'Poppins', sans-serif" }}>
            {c.hand.notEnoughCoins}
          </span>
        </div>
      )}
    </div>
    </ZoneMatchSeedContext.Provider>
    </ZoneLoadoutsContext.Provider>
    </ZoneClockContext.Provider>
  );
}

function Results({ view, snapshot, onRoom, onExit }: { view: ZoneMatchServerView; snapshot: RoomStatePayload; onRoom: () => void; onExit: () => void }) {
  const router = useRouter();
  const seats = seatsOf(snapshot, view.you);
  // Version 5: the bag may have changed at the end (a cancelled match's items, an unused Shuffle Press, come back).
  const syncItems = useZoneItemsSync();
  useEffect(() => {
    if (view.items) syncItems();
  }, [view.items, syncItems]);
  const verdict = view.end ? { winner: view.end.winner === 'you' ? ('player' as const) : view.end.winner === 'them' ? ('opponent' as const) : null, reason: view.end.reason } : undefined;
  const queued = useMemo(() => {
    try {
      return sessionStorage.getItem(ZONE_QUEUED_MATCH_KEY) === snapshot.matchId;
    } catch {
      return false;
    }
  }, [snapshot.matchId]);
  // A queued match goes back into the queue; a friends room goes back to its room for a rematch.
  const toQueue = () => router.push('/ranked2');
  // Season 3: a queue match that was rated shows what it did to the player's Quiz Match rank. Nothing is drawn for an
  // unrated match (a friends room, or Quiz Match's ranked switch off: the server answers "unrated").
  const { locale } = useLocale();
  const rank = useRankResult(snapshot.matchId, SEASON_3_ENABLED && queued);
  // Full time opens on the winning goal, replayed (a match decided on the score, whose goal was seen here).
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
    <FullTime
      rankResult={rank && rank.state !== 'unrated' ? (
        <div className="flex justify-center px-4" data-zm-rank-result={rank.state}>
          <RankResultChip result={rank} locale={locale} returnTo="/ranked2" />
        </div>
      ) : null}
      state={view.match}
      player={seats.player}
      opponent={seats.opponent}
      onPlayAgain={queued ? toQueue : onRoom}
      playAgainLabel={queued ? 'findNew' : 'rematch'}
      onExit={onExit}
      verdict={verdict}
    />
    </GoalReplayGate>
    </ZoneMatchSeedContext.Provider>
    </ZoneLoadoutsContext.Provider>
  );
}

/**
 * Why the match was called off, when it was for inactivity (any other cancel keeps the room's own notice). Only an
 * items match (v5) gives back what was used; coin-priced helplines are not refunded.
 */
export function zoneMatchCancelled(view: ZoneMatchServerView, locale: string): readonly [string, string] | null {
  if (view.cancelReason !== 'idle') return null;
  const { room } = zoneMatchCopy(locale);
  return [room.idleCancelledTitle, view.items ? `${room.idleCancelledText} ${room.idleCancelledRefund}` : room.idleCancelledText];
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

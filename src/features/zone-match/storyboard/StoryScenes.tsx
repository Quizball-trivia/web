'use client';

/**
 * The storyboard's scenes: each draws the REAL Quiz Match component from fixture state — no sockets, no search, no
 * store calls. Match screens go through the real room shell (RoomGameShell → ZoneMatchBoard) on a fake connection
 * whose server clock the scene controls, and each seat sees exactly what the server's seat view (seatView) lets it see.
 */

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useLocale } from '@/contexts/LocaleContext';
import type { RoomStatePayload, RoomStatus } from '@/lib/realtime/socket.types';
import { RoomGameShell, type RoomConnection, type RoomGameScreens } from '@/features/wordgames/RoomGameShell';
import { GameDialog, RankStripView } from '@/features/play/season3/GameDialog';
import { Season3GameCard, type CardEnv } from '@/features/play/season3/Season3Card';
import { buildSeason3Cards } from '@/features/play/season3/season3Cards';
import { MATCH_ROUNDS } from '../zoneMatch.rules';
import { seatView } from '../zoneMatch.view';
import { FullTime } from '../ZoneMatchPrototype';
import { ZoneMatchBoard, zoneMatchScreens, type ZoneMatchCommand, type ZoneMatchServerView } from '../ZoneMatchRoom';
import { SearchStadium3D } from '../search/SearchStadium3D';
import { mysterySeat } from '../search/searchShared';
import { handOffStadium } from '../search/stadiumHandoff';
import type { FutSeat } from '../ZoneMatchFutCard';
import { ZoneMatchAnimationLab } from '../ZoneMatchAnimationLab';
import { API_BASE_URL } from '@/lib/config';
import type { Category } from '../zoneMatch.machine';
import { TifoOverride } from '../zoneMatch.tifos';
import { CATEGORY_ENTRIES, SEATS, buildScene, categoryName, type MatchBuilder, type ZoneCategoryEntry } from './storyboard.fixtures';

export type As = 'you' | 'opponent';

const noop = () => {};

/**
 * The scene's clock: `nowMs` (the fake connection's) reads the time itself; the scene re-renders only when the next
 * frame of its script comes up, as the real room re-renders only on a new snapshot.
 */
function useSceneClock(frames: readonly { at: number }[], base: number, freezeAt: number | undefined) {
  const [start] = useState(() => Date.now());
  const nowMs = useCallback(() => {
    const elapsed = Date.now() - start;
    return base + (freezeAt === undefined ? elapsed : Math.min(elapsed, freezeAt));
  }, [start, base, freezeAt]);
  const frameAt = (elapsed: number) => {
    let index = 0;
    frames.forEach((f, i) => {
      if (f.at <= elapsed) index = i;
    });
    return index;
  };
  const [frame, setFrame] = useState(() => frameAt(0));
  useEffect(() => {
    const tick = () => setFrame(frameAt(Date.now() - start));
    tick();
    const id = window.setInterval(tick, 100);
    return () => window.clearInterval(id);
    // `frameAt` reads `frames`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [start, frames]);
  return { nowMs, frame };
}

// ── Entry ────────────────────────────────────────────────────────────────────

type RankVariant = 'guest' | 'unplaced' | 'placed';

function rankFixture(variant: RankVariant) {
  if (variant === 'guest') return <RankStripView isGuest profile={undefined} world={null} />;
  const base = { placementWins: 0, currentWinStreak: 0, lastRankedMatchAt: null };
  if (variant === 'unplaced') {
    return <RankStripView isGuest={false} profile={{ ...base, rp: 0, tier: 'Academy', placementStatus: 'in_progress', placementPlayed: 1, placementRequired: 3 }} world={null} />;
  }
  return <RankStripView isGuest={false} profile={{ ...base, rp: 1240, tier: 'Rotation', placementStatus: 'placed', placementPlayed: 3, placementRequired: 3 }} world={3412} />;
}

function QuizMatchDialog({ open, onOpenChange, rank }: { open: boolean; onOpenChange: (open: boolean) => void; rank: RankVariant }) {
  const { t } = useLocale();
  return (
    <GameDialog
      isOpen={open}
      onOpenChange={onOpenChange}
      slug="match"
      title={t('playSeason3.quizMatch')}
      description={t('playSeason3.dialog.blurb')}
      onFindOpponent={noop}
      onPlayFriend={noop}
      onHowToPlay={noop}
      onTable={noop}
      rankStrip={rankFixture(rank)}
    />
  );
}

/** The Play page's Quiz Match card (the real Season 3 card); tapping it opens the dialog as on /play. */
export function PlayCardScene() {
  const { t, locale } = useLocale();
  const [open, setOpen] = useState(false);
  const card = useMemo(
    () => buildSeason3Cards({
      online: [{ id: 'ranked', title: t('playSeason3.quizMatch'), description: t('play.rankedModalDescription') }],
      dailyModes: [],
      coinModes: [],
      newSlugs: [],
      locale,
      isDailyCompleted: () => false,
      coinRewardFor: () => undefined,
    })[0],
    [t, locale],
  );
  const env: CardEnv = { isGuest: false, favs: [], onToggleFav: noop, onOpenOnline: () => setOpen(true), onOpenMode: noop, unlockLabel: () => '', showDevReset: false };
  return (
    <div className="min-h-dvh bg-surface-page px-4 pt-6">
      <div className="mx-auto grid max-w-6xl grid-cols-2 gap-3 md:grid-cols-3 md:gap-4 xl:grid-cols-4">
        <Season3GameCard card={card} env={env} />
      </div>
      <QuizMatchDialog open={open} onOpenChange={setOpen} rank="placed" />
    </div>
  );
}

export function DialogScene({ rank }: { rank: RankVariant }) {
  const [open, setOpen] = useState(true);
  return (
    <div className="min-h-dvh bg-surface-page">
      <QuizMatchDialog open={open} onOpenChange={setOpen} rank={rank} />
    </div>
  );
}


// The owner judges the category screens on the real pool (names and pictures), so they are read at runtime from the
// local API — never written into this public repository. The invented fixtures stand in when the list can't be read.
type StoryCategories = { source: 'pool' | 'fixtures'; entries: ZoneCategoryEntry[] };
let categoriesOnce: Promise<StoryCategories> | null = null;

function loadCategories(): Promise<StoryCategories> {
  categoriesOnce ??= fetch(`${API_BASE_URL}/api/v1/guest/zone-match/categories`, { cache: 'no-store' })
    .then((r) => (r.ok ? r.json() : null))
    .then((body: { categories?: ZoneCategoryEntry[] } | null): StoryCategories => {
      const entries = Array.isArray(body?.categories) ? body.categories : [];
      // The draft's pool of 14.
      return entries.length >= 14 ? { source: 'pool', entries } : { source: 'fixtures', entries: CATEGORY_ENTRIES };
    })
    .catch((): StoryCategories => ({ source: 'fixtures', entries: CATEGORY_ENTRIES }));
  return categoriesOnce;
}

function useStoryCategories(): StoryCategories | null {
  const [loaded, setLoaded] = useState<StoryCategories | null>(null);
  useEffect(() => {
    let live = true;
    void loadCategories().then((c) => live && setLoaded(c));
    return () => {
      live = false;
    };
  }, []);
  return loaded;
}

function FixtureNote({ show }: { show: boolean }) {
  if (!show) return null;
  return <div className="pointer-events-none fixed left-2 top-2 z-[200] rounded-full bg-brand-red px-2 py-0.5 font-poppins text-[10px] font-bold uppercase text-white">Pool unavailable · invented categories</div>;
}

/** A room scene played from the pool's categories (the reveals), once they are read. */
export function PoolRoomScene(props: RoomSceneProps) {
  const { locale } = useLocale();
  const categories = useStoryCategories();
  const pool = useMemo<Category[] | null>(
    () => categories && categories.entries.map((c) => ({ id: c.id, name: categoryName(c, locale), imageUrl: c.imageUrl, icon: c.icon })),
    [categories, locale],
  );
  if (!categories || !pool) return <Centered>Loading categories…</Centered>;
  return (
    <>
      <FixtureNote show={categories.source === 'fixtures'} />
      <RoomScene {...props} pool={pool} />
    </>
  );
}

/** The search screen with these picks; `found`: someone turns up 1.5 s in (the VS). */
export function SearchScene({ found = false }: { found?: boolean }) {
  const [startedAt] = useState(() => Date.now() - 3500);
  const [opponent, setOpponent] = useState<FutSeat | null>(null);
  useEffect(() => {
    if (!found) return;
    const id = window.setTimeout(() => setOpponent({ ...SEATS.opponent, form: ['L', 'W', 'D'], clubId: 'liverpool' }), 1500);
    return () => window.clearTimeout(id);
  }, [found]);
  return <SearchStadium3D self={{ ...SEATS.player, form: ['W', 'W', 'L'], clubId: 'arsenal' }} deck={[]} startedAt={startedAt} opponent={opponent} onCancel={noop} />;
}

// ── The room (real shell, fake connection) ───────────────────────────────────

interface StoryRoomContext {
  as: As;
}

const RoomCtx = createContext<StoryRoomContext | null>(null);

/** Each seat's card extras as the server sends them (the search scene's): form before this match, club crest. */
const ROOM_CARD: Record<'player' | 'opponent', Pick<FutSeat, 'form' | 'clubId'>> = {
  player: { form: ['W', 'W', 'L'], clubId: 'arsenal' },
  opponent: { form: ['L', 'W', 'D'], clubId: 'liverpool' },
};

const roomSeat = (side: 'player' | 'opponent') => ({ name: SEATS[side].name, avatarCustomization: SEATS[side].avatarCustomization, rankPoints: null, ...ROOM_CARD[side] });

function StoryBoard({ view, snapshot, room, error }: { view: ZoneMatchServerView; snapshot: RoomStatePayload; room: RoomConnection<ZoneMatchCommand>; error: string | null }) {
  return <ZoneMatchBoard view={view} snapshot={snapshot} room={room} error={error} />;
}

/** Results as a queued match shows them (ZoneMatchRoom Results with "Find a new match"). */
function StoryResults({ view }: { view: ZoneMatchServerView }) {
  const ctx = useContext(RoomCtx);
  const mine = ctx?.as === 'opponent' ? 'opponent' : 'player';
  const verdict = view.end ? { winner: view.end.winner === 'you' ? ('player' as const) : view.end.winner === 'them' ? ('opponent' as const) : null, reason: view.end.reason } : undefined;
  return (
    <FullTime
      state={view.match}
      player={roomSeat(mine)}
      opponent={roomSeat(mine === 'player' ? 'opponent' : 'player')}
      onPlayAgain={noop}
      playAgainLabel="findNew"
      onExit={noop}
      verdict={verdict}
    />
  );
}

const STORY_SCREENS: RoomGameScreens<ZoneMatchServerView, ZoneMatchCommand> = {
  ...zoneMatchScreens,
  Board: ({ view, snapshot, room, error }) => <StoryBoard view={view} snapshot={snapshot} room={room} error={error} />,
  Results: ({ view }) => <StoryResults view={view} />,
};


export interface RoomSceneProps {
  as: As;
  /** Builds the match; frames come from snap() after start(). Omit for a room with no match yet. */
  build?: (b: MatchBuilder) => MatchBuilder;
  seed?: number;
  /** The server clock stops this many ms into the scene (timers hold still). */
  freezeAt?: number;
  /** The last command error (insufficient_coins, rejected…). */
  error?: string | null;
  /** The idle forfeit this many seconds after the scene opens. */
  idleForfeitIn?: number;
  status?: RoomStatus;
  /** No snapshot yet: the shell's connecting spinner. */
  connecting?: boolean;
  /** The ready gate's ready marks per seat. */
  gate?: [boolean, boolean];
  /** This seat left the match. */
  meLeft?: boolean;
  /** The server's result, from seat 0's ("you") side. */
  end?: ZoneMatchServerView['end'];
  /** The reveal says the players drafted their five (default: when the match drafted). */
  chosenCategories?: boolean;
  /** The categories the match is played from (default: the invented fixtures). */
  pool?: Category[];
  /** Your equipped tifo for this scene (default: whatever this browser's locker has). */
  tifo?: string | null;
  /** A Season 3 items match (engine v5): each seat's own picks, no coin prices, both seats' loadouts in the view. */
  items?: boolean;
}

function flipEnd(end: ZoneMatchServerView['end']): ZoneMatchServerView['end'] {
  if (!end || end.winner === null) return end;
  return { ...end, winner: end.winner === 'you' ? 'them' : 'you' };
}

export function RoomScene({ as, build, seed, freezeAt, error = null, idleForfeitIn, status, connecting, gate, meLeft, end, chosenCategories, pool, tifo, items = false }: RoomSceneProps) {
  const [scene] = useState(() => buildScene(build ?? ((b) => b.intro('player', 'showdown').start()), Date.now(), seed, pool));
  // Connecting straight from the search (Season 3): the room's stadium carries on from its first paint.
  useState(() => connecting && handOffStadium({ matchId: 'storyboard', self: { ...SEATS.player, rankPoints: null }, startedAt: Date.now() - 20_000, mystery: mysterySeat(null) }));
  const { nowMs, frame: frameIndex } = useSceneClock(scene.frames, scene.base, freezeAt);
  const full = scene.frames[frameIndex].state;
  const mySeat = as === 'opponent' ? 1 : 0;
  const seen = useMemo(() => seatView(full, as === 'opponent' ? 'opponent' : 'player'), [full, as]);

  const roomStatus: RoomStatus = status ?? (full.stage === 'fulltime' ? 'completed' : 'active');
  const view = useMemo<ZoneMatchServerView>(
    () => ({
      phase: full.stage === 'fulltime' ? 'over' : 'match',
      deadline: full.advanceAt ?? 0,
      you: mySeat,
      rounds: MATCH_ROUNDS,
      loadoutIn: { you: true, them: true },
      match: seen.state,
      opponentAnswered: seen.opponentAnswered,
      opponentGuessed: seen.opponentGuessed,
      question: null,
      categories: full.categoryPool,
      end: as === 'opponent' ? flipEnd(end ?? null) : end ?? null,
      idleForfeitAt: idleForfeitIn === undefined ? null : scene.base + idleForfeitIn * 1000,
      chosenCategories: chosenCategories ?? Boolean(full.draft),
      ...(items ? {
        loadouts: {
          you: { celebration: 'classic', tifo: 'matchday-mix' },
          them: { celebration: 'classic', tifo: 'matchday-mix' },
        },
      } : {}),
    }),
    [full, seen, mySeat, as, end, idleForfeitIn, scene.base, chosenCategories, items],
  );

  const snapshot = useMemo<RoomStatePayload | null>(() => {
    if (connecting) return null;
    const seats = ([0, 1] as const).map((seat) => {
      const who = seat === 0 ? SEATS.player : SEATS.opponent;
      return {
        seat, slot: seat, userId: `story-${seat}`, username: who.name, avatarUrl: null, avatarCustomization: who.avatarCustomization,
        isGuest: false, ready: gate ? gate[seat] : true, connected: true, admitted: true, active: !(meLeft && seat === mySeat),
      };
    });
    return {
      matchId: 'storyboard', lobbyId: null, game: 'zone_match', stateVersion: 1, status: roomStatus, phaseToken: 1,
      phaseDeadlineAt: new Date(scene.base + 9000).toISOString(), serverNow: new Date(scene.base).toISOString(),
      me: { userId: `story-${mySeat}`, admitted: true, active: !meLeft, left: meLeft, seat: mySeat, slot: mySeat, ready: true },
      seats, view, result: null,
    };
  }, [connecting, gate, meLeft, mySeat, roomStatus, scene.base, view]);

  const room = useMemo(
    () => ({
      snapshot, error, fatal: null, clearError: noop, connected: true, inFlight: [], retained: [], send: noop, resendRetained: noop,
      leave: noop, report: noop, nowMs, principal: { kind: 'member', userId: `story-${mySeat}` }, guestStatus: 'ok', resync: noop, isSlotPending: () => false, isSlotBusy: () => false,
    }) as unknown as RoomConnection<ZoneMatchCommand>,
    [snapshot, error, mySeat, nowMs],
  );
  const ctx = useMemo<StoryRoomContext>(() => ({ as }), [as]);

  return (
    <RoomCtx.Provider value={ctx}>
      <TifoOverride.Provider value={tifo}>
        <RoomGameShell room={room} screens={STORY_SCREENS} matchId="storyboard" />
      </TifoOverride.Provider>
    </RoomCtx.Provider>
  );
}


export function LabScene({ entry }: { entry: string }) {
  return <ZoneMatchAnimationLab initialEntry={entry} />;
}

export function Centered({ children }: { children: ReactNode }) {
  return <div className="flex min-h-dvh items-center justify-center bg-surface-page p-6 text-center font-poppins text-white/70">{children}</div>;
}

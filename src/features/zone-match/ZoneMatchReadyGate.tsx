'use client';

/**
 * Season 3 Quiz Match: the search's stadium carries on into the room. One scene (ZoneMatchStadium, the room's backdrop)
 * from the room's first paint through the ready gate to the showdown: your card and the "???" silhouette keep rallying
 * while both screens load (the gate is only a small status over it), then at the showdown the silhouette turns into
 * the opponent and both cards fly to the VS. The draft fades in over it.
 */

import { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Check, Loader2, X } from 'lucide-react';
import { aproximadoCopy } from '@/features/aproximado/aproximado.copy';
import { useLocale } from '@/contexts/LocaleContext';
import type { RoomBackdropProps, RoomReadyGateProps } from '@/features/wordgames/RoomGameShell';
import type { RoomStatePayload } from '@/lib/realtime/socket.types';
import { SEASON_3_ENABLED } from '@/lib/config';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/stores/auth.store';
import { useFlairCopy } from '@/features/flair/copy';
import { MatchShowdown, type ShowdownSeat } from '@/features/showdown/MatchShowdown';
import { useMyLoadout } from '@/features/stage/myLoadout';
import { isZoneQueuedMatch } from './queuedMatch';
import { SearchStadium3D } from './search/SearchStadium3D';
import { mysterySeat } from './search/searchShared';
import { retireStadiumHandoff, stadiumHandoff } from './search/stadiumHandoff';
import type { FutSeat } from './ZoneMatchFutCard';
import type { ZoneMatchServerView } from './ZoneMatchRoom';
import { useZoneCopy } from './useZoneCopy';
import { useRoomHost } from '@/features/wordgames/roomHost';
import { LeaveMatchModal } from '@/features/room/LeaveMatchModal';

const poppins = { fontFamily: "'Poppins', sans-serif", fontWeight: 700 } as const;
/** The room's ready gate (s): the ring is full at its start. */
const GATE_S = 20;
/** The rival turning up in the stadium before the versus screen (the server's showdown is this plus five seconds). */
const FOUND_MS = 250;
/** The scene fading away over the draft (s). */
const FADE_S = 0.5;

function Ring({ seconds }: { seconds: number }) {
  const r = 20;
  const len = 2 * Math.PI * r;
  const left = Math.max(0, Math.min(1, seconds / GATE_S));
  return (
    <span className="relative flex size-7 shrink-0 items-center justify-center" aria-label={`${seconds}s`}>
      <svg viewBox="0 0 48 48" className="absolute inset-0 size-full -rotate-90" aria-hidden>
        <circle cx="24" cy="24" r={r} fill="none" stroke="rgba(255,255,255,0.15)" strokeWidth="5" />
        <circle cx="24" cy="24" r={r} fill="none" stroke="var(--color-brand-yellow, #FFE500)" strokeWidth="5" strokeLinecap="round"
          strokeDasharray={len} strokeDashoffset={len * (1 - left)} style={{ transition: 'stroke-dashoffset 0.9s linear' }} />
      </svg>
      <span className="text-xs tabular-nums text-brand-yellow" style={poppins}>{seconds}</span>
    </span>
  );
}

const opponentSeat = (snapshot: RoomStatePayload) => snapshot.seats.find((s) => s.active && s.userId !== snapshot.me.userId) ?? null;

/** The ready gate over the stadium: whether the opponent is in yet, the gate's countdown, and a way out. */
export function ZoneMatchReadyGate({ snapshot, seconds, error, leaving, onLeave }: RoomReadyGateProps) {
  const { locale } = useLocale();
  const copy = aproximadoCopy(locale);
  const { c } = useZoneCopy();
  const ready = !!opponentSeat(snapshot)?.ready;
  // On a partner's page the match already costs a play: asked first.
  const host = useRoomHost();
  const [asked, setAsked] = useState(false);
  return (
    <div data-zm-ready-gate data-zm-gate-status={ready ? 'ready' : 'joining'}>
      <div className="pointer-events-none fixed inset-x-0 bottom-[max(20px,env(safe-area-inset-bottom))] flex flex-col items-center gap-2 px-4">
        <p className="flex items-center gap-2 rounded-full bg-black/55 py-1 pl-1 pr-4 text-xs text-white backdrop-blur" style={poppins} aria-live="polite">
          {seconds !== null ? <Ring seconds={seconds} /> : <span className="size-1" />}
          {ready ? <Check className="size-3.5 text-brand-green-light" strokeWidth={3} aria-hidden /> : <Loader2 className="size-3.5 animate-spin" aria-hidden />}
          {ready ? copy.gateReady : c.search.opponentJoining}
        </p>
        {error && <p role="alert" className="rounded-full bg-black/55 px-4 py-1.5 text-center text-xs font-semibold text-brand-red-light backdrop-blur">{error}</p>}
      </div>
      {/* Where Cancel was while searching (an icon on phones, clear of the title). */}
      {host && <LeaveMatchModal open={asked} onStay={() => setAsked(false)} onForfeit={onLeave} />}
      <button type="button" onClick={host ? () => setAsked(true) : onLeave} disabled={leaving} aria-busy={leaving} aria-label={copy.leaveYes}
        className="fixed left-[max(14px,env(safe-area-inset-left))] top-[max(14px,env(safe-area-inset-top))] inline-flex items-center gap-2 rounded-full bg-line/50 p-2.5 text-sm font-bold text-white/70 backdrop-blur hover:bg-line/80 disabled:opacity-60 sm:left-auto sm:right-6 sm:top-6 sm:px-5"
        style={poppins}>
        {leaving ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <X className="size-4" aria-hidden />}
        <span className="hidden sm:inline">{copy.leaveYes}</span>
      </button>
    </div>
  );
}

/**
 * Whether the stadium shows: from the first paint of a match the search screen just found (before its first state),
 * through the ready gate, to the end of the showdown (and while an active match's board is not drawn yet).
 */
export function zoneStadiumShows(matchId: string | null, snapshot: RoomStatePayload | null, view: ZoneMatchServerView | null): boolean {
  if (!SEASON_3_ENABLED) return false;
  if (!snapshot) return stadiumHandoff(matchId) !== null;
  if (!snapshot.me.active) return false;
  if (snapshot.status === 'ready') return true;
  if (snapshot.status !== 'active' || !snapshot.me.admitted) return false;
  if (!view) return true;
  return view.phase === 'match' && (view.match.stage === 'showdown' || view.match.stage === 'idle');
}


function seatCard(seat: RoomStatePayload['seats'][number], ballId?: string | null): FutSeat {
  // The server sends the form newest first; the card reads it oldest first.
  return {
    ballId: seat.flair?.ball ?? ballId,
    name: seat.username, avatarCustomization: seat.avatarCustomization ?? null, rankPoints: null, form: seat.form ? [...seat.form].reverse() : undefined, clubId: seat.clubId ?? null,
    ...(seat.flair !== undefined ? { flair: seat.flair } : {}),
  };
}

type Seat = RoomStatePayload['seats'][number];

/** The versus screen over the stadium, until the draft (the server's clock ends it). */
function Versus({ snapshot, mine, theirs, loadouts }: { snapshot: RoomStatePayload; mine: Seat; theirs: Seat; loadouts: ZoneMatchServerView['loadouts'] }) {
  const [queued] = useState(() => isZoneQueuedMatch(snapshot.matchId));
  const host = useRoomHost();
  const gear = useMyLoadout(EMPTY_LOOK);
  const gameName = useFlairCopy().copy.games.zone_match;
  const seatOf = (seat: Seat): ShowdownSeat => ({
    userId: seat.userId, name: seat.username, customization: seat.avatarCustomization, flair: seat.flair, clubId: seat.clubId, country: seat.country, form: seat.form,
  });
  return (
    <motion.div className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25 }}>
      <MatchShowdown source="room" matchId={snapshot.matchId} rated={!host && (queued || snapshot.lobbyId === null)} gameName={gameName} onComplete={NOOP}
        you={{ ...seatOf(mine), ball: gear.ball, tifo: loadouts?.you.tifo ?? gear.tifo }} them={{ ...seatOf(theirs), tifo: loadouts?.them.tifo }} />
    </motion.div>
  );
}

/** The room's backdrop: the search's stadium, the same scene from connecting to the VS, fading away over the draft. */
export function ZoneMatchStadium({ matchId, snapshot, view, showing }: RoomBackdropProps<ZoneMatchServerView>) {
  const { c } = useZoneCopy();
  const authUser = useAuthStore((st) => st.user);
  const [handoff] = useState(() => stadiumHandoff(matchId));
  const [startedAt] = useState(() => handoff?.startedAt ?? Date.now() - 60_000);
  const [mystery] = useState(() => handoff?.mystery ?? mysterySeat(null));
  // Claimed once the room's first state is here (until then RoomScreen reads it to draw this room as a Quiz Match).
  const claimed = snapshot !== null;
  useEffect(() => {
    if (claimed && matchId) retireStadiumHandoff(matchId);
  }, [claimed, matchId]);
  // Mounted while it shows, and for its fade once it stops.
  const [mounted, setMounted] = useState(showing);
  if (showing && !mounted) setMounted(true);
  useEffect(() => {
    if (showing) return;
    const id = window.setTimeout(() => setMounted(false), FADE_S * 1000 + 80);
    return () => window.clearTimeout(id);
  }, [showing]);

  const mine = snapshot?.seats.find((s) => s.userId === snapshot.me.userId);
  const theirs = snapshot ? opponentSeat(snapshot) : null;
  // The room's own seat once it is here (the same name, form and club the search showed); before that the search's card.
  const selfKey = JSON.stringify(mine ? seatCard(mine, handoff?.self.ballId) : handoff?.self ?? { name: authUser?.nickname ?? c.common.you, avatarCustomization: authUser?.avatar_customization ?? null, rankPoints: null });
  // Revealed once the match is on (the showdown); kept for the fade.
  const oppKey = theirs && (snapshot?.lobbyId || snapshot?.status === 'active' || snapshot?.status === 'completed') ? JSON.stringify(seatCard(theirs)) : null;
  const self = useMemo(() => JSON.parse(selfKey) as FutSeat, [selfKey]);
  const opponent = useMemo(() => (oppKey ? (JSON.parse(oppKey) as FutSeat) : null), [oppKey]);

  // Found: the silhouette turns into the rival in the stadium, then the versus screen takes over until the draft.
  const revealed = opponent !== null && snapshot?.status === 'active';
  const [versus, setVersus] = useState(false);
  useEffect(() => {
    // A gate already fading out (the draft is on) never starts the versus.
    if (!revealed || !showing) return;
    const id = window.setTimeout(() => setVersus(true), FOUND_MS);
    return () => window.clearTimeout(id);
  }, [revealed, showing]);
  // The showdown brings its own stadium: the search's, all covered by then, stops drawing once that one is up (and
  // stays gone, also if the versus leaves during the fade: an opponent who left).
  const versusOn = versus && Boolean(snapshot && mine && theirs);
  const [buried, setBuried] = useState(false);
  useEffect(() => {
    if (!versusOn) return;
    const id = window.setTimeout(() => setBuried(true), BURY_MS);
    return () => window.clearTimeout(id);
  }, [versusOn]);

  if (!mounted) return null;
  return (
    <motion.div className={cn('fixed inset-0', showing ? 'z-40' : 'pointer-events-none z-50')} initial={false}
      animate={{ opacity: showing ? 1 : 0 }} transition={{ duration: showing ? 0 : FADE_S, ease: 'easeOut' }} aria-hidden={!showing} inert={!showing}>
      {!buried && <SearchStadium3D self={self} deck={[]} startedAt={startedAt} opponent={opponent}
        mystery={mystery} onCancel={NOOP} reveal still={handoff?.still ?? null} />}
      {versusOn && snapshot && mine && theirs && <Versus snapshot={snapshot} mine={mine} theirs={theirs} loadouts={view?.loadouts} />}
    </motion.div>
  );
}

const NOOP = () => {};
const BURY_MS = 1_000;
const EMPTY_LOOK = {};

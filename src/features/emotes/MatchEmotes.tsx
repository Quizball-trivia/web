'use client';

/**
 * The emotes of a two-player ranked match (Kickoff, Tic Tac Toe). While it is played they sit beside each player's big
 * avatar on the pitch (or under the scoreboard when no pitch avatar is on screen); on its result they come out of the
 * players themselves (`useSeatEmotes`). Everybody has the game's two free words, so the button is there in every ranked match.
 */

import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { EmotePop, type EmoteSide } from './EmotePop';
import { EmoteSay } from './EmoteSay';
import { isEmote, type MatchEmote } from './emotes';
import { noteToxicInterest } from '@/features/store/toxic/interest';
import type { EmotePlace } from './places';
import { emotesMuted } from './mute';
import { useMatchEmotes, type EmoteSource, type ShownEmote } from './useEmotes';

interface Placing {
  /** Something is open over the board (an answer box, a challenge): hide the button until it closes. */
  covered?: boolean;
  /** This player stands on the right (a penalty at the left goal): swap the two sides. */
  mirrored?: boolean;
  /** On a phone the button sits beside the speaker, for a screen whose header starts under that. */
  buttonOnTop?: boolean;
}

interface MatchProps extends Placing {
  source: EmoteSource;
  matchId: string;
  /** What a line is said once in, when that is more than the match: a Tic Tac Toe series of boards. */
  contest?: string | null;
  /** Where the match is: it decides which emotes are on offer. */
  place: EmotePlace;
  selfUserId: string;
  enabled?: boolean;
}

interface LayerProps extends Pick<MatchProps, 'matchId' | 'contest' | 'place' | 'selfUserId' | 'covered' | 'mirrored' | 'buttonOnTop'> {
  owned: readonly MatchEmote[];
  shown: readonly ShownEmote[];
  onSend: (kind: MatchEmote) => boolean | void;
  /** On a phone: over the scoreboard's own two players, for a game whose board starts right under it. */
  high?: boolean;
  /** Legacy alias for `high` used by tests. */
  onStage?: boolean;
}

const saidBy = (shown: readonly ShownEmote[], selfUserId: string, side: EmoteSide) => shown.find((entry) => (entry.userId === selfUserId) === (side === 'me'));

/** The rival has just used one on him that he does not have: the result screen can say where they come from. */
function useRivalInterest(shown: readonly ShownEmote[], owned: readonly MatchEmote[], selfUserId: string) {
  const hit = shown.some((entry) => entry.userId !== selfUserId && isEmote(entry.kind) && !owned.includes(entry.kind));
  useEffect(() => { if (hit && !emotesMuted()) noteToxicInterest('rival'); }, [hit]);
}

export function MatchEmotes({ source, matchId, contest, place, selfUserId, enabled = true, covered, mirrored, buttonOnTop }: MatchProps) {
  const { owned, shown, send } = useMatchEmotes(source, matchId, selfUserId, enabled);
  return <EmoteLayer matchId={matchId} contest={contest} place={place} selfUserId={selfUserId} owned={owned} shown={shown} onSend={send} high={source === 'grid'} covered={covered} mirrored={mirrored} buttonOnTop={buttonOnTop} />;
}

interface PitchAnchor { x: number; y: number; side: 'left' | 'right'; fromBottom?: boolean; tail: 'mouth' | 'down' }

/** Tracks the big 3D player nameplates on screen so both the button and popped emotes sit right beside the big avatars. */
function useBigAvatarAnchors(enabled: boolean): Record<EmoteSide, PitchAnchor | null> {
  const [pos, setPos] = useState<Record<EmoteSide, PitchAnchor | null>>({ me: null, rival: null });
  useEffect(() => {
    if (!enabled) return;
    const read = (slot: 'player' | 'opponent'): PitchAnchor | null => {
      const plate = document.querySelector<HTMLElement>(`[data-pitch-plate="${slot}"]`);
      if (!plate || Number(getComputedStyle(plate).opacity) < 0.5) return null;
      const r = plate.getBoundingClientRect();
      if (r.width < 20 || r.top < 40 || r.left < -40 || r.right > window.innerWidth + 40) return null;
      const wide = window.innerWidth >= 640;
      if (slot === 'player') {
        return wide
          ? { side: 'left', x: Math.round(Math.max(12, Math.min(r.right - 28, window.innerWidth - 190))), y: Math.round(Math.max(84, r.bottom + 52)), tail: 'mouth' }
          : { side: 'left', x: Math.round(Math.max(8, Math.min(r.left, window.innerWidth * 0.45))), y: Math.round(window.innerHeight - r.top + 14), fromBottom: true, tail: 'down' };
      }
      return wide
        ? { side: 'right', x: Math.round(Math.max(12, Math.min(window.innerWidth - r.left - 28, window.innerWidth - 190))), y: Math.round(Math.max(84, r.bottom + 52)), tail: 'mouth' }
        : { side: 'right', x: Math.round(Math.max(8, Math.min(window.innerWidth - r.right, window.innerWidth * 0.45))), y: Math.round(window.innerHeight - r.top + 14), fromBottom: true, tail: 'down' };
    };
    const same = (a: PitchAnchor | null, b: PitchAnchor | null) =>
      a === b || (Boolean(a && b) && Math.abs(a!.x - b!.x) < 4 && Math.abs(a!.y - b!.y) < 4 && a!.tail === b!.tail && a!.fromBottom === b!.fromBottom);
    const update = () => {
      const next = { me: read('player'), rival: read('opponent') };
      setPos((old) => (same(old.me, next.me) && same(old.rival, next.rival) ? old : next));
    };
    const first = window.requestAnimationFrame(update);
    const id = window.setInterval(update, 180);
    window.addEventListener('resize', update);
    return () => { window.cancelAnimationFrame(first); window.clearInterval(id); window.removeEventListener('resize', update); };
  }, [enabled]);
  return enabled ? pos : { me: null, rival: null };
}

const anchorStyle = (a: PitchAnchor): CSSProperties => ({
  [a.side]: a.x,
  ...(a.fromBottom ? { bottom: a.y } : { top: a.y }),
});

export function EmoteLayer({ matchId, contest, place, selfUserId, owned, shown, onSend, high = false, onStage = false, covered = false, mirrored = false, buttonOnTop = false }: LayerProps) {
  useRivalInterest(shown, owned, selfUserId);
  const compact = high || onStage;
  const anchors = useBigAvatarAnchors(!compact && !mirrored);
  // As wide as its place on the screen when it opens.
  const [size] = useState(() => (typeof window === 'undefined' ? 150 : Math.round(Math.min(window.innerWidth * (compact && window.innerWidth < 640 ? 0.24 : 0.3), 190))));
  const one = (side: EmoteSide) => {
    const a = anchors[side];
    const onLeft = (side === 'me') !== mirrored;
    return (
      <div
        aria-live="polite"
        className={a
          ? `pointer-events-none fixed z-[76] flex ${side === 'me' ? 'justify-start' : 'justify-end'}`
          : `pointer-events-none fixed z-[76] flex sm:top-[calc(env(safe-area-inset-top,0px)+104px)] ${compact ? 'top-[calc(env(safe-area-inset-top,0px)+12px)]' : 'top-[calc(env(safe-area-inset-top,0px)+104px)]'} ${onLeft ? `justify-start sm:left-6 ${compact ? 'left-14' : 'left-3 lg:left-[max(1.5rem,calc(50%-384px+1.5rem))]'}` : `justify-end sm:right-6 ${compact ? 'right-14' : 'right-3 lg:right-[max(1.5rem,calc(50%-384px+1.5rem))]'}`}`}
        style={a ? { ...anchorStyle(a), ...(a.fromBottom ? { [a.side]: 8, maxWidth: 'calc(50vw - 12px)' } : { maxWidth: 'min(44vw, 190px)' }) } : { width: 'min(30vw, 190px)' }}
      >
        <EmotePop entry={saidBy(shown, selfUserId, side)} side={side} size={a && a.fromBottom ? 104 : Math.min(size, 148)} origin={onLeft ? '0% 100%' : '100% 100%'} />
      </div>
    );
  };
  const mine = saidBy(shown, selfUserId, 'me');
  const myAnchor = anchors.me;
  const hidden = Boolean(mine || covered);
  return (
    <>
      {one('me')}
      {one('rival')}
      <div
        className={myAnchor
          ? `fixed z-[77] transition-[left,top,bottom] duration-200 ${hidden ? 'invisible pointer-events-none' : ''}`
          : `fixed z-[77] ${hidden ? 'invisible pointer-events-none' : ''} ${buttonOnTop ? 'left-16 top-[calc(env(safe-area-inset-top,0px)+12px)] sm:left-4 sm:top-[calc(env(safe-area-inset-top,0px)+82px)]' : compact ? 'left-3 top-[calc(env(safe-area-inset-top,0px)+60px)] sm:left-4 sm:top-[calc(env(safe-area-inset-top,0px)+76px)]' : 'left-3 top-[calc(env(safe-area-inset-top,0px)+74px)] sm:left-4 sm:top-[calc(env(safe-area-inset-top,0px)+82px)] lg:left-[max(1rem,calc(50%-384px-2px))] lg:top-[calc(env(safe-area-inset-top,0px)+92px)]'}`}
        style={myAnchor ? anchorStyle(myAnchor) : undefined}
      >
        <EmoteSay owned={owned} place={place} matchId={contest ?? matchId} onSend={onSend} tail={myAnchor?.tail ?? 'up'} hidden={hidden} fold />
      </div>
    </>
  );
}

/** On a result: what each player's card gets beside his mouth/head, his words and, on this player's, the button for them. */
export function useSeatEmotes({ source, matchId, contest, place, selfUserId, enabled = true }: MatchProps): (side: EmoteSide) => ReactNode {
  const { owned, shown, send } = useMatchEmotes(source, matchId, selfUserId, enabled);
  useRivalInterest(shown, owned, selfUserId);
  const mine = saidBy(shown, selfUserId, 'me');
  const seat = (side: EmoteSide) => (
    <>
      <div aria-live="polite" className={`pointer-events-none absolute -top-9 z-30 flex max-w-[168px] ${side === 'me' ? 'start-0 justify-start' : 'end-0 justify-end'}`} data-seat-emotes={side}>
        <EmotePop entry={saidBy(shown, selfUserId, side)} side={side} size={104} origin={side === 'me' ? '25% 100%' : '75% 100%'} />
      </div>
      {side === 'me' && !mine && (
        <div className="pointer-events-none absolute top-0 start-[var(--say-x,66%)] z-30 flex w-max justify-start" style={{ transform: 'translateY(var(--say-y, 0px))' }}>
          <EmoteSay owned={owned} place={place} matchId={contest ?? matchId} onSend={send} tail="mouth" className="pointer-events-auto relative" />
        </div>
      )}
    </>
  );
  return seat;
}

/** The same, for a screen that only becomes a result further down its own render. */
export function SeatEmotes({ children, ...match }: MatchProps & { children: (seat: (side: EmoteSide) => ReactNode) => ReactNode }) {
  return <>{children(useSeatEmotes(match))}</>;
}

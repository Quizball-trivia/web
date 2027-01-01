'use client';

/**
 * The emotes of a two-player ranked match (Kickoff, Tic Tac Toe), one rule for both: whatever is said comes out of the
 * head of the player who says it. The yellow button stands beside this player, or at one fixed place on the screen (`spot`:
 * Kick Off, where the camera moves him about). On the result they come out of the two
 * figures there (`useSeatEmotes`). Everybody has the game's two free words, so the button is there in every ranked match.
 */

import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { EmotePop, type EmoteSide } from './EmotePop';
import { SpeechBubble } from './SpeechBubble';
import { buttonPlace, WORDS_WIDTH, type Screen, type Speaker } from './speech';
import { EmoteSay } from './EmoteSay';
import { isEmote, type MatchEmote } from './emotes';
import { noteToxicInterest } from '@/features/store/toxic/interest';
import type { EmotePlace } from './places';
import { cn } from '@/lib/utils';
import { emotesMuted } from './mute';
import { useMatchEmotes, type EmoteSource, type ShownEmote } from './useEmotes';

interface Placing {
  /** Something is open over the board (an answer box, a challenge): hide the button until it closes. */
  covered?: boolean;
  /** One place for the button for the whole match, instead of beside its player. */
  spot?: EmoteSpot;
}

/** `className` places it on the screen; `words`: there is room to say what it is for. */
export interface EmoteSpot { className: string; words: boolean }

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

interface LayerProps extends Pick<MatchProps, 'matchId' | 'contest' | 'place' | 'selfUserId' | 'covered' | 'spot'> {
  owned: readonly MatchEmote[];
  shown: readonly ShownEmote[];
  onSend: (kind: MatchEmote) => boolean | void;
}

const saidBy = (shown: readonly ShownEmote[], selfUserId: string, side: EmoteSide) => shown.find((entry) => (entry.userId === selfUserId) === (side === 'me'));

/** The rival has just used one on him that he does not have: the result screen can say where they come from. */
function useRivalInterest(shown: readonly ShownEmote[], owned: readonly MatchEmote[], selfUserId: string) {
  const hit = shown.some((entry) => entry.userId !== selfUserId && isEmote(entry.kind) && !owned.includes(entry.kind));
  useEffect(() => { if (hit && !emotesMuted()) noteToxicInterest('rival'); }, [hit]);
}

export function MatchEmotes({ source, matchId, contest, place, selfUserId, enabled = true, covered, spot }: MatchProps) {
  const { owned, shown, send } = useMatchEmotes(source, matchId, selfUserId, enabled);
  return <EmoteLayer matchId={matchId} contest={contest} place={place} selfUserId={selfUserId} owned={owned} shown={shown} onSend={send} covered={covered} spot={spot} />;
}

interface Stage { me: Speaker | null; rival: Speaker | null; /** This player is out of sight for a moment: `me` is where he was last. */ away: boolean; button: { width: number; height: number }; screen: Screen }
const NOBODY: Stage = { me: null, rival: null, away: false, button: { width: 0, height: 0 }, screen: { width: 0, height: 0 } };

/** Follows the two players: by their name plates on the pitch while they are on it, else by the small figures at the score. */
function useStage(button: RefObject<HTMLDivElement | null>): Stage {
  const [stage, setStage] = useState(NOBODY);
  useEffect(() => {
    const find = (side: 'player' | 'opponent'): Speaker | null | 'away' => {
      const plate = document.querySelector<HTMLElement>(`[data-pitch-plate="${side}"]`);
      if (plate && Number(getComputedStyle(plate).opacity) >= 0.5) {
        const box = plate.getBoundingClientRect();
        if (box.width >= 20 && box.top >= 40 && box.left >= -40 && box.right <= window.innerWidth + 40 && box.bottom < window.innerHeight) {
          return { box, from: 'plate', titles: Array.from(document.querySelectorAll('[data-under-score]'), (line) => line.getBoundingClientRect()).filter((line) => line.width > 0) };
        }
      }
      const stand = document.querySelector<HTMLElement>(`[data-stage-seat="${side === 'player' ? 0 : 1}"]`);
      if (stand) {
        const { left, right, top, bottom, width } = stand.getBoundingClientRect();
        // The camera is on something else.
        if (Number(stand.style.opacity) < 0.5 || width === 0 || (left + right) / 2 < 0 || (left + right) / 2 > window.innerWidth || top < 60 || bottom > window.innerHeight + 40) return 'away';
        const name = stand.nextElementSibling?.matches('[data-stage-plate]') ? stand.nextElementSibling.getBoundingClientRect() : null;
        return { box: name ? { left, right, top: name.top, bottom: name.bottom } : { left, right, top: top + 3, bottom: top + 3 }, from: 'stage' };
      }
      const small = document.querySelector<HTMLElement>(`[data-hud-figure="${side}"]`);
      const box = small?.getBoundingClientRect();
      if (!small || !box || box.width === 0) return null;
      if (!small.hasAttribute('data-score-beside')) return { box, from: 'figure' };
      const header = small.closest('[data-score-header]')?.getBoundingClientRect().bottom ?? 0;
      // Who shoots, how the round ended, the warning to answer: where they lie under him.
      const lines = Array.from(document.querySelectorAll('[data-under-score]'), (line) => line.getBoundingClientRect()).filter((line) => line.left < box.right && line.right > box.left);
      return { box, from: 'figure', clearFrom: Math.max(box.bottom, header, ...lines.map((line) => line.bottom)) };
    };
    const same = (a: Speaker['box'] | null, b: Speaker['box'] | null) => a === b || Boolean(a && b && (['left', 'right', 'top', 'bottom'] as const).every((edge) => Math.abs(a[edge] - b[edge]) < 3));
    const near = (a: Speaker | null, b: Speaker | null) => a?.from === b?.from && Math.abs((a?.clearFrom ?? 0) - (b?.clearFrom ?? 0)) < 3 && same(a?.box ?? null, b?.box ?? null)
      && (a?.titles?.length ?? 0) === (b?.titles?.length ?? 0) && (a?.titles ?? []).every((title, i) => same(title, b?.titles?.[i] ?? null));
    const update = () => {
      const me = find('player'), rival = find('opponent');
      const size = { button: { width: button.current?.offsetWidth ?? 0, height: button.current?.offsetHeight ?? 0 }, screen: { width: window.innerWidth, height: window.innerHeight } };
      setStage((old) => {
        // What is being said stays where it was said until its player is back.
        const next: Stage = { me: me === 'away' ? old.me : me, rival: rival === 'away' ? old.rival : rival, away: me === 'away', ...size };
        return near(old.me, next.me) && old.away === next.away && near(old.rival, next.rival) && old.button.width === next.button.width && old.button.height === next.button.height
        && old.screen.width === next.screen.width && old.screen.height === next.screen.height ? old : next;
      });
    };
    const first = window.requestAnimationFrame(update);
    const id = window.setInterval(update, 150);
    window.addEventListener('resize', update);
    return () => { window.cancelAnimationFrame(first); window.clearInterval(id); window.removeEventListener('resize', update); };
  }, [button]);
  return stage;
}

export function EmoteLayer({ matchId, contest, place, selfUserId, owned, shown, onSend, covered = false, spot }: LayerProps) {
  useRivalInterest(shown, owned, selfUserId);
  const button = useRef<HTMLDivElement>(null);
  const { me, rival, away, button: size, screen } = useStage(button);
  const mine = saidBy(shown, selfUserId, 'me');
  const at = me && size.width > 0 ? buttonPlace(me, rival, size, screen) : null;
  // Asked for the words' own width, whatever is on the button now: or each would change the other for ever.
  const room = me && buttonPlace(me, rival, { width: WORDS_WIDTH, height: 44 }, screen);
  const hidden = Boolean(mine || covered || away || !me);
  return (
    <>
      <SpeechBubble entry={mine} side="me" speaker={me} other={rival} screen={screen} />
      <SpeechBubble entry={saidBy(shown, selfUserId, 'rival')} side="rival" speaker={rival} other={me} screen={screen} />
      {spot ? (
        // Waits in its place, faded, while his last words are still up: the next ones would not be sent yet.
        <div className={cn('fixed z-[44] w-max transition-opacity duration-200', spot.className, covered ? 'invisible pointer-events-none' : mine && 'pointer-events-none opacity-40')} data-emote-spot>
          <EmoteSay owned={owned} place={place} matchId={contest ?? matchId} onSend={onSend} tail="mouth" hidden={covered} up fold={spot.words ? false : 'now'} />
        </div>
      ) : (
      <div ref={button} className={`fixed z-[75] w-max transition-[left,top] duration-200 ease-linear ${hidden || !at ? 'invisible pointer-events-none' : ''}`} style={at ? { left: at.left, top: at.top } : { left: 0, top: 0 }}>
        <EmoteSay owned={owned} place={place} matchId={contest ?? matchId} onSend={onSend} tail={at?.tail ?? 'right'} hidden={hidden} small={me?.from === 'figure'} fold={!room || room.tail === 'up' || me?.from === 'figure' || (me?.from === 'stage' && (screen.width < 640 || screen.height < 480)) ? 'now' : 'soon'} />
      </div>
      )}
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
      <div aria-live="polite" className={`pointer-events-none absolute inset-x-0 z-30 flex justify-center`} style={{ bottom: 'calc(100% + var(--say-lift, -14px))' }} data-seat-emotes={side}>
        <EmotePop entry={saidBy(shown, selfUserId, side)} side={side} size={104} origin="50% 100%" />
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

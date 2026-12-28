'use client';

/**
 * The emotes of a two-player ranked match (Kickoff, Tic Tac Toe), over whatever screen it is on: this player's come out
 * on the left, the rival's on the right, or from the players themselves where a phone's screen has them. Everybody has the game's two free words, so the
 * button is there in every ranked match; a player who has muted emotes can have them back with it.
 */

import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { SmilePlus, MessageSquareOff } from 'lucide-react';
import { useLocale } from '@/contexts/LocaleContext';
import { cn } from '@/lib/utils';
import { EmoteBubble } from './EmoteBubble';
import { EmoteTray } from './EmoteTray';
import { LanguageNote } from './LanguageNote';
import { isEmote, isEmoteLine, type MatchEmote } from './emotes';
import { noteToxicInterest } from '@/features/store/toxic/interest';
import type { EmotePlace } from './places';
import { useMutedEmotes } from './mute';
import { useMatchEmotes, type EmoteSource, type ShownEmote } from './useEmotes';

interface LayerProps {
  matchId: string;
  /** What a line is said once in, when that is more than the match: a Tic Tac Toe series of boards. */
  contest?: string | null;
  /** Where the match is: it decides which emotes are on offer. */
  place: EmotePlace;
  selfUserId: string;
  owned: readonly MatchEmote[];
  shown: readonly ShownEmote[];
  onSend: (kind: MatchEmote) => boolean | void;
  /** Tic Tac Toe: on a phone each comes from its own player on the pitch, not over the scoreboard, which is right under the top edge. */
  onStage?: boolean;
  /** Something lies over the pitch now (the answer sheet): what is said shows at the top meanwhile. */
  covered?: boolean;
  /** This player stands on the right (a penalty at the left goal): his come out there. */
  mirrored?: boolean;
  /** On a phone the button is beside the speaker, for a screen whose own header starts under that. */
  buttonOnTop?: boolean;
}
type Placing = Pick<LayerProps, 'covered' | 'mirrored' | 'buttonOnTop'>;

export function MatchEmotes({ source, matchId, contest, place, selfUserId, enabled = true, ...placing }: { source: EmoteSource; matchId: string; contest?: string | null; place: EmotePlace; selfUserId: string; enabled?: boolean } & Placing) {
  const { owned, shown, send } = useMatchEmotes(source, matchId, selfUserId, enabled);
  return <EmoteLayer matchId={matchId} contest={contest} place={place} selfUserId={selfUserId} owned={owned} shown={shown} onSend={send} onStage={source === 'grid'} {...placing} />;
}

export function EmoteLayer({ matchId, contest, place, selfUserId, owned, shown, onSend, onStage = false, covered = false, mirrored = false, buttonOnTop = false }: LayerProps) {
  const { t } = useLocale();
  const [muted, setMuted] = useMutedEmotes();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  // The rival has just used one on him: the result screen can say where they come from.
  const hit = shown.some((entry) => entry.userId !== selfUserId && isEmote(entry.kind) && !owned.includes(entry.kind)) && !muted;
  useEffect(() => { if (hit) noteToxicInterest('rival'); }, [hit]);
  useEffect(() => {
    if (!open) return;
    const away = (event: PointerEvent) => { if (!root.current?.contains(event.target as Node)) setOpen(false); };
    const esc = (event: KeyboardEvent) => { if (event.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', away);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', away); document.removeEventListener('keydown', esc); };
  }, [open]);
  const one = (side: 'me' | 'rival') => {
    const entry = shown.find((e) => (e.userId === selfUserId) === (side === 'me'));
    return (
      <div aria-live="polite">
        <AnimatePresence>
          {entry && !(side === 'rival' && muted) && (
            <Said key={entry.key} entry={entry} side={side} left={(side === 'me') !== mirrored} onStage={onStage} covered={covered} onMute={() => setMuted(true)} />
          )}
        </AnimatePresence>
      </div>
    );
  };
  return (
    <>
      {one('me')}
      {one('rival')}
      {(owned.length > 0 || muted) && (
        <div ref={root} className={cn('fixed z-[77]', buttonOnTop ? 'left-14 top-3 tall:md:left-4 tall:md:top-[calc(env(safe-area-inset-top,0px)+64px)]' : ['left-3 sm:left-4 sm:top-[calc(env(safe-area-inset-top,0px)+64px)]', onStage ? 'top-[calc(env(safe-area-inset-top,0px)+50px)]' : 'top-[calc(env(safe-area-inset-top,0px)+60px)]'])}>
          <button
            type="button"
            onClick={() => (owned.length > 0 ? setOpen((value) => !value) : setMuted(false))}
            aria-expanded={owned.length > 0 ? open : undefined}
            aria-label={owned.length > 0 ? t('emotes.title') : t('emotes.unmute')}
            title={owned.length > 0 ? t('emotes.title') : t('emotes.unmute')}
            className={cn('grid place-items-center rounded-full border-2 border-white/15 bg-surface-page-alt/90 text-white transition hover:bg-white/15', buttonOnTop ? 'size-9 md:size-10' : 'size-10')}
            data-emote-button
          >
            {owned.length > 0 ? <SmilePlus className="size-5" aria-hidden /> : <MessageSquareOff className="size-5" aria-hidden />}
          </button>
          <AnimatePresence>
            {open && owned.length > 0 && (
              <motion.div
                className={cn('absolute top-full mt-2 w-[min(320px,calc(100vw-24px))] origin-top-left', buttonOnTop ? '-left-11 tall:md:left-0' : 'left-0')}
                initial={{ opacity: 0, scale: 0.9, y: -6 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.94, transition: { duration: 0.12 } }}
              >
                <EmoteTray owned={owned} place={place} matchId={contest ?? matchId} onSend={(kind) => { const sent = onSend(kind); if (sent !== false) setOpen(false); return sent; }}
                  className="max-h-[min(400px,calc(100dvh-130px))]" />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}
    </>
  );
}

/** Under this it is a phone (the `sm:` classes here). */
const PHONE_MAX = 640;
/** The widest a line gets on a phone (EmoteBubble), and its tail. */
const PHONE_WIDE = 136;
const TAIL = 15;
/** How far the mute button hangs under the rival's bubble. */
const MUTE = 24;
/** What a tap may never miss for a bubble or its mute button: they are measured against these. */
const CONTROLS = '[data-prove-it], [data-grid-anchor="hud-actions"], [data-draw-offer], [data-grid-anchor="refused-answers"]';

/** A middle for something this wide that keeps all of it on the screen. */
const within = (x: number, wide: number) => Math.min(Math.max(x, wide / 2 + 8), window.innerWidth - wide / 2 - 8);

/** What opens over the board: an answer's refusal, a challenge's quiz. */
const SHEETS = '[data-grid-verdict], [role="dialog"][aria-modal="true"]';

/** Where a player's words are on a phone's stage now, and which way they point. */
interface Spot { x: number; y: number; tail: 'up' | 'down' | 'none' }

interface Size { wide: number; high: number }
/** Before the first one is measured. */
const USUAL: Size = { wide: PHONE_WIDE, high: 66 };

/** On the screen, clear of the bar at the top and of every control. */
function free(spot: Spot, side: 'me' | 'rival', { wide, high }: Size): boolean {
  const x = within(spot.x, wide);
  const top = spot.tail === 'down' ? spot.y - high : spot.y;
  const bottom = top + high + (side === 'rival' ? MUTE : 0);
  if (top < 60 || bottom > window.innerHeight) return false;
  return ![...document.querySelectorAll(CONTROLS)].some((control) => {
    const box = control.getBoundingClientRect();
    return box.width > 0 && box.top < bottom + 4 && box.bottom > top - 4 && box.left < x + wide / 2 + 8 && box.right > x - wide / 2 - 8;
  });
}

/**
 * On the grass under his feet: over his head they would lie on the board's clues or on his name (also while a celebration
 * has him somewhere else). Over his head all the same where a control is under him.
 * On a flat stage: over the board, or under it where the score is close above. No free place: the top corner.
 */
function stageSpot(side: 'me' | 'rival', size: Size): Spot | null {
  if (typeof window === 'undefined' || window.innerWidth >= PHONE_MAX || document.querySelector(SHEETS)) return null;
  const { left = 0, width = 0, top = 0, bottom = 0 } = document.querySelector(`[data-stage-seat="${side === 'me' ? 0 : 1}"]`)?.getBoundingClientRect() ?? {};
  let places: Spot[];
  if (width > 0 && top > 190 && bottom < window.innerHeight - 40) {
    const x = left + width / 2;
    places = [{ x, y: bottom + TAIL + 3, tail: 'up' }, { x, y: top - 10, tail: 'down' }];
  } else {
    const board = document.querySelector('[data-grid-anchor="board"]')?.getBoundingClientRect();
    if (!board) return null;
    const x = window.innerWidth * (side === 'me' ? 0.27 : 0.73);
    const over: Spot = { x, y: board.top - TAIL - 8, tail: 'down' };
    const under: Spot = { x, y: board.bottom + 8, tail: 'none' };
    places = board.top > 235 ? [over, under] : [under, over];
  }
  return places.find((spot) => free(spot, side, size)) ?? null;
}

/** One of them. On a phone's stage it goes with its player. */
function Said({ entry, side, left, onStage, covered, onMute }: { entry: ShownEmote; side: 'me' | 'rival'; left: boolean; onStage: boolean; covered: boolean; onMute: () => void }) {
  const { t } = useLocale();
  const [px] = useState(() => (typeof window === 'undefined' ? 150 : Math.round(Math.min(window.innerWidth * 0.3, 190))));
  const [spot, setSpot] = useState(() => (onStage ? stageSpot(side, USUAL) : null));
  const at = covered ? null : spot;
  const box = useRef<HTMLDivElement>(null);
  const follows = onStage && !covered;
  const tail = at?.tail ?? null;
  useEffect(() => {
    if (!follows) return;
    let frame = 0;
    const follow = () => {
      const bubble = box.current?.firstElementChild as HTMLElement | null | undefined;
      const now = stageSpot(side, bubble ? { wide: bubble.offsetWidth, high: bubble.offsetHeight } : USUAL);
      if ((now?.tail ?? null) !== tail) setSpot(now);
      else if (now && box.current) { box.current.style.left = `${within(now.x, box.current.offsetWidth).toFixed(1)}px`; box.current.style.top = `${now.y.toFixed(1)}px`; }
      frame = requestAnimationFrame(follow);
    };
    frame = requestAnimationFrame(follow);
    return () => cancelAnimationFrame(frame);
  }, [follows, tail, side]);
  return (
    <div
      ref={box}
      className={cn('pointer-events-none fixed z-[76] flex', at ? ['-translate-x-1/2', at.tail === 'down' && '-translate-y-full'] : [
        'w-[min(30vw,190px)] sm:top-[calc(env(safe-area-inset-top,0px)+104px)]', onStage ? 'top-[calc(env(safe-area-inset-top,0px)+12px)]' : 'top-[calc(env(safe-area-inset-top,0px)+104px)]',
        left ? ['justify-start sm:left-6', onStage ? 'left-14' : 'left-3'] : ['justify-end sm:right-6', onStage ? 'right-14' : 'right-3']])}
      style={at ? { left: within(at.x, PHONE_WIDE), top: at.y } : undefined}
    >
      <motion.div
        className="relative"
        style={{ transformOrigin: at ? (at.tail === 'down' ? '50% 100%' : '50% 0%') : left ? '0% 0%' : '100% 0%' }}
        initial={{ opacity: 0, scale: 0.3, y: at?.tail === 'down' ? 20 : at ? -20 : -30 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.6, y: at?.tail === 'down' ? 10 : -10, transition: { duration: 0.18 } }}
        transition={{ type: 'spring', stiffness: 420, damping: 20 }}
        data-emote-shown={entry.kind}
        data-emote-side={side}
      >
        <EmoteBubble kind={entry.kind} size={px} tail={at?.tail} />
        {side === 'me' && isEmoteLine(entry.kind) && <span className={at ? 'absolute left-0 top-full' : 'block'}><LanguageNote className={at && at.tail !== 'down' ? 'mt-1.5' : 'mt-5'} /></span>}
        {side === 'rival' && (
          <button type="button" onClick={onMute} aria-label={t('emotes.mute')} title={t('emotes.mute')}
            // In a phone's corner on its upper edge: the skip and the draw are right below.
            className={cn('pointer-events-auto absolute -bottom-6 -right-1 grid size-9 place-items-center rounded-full border-2 border-white/20 bg-black/80 text-white', onStage && !at && 'max-sm:-left-3 max-sm:-top-1.5 max-sm:bottom-auto max-sm:right-auto')}>
            <MessageSquareOff className="size-4" aria-hidden />
          </button>
        )}
      </motion.div>
    </div>
  );
}

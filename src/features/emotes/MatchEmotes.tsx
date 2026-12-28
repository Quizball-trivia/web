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

const plateOf = (side: 'me' | 'rival') => document.querySelector<HTMLElement>(`[data-stage-plate="${side === 'me' ? 0 : 1}"]`);

/** A middle for something this wide that keeps all of it on the screen. */
const within = (x: number, wide: number) => Math.min(Math.max(x, wide / 2 + 8), window.innerWidth - wide / 2 - 8);

/** Where a player's words come from on a phone's stage now: his own head there, or the strip over the board where the stage is a flat one. `under`: the free place below him. */
function stageSpot(side: 'me' | 'rival'): { x: number; y: number; under: number } | null {
  if (typeof window === 'undefined' || window.innerWidth >= PHONE_MAX) return null;
  const seat = side === 'me' ? 0 : 1;
  const player = document.querySelector<HTMLElement>(`[data-stage-seat="${seat}"]`);
  const { left = 0, width = 0, top = 0, bottom = 0 } = player?.getBoundingClientRect() ?? {};
  const over = top - 10;
  const his = width > 0 && over > 190 && top < window.innerHeight ? { x: left + width / 2, y: over, under: bottom + 4 } : null;
  // (A celebration hides the two in their places while it has them somewhere else.)
  if (his && player && player.style.opacity !== '0' && getComputedStyle(player).visibility !== 'hidden') return his;
  const board = document.querySelector('[data-stage-body]')?.getBoundingClientRect();
  // (With less over the board than the header and a line of three rows take, it comes from where he stood: never over the score.)
  return board && board.top > 235 ? { x: window.innerWidth * (side === 'me' ? 0.27 : 0.73), y: board.top - TAIL - 8, under: board.top - 3 } : his;
}

/** One of them. On a phone's stage it goes with its player. */
function Said({ entry, side, left, onStage, covered, onMute }: { entry: ShownEmote; side: 'me' | 'rival'; left: boolean; onStage: boolean; covered: boolean; onMute: () => void }) {
  const { t } = useLocale();
  const [px] = useState(() => (typeof window === 'undefined' ? 150 : Math.round(Math.min(window.innerWidth * 0.3, 190))));
  const [spot, setSpot] = useState(() => (onStage ? stageSpot(side) : null));
  const at = covered ? null : spot;
  const box = useRef<HTMLDivElement>(null);
  const note = useRef<HTMLDivElement>(null);
  const follows = onStage && !covered;
  const placed = at !== null;
  useEffect(() => {
    if (!follows) return;
    let frame = 0;
    const follow = () => {
      const now = stageSpot(side);
      if (now && !placed) setSpot(now);
      // What he says takes the place of his name over his head: over the name it would lie on the board's clues.
      if (now) plateOf(side)?.style.setProperty('visibility', 'hidden');
      // (Off the picture for a moment, under a celebration: it waits where it was.)
      if (now) for (const [el, y] of [[box.current, now.y], [note.current, now.under]] as const) {
        if (!el) continue;
        el.style.left = `${within(now.x, el.offsetWidth).toFixed(1)}px`;
        el.style.top = `${y.toFixed(1)}px`;
      }
      frame = requestAnimationFrame(follow);
    };
    frame = requestAnimationFrame(follow);
    const turned = () => setSpot(stageSpot(side));
    window.addEventListener('resize', turned);
    return () => { cancelAnimationFrame(frame); window.removeEventListener('resize', turned); plateOf(side)?.style.removeProperty('visibility'); };
  }, [follows, placed, side]);
  const noted = side === 'me' && isEmoteLine(entry.kind);
  return (
    <>
    <div
      ref={box}
      className={cn('pointer-events-none fixed z-[76] flex', at ? '-translate-x-1/2 -translate-y-full' : [
        'w-[min(30vw,190px)] sm:top-[calc(env(safe-area-inset-top,0px)+104px)]', onStage ? 'top-[calc(env(safe-area-inset-top,0px)+12px)]' : 'top-[calc(env(safe-area-inset-top,0px)+104px)]',
        left ? ['justify-start sm:left-6', onStage ? 'left-14' : 'left-3'] : ['justify-end sm:right-6', onStage ? 'right-14' : 'right-3']])}
      style={at ? { left: within(at.x, PHONE_WIDE), top: at.y } : undefined}
    >
      <motion.div
        className="relative"
        style={{ transformOrigin: at ? '50% 100%' : left ? '0% 0%' : '100% 0%' }}
        initial={{ opacity: 0, scale: 0.3, y: at ? 20 : -30 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.6, y: at ? 10 : -16, transition: { duration: 0.18 } }}
        transition={{ type: 'spring', stiffness: 420, damping: 20 }}
        data-emote-shown={entry.kind}
        data-emote-side={side}
      >
        <EmoteBubble kind={entry.kind} size={px} />
        {noted && !at && <LanguageNote />}
        {side === 'rival' && (
          <button type="button" onClick={onMute} aria-label={t('emotes.mute')} title={t('emotes.mute')}
            className="pointer-events-auto absolute -bottom-6 -right-1 grid size-9 place-items-center rounded-full border-2 border-white/20 bg-black/80 text-white">
            <MessageSquareOff className="size-4" aria-hidden />
          </button>
        )}
      </motion.div>
    </div>
    {/* (Under his feet: over his head it would hide his face, or a clue of the board.) */}
    {noted && at && <div ref={note} className="pointer-events-none fixed z-[76] -translate-x-1/2" style={{ left: within(at.x, 210), top: at.under }}><LanguageNote className="" /></div>}
    </>
  );
}

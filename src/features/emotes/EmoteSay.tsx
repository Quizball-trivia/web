'use client';

import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { MessageSquareOff } from 'lucide-react';
import { useLocale } from '@/contexts/LocaleContext';
import { cn } from '@/lib/utils';
import { EmoteTray, type QuickEmote } from './EmoteTray';
import type { Mouth, Tail } from './speech';
import type { MatchEmote } from './emotes';
import type { EmotePlace } from './places';
import { useMutedEmotes } from './mute';

const PAPER = '#FFE500';
const USED_KEY = 'emotes:used';
/** How long the words stay on the button in a match, before it is a small bubble again. */
const WORDS_MS = 6_000;

const TRAY_W = 320;
const TRAY_H = 400;
const GAP = 12;
/** Over the button the menu is worth opening from this height (it scrolls). */
const OVER_MIN = 260;

/** Beside the button and inside the screen: under it, or over it where there is more room (`up`: over it where it can be used there, so it does not hide
 * what is under the button). Null once the button has scrolled away. */
export function trayPlace(button: Pick<DOMRect, 'top' | 'bottom' | 'left'>, screen: { width: number; height: number }, up = false): CSSProperties | null {
  if (button.bottom < 0 || button.top > screen.height) return null;
  const width = Math.min(TRAY_W, screen.width - GAP * 2);
  const under = screen.height - button.bottom - GAP * 2;
  const over = button.top - GAP * 2;
  const down = !(up && over >= OVER_MIN) && (under >= TRAY_H || under >= over);
  return {
    width,
    left: Math.max(GAP, Math.min(button.left, screen.width - width - GAP)),
    maxHeight: Math.min(TRAY_H, down ? under : over),
    ...(down ? { top: button.bottom + GAP } : { bottom: screen.height - button.top + GAP }),
  };
}

const usedBefore = () => { try { return window.localStorage.getItem(USED_KEY) === '1'; } catch { return false; } };
const remember = () => { try { window.localStorage.setItem(USED_KEY, '1'); } catch { /* storage unavailable */ } };

/**
 * The button a player speaks with: a yellow bubble like the words that come out of it, its tail on his own player.
 * `tail` is where that player is. In a match the words fold away after a few seconds; on a result they stay.
 */
export function EmoteSay({ owned, place, matchId, onSend, tail, fold = false, small = false, hidden = false, up = false, quick, onQuick, className }: {
  owned: readonly MatchEmote[];
  place: EmotePlace;
  /** What a line is said once in: the match, or its whole series. */
  matchId: string;
  onSend: (kind: MatchEmote) => boolean | void;
  tail: Tail | Mouth;
  /** In a match: the words fold away `soon`, or are not there at all (`now`: no room for them). */
  fold?: false | 'soon' | 'now';
  /** Beside a small figure: as small as he is, but no harder to tap. */
  small?: boolean;
  /** Something covers the match: the lines are put away with the button. */
  hidden?: boolean;
  /** The question is under the button: the menu opens over it where it can. */
  up?: boolean;
  /** What everybody at this table may send besides (the Auction's faces and calls), on top of the menu. */
  quick?: readonly QuickEmote[];
  onQuick?: (id: string) => boolean | void;
  className?: string;
}) {
  const { t } = useLocale();
  const still = useReducedMotion();
  const [muted, setMuted] = useMutedEmotes();
  const [open, setOpen] = useState(false);
  const [trayPos, setTrayPos] = useState<CSSProperties | null>(null);
  const [words, setWords] = useState(() => !fold || !usedBefore());
  const root = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const tray = useRef<HTMLDivElement | null>(null);
  // The keyboard goes with it, once: it stands at the end of the page.
  const trayRef = useCallback((element: HTMLDivElement | null) => { tray.current = element; element?.focus({ preventScroll: true }); }, []);
  useEffect(() => {
    if (fold !== 'soon' || !words) return;
    const id = window.setTimeout(() => setWords(false), WORDS_MS);
    return () => window.clearTimeout(id);
  }, [fold, words]);
  useEffect(() => {
    if (!open) return;
    const position = () => {
      const rect = btn.current?.getBoundingClientRect();
      if (!rect) return;
      const next = trayPlace(rect, { width: window.innerWidth, height: window.innerHeight }, up);
      if (next) setTrayPos(next); else setOpen(false);
    };
    position();
    // Also when the focus goes elsewhere: a window that opens takes it.
    const away = (event: Event) => { const at = event.target as Node; if (!root.current?.contains(at) && !tray.current?.contains(at)) setOpen(false); };
    const esc = (event: KeyboardEvent) => { if (event.key !== 'Escape') return; setOpen(false); btn.current?.focus({ preventScroll: true }); };
    document.addEventListener('pointerdown', away);
    document.addEventListener('focusin', away);
    document.addEventListener('keydown', esc);
    window.addEventListener('resize', position);
    // Any scroller on the page moves the button.
    window.addEventListener('scroll', position, true);
    return () => { document.removeEventListener('pointerdown', away); document.removeEventListener('focusin', away); document.removeEventListener('keydown', esc); window.removeEventListener('resize', position); window.removeEventListener('scroll', position, true); };
  }, [open, up]);
  if (hidden && open) setOpen(false);
  const can = owned.length > 0 || Boolean(quick?.length);
  const said = words && fold !== 'now';
  if (!can && !muted) return null;
  return (
    <div ref={root} className={className}>
      <motion.button
        ref={btn}
        type="button"
        onClick={() => (can ? setOpen((value) => !value) : setMuted(false))}
        aria-expanded={can ? open : undefined}
        aria-label={can ? t('emotes.say') : t('emotes.unmute')}
        className={cn('relative flex items-center justify-center border-black text-center text-sm leading-[1.1] text-black transition hover:brightness-110 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white',
          small ? 'h-7 w-[38px] rounded-xl border-2 before:absolute before:-inset-2' : 'min-h-11 min-w-11 rounded-2xl border-[3px] px-2.5 py-1')}
        style={{ backgroundColor: PAPER, fontFamily: "'Poppins', sans-serif", fontWeight: 900 }}
        initial={still ? false : { scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ type: 'spring', stiffness: 380, damping: 15, delay: 0.5 }}
        data-emote-button
      >
        {!can ? <MessageSquareOff className="size-5" aria-hidden /> : said ? <span className="max-w-[110px]" style={{ textWrap: 'balance' }}>{t('emotes.say')}</span> : <Dots small={small} />}
        <BubbleTail tail={tail} small={small} middle={!said || !can} />
      </motion.button>
      {/* On the page itself: inside a moving or scaled card, `fixed` would count from that card. */}
      {trayPos && createPortal(
        <AnimatePresence>
          {open && can && (
            <motion.div
              ref={trayRef}
              tabIndex={-1}
              // A number typed here is not an answer to the question behind it.
              onKeyDown={(event) => { if (event.key !== 'Escape') event.stopPropagation(); }}
              className={cn('fixed z-[80] flex flex-col outline-none', trayPos.top === undefined ? 'origin-bottom' : 'origin-top')}
              style={trayPos}
              initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.94, transition: { duration: 0.12 } }}
            >
              <EmoteTray owned={owned} place={place} matchId={matchId} className="min-h-0" quick={quick}
                onQuick={(id) => { const sent = onQuick?.(id); if (sent !== false) { remember(); setOpen(false); } return sent; }}
                onSend={(kind) => { const sent = onSend(kind); if (sent !== false) { remember(); setOpen(false); } return sent; }} />
            </motion.div>
          )}
        </AnimatePresence>,
        document.body,
      )}
    </div>
  );
}

function Dots({ small }: { small: boolean }) {
  return <span aria-hidden className={small ? 'flex gap-[3px]' : 'flex gap-1'}>{[0, 1, 2].map((i) => <span key={i} className={cn('rounded-full bg-black', small ? 'size-[5px]' : 'size-1.5')} />)}</span>;
}

function BubbleTail({ tail, middle, small }: { tail: Tail | Mouth; middle: boolean; small: boolean }) {
  if (tail === 'mouth' || tail === 'mouth-right') {
    return (
      <svg aria-hidden viewBox="0 0 22 18" width={small ? 12 : 18} height={small ? 10 : 15} className={cn('absolute overflow-visible', small ? (tail === 'mouth' ? '-bottom-[8px] left-1.5' : '-bottom-[8px] right-1.5 -scale-x-100') : '-bottom-[11px] start-2 rtl:-scale-x-100')}>
        <path d="M4 0 L-3 14 L16 1" fill={PAPER} stroke="#000000" strokeWidth={3.4} strokeLinejoin="round" />
        <rect x={2} y={-5} width={16} height={6} fill={PAPER} />
      </svg>
    );
  }
  if (tail === 'left' || tail === 'right') {
    return (
      <svg aria-hidden viewBox="0 0 24 16" width={18} height={12} className={cn('absolute top-1/2 overflow-visible', tail === 'right' ? '-right-[15px] -translate-y-1/2 -rotate-90' : '-left-[15px] -translate-y-1/2 rotate-90')}>
        <path d="M2 0 L12 14 L22 0" fill={PAPER} stroke="#000000" strokeWidth={3.4} strokeLinejoin="round" />
        <rect x={0} y={-5} width={24} height={5} fill={PAPER} />
      </svg>
    );
  }
  return (
    <svg aria-hidden viewBox="0 0 24 16" width={20} height={13} className={cn('absolute overflow-visible', middle ? 'left-1/2 -translate-x-1/2' : 'left-[62%]', tail === 'down' ? '-bottom-[13px]' : '-top-[13px] rotate-180')}>
      <path d="M2 0 L12 14 L22 0" fill={PAPER} stroke="#000000" strokeWidth={3.4} strokeLinejoin="round" />
      <rect x={0} y={-5} width={24} height={5} fill={PAPER} />
    </svg>
  );
}

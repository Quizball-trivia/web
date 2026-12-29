'use client';

import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { MessageSquareOff } from 'lucide-react';
import { useLocale } from '@/contexts/LocaleContext';
import { cn } from '@/lib/utils';
import { EmoteTray } from './EmoteTray';
import type { MatchEmote } from './emotes';
import type { EmotePlace } from './places';
import { useMutedEmotes } from './mute';

const PAPER = '#FFE500';
const USED_KEY = 'emotes:used';
/** How long the words stay on the button in a match, before it is a small bubble again. */
const WORDS_MS = 6_000;

const usedBefore = () => { try { return window.localStorage.getItem(USED_KEY) === '1'; } catch { return false; } };
const remember = () => { try { window.localStorage.setItem(USED_KEY, '1'); } catch { /* storage unavailable */ } };

/**
 * The button a player speaks with: a yellow bubble like the words that come out of it, its tail on his own player.
 * `tail` is where that player is. In a match the words fold away after a few seconds; on a result they stay.
 */
export function EmoteSay({ owned, place, matchId, onSend, tail, fold = false, className }: {
  owned: readonly MatchEmote[];
  place: EmotePlace;
  /** What a line is said once in: the match, or its whole series. */
  matchId: string;
  onSend: (kind: MatchEmote) => boolean | void;
  tail: 'up' | 'down' | 'mouth';
  fold?: boolean;
  className?: string;
}) {
  const { t } = useLocale();
  const still = useReducedMotion();
  const [muted, setMuted] = useMutedEmotes();
  const [open, setOpen] = useState(false);
  const [trayPos, setTrayPos] = useState<{ top: number; left: number } | null>(null);
  const [words, setWords] = useState(() => !fold || !usedBefore());
  const root = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!fold || !words) return;
    const id = window.setTimeout(() => setWords(false), WORDS_MS);
    return () => window.clearTimeout(id);
  }, [fold, words]);
  useEffect(() => {
    if (!open) return;
    const position = () => {
      const rect = btn.current?.getBoundingClientRect();
      if (!rect) return;
      const trayW = Math.min(320, window.innerWidth - 24);
      setTrayPos({ top: rect.bottom + 12, left: Math.max(12, Math.min(rect.left, window.innerWidth - trayW - 12)) });
    };
    position();
    const away = (event: PointerEvent) => { if (!root.current?.contains(event.target as Node)) setOpen(false); };
    const esc = (event: KeyboardEvent) => { if (event.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', away);
    document.addEventListener('keydown', esc);
    window.addEventListener('resize', position);
    return () => { document.removeEventListener('pointerdown', away); document.removeEventListener('keydown', esc); window.removeEventListener('resize', position); };
  }, [open]);
  const can = owned.length > 0;
  if (!can && !muted) return null;
  return (
    <div ref={root} className={className}>
      <motion.button
        ref={btn}
        type="button"
        onClick={() => (can ? setOpen((value) => !value) : setMuted(false))}
        aria-expanded={can ? open : undefined}
        aria-label={can ? t('emotes.say') : t('emotes.unmute')}
        className="relative flex min-h-11 min-w-11 items-center justify-center rounded-2xl border-[3px] border-black px-2.5 py-1 text-center text-[13px] leading-[1.1] text-black shadow-[0_6px_18px_rgba(0,0,0,0.45)] transition hover:brightness-110 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
        style={{ backgroundColor: PAPER, fontFamily: "'Poppins', sans-serif", fontWeight: 900 }}
        initial={still ? false : { scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ type: 'spring', stiffness: 380, damping: 15, delay: 0.5 }}
        data-emote-button
      >
        {!can ? <MessageSquareOff className="size-5" aria-hidden /> : words ? <span className="max-w-[110px]" style={{ textWrap: 'balance' }}>{t('emotes.say')}</span> : <Dots />}
        <Tail tail={tail} middle={!words || !can} />
      </motion.button>
      <AnimatePresence>
        {open && can && (
          <motion.div
            className={trayPos ? 'fixed z-[80] w-[min(320px,calc(100vw-24px))] origin-top-left' : 'absolute left-0 top-full z-10 mt-3 w-[min(320px,calc(100vw-24px))] origin-top-left'}
            style={trayPos ? { top: trayPos.top, left: trayPos.left } : undefined}
            initial={{ opacity: 0, scale: 0.9, y: -6 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.94, transition: { duration: 0.12 } }}
          >
            <EmoteTray owned={owned} place={place} matchId={matchId} className="max-h-[min(400px,calc(100dvh-130px))]"
              onSend={(kind) => { const sent = onSend(kind); if (sent !== false) { remember(); setOpen(false); } return sent; }} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Dots() {
  return <span aria-hidden className="flex gap-1">{[0, 1, 2].map((i) => <span key={i} className="size-1.5 rounded-full bg-black" />)}</span>;
}

function Tail({ tail, middle }: { tail: 'up' | 'down' | 'mouth'; middle: boolean }) {
  if (tail === 'mouth') {
    return (
      <svg aria-hidden viewBox="0 0 22 18" width={18} height={15} className="absolute -bottom-[11px] left-2 overflow-visible">
        <path d="M4 0 L-3 14 L16 1" fill={PAPER} stroke="#000000" strokeWidth={3.4} strokeLinejoin="round" />
        <rect x={2} y={-5} width={16} height={6} fill={PAPER} />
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

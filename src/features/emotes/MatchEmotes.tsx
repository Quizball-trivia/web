'use client';

/**
 * The emotes of a two-player ranked match (Kickoff, Tic Tac Toe), over whatever screen it is on: this player's come out
 * on the left, the rival's on the right, where the scoreboard has them. The button is there only for a player who has
 * emotes, or who has muted them (so he can have them back).
 */

import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { SmilePlus, VolumeX } from 'lucide-react';
import { useLocale } from '@/contexts/LocaleContext';
import { EmoteBubble } from './EmoteBubble';
import { EmoteTray } from './EmoteTray';
import { LanguageNote } from './LanguageNote';
import { isEmoteLine, type Emote } from './emotes';
import type { EmotePlace } from './places';
import { useMutedEmotes } from './mute';
import { useMatchEmotes, type EmoteSource, type ShownEmote } from './useEmotes';

interface LayerProps {
  matchId: string;
  /** Where the match is: it decides which emotes are on offer. */
  place: EmotePlace;
  selfUserId: string;
  owned: readonly Emote[];
  shown: readonly ShownEmote[];
  onSend: (kind: Emote) => boolean | void;
  /** On a phone: over the scoreboard's own two players, for a game whose board starts right under it. */
  high?: boolean;
}

export function MatchEmotes({ source, matchId, place, selfUserId, enabled = true }: { source: EmoteSource; matchId: string; place: EmotePlace; selfUserId: string; enabled?: boolean }) {
  const { owned, shown, send } = useMatchEmotes(source, matchId, selfUserId, enabled);
  return <EmoteLayer matchId={matchId} place={place} selfUserId={selfUserId} owned={owned} shown={shown} onSend={send} high={source === 'grid'} />;
}

export function EmoteLayer({ matchId, place, selfUserId, owned, shown, onSend, high = false }: LayerProps) {
  const { t } = useLocale();
  const [muted, setMuted] = useMutedEmotes();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (event: PointerEvent) => { if (!root.current?.contains(event.target as Node)) setOpen(false); };
    const esc = (event: KeyboardEvent) => { if (event.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', away);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', away); document.removeEventListener('keydown', esc); };
  }, [open]);
  const size = 'min(30vw, 190px)';
  const one = (side: 'me' | 'rival') => {
    const entry = shown.find((e) => (e.userId === selfUserId) === (side === 'me'));
    return (
      <div aria-live="polite" className={`pointer-events-none fixed z-[76] flex sm:top-[calc(env(safe-area-inset-top,0px)+104px)] ${high ? 'top-[calc(env(safe-area-inset-top,0px)+12px)]' : 'top-[calc(env(safe-area-inset-top,0px)+104px)]'} ${side === 'me' ? `justify-start sm:left-6 ${high ? 'left-14' : 'left-3'}` : `justify-end sm:right-6 ${high ? 'right-14' : 'right-3'}`}`} style={{ width: size }}>
        <AnimatePresence>
          {entry && !(side === 'rival' && muted) && (
            <motion.div
              key={entry.key}
              className="relative"
              style={{ transformOrigin: side === 'me' ? '0% 0%' : '100% 0%' }}
              initial={{ opacity: 0, scale: 0.3, y: -30 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.6, y: -16, transition: { duration: 0.18 } }}
              transition={{ type: 'spring', stiffness: 420, damping: 20 }}
              data-emote-shown={entry.kind}
              data-emote-side={side}
            >
              <Sized high={high}>{(px) => <EmoteBubble kind={entry.kind} size={px} />}</Sized>
              {side === 'me' && isEmoteLine(entry.kind) && <LanguageNote />}
              {side === 'rival' && (
                <button type="button" onClick={() => setMuted(true)} aria-label={t('emotes.mute')} title={t('emotes.mute')}
                  className="pointer-events-auto absolute -bottom-6 -right-1 grid size-9 place-items-center rounded-full border-2 border-white/20 bg-black/80 text-white">
                  <VolumeX className="size-4" aria-hidden />
                </button>
              )}
            </motion.div>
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
        <div ref={root} className={`fixed left-3 z-[77] sm:left-4 sm:top-[calc(env(safe-area-inset-top,0px)+64px)] ${high ? 'top-[calc(env(safe-area-inset-top,0px)+50px)]' : 'top-[calc(env(safe-area-inset-top,0px)+60px)]'}`}>
          <button
            type="button"
            onClick={() => (owned.length > 0 ? setOpen((value) => !value) : setMuted(false))}
            aria-expanded={owned.length > 0 ? open : undefined}
            aria-label={owned.length > 0 ? t('emotes.title') : t('emotes.unmute')}
            title={owned.length > 0 ? t('emotes.title') : t('emotes.unmute')}
            className="grid size-10 place-items-center rounded-full border-2 border-white/15 bg-surface-page-alt/90 text-white transition hover:bg-white/15"
            data-emote-button
          >
            {owned.length > 0 ? <SmilePlus className="size-5" aria-hidden /> : <VolumeX className="size-5" aria-hidden />}
          </button>
          <AnimatePresence>
            {open && owned.length > 0 && (
              <motion.div
                className="absolute left-0 top-full mt-2 w-[min(320px,calc(100vw-24px))] origin-top-left"
                initial={{ opacity: 0, scale: 0.9, y: -6 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.94, transition: { duration: 0.12 } }}
              >
                <EmoteTray owned={owned} place={place} matchId={matchId} onSend={(kind) => { const sent = onSend(kind); if (sent !== false) setOpen(false); return sent; }}
                  className="max-h-[min(400px,calc(100dvh-130px))]" />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}
    </>
  );
}

/** Measured in pixels: as wide as its place on the screen when it opens. */
function Sized({ high, children }: { high: boolean; children: (px: number) => React.ReactNode }) {
  const [px] = useState(() => (typeof window === 'undefined' ? 150 : Math.round(Math.min(window.innerWidth * (high && window.innerWidth < 640 ? 0.24 : 0.3), 190))));
  return <>{children(px)}</>;
}

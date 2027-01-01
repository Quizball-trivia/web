'use client';

import { AnimatePresence, motion } from 'motion/react';
import { MessageSquareOff } from 'lucide-react';
import { useLocale } from '@/contexts/LocaleContext';
import { EmoteBubble } from './EmoteBubble';
import { useMutedEmotes } from './mute';
import type { ShownEmote } from './useEmotes';

export type EmoteSide = 'me' | 'rival';

/** What one player has just said, for as long as it is up. The rival's has the way to hear no more of them. */
export function EmotePop({ entry, side, size, origin }: { entry: ShownEmote | undefined; side: EmoteSide; size: number; /** Where it comes out of. */ origin: string }) {
  const { t } = useLocale();
  const [muted, setMuted] = useMutedEmotes();
  return (
    <AnimatePresence>
      {entry && !(side === 'rival' && muted) && (
        <motion.div
          key={entry.key}
          className="relative"
          style={{ transformOrigin: origin }}
          initial={{ opacity: 0, scale: 0.3 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.6, transition: { duration: 0.18 } }}
          transition={{ type: 'spring', stiffness: 420, damping: 20 }}
          data-emote-shown={entry.kind}
          data-emote-side={side}
        >
          <EmoteBubble kind={entry.kind} size={size} />
          {side === 'rival' && (
            <button type="button" onClick={() => setMuted(true)} aria-label={t('emotes.mute')} title={t('emotes.mute')}
              className="pointer-events-auto absolute -end-2 -top-3 grid size-7 place-items-center rounded-full bg-black text-white before:absolute before:-inset-2">
              <MessageSquareOff className="size-3.5" aria-hidden />
            </button>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

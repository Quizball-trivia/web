'use client';

import { useLayoutEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { MessageSquareOff } from 'lucide-react';
import { useLocale } from '@/contexts/LocaleContext';
import { EmoteBubble } from './EmoteBubble';
import { useMutedEmotes } from './mute';
import { speechPlace, speechSize, type Screen, type Speaker } from './speech';
import type { EmoteSide } from './EmotePop';
import type { ShownEmote } from './useEmotes';

/** What a player has just said, coming out of his own head wherever he stands on the screen. */
export function SpeechBubble({ entry, side, speaker, other, screen }: { entry: ShownEmote | undefined; side: EmoteSide; speaker: Speaker | null; other: Speaker | null; screen: Screen }) {
  const [muted] = useMutedEmotes();
  return (
    <div aria-live="polite">
      <AnimatePresence>
        {entry && speaker && !(side === 'rival' && muted) && <Said key={entry.key} entry={entry} side={side} speaker={speaker} other={other} screen={screen} />}
      </AnimatePresence>
    </div>
  );
}

function Said({ entry, side, speaker, other, screen }: { entry: ShownEmote; side: EmoteSide; speaker: Speaker; other: Speaker | null; screen: Screen }) {
  const { t } = useLocale();
  const [, setMuted] = useMutedEmotes();
  const root = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 140, height: 60 });
  useLayoutEffect(() => {
    const element = root.current;
    if (element) setSize({ width: element.offsetWidth, height: element.offsetHeight });
  }, [entry.kind, speaker.from, screen.width, screen.height]);
  const { left, top, tail, tailAt } = speechPlace(speaker, other, size, screen);
  return (
    <motion.div
      ref={root}
      className="pointer-events-none fixed z-[76] w-max transition-[left,top] duration-200 ease-linear"
      style={{ left, top, transformOrigin: `${tailAt}px ${tail === 'down' ? '100%' : '0%'}` }}
      initial={{ opacity: 0, scale: 0.3 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.6, transition: { duration: 0.18 } }}
      transition={{ type: 'spring', stiffness: 420, damping: 22 }}
      data-emote-shown={entry.kind}
      data-emote-side={side}
    >
      <EmoteBubble kind={entry.kind} size={speaker.from === 'stage' && screen.width < 640 ? 96 : speechSize(screen)} compact={speaker.from === 'stage'} tail={tail} tailAt={tailAt} />
      {side === 'rival' && (
        <button type="button" onClick={() => setMuted(true)} aria-label={t('emotes.mute')} title={t('emotes.mute')}
          className={`pointer-events-auto absolute -end-2 grid size-7 place-items-center rounded-full bg-black text-white before:absolute before:-inset-2 ${tail === 'down' ? '-top-3' : '-bottom-3'}`}>
          <MessageSquareOff className="size-3.5" aria-hidden />
        </button>
      )}
    </motion.div>
  );
}

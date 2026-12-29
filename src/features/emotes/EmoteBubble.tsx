'use client';

import { useLocale } from '@/contexts/LocaleContext';
import { EMOTE_FACE, EMOTE_TEXT, isEmoteFace, isFreeWord, type MatchEmote } from './emotes';

const heavy = { fontFamily: "'Poppins', sans-serif", fontWeight: 900 } as const;

/** What one emote looks like: a line in a speech bubble (a free word's is yellow), or a face. */
export function EmoteBubble({ kind, call, size, compact = false, tail = 'down', tailAt, reach = false }: {
  kind?: MatchEmote;
  /** Instead of an emote: a free word of the game's own, already in the reader's language. */
  call?: string;
  /** About how wide it may be: the text and the face go with it. */
  size: number;
  /** On a small card: as small as `size` says, down to letters of 9 px. */
  compact?: boolean;
  /** Where its speaker is. */
  tail?: 'down' | 'up' | 'none';
  /** How far along the bubble its tail is, in px; the middle by default. */
  tailAt?: number;
  /** Raised over a neighbour's words by `--lift`: the tail still comes down to its own speaker. */
  reach?: boolean;
}) {
  const { t } = useLocale();
  if (kind && isEmoteFace(kind)) {
    return <span role="img" aria-label={t(EMOTE_TEXT[kind])} className="block leading-none drop-shadow-[0_6px_14px_rgba(0,0,0,0.5)]" style={{ fontSize: Math.round(size * 0.5) }}>{EMOTE_FACE[kind]}</span>;
  }
  const words = kind ? t(EMOTE_TEXT[kind]) : call ?? '';
  const paper = !kind || isFreeWord(kind) ? '#FFE500' : '#FFFFFF';
  const wide = Math.max(compact ? 92 : 136, size * 1.35);
  // As large as its longest word allows: a word is never cut in two (the frame and its padding take 32 px; a letter is about 0.72 of the size).
  const longest = Math.max(...words.split(/\s+/).map((word) => word.length));
  const text = Math.floor(Math.min(Math.max(compact ? 9 : 13, Math.min(22, size * 0.135)), (wide - 32) / (longest * 0.72)));
  return (
    <span
      className="relative block w-max break-words rounded-2xl border-[3px] border-black px-3 py-2 text-center leading-[1.15] text-black shadow-[0_6px_18px_rgba(0,0,0,0.45)]"
      style={{ ...heavy, backgroundColor: paper, fontSize: text, maxWidth: wide, textWrap: 'balance' }}
      dir="auto"
    >
      {words}
      {tail !== 'none' && <svg
        aria-hidden viewBox="0 0 24 16" width={24} height={16} preserveAspectRatio="none"
        style={{ left: tailAt === undefined ? '50%' : tailAt - 3, ...(reach ? { height: 'calc(16px + var(--lift, 0px))', bottom: 'calc(-15px - var(--lift, 0px))' } : {}) }}
        className={`absolute -translate-x-1/2 overflow-visible ${tail === 'up' ? '-top-[15px] rotate-180' : '-bottom-[15px]'}`}
      >
        <path d="M2 0 L12 14 L22 0" fill={paper} stroke="#000000" strokeWidth={3} strokeLinejoin="round" />
        {!reach && <rect x={0} y={-4} width={24} height={4.5} fill={paper} />}
      </svg>}
    </span>
  );
}

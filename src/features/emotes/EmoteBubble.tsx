'use client';

import { useLocale } from '@/contexts/LocaleContext';
import type { AvatarCustomization } from '@/types/game';
import { AvatarEmote } from './AvatarEmote';
import { EMOTE_TEXT, isEmoteLine, type Emote } from './emotes';

const heavy = { fontFamily: "'Poppins', sans-serif", fontWeight: 900 } as const;

/** What one emote looks like: a line in a speech bubble, a move acted out by the sender's avatar. */
export function EmoteBubble({ kind, customization, size, color, mirror = false }: {
  kind: Emote;
  customization: AvatarCustomization | null;
  /** A move's disc; a line's text goes with it. */
  size: number;
  color?: string;
  mirror?: boolean;
}) {
  const { t } = useLocale();
  if (!isEmoteLine(kind)) {
    return <span role="img" aria-label={t(EMOTE_TEXT[kind])} className="block"><AvatarEmote kind={kind} customization={customization} size={size} color={color} mirror={mirror} /></span>;
  }
  const text = Math.round(Math.max(13, Math.min(22, size * 0.135)));
  return (
    <span
      className="relative block w-max break-words rounded-2xl border-[3px] border-black bg-white px-3 py-2 text-center leading-[1.15] text-black shadow-[0_6px_18px_rgba(0,0,0,0.45)]"
      style={{ ...heavy, fontSize: text, maxWidth: Math.max(136, size * 1.35), textWrap: 'balance' }}
      dir="auto"
    >
      {t(EMOTE_TEXT[kind])}
      <svg
        aria-hidden viewBox="0 0 24 16" width={24} height={16}
        className="absolute -bottom-[15px] left-1/2 -translate-x-1/2 overflow-visible"
      >
        <path d="M2 0 L12 14 L22 0" fill="#FFFFFF" stroke="#000000" strokeWidth={3} strokeLinejoin="round" />
        <rect x={0} y={-4} width={24} height={4.5} fill="#FFFFFF" />
      </svg>
    </span>
  );
}

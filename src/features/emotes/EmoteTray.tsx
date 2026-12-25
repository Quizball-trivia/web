'use client';

import { useEffect, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { useLocale } from '@/contexts/LocaleContext';
import type { AvatarCustomization } from '@/types/game';
import { AvatarEmote } from './AvatarEmote';
import { EMOTES, EMOTE_EVERY_MS, EMOTE_TEXT, isEmoteLine, isEmoteMove, type Emote } from './emotes';
import { useMutedEmotes } from './mute';
import { useSaidLines } from './useEmotes';

const heavy = { fontFamily: "'Poppins', sans-serif", fontWeight: 900 } as const;

/** The emotes a player has: his own avatar in every move, then the lines. A line already said in this match is struck off. */
export function EmoteTray({ owned, matchId, customization, onSend, className = '' }: {
  owned: readonly Emote[];
  matchId: string;
  customization: AvatarCustomization | null;
  /** False: not sent (too soon after the last one). */
  onSend: (kind: Emote) => boolean | void;
  className?: string;
}) {
  const { t } = useLocale();
  const [muted, setMuted] = useMutedEmotes();
  const [said, say] = useSaidLines(matchId);
  const [cooling, setCooling] = useState(false);
  useEffect(() => {
    if (!cooling) return;
    const id = window.setTimeout(() => setCooling(false), EMOTE_EVERY_MS);
    return () => window.clearTimeout(id);
  }, [cooling]);
  const send = (kind: Emote) => { if (onSend(kind) === false) return; setCooling(true); say(kind); };
  const mine = EMOTES.filter((kind) => owned.includes(kind));
  return (
    <div className={`rounded-[22px] border-2 border-white/10 bg-surface-page-alt/95 p-2.5 text-white shadow-[0_12px_40px_rgba(0,0,0,0.55)] ${className}`} role="group" aria-label={t('emotes.title')} data-emote-tray>
      <div className="mb-2 flex items-center justify-between gap-2 pl-1">
        <p className="text-sm uppercase" style={heavy}>{t('emotes.title')}</p>
        <button type="button" onClick={() => setMuted(!muted)} aria-pressed={muted} aria-label={t(muted ? 'emotes.unmute' : 'emotes.mute')} title={t(muted ? 'emotes.unmute' : 'emotes.mute')}
          className="grid size-9 place-items-center rounded-full bg-white/10 text-white/80 transition hover:bg-white/20">
          {muted ? <VolumeX className="size-4" aria-hidden /> : <Volume2 className="size-4" aria-hidden />}
        </button>
      </div>
      {mine.some(isEmoteMove) && (
        <div className="mb-2 grid grid-cols-5 gap-1 pt-3">
          {mine.filter(isEmoteMove).map((kind) => (
            <button key={kind} type="button" disabled={cooling} onClick={() => send(kind)} aria-label={t(EMOTE_TEXT[kind])} title={t(EMOTE_TEXT[kind])} data-emote={kind}
              className="grid place-items-center rounded-2xl p-0.5 transition hover:bg-white/10 active:scale-90 disabled:opacity-40">
              <AvatarEmote kind={kind} customization={customization} size={52} still />
            </button>
          ))}
        </div>
      )}
      <div className="flex flex-col gap-1">
        {mine.filter(isEmoteLine).map((kind) => {
          const used = said.includes(kind);
          return (
            <button key={kind} type="button" disabled={cooling || used} onClick={() => send(kind)} data-emote={kind} data-said={used || undefined}
              className={`min-h-9 rounded-xl px-3 py-1.5 text-left text-[13px] leading-tight transition active:scale-[0.98] rtl:text-right ${used ? 'bg-white/5 text-white/35 line-through' : 'bg-white text-black hover:bg-brand-yellow disabled:opacity-50'}`} style={heavy}>
              {t(EMOTE_TEXT[kind])}
            </button>
          );
        })}
      </div>
    </div>
  );
}

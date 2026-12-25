'use client';

import { useEffect, useState } from 'react';
import { Globe, Volume2, VolumeX } from 'lucide-react';
import { useLocale } from '@/contexts/LocaleContext';
import { EMOTE_EVERY_MS, EMOTE_FACE, EMOTE_TEXT, isEmoteLine, isEmoteFace, type Emote } from './emotes';
import { useMutedEmotes } from './mute';
import { emotesAt, type EmotePlace } from './places';
import { useSaidLines } from './useEmotes';

const heavy = { fontFamily: "'Poppins', sans-serif", fontWeight: 900 } as const;

/**
 * The emotes a player has for where he is: the four best on top, the rest that fit there under them. A line already
 * said in this match is struck off, at the end.
 */
export function EmoteTray({ owned, place, matchId, onSend, className = '' }: {
  owned: readonly Emote[];
  place: EmotePlace;
  matchId: string;
  /** False: not sent (too soon after the last one). */
  onSend: (kind: Emote) => boolean | void;
  className?: string;
}) {
  const { t } = useLocale();
  const [muted, setMuted] = useMutedEmotes();
  const [said, say] = useSaidLines(matchId);
  const [cooling, setCooling] = useState(false);
  // Where he was when he opened it: nothing changes under his finger if the game moves on meanwhile.
  const [here] = useState(place);
  useEffect(() => {
    if (!cooling) return;
    const id = window.setTimeout(() => setCooling(false), EMOTE_EVERY_MS);
    return () => window.clearTimeout(id);
  }, [cooling]);
  const send = (kind: Emote) => { if (onSend(kind) === false) return; setCooling(true); say(kind); };
  const { top, more } = emotesAt(here, owned, said);
  const faces = more.filter(isEmoteFace);
  const lines = more.filter(isEmoteLine);
  return (
    <div className={`flex flex-col rounded-[22px] border-2 border-white/10 bg-surface-page-alt/95 p-2.5 text-white shadow-[0_12px_40px_rgba(0,0,0,0.55)] ${className}`} role="group" aria-label={t('emotes.title')} data-emote-tray data-emote-place={here}>
      <div className="mb-2 flex shrink-0 items-center justify-between gap-2 pl-1">
        <div className="min-w-0">
          <p className="text-sm uppercase" style={heavy}>{t('emotes.title')}</p>
          <p className="mt-0.5 flex items-center gap-1 text-[11px] leading-tight text-white/70"><Globe className="size-3 shrink-0" aria-hidden />{t('emotes.everyLanguage')}</p>
        </div>
        <button type="button" onClick={() => setMuted(!muted)} aria-pressed={muted} aria-label={t(muted ? 'emotes.unmute' : 'emotes.mute')} title={t(muted ? 'emotes.unmute' : 'emotes.mute')}
          className="grid size-9 shrink-0 place-items-center rounded-full bg-white/10 text-white/80 transition hover:bg-white/20">
          {muted ? <VolumeX className="size-4" aria-hidden /> : <Volume2 className="size-4" aria-hidden />}
        </button>
      </div>
      <div className="min-h-0 overflow-y-auto overscroll-contain">
        <div className="grid grid-cols-2 gap-1.5" data-emote-top>
          {top.map((kind) => (
            <button key={kind} type="button" disabled={cooling} onClick={() => send(kind)} data-emote={kind}
              className={`flex h-[70px] items-center justify-center rounded-2xl px-2 py-1.5 text-center leading-tight transition active:scale-95 disabled:opacity-50 ${isEmoteLine(kind) ? 'bg-white text-[13px] text-black hover:bg-brand-yellow' : 'bg-white/10 hover:bg-white/20'}`} style={{ ...heavy, textWrap: 'balance' }}>
              {isEmoteFace(kind) ? <span className="text-4xl leading-none" role="img" aria-label={t(EMOTE_TEXT[kind])}>{EMOTE_FACE[kind]}</span> : <span className="max-w-full break-words">{t(EMOTE_TEXT[kind])}</span>}
            </button>
          ))}
        </div>
        {more.length > 0 && <p className="mb-1.5 mt-3 pl-1 text-[11px] uppercase text-white/60" style={heavy}>{t('emotes.more')}</p>}
        {faces.length > 0 && (
          <div className="mb-2 grid grid-cols-5 gap-1">
            {faces.map((kind) => (
              <button key={kind} type="button" disabled={cooling} onClick={() => send(kind)} aria-label={t(EMOTE_TEXT[kind])} title={t(EMOTE_TEXT[kind])} data-emote={kind}
                className="grid h-12 place-items-center rounded-2xl bg-white/10 text-2xl leading-none transition hover:bg-white/20 active:scale-90 disabled:opacity-40">
                {EMOTE_FACE[kind]}
              </button>
            ))}
          </div>
        )}
        <div className="flex flex-col gap-1">
          {lines.map((kind) => {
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
    </div>
  );
}

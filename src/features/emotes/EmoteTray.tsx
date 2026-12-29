'use client';

import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Globe, Lock, MessageSquare, MessageSquareOff } from 'lucide-react';
import { useLocale } from '@/contexts/LocaleContext';
import { noteToxicInterest } from '@/features/store/toxic/interest';
import { useToxicOnSale } from '@/features/store/toxic/onSale';
import { EmoteBubble } from './EmoteBubble';
import { EMOTES, EMOTE_EVERY_MS, EMOTE_FACE, EMOTE_TEXT, isEmote, isEmoteLine, isEmoteFace, isFreeWord, type Emote, type MatchEmote } from './emotes';
import { useMutedEmotes } from './mute';
import { emotesAt, type EmotePlace } from './places';
import { useSaidLines } from './useEmotes';

const heavy = { fontFamily: "'Poppins', sans-serif", fontWeight: 900 } as const;
/** How long the look at a locked one stays up. */
const LOOK_MS = 3_200;

/** Something free that is not one of the emotes: a face, or a called word. */
export interface QuickEmote { id: string; label: string; face?: string }

/**
 * What a player can send from where he is: the game's two free words, then the emotes he has bought (the four best on
 * top, a line already said in this match struck off at the end), then the Toxic Cards he does not have, locked: a tap
 * shows what the rival would see and where to get it. Nothing here ever leaves the match.
 */
export function EmoteTray({ owned: kinds, place, matchId, onSend, quick = [], onQuick, className = '' }: {
  owned: readonly MatchEmote[];
  place: EmotePlace;
  matchId: string;
  /** False: not sent (too soon after the last one). */
  onSend: (kind: MatchEmote) => boolean | void;
  quick?: readonly QuickEmote[];
  onQuick?: (id: string) => boolean | void;
  className?: string;
}) {
  const { t } = useLocale();
  const [muted, setMuted] = useMutedEmotes();
  const [said, say] = useSaidLines(matchId);
  const [cooling, setCooling] = useState(false);
  const [look, setLook] = useState<{ kind: Emote; at: number } | null>(null);
  const { singles, pack } = useToxicOnSale();
  // Where he was when he opened it: nothing changes under his finger if the game moves on meanwhile.
  const [here] = useState(place);
  useEffect(() => {
    if (!cooling) return;
    const id = window.setTimeout(() => setCooling(false), EMOTE_EVERY_MS);
    return () => window.clearTimeout(id);
  }, [cooling]);
  useEffect(() => {
    if (!look) return;
    const id = window.setTimeout(() => setLook(null), LOOK_MS);
    return () => window.clearTimeout(id);
  }, [look]);
  const send = (kind: MatchEmote) => { if (onSend(kind) === false) return; setCooling(true); say(kind); };
  const words = kinds.filter(isFreeWord);
  const owned = kinds.filter(isEmote);
  const { top, more } = emotesAt(here, owned, said);
  const faces = more.filter(isEmoteFace);
  const lines = more.filter(isEmoteLine);
  const wanted = emotesAt(here, singles || pack ? EMOTES.filter((kind) => !owned.includes(kind)) : []);
  const locked = [...wanted.top, ...wanted.more];
  const ask = (kind: Emote) => { setLook((last) => ({ kind, at: (last?.at ?? 0) + 1 })); noteToxicInterest('locked'); };
  return (
    <div className={`relative flex flex-col overflow-hidden rounded-[22px] border-2 border-white/10 bg-surface-page-alt/95 p-2.5 text-white shadow-[0_12px_40px_rgba(0,0,0,0.55)] ${className}`} role="group" aria-label={t('emotes.title')} data-emote-tray data-emote-place={here}>
      <div className="mb-2 flex shrink-0 items-center justify-between gap-2 pl-1">
        <div className="min-w-0">
          <p className="text-sm uppercase" style={heavy}>{t('emotes.title')}</p>
          <p className="mt-0.5 flex items-center gap-1 text-[11px] leading-tight text-white/70"><Globe className="size-3 shrink-0" aria-hidden />{t('emotes.everyLanguage')}</p>
        </div>
        <button type="button" onClick={() => setMuted(!muted)} aria-pressed={muted} aria-label={t(muted ? 'emotes.unmute' : 'emotes.mute')} title={t(muted ? 'emotes.unmute' : 'emotes.mute')}
          className="grid size-9 shrink-0 place-items-center rounded-full bg-white/10 text-white/80 transition hover:bg-white/20">
          {muted ? <MessageSquareOff className="size-4" aria-hidden /> : <MessageSquare className="size-4" aria-hidden />}
        </button>
      </div>
      <div className="min-h-0 overflow-y-auto overscroll-contain">
        {quick.length > 0 && (
          <div className="mb-1.5 grid grid-cols-6 gap-1.5" data-emote-quick>
            {quick.map(({ id, label, face }) => (
              <button key={id} type="button" disabled={cooling} onClick={() => { if (onQuick?.(id) !== false) setCooling(true); }} aria-label={label} title={label} data-emote={id}
                className={`flex h-12 items-center justify-center rounded-2xl px-2 uppercase leading-tight transition active:scale-95 disabled:opacity-50 ${face ? 'col-span-2 bg-white/10 text-2xl hover:bg-white/20' : 'col-span-3 bg-brand-yellow text-[14px] text-black hover:brightness-110'}`} style={heavy}>
                {face ?? label}
              </button>
            ))}
          </div>
        )}
        {words.length > 0 && (
          <div className="mb-1.5 grid grid-cols-2 gap-1.5" data-emote-free>
            {words.map((kind) => (
              <button key={kind} type="button" disabled={cooling} onClick={() => send(kind)} data-emote={kind}
                className="flex min-h-12 items-center justify-center rounded-2xl bg-brand-yellow px-2 py-1.5 text-center text-[14px] uppercase leading-tight text-black transition hover:brightness-110 active:scale-95 disabled:opacity-50" style={{ ...heavy, textWrap: 'balance' }}>
                {t(EMOTE_TEXT[kind])}
              </button>
            ))}
          </div>
        )}
        {top.length > 0 && (
          <div className="grid grid-cols-2 gap-1.5" data-emote-top>
            {top.map((kind) => (
              <button key={kind} type="button" disabled={cooling} onClick={() => send(kind)} data-emote={kind}
                className={`flex h-[70px] items-center justify-center rounded-2xl px-2 py-1.5 text-center leading-tight transition active:scale-95 disabled:opacity-50 ${isEmoteLine(kind) ? 'bg-white text-[13px] text-black hover:bg-brand-yellow' : 'bg-white/10 hover:bg-white/20'}`} style={{ ...heavy, textWrap: 'balance' }}>
                {isEmoteFace(kind) ? <span className="text-4xl leading-none" role="img" aria-label={t(EMOTE_TEXT[kind])}>{EMOTE_FACE[kind]}</span> : <span className="max-w-full break-words">{t(EMOTE_TEXT[kind])}</span>}
              </button>
            ))}
          </div>
        )}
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
        {locked.length > 0 && (
          <div className="mt-2.5" data-emote-locked>
            <p className="mb-1.5 flex items-center gap-1.5 pl-1 text-[12px] uppercase leading-tight text-toxic" style={heavy}>
              <Lock className="size-3.5 shrink-0" aria-hidden strokeWidth={3} />{t('store.rm.toxicCards')}
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              {locked.map((kind) => (
                <button key={kind} type="button" onClick={() => ask(kind)} data-emote={kind} data-locked aria-label={t('auction2.emoteLockedLabel', { name: t(EMOTE_TEXT[kind]) })}
                  className={`relative flex items-center justify-center rounded-2xl border border-dashed border-toxic/40 bg-toxic/[0.06] px-2.5 py-2 text-center leading-tight text-white/75 transition hover:bg-toxic/15 active:scale-95 ${isEmoteFace(kind) ? 'min-h-12' : 'min-h-14 text-[12px]'}`} style={{ ...heavy, textWrap: 'balance' }}>
                  {isEmoteFace(kind) ? <span className="text-3xl leading-none" aria-hidden>{EMOTE_FACE[kind]}</span> : <span className="max-w-full break-words">{t(EMOTE_TEXT[kind])}</span>}
                  <Lock className="absolute right-1.5 top-1.5 size-3 text-toxic/80 rtl:left-1.5 rtl:right-auto" aria-hidden strokeWidth={3} />
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
      <AnimatePresence>
        {look && (
          <motion.button key={look.at} type="button" onClick={() => setLook(null)} aria-label={t('common.close')} data-emote-look={look.kind}
            className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-6 bg-surface-page-alt/95 p-4 text-center"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.15 } }}>
            <motion.span initial={{ scale: 0.3, y: 24 }} animate={{ scale: 1, y: 0 }} transition={{ type: 'spring', stiffness: 420, damping: 18 }}><EmoteBubble kind={look.kind} size={isEmoteFace(look.kind) ? 180 : 170} /></motion.span>
            <span className="flex max-w-[240px] flex-col items-center gap-1.5" role="status">
              <span className="flex items-center gap-1.5 text-[15px] uppercase leading-tight text-toxic" style={heavy}><Lock className="size-4 shrink-0" aria-hidden strokeWidth={3} />{t('store.rm.toxicCards')}</span>
              <span className="text-[12px] font-semibold leading-snug text-white/75" style={{ fontFamily: heavy.fontFamily }}>{t('emotes.lockedHint')}</span>
            </span>
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}

'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Drama, Lightbulb, Lock, Volume2, VolumeX, WifiOff, X } from 'lucide-react';
import { useLocale } from '@/contexts/LocaleContext';
import type { MessageKey } from '@/lib/i18n/messages';
import { EmoteBubble } from '@/features/emotes/EmoteBubble';
import type { EmotePlace } from '@/features/emotes/places';
import { LanguageNote } from '@/features/emotes/LanguageNote';
import { EmoteTray } from '@/features/emotes/EmoteTray';
import { EMOTE_FACE, isEmote, isEmoteLine, isEmoteFace } from '@/features/emotes/emotes';
import { formatMoney } from '@/features/auction/data';
import { POS_COLORS, poppins } from '@/features/auction/constants/auction.constants';
import {
  REACTION_EVERY_MS,
  REACTION_FACE,
  REACTION_LABEL,
  hintSeen,
  markHintSeen,
  priceBands,
  priceInBand,
  type HintId,
} from '../pace';
import { FREE_REACTIONS, ROW_REACTIONS, POSITIONS, type Auction2Lot, type Auction2Market, type Auction2PriceBand, type Auction2ReactionKind, type Auction2State } from '../types';

const heavy = { ...poppins, fontWeight: 900 } as const;

/** A band as the manager reads it: "Under €10M", "€10M – €25M", "€45M or more". */
export function bandLabel(t: (key: MessageKey, values?: Record<string, string | number>) => string, band: Auction2PriceBand): string {
  if (band.max === null) return t('auction2.guessOver', { min: formatMoney(band.min) });
  if (band.min === 0) return t('auction2.guessUnder', { max: formatMoney(band.max) });
  return `${formatMoney(band.min)} – ${formatMoney(band.max)}`;
}

/**
 * "Guess the price": what a manager who cannot bid on the lot does instead of watching. Four price bands, one tap,
 * no taking it back; the answer comes with the hammer. Never shown to a manager who can still bid.
 */
export function GuessPanel({ lot, held, scoutPoints, onGuess }: {
  lot: Auction2Lot;
  /** His answer as the server holds it (after a reload), when it is for this lot. */
  held: Auction2PriceBand | null;
  scoutPoints: number;
  onGuess: (band: Auction2PriceBand) => void;
}) {
  const { t } = useLocale();
  const [picked, setPicked] = useState<{ lotId: string; band: Auction2PriceBand } | null>(null);
  // The bands on offer are those of the moment he was asked. They are drawn again only when the price has left the
  // first of them behind: buttons that moved under a thumb with every bid would be a trap.
  const [offer, setOffer] = useState(() => ({ lotId: lot.lotId, bands: priceBands(lot.highestBid) }));
  const stale = offer.lotId !== lot.lotId || (offer.bands[0].max !== null && lot.highestBid >= offer.bands[0].max);
  if (stale && lot.resolution === null) setOffer({ lotId: lot.lotId, bands: priceBands(lot.highestBid) });
  const mine = picked?.lotId === lot.lotId ? picked.band : held;
  const settled = lot.resolution !== null;
  const right = settled && mine !== null && lot.resolution !== 'unsold' && priceInBand(lot.winningBid, mine);

  if (settled) {
    if (!mine) return null;
    return (
      <motion.p
        initial={{ opacity: 0, scale: 0.92 }}
        animate={{ opacity: 1, scale: 1 }}
        className={`flex items-center justify-center gap-2 rounded-2xl px-4 py-3 text-center text-sm ${right ? 'bg-brand-green/20 text-brand-green' : 'bg-white/5 text-white/70'}`}
        style={poppins}
        role="status"
      >
        {right ? <Check className="size-4 shrink-0" aria-hidden="true" /> : <X className="size-4 shrink-0" aria-hidden="true" />}
        {right ? t('auction2.guessRight') : t('auction2.guessWrong')}
        <span className="text-white/50">· {t('auction2.scoutPoints', { count: scoutPoints })}</span>
      </motion.p>
    );
  }

  return (
    <div className="rounded-2xl bg-white/5 px-3 py-2.5" style={poppins}>
      <div className="mb-2 flex items-center justify-between gap-2">
        <p className="text-xs uppercase tracking-wide text-brand-yellow" style={heavy}>{t('auction2.guessTitle')}</p>
        <p className="shrink-0 text-[11px] tabular-nums text-white/55">{t('auction2.scoutPoints', { count: scoutPoints })}</p>
      </div>
      {mine ? (
        <p className="rounded-xl bg-black/30 px-3 py-2.5 text-center text-sm text-white" role="status">{t('auction2.guessLocked', { band: bandLabel(t, mine) })}</p>
      ) : (
        <>
          <p className="mb-2 text-[11px] leading-snug text-white/60 [@media(max-height:480px)]:hidden">{t('auction2.guessHint')}</p>
          <div className="grid grid-cols-2 gap-1.5 @xl:grid-cols-4">
            {offer.bands.map((band) => (
              <motion.button
                key={`${band.min}-${band.max}`}
                type="button"
                whileTap={{ scale: 0.95 }}
                onClick={() => { setPicked({ lotId: lot.lotId, band }); onGuess(band); }}
                className="h-11 rounded-xl border-2 border-white/10 bg-black/30 px-2 text-sm tabular-nums text-white transition hover:border-brand-yellow hover:bg-brand-yellow/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-yellow"
              >
                {bandLabel(t, band)}
              </motion.button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

/**
 * The three faces everybody has, the word emotes (locked until they are bought) and the mute switch. A sent reaction
 * locks the row for two seconds: the server takes one in that long. Whoever has Dark Arts emotes gets a button for them.
 */
export function ReactionBar({ onReact, muted, onMuted, owned, matchId, place, opens = 'up', className = '' }: {
  /** False: not sent (too soon after the last one). */
  onReact: (kind: Auction2ReactionKind) => boolean | void;
  muted: boolean;
  onMuted: (muted: boolean) => void;
  /** Everything this manager may send, once he has bought any. */
  owned?: readonly Auction2ReactionKind[];
  matchId: string;
  /** Where the match is. The words about a price are only for the bidding. */
  place: Extract<EmotePlace, `auction${string}`>;
  /** Which way there is room for the emotes. */
  opens?: 'up' | 'down';
  className?: string;
}) {
  const { t } = useLocale();
  const [sentAt, setSentAt] = useState(0);
  const [cooling, setCooling] = useState(false);
  const [askedLocked, setAskedLocked] = useState(0);
  const [trayOpen, setTrayOpen] = useState(false);
  const emotes = owned?.filter(isEmote) ?? [];
  useEffect(() => {
    if (!sentAt) return;
    const id = window.setTimeout(() => setCooling(false), REACTION_EVERY_MS);
    return () => window.clearTimeout(id);
  }, [sentAt]);
  useEffect(() => {
    if (!askedLocked) return;
    const id = window.setTimeout(() => setAskedLocked(0), 3_000);
    return () => window.clearTimeout(id);
  }, [askedLocked]);
  return (
    <div className={`relative flex items-center gap-1 ${className}`} role="group" aria-label={t('auction2.reactions')}>
      {(place === 'auctionBid' ? ROW_REACTIONS : FREE_REACTIONS).map((kind) => {
        const locked = !(FREE_REACTIONS as readonly string[]).includes(kind) && !owned?.includes(kind);
        const name = t(REACTION_LABEL[kind]);
        return (
          <motion.button
            key={kind}
            type="button"
            whileTap={{ scale: 0.88 }}
            disabled={cooling && !locked}
            aria-disabled={locked}
            onClick={() => {
              if (locked) { setAskedLocked(Date.now()); return; }
              setSentAt(Date.now()); setCooling(true); onReact(kind);
            }}
            aria-label={locked ? t('auction2.emoteLockedLabel', { name }) : name}
            title={locked ? t('auction2.emotesLocked') : name}
            data-emote={kind}
            data-locked={locked || undefined}
            className={`flex h-8 shrink-0 items-center justify-center gap-1 rounded-full border bg-surface-page-alt/90 transition ${locked ? 'border-dashed border-white/25 text-white/45 hover:text-white/70' : 'border-white/10 text-white hover:bg-white/15 disabled:opacity-40'} ${REACTION_FACE[kind] ? 'w-8 text-base' : `px-2.5 text-[11px] uppercase ${locked ? '' : kind === 'steal' ? '!text-brand-green' : '!text-brand-red'}`}`}
            style={REACTION_FACE[kind] ? undefined : heavy}
          >
            {locked && <Lock className="size-3 shrink-0" aria-hidden="true" />}
            {REACTION_FACE[kind] ?? name}
          </motion.button>
        );
      })}
      {emotes.length > 0 && (
        <button
          type="button"
          onClick={() => setTrayOpen((open) => !open)}
          aria-expanded={trayOpen}
          aria-label={t('emotes.title')}
          title={t('emotes.title')}
          className={`grid size-8 shrink-0 place-items-center rounded-full border transition ${trayOpen ? 'border-brand-yellow bg-brand-yellow text-black' : 'border-white/10 bg-surface-page-alt/90 text-brand-yellow hover:bg-white/15'}`}
          data-emote-button
        >
          <Drama className="size-4" aria-hidden="true" />
        </button>
      )}
      <button
        type="button"
        onClick={() => onMuted(!muted)}
        aria-pressed={muted}
        aria-label={t(muted ? 'auction2.reactUnmute' : 'auction2.reactMute')}
        title={t(muted ? 'auction2.reactUnmute' : 'auction2.reactMute')}
        className="grid size-8 shrink-0 place-items-center rounded-full border border-white/10 bg-surface-page-alt/90 text-white/70 transition hover:bg-white/15"
      >
        {muted ? <VolumeX className="size-4" aria-hidden="true" /> : <Volume2 className="size-4" aria-hidden="true" />}
      </button>
      <AnimatePresence>
        {trayOpen && emotes.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 8, scale: 0.94 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.12 } }}
            className={`absolute z-20 w-[min(320px,calc(100vw-24px))] ${opens === 'up' ? 'bottom-full right-0 mb-2 origin-bottom-right' : 'left-1/2 top-full -ml-[min(160px,calc(50vw-12px))] mt-2 origin-top'}`}>
            <EmoteTray owned={emotes} place={place} matchId={matchId} className={opens === 'up' ? 'max-h-[max(200px,min(400px,calc(100dvh-380px)))]' : 'max-h-[min(400px,56vh)]'}
              onSend={(kind) => {
                if (onReact(kind) === false) return false;
                setSentAt(Date.now()); setCooling(true); setTrayOpen(false);
                return true;
              }} />
          </motion.div>
        )}
        {askedLocked > 0 && (
          <motion.p initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} role="status"
            className="absolute bottom-full right-0 z-10 mb-2 flex w-60 items-center gap-2 rounded-2xl border-2 border-brand-yellow/50 bg-surface-page-alt px-3 py-2 text-left text-xs leading-snug text-white shadow-xl" style={poppins}>
            <Lock className="size-4 shrink-0 text-brand-yellow" aria-hidden="true" />{t('auction2.emotesLocked')}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}

/** One reaction as it shows at a seat (or in a league list): a face, or a called word on its own colour. */
export function ReactionChip({ kind, large = false, mine = false }: { kind: Auction2ReactionKind; large?: boolean; /** Sent from this screen. */ mine?: boolean; }) {
  const { t } = useLocale();
  const [wide] = useState(() => typeof window !== 'undefined' && window.innerWidth >= 720);
  if (isEmote(kind)) return large
    ? <><EmoteBubble kind={kind} size={wide ? 116 : 92} />{mine && isEmoteLine(kind) && <span className="absolute bottom-full left-0"><LanguageNote table className="mb-1" /></span>}</>
    : isEmoteFace(kind) ? <span className="text-xl" role="img" aria-label={t(REACTION_LABEL[kind])}>{EMOTE_FACE[kind]}</span>
      : <span className="text-xs text-white" style={heavy}>{t(REACTION_LABEL[kind])}</span>;
  const face = REACTION_FACE[kind];
  if (face) return <span className={large ? 'text-4xl drop-shadow-lg @2xl:text-5xl' : 'text-xl'} role="img" aria-label={t(REACTION_LABEL[kind])}>{face}</span>;
  return (
    <span
      className={`inline-block -rotate-3 whitespace-nowrap rounded-lg border-2 border-black px-2 py-0.5 uppercase text-black shadow-lg ${kind === 'steal' ? 'bg-brand-green' : 'bg-brand-red text-white'} ${large ? 'text-sm @2xl:text-lg' : 'text-[11px]'}`}
      style={heavy}
    >
      {t(REACTION_LABEL[kind])}
    </span>
  );
}

/** What is left of the pack, line by line. The lots to come are not shown. */
export function MarketStrip({ market, lot, className = '' }: { market: Auction2Market; lot: Auction2Lot | null; className?: string }) {
  const { t } = useLocale();
  return (
    <div className={`flex flex-wrap items-center gap-x-3 gap-y-1.5 text-white ${className}`} style={poppins}>
      <div className="flex items-center gap-1.5" role="group" aria-label={t('auction2.marketLeft')}>
        <span className="hidden text-[10px] uppercase tracking-wide text-white/50 @2xl:inline">{t('auction2.marketLeft')}</span>
        {POSITIONS.map((line) => (
          <span
            key={line}
            className={`flex h-6 items-center gap-1 rounded-md px-1.5 text-[11px] tabular-nums ${lot?.positionGroup === line ? 'bg-white/15 ring-1 ring-white/30' : 'bg-black/40'}`}
            title={`${t(`auction2.line${line}` as MessageKey)}: ${market.left[line]}`}
          >
            <span className="size-2 rounded-full" style={{ backgroundColor: POS_COLORS[line] }} aria-hidden="true" />
            <span className="text-white/60">{line}</span>
            <span style={heavy}>{market.left[line]}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

export interface RoomNotice { id: number; text: string; tone: 'away' | 'back' | 'left' }

/**
 * What the table should be told about its managers: one who lost his connection (his seat folds for him), one who
 * is back, one who has gone for good. Read off the seats themselves, so it is right after a reconnect too.
 */
export function useSeatNotices(state: Auction2State, selfSeatId: string | null): RoomNotice[] {
  const { t } = useLocale();
  const [notices, setNotices] = useState<RoomNotice[]>([]);
  const seen = useRef<{ matchId: string; seats: Map<string, { away: boolean; gone: boolean }> } | null>(null);
  const next = useRef(1);
  const timers = useRef(new Set<number>());
  useEffect(() => {
    const running = timers.current;
    return () => { for (const timer of running) window.clearTimeout(timer); running.clear(); };
  }, []);
  useEffect(() => {
    const now = new Map(state.seats.map((seat) => [seat.seatId, { away: Boolean(seat.away), gone: seat.forfeited || Boolean(seat.left) }]));
    const before = seen.current?.matchId === state.matchId ? seen.current.seats : null;
    seen.current = { matchId: state.matchId, seats: now };
    // The first look at a table announces nothing: nobody "has just" left a room one has only just walked into.
    if (!before) return;
    const fresh: RoomNotice[] = [];
    for (const seat of state.seats) {
      if (seat.seatId === selfSeatId) continue;
      const was = before.get(seat.seatId);
      const is = now.get(seat.seatId)!;
      if (!was) continue;
      // (A seat a bot plays on is told of by BotTakeoverNotice.)
      if (seat.botTakeover) continue;
      if (!was.gone && is.gone) fresh.push({ id: next.current++, tone: 'left', text: t('auction2.seatLeft', { name: seat.displayName }) });
      else if (!was.away && is.away && !is.gone) fresh.push({ id: next.current++, tone: 'away', text: t('auction2.seatAway', { name: seat.displayName }) });
      else if (was.away && !is.away && !is.gone) fresh.push({ id: next.current++, tone: 'back', text: t('auction2.seatBack', { name: seat.displayName }) });
    }
    if (fresh.length === 0) return;
    setNotices((shown) => [...shown, ...fresh].slice(-3));
    const ids = new Set(fresh.map((notice) => notice.id));
    // Its own time, whatever the seats do next: a rival back within a second must not keep "lost connection" up for good.
    const timer = window.setTimeout(() => { timers.current.delete(timer); setNotices((shown) => shown.filter((notice) => !ids.has(notice.id))); }, 4_500);
    timers.current.add(timer);
    // Only the seats' own flags matter: a bid must not rerun this.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.matchId, state.seats.map((seat) => `${seat.seatId}${seat.away ? 'a' : ''}${seat.forfeited ? 'f' : ''}${seat.left ? 'l' : ''}`).join('|'), selfSeatId]);
  return notices;
}

export function RoomNotices({ notices, className = '' }: { notices: RoomNotice[]; className?: string }) {
  return (
    <div className={`pointer-events-none flex flex-col items-center gap-1.5 ${className}`} aria-live="polite">
      <AnimatePresence>
        {notices.map((notice) => (
          <motion.p
            key={notice.id}
            layout
            initial={{ opacity: 0, y: -10, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6 }}
            className={`flex max-w-full items-center gap-2 rounded-full border-2 bg-surface-page-alt/95 px-3.5 py-1.5 text-xs shadow-lg @2xl:text-sm ${notice.tone === 'back' ? 'border-brand-green/60 text-white' : notice.tone === 'left' ? 'border-brand-red/60 text-white' : 'border-brand-yellow/60 text-white'}`}
            style={poppins}
          >
            {notice.tone === 'away' && <WifiOff className="size-4 shrink-0 text-brand-yellow" aria-hidden="true" />}
            <span className="min-w-0">{notice.text}</span>
          </motion.p>
        ))}
      </AnimatePresence>
    </div>
  );
}

/** Hints this page is showing, and has finished showing. */
const showing = new Set<HintId>();
const shown = new Set<HintId>();
const noChange = () => () => {};

/**
 * A rule said once, at the moment it starts to matter, to a manager who has not been told it yet. Leaves by itself
 * after a while, or at "Got it"; either way it is not shown again on this device.
 */
export function FirstHint({ id, text, show, className = '' }: { id: HintId; text: string; show: boolean; className?: string }) {
  const { t } = useLocale();
  // Read in the browser only (the server cannot know what this device has seen). A hint this page has started to
  // show stays up until it is done, although it is written down as seen the moment it appears.
  const fresh = useSyncExternalStore(noChange, () => (!hintSeen(id) || showing.has(id)) && !shown.has(id), () => false);
  // (By hint: the room shows one hint after another in this same place.)
  const [closedId, setClosedId] = useState<HintId | null>(null);
  const open = show && fresh && closedId !== id;
  const setOpen = (value: boolean) => { if (!value) { shown.add(id); setClosedId(id); } };
  useEffect(() => {
    if (!open) return;
    showing.add(id);
    markHintSeen(id);
    const timer = window.setTimeout(() => { shown.add(id); setClosedId(id); }, 12_000);
    return () => window.clearTimeout(timer);
  }, [id, open]);
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 4 }}
          className={`flex items-start gap-2 rounded-2xl border-2 border-brand-yellow/50 bg-surface-page-alt/95 px-3 py-2 text-white shadow-lg ${className}`}
          style={poppins}
          role="note"
        >
          <Lightbulb className="mt-0.5 size-4 shrink-0 text-brand-yellow" aria-hidden="true" />
          <p className="min-w-0 flex-1 text-xs leading-snug @2xl:text-sm">{text}</p>
          <button type="button" onClick={() => setOpen(false)} className="shrink-0 rounded-lg bg-white/10 px-2 py-1 text-[11px] uppercase text-white transition hover:bg-white/15">
            {t('auction2.hintGotIt')}
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

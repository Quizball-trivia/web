'use client';

/**
 * QuizBall Ads on the 2D screens: the full-time card (result screen), the home billboard (Play page) and the search
 * screen's line. Each renders only when `/serve` gave a sponsor for its position, says "Sponsored" with the brand's
 * name, and counts a view once per screen view: half of it in the viewport for one second.
 */

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { ArrowUpRight, Check, Copy } from 'lucide-react';
import { useLocale } from '@/contexts/LocaleContext';
import { cn } from '@/lib/utils';
import { sponsorCopy } from './copy';
import type { SponsorCard, SponsorCardPosition } from './feed';
import { adsEnabled, adsFlagOn } from './flag';
import { linkLabel, sponsorLink } from './links';
import { newSponsorSession, reportSponsorEvent, type SponsorSession } from './reporter';
import { cardOf, ensureSponsors, useSponsorState } from './store';

/** The scene name each position's events are reported under. */
const GAME: Record<SponsorCardPosition, string> = { queue: 'search', result: 'full-time', home: 'play', daily: 'daily' };
/** How long a card slot waits for the sponsors before showing what it showed before QuizBall Ads. */
const GIVE_UP_MS = 2500;
const VIEW_MS = 1000;

/** A view of `card` once half of the element has been in the viewport for a second; once per mount. */
function useCardView(card: SponsorCard | null, position: SponsorCardPosition) {
  const ref = useRef<HTMLElement | null>(null);
  const [session] = useState<SponsorSession>(() => newSponsorSession(GAME[position]));
  const lineId = card?.lineId ?? null;
  useEffect(() => {
    const el = ref.current;
    if (!el || !lineId || typeof IntersectionObserver === 'undefined') return;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let done = false;
    let half = false;
    const stop = () => {
      if (timer) clearTimeout(timer);
      timer = null;
    };
    // The second runs only while half the card is on screen and the tab is the one being looked at.
    const check = () => {
      if (done) return;
      if (!half || document.hidden) return stop();
      timer ??= setTimeout(() => {
        timer = null;
        if (done || !half || document.hidden) return;
        done = true;
        reportSponsorEvent(session, lineId, 'impression');
        observer.disconnect();
      }, VIEW_MS);
    };
    const observer = new IntersectionObserver((entries) => {
      // A batch can hold several changes of the same element: the last one is how things stand now.
      const last = entries[entries.length - 1];
      if (!last) return;
      half = Boolean(last.isIntersecting) && (last.intersectionRatio ?? 0) >= 0.5;
      check();
    }, { threshold: [0, 0.5] });
    observer.observe(el);
    // Hidden: the second stops. Visible again with the card still half on screen: a new full second starts.
    const onHide = check;
    document.addEventListener('visibilitychange', onHide);
    return () => {
      stop();
      observer.disconnect();
      document.removeEventListener('visibilitychange', onHide);
    };
  }, [lineId, session]);
  return { ref, session };
}

/** The sponsor served for `position`, asked for on mount (unless `ask` is false). `settled`: the answer (or the failure) is in. */
function useSponsorCard(position: SponsorCardPosition, ask = true) {
  const state = useSponsorState();
  useEffect(() => {
    if (ask) ensureSponsors();
  }, [ask]);
  return { card: cardOf(state.feed, position), settled: state.settled };
}

function Logo({ card }: { card: SponsorCard }) {
  const [broken, setBroken] = useState(false);
  return (
    <div className="flex size-12 flex-none items-center justify-center overflow-hidden rounded-[10px] text-lg font-black" style={{ background: card.bg, color: card.fg }} aria-hidden>
      {card.imageUrl && !broken
        // eslint-disable-next-line @next/next/no-img-element -- a sponsor's own file, any size, from the Ads storage
        ? <img src={card.imageUrl} alt="" className="size-full object-contain" onError={() => setBroken(true)} />
        : card.text.slice(0, 2).toUpperCase()}
    </div>
  );
}

function CardView({ card, position }: { card: SponsorCard; position: 'result' | 'home' }) {
  const { locale } = useLocale();
  const c = sponsorCopy(locale);
  const { ref, session } = useCardView(card, position);
  const href = card.url ? sponsorLink(card.url, card.campaignId) : null;
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const id = setTimeout(() => setCopied(false), 1600);
    return () => clearTimeout(id);
  }, [copied]);
  const copy = () => {
    reportSponsorEvent(session, card.lineId, 'code');
    setCopied(true);
    try {
      void navigator.clipboard?.writeText(card.code).catch(() => undefined);
    } catch { /* the code is on screen to type */ }
  };
  const label = `${c.sponsored} · ${card.brand}`;
  const headline = card.headline || card.text;
  return (
    <aside ref={ref} aria-label={label} data-sponsor-card={position} className="mx-auto my-8 w-full max-w-[560px] px-3 font-poppins">
      <div className={cn('relative flex items-center gap-3 rounded-[14px] border-b-4 border-surface-card-deep bg-surface-card p-3 text-start text-white',
        href && 'transition-colors hover:bg-surface-card-tint')}>
        <Logo card={card} />
        <div className="min-w-0 flex-1">
          <p className="mb-0.5 truncate text-[10px] font-bold uppercase tracking-[0.1em] text-white/55">{label}</p>
          {href ? (
            <a href={href} target="_blank" rel="sponsored noopener noreferrer" onClick={() => reportSponsorEvent(session, card.lineId, 'click')}
              className="block break-words text-[15px] font-extrabold leading-tight outline-none after:absolute after:inset-0 after:rounded-[14px] focus-visible:after:ring-2 focus-visible:after:ring-brand-yellow">
              {headline}
            </a>
          ) : <p className="break-words text-[15px] font-extrabold leading-tight">{headline}</p>}
          {card.line && <p className="mt-0.5 break-words text-[12.5px] leading-snug text-white/70">{card.line}</p>}
          {(card.code || href) && (
            <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1.5">
              {card.code && (
                <button type="button" onClick={copy} aria-label={`${c.copyCode}: ${card.code}`}
                  className="relative z-10 inline-flex items-center gap-1.5 rounded-lg border-2 border-dashed border-brand-yellow-deep px-2 py-0.5 max-w-full break-all text-start text-[13px] font-extrabold text-brand-yellow-deep hover:bg-white/5">
                  <span>{copied ? c.copied : card.code}</span>
                  {copied ? <Check className="size-3.5" aria-hidden /> : <Copy className="size-3.5" aria-hidden />}
                </button>
              )}
              {href && <span className="inline-flex min-w-0 items-center gap-0.5 text-[12.5px] font-semibold text-white/70"><span className="truncate">{linkLabel(card.url)}</span><ArrowUpRight className="size-3.5 flex-none" aria-hidden /></span>}
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}

/** Where each card may show: the same pages the Google slot it replaces is allowed on (ManualAdSlot). */
const PAGE: Record<'result' | 'home', string> = { home: '/play', result: '/game' };

/**
 * The full-time card or the home billboard, where the Google ad slot is today: the sponsor's card when one is served
 * for this position, `fallback` (the Google slot, untouched) when none is. With QuizBall Ads off, on a partner's host,
 * or on any page other than the slot's own (/play, /game), this is `fallback` and nothing is asked for.
 */
export function SponsorCardSlot({ position, fallback }: { position: 'result' | 'home'; fallback: ReactNode }) {
  const allowed = usePathname() === PAGE[position];
  const { card, settled } = useSponsorCard(position, allowed);
  // What this screen view shows is decided once: the first answer, or the fallback if the answer takes too long.
  const [shown, setShown] = useState<SponsorCard | 'fallback' | null>(null);
  useEffect(() => {
    if (shown !== null || !adsFlagOn()) return;
    if (!allowed || !adsEnabled() || settled) {
      const id = setTimeout(() => setShown(allowed && adsEnabled() && card ? card : 'fallback'), 0);
      return () => clearTimeout(id);
    }
    const id = setTimeout(() => setShown('fallback'), GIVE_UP_MS);
    return () => clearTimeout(id);
  }, [shown, settled, card, allowed]);
  if (!adsFlagOn()) return <>{fallback}</>;
  if (shown === null) return null;
  if (shown === 'fallback') return <>{fallback}</>;
  return <CardView card={shown} position={position} />;
}

/** The search screen's line under the timer: "with BRAND · Sponsored". Nothing when no sponsor is served for it. */
export function SponsorQueueLine({ className }: { className?: string }) {
  const { card } = useSponsorCard('queue');
  const { locale } = useLocale();
  const { ref } = useCardView(card, 'queue');
  if (!card) return null;
  const c = sponsorCopy(locale);
  const [before, after] = c.withBrand.split('{brand}');
  return (
    <div ref={(el) => { ref.current = el; }} data-sponsor-card="queue" className={cn('mx-auto mt-2 flex w-fit max-w-full items-baseline gap-1.5 rounded-full border-2 border-brand-yellow bg-surface-page-alt px-4 py-1 font-poppins text-sm font-extrabold normal-case tracking-normal text-white', className)}>
      <span className="min-w-0 truncate">{before}<span className="uppercase text-brand-yellow">{card.brand}</span>{after}</span>
      <span className="flex-none text-[10px] font-bold uppercase tracking-[0.1em] text-white/70">· {c.sponsored}</span>
    </div>
  );
}

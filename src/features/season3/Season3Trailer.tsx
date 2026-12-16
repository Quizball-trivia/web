'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { Play } from 'lucide-react';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { useIsDesktop } from '@/hooks/useIsDesktop';
import { useLocale } from '@/contexts/LocaleContext';
import { trackEvent } from '@/lib/posthog';
import { useAuthStore } from '@/stores/auth.store';
import { useRealtimeMatchStore } from '@/stores/realtimeMatch.store';
import { useAuctionActiveMatchStore } from '@/stores/auctionActiveMatch.store';
import { claimTrailer, trailerAssets, trailerEnds } from './trailer';

type Source = 'popup' | 'banner';
type Screen = 'poster' | Source | null;

function previewRequested() {
  return window.location.hostname === 'staging.quizball.io' &&
    new URLSearchParams(window.location.search).get('trailer') === 'preview';
}

function track(action: string, source: Source, percent?: number) {
  if (previewRequested()) return;
  trackEvent('season3_trailer_' + action, { source, placement: source, percent, season: 3 });
}

export function Season3Trailer() {
  return useIsDesktop() ? <DesktopTrailer /> : null;
}

function DesktopTrailer() {
  const status = useAuthStore(s => s.status);
  const viewer = useAuthStore(s => s.user?.id);
  const busy = useRealtimeMatchStore(s => !!(s.lobby || s.draft || s.rejoinMatch || s.forfeitPending ||
    s.sessionState?.state === 'IN_ACTIVE_MATCH' || (s.match && !s.match.finalResults)));
  const auction = useAuctionActiveMatchStore(s => !!s.activeAuctionMatch);
  const [active, setActive] = useState(false);

  useEffect(() => {
    if (!trailerAssets) return;
    let timer: ReturnType<typeof setTimeout>;
    function check() {
      clearTimeout(timer);
      const left = trailerEnds - Date.now();
      setActive(left > 0);
      if (left > 0) timer = setTimeout(check, Math.min(left, 86400000));
    }
    check();
    document.addEventListener('visibilitychange', check);
    return () => { clearTimeout(timer); document.removeEventListener('visibilitychange', check); };
  }, []);

  if (!active || !trailerAssets || busy || auction || (status !== 'anonymous' && status !== 'authenticated')) return null;
  const member = status === 'authenticated' ? viewer : undefined;
  return <TrailerCard key={member ?? 'guest'} viewer={member} assets={trailerAssets} />;
}

function TrailerCard({ viewer, assets }: { viewer?: string; assets: string }) {
  const { t } = useLocale();
  const [screen, setScreen] = useState<Screen>(null);
  const banner = useRef<HTMLButtonElement>(null);
  const watched = useRef(false);
  const impressed = useRef(false);
  const title = t('season3Trailer.title');
  const watch = t('season3Trailer.watch') + ' · 0:53';

  useEffect(() => {
    const button = banner.current;
    if (!button || impressed.current) return;
    const show = () => {
      if (impressed.current) return;
      impressed.current = true;
      track('impression', 'banner');
    };
    if (!window.IntersectionObserver) { show(); return; }
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.intersectionRatio >= 0.5)) { show(); observer.disconnect(); }
    }, { threshold: 0.5 });
    observer.observe(button);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const preview = previewRequested();
    if ((!viewer && !preview) || params.has('mode') || params.has('invite') || params.has('code')) return;
    let cancelled = false;
    const available = () => !cancelled && !watched.current && document.visibilityState === 'visible'
      && !document.querySelector('[role="dialog"],[role="alertdialog"],dialog[open]');
    const timer = setTimeout(async () => {
      if (!available()) return;
      if (!preview && (!viewer || !await claimTrailer(viewer))) return;
      if (!available()) return;
      setScreen('poster');
      track('impression', 'popup');
    }, 1500);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [viewer]);

  function play(source: Source) {
    watched.current = true;
    track('click', source);
    setScreen(source);
    // A quick replay before the automatic prompt also consumes the one-time invitation.
    if (source === 'banner' && viewer && !previewRequested()) void claimTrailer(viewer);
  }

  return (
    <>
      <button type="button" ref={banner} onClick={() => play('banner')} aria-haspopup="dialog"
        className="relative my-3 flex w-full items-center gap-4 overflow-hidden rounded-xl bg-brand-blue px-4 py-2 text-left text-white shadow-sm hover:brightness-110 focus-visible:outline-2 focus-visible:outline-brand-yellow md:gap-6 md:px-6">
        <span aria-hidden className="-my-2 -rotate-6 font-poppins text-7xl font-black italic leading-none text-brand-yellow drop-shadow-md">3</span>
        <span className="flex-1">
          <span className="block font-poppins text-base font-extrabold uppercase leading-tight md:text-xl">{title}</span>
          <span className="mt-1 flex items-center gap-1.5 text-sm font-semibold leading-tight">
            <Play aria-hidden className="size-3.5 shrink-0 fill-current" />
            {watch}
          </span>
        </span>
      </button>
      <Dialog open={screen !== null} onOpenChange={open => {
        if (open) return;
        if (screen === 'poster') track('skip', 'popup');
        else if (screen) track('close', screen);
        setScreen(null);
      }}>
        <DialogContent aria-describedby={undefined} onCloseAutoFocus={e => {
          e.preventDefault();
          banner.current?.focus({ preventScroll: true });
        }} style={{ width: screen === 'poster' ? 'min(92vw, calc(54dvh - 64px), 408px)' : 'min(92vw, 52dvh, 480px)' }}
          className="max-h-[96dvh] min-w-[min(90vw,230px)] gap-0 overflow-y-auto rounded-2xl border-white/20 bg-slate-950 p-0 text-white sm:max-w-none [&>button:last-child]:right-2 [&>button:last-child]:top-2 [&>button:last-child]:grid [&>button:last-child]:size-10 [&>button:last-child]:place-items-center [&>button:last-child]:rounded-full [&>button:last-child]:bg-black/70 [&>button:last-child]:opacity-100">
          <DialogTitle className="sr-only">{title}</DialogTitle>
          {screen === 'poster' ? (
            <div>
              <Image unoptimized loading="eager" src={assets + '/poster-v1.webp'} alt={title} width={720} height={1280}
                className="mx-auto h-auto max-h-[calc(96dvh-110px)] w-full object-contain" />
              <div className="flex flex-col gap-1 px-3 pt-1 pb-2">
                <button type="button" className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-brand-yellow px-2 font-bold text-black" onClick={() => play('popup')}>
                  <Play aria-hidden className="size-4 fill-current" />{watch}
                </button>
                <button type="button" onClick={() => { track('skip', 'popup'); setScreen(null); }} className="min-h-10 text-sm font-semibold">{t('season3Trailer.later')}</button>
              </div>
            </div>
          ) : screen && <TrailerVideo source={screen} assets={assets} />}
        </DialogContent>
      </Dialog>
    </>
  );
}

// Count the union of played ranges. Scrubbing to the last frame is not a full watch.
function watchedPercent(video: HTMLVideoElement) {
  if (!video.duration || !Number.isFinite(video.duration)) return 0;
  const ranges = video.played;
  let seconds = 0;
  for (let i = 0; i < ranges.length; i++) seconds += ranges.end(i) - ranges.start(i);
  return Math.min(100, 100 * seconds / video.duration);
}

function TrailerVideo({ source, assets }: { source: Source; assets: string }) {
  const { t } = useLocale();
  const [failed, setFailed] = useState(false);
  const started = useRef(false);
  const milestones = useRef(new Set<number>());

  if (failed) return (
    <div className="flex aspect-[9/16] flex-col items-center justify-center gap-5 p-4 text-center">
      <p role="alert">{t('season3Trailer.error')}</p>
      <button type="button" className="rounded-xl bg-brand-yellow px-4 py-3 font-bold text-black" onClick={() => setFailed(false)}>{t('common.tryAgain')}</button>
    </div>
  );

  return (
    <video controls playsInline autoPlay aria-label={t('season3Trailer.title')}
      src={assets + '/teaser-1080-v1.mp4'} poster={assets + '/poster-v1.webp'}
      className="aspect-[9/16] w-full bg-black object-contain"
      onPlaying={() => {
        if (!started.current) { started.current = true; track('started', source); }
      }}
      onTimeUpdate={({ currentTarget: video }) => {
        if (!started.current || !video.duration || video.seeking) return;
        const progress = watchedPercent(video);
        for (const mark of [25, 50, 75]) {
          if (progress >= mark && !milestones.current.has(mark)) {
            milestones.current.add(mark);
            track('progress', source, mark);
          }
        }
      }}
      onEnded={({ currentTarget: video }) => {
        // Allow a small decoder rounding difference at either end of the 53s file.
        if (milestones.current.has(100) || watchedPercent(video) < 99) return;
        milestones.current.add(100);
        track('completed', source, 100);
      }}
      onError={() => { track('error', source); setFailed(true); }}
    />
  );
}

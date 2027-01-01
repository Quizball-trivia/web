'use client';

/**
 * The reveal of a question about the show itself: a few seconds of the real episode, then the right answer. Everyone
 * starts it at the same reveal, so the hosts' stream and the phones show the same moment.
 */

import { useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import type { ShowLocale } from '../show.types';
import { CLIP_LOAD_MS, clipRunMs, type ShowClip } from './showLive.adapter';

const PLAYER_ORIGIN = 'https://www.youtube-nocookie.com';
const ENDED = 0;
const BUFFERING = 3;
const POLL_MS = 250;
/** A ready player that has not started with sound by now was refused it. */
const SOUND_REFUSED_MS = 1_000;
/** A clip that has not moved by now will not: show the answer rather than a black box. */
const GIVE_UP_MS = 5_000;
/** A clip that started late still gets to its last word; the answer's own time (5 s on the server) covers it. */
const LATE_MS = GIVE_UP_MS - CLIP_LOAD_MS;

/** `onDone` runs once: when the clip ends, cannot be played, or its time is up. */
export function ClipReveal({ clip, locale, soundOn, onSound, onDone }: {
  clip: ShowClip;
  locale: ShowLocale;
  soundOn: boolean;
  onSound: (on: boolean) => void;
  onDone: () => void;
}) {
  const frame = useRef<HTMLIFrameElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const done = useRef(onDone);
  useEffect(() => { done.current = onDone; }, [onDone]);
  // A browser may refuse to start with sound: then it starts muted, and the button offers the sound.
  const [forcedMute, setForcedMute] = useState(false);
  const muted = !soundOn || forcedMute;
  /** The player keeps its first address: a new one would restart the clip. */
  const [startMuted] = useState(muted);

  const playing = useRef(false);
  useEffect(() => {
    const id = window.setTimeout(() => { if (!playing.current) done.current(); }, GIVE_UP_MS);
    return () => window.clearTimeout(id);
  }, []);

  // The clip's own end closes it; this is for a player that never says so.
  const runMs = clipRunMs(clip) + LATE_MS;
  useEffect(() => {
    const id = window.setTimeout(() => done.current(), runMs);
    return () => window.clearTimeout(id);
  }, [runMs]);

  const command = (func: string) => frame.current?.contentWindow?.postMessage(JSON.stringify({ event: 'command', func, args: [] }), PLAYER_ORIGIN);

  const youtube = clip.youtube;
  useEffect(() => {
    if (!youtube) return;
    let state: unknown = null;
    /** How long the player has been answering; below zero until its first word. */
    let readyFor = -1;
    const listen = (e: MessageEvent) => {
      if (e.origin !== PLAYER_ORIGIN || e.source !== frame.current?.contentWindow || typeof e.data !== 'string') return;
      let message: { event?: unknown; info?: unknown };
      try { message = JSON.parse(e.data) as typeof message; } catch { return; }
      if (readyFor < 0) readyFor = 0;
      if (message.event === 'onError') { done.current(); return; }
      state = (message.event === 'onStateChange' ? message.info : (message.info as { playerState?: unknown } | null)?.playerState) ?? state;
      if (state === 1) playing.current = true;
      if (state === ENDED && playing.current) done.current();
    };
    window.addEventListener('message', listen);
    const poll = window.setInterval(() => {
      if (playing.current) { window.clearInterval(poll); return; }
      // Not loaded far enough to hear commands yet: say hello again, a command now would be lost.
      if (readyFor < 0) { frame.current?.contentWindow?.postMessage(JSON.stringify({ event: 'listening' }), PLAYER_ORIGIN); return; }
      readyFor += POLL_MS;
      if (startMuted || state === BUFFERING || readyFor < SOUND_REFUSED_MS) return;
      // Sound was asked for but the browser kept the clip from starting: start it without.
      setForcedMute(true);
      command('mute');
      command('playVideo');
    }, POLL_MS);
    return () => { window.removeEventListener('message', listen); window.clearInterval(poll); };
  }, [youtube, startMuted]);

  const toggle = () => {
    const on = muted;
    setForcedMute(false);
    onSound(on);
    command(on ? 'unMute' : 'mute');
    if (!playing.current) command('playVideo');
    const el = video.current;
    if (el) { el.muted = !on; if (el.paused && !playing.current) el.play().catch(() => {}); }
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="relative aspect-video w-full overflow-hidden rounded-3xl border-2 border-line bg-black">
        {youtube ? (
          <iframe
            ref={frame}
            title={locale === 'ka' ? 'მომენტი გადაცემიდან' : 'A moment from the show'}
            src={`${PLAYER_ORIGIN}/embed/${youtube}?${new URLSearchParams({
              autoplay: '1', mute: startMuted ? '1' : '0', start: String(Math.floor(clip.start)), end: String(Math.ceil(clip.end)),
              controls: '0', playsinline: '1', rel: '0', enablejsapi: '1', iv_load_policy: '3', disablekb: '1',
            }).toString()}`}
            allow="autoplay; encrypted-media; picture-in-picture"
            referrerPolicy="strict-origin-when-cross-origin"
            onLoad={() => frame.current?.contentWindow?.postMessage(JSON.stringify({ event: 'listening' }), PLAYER_ORIGIN)}
            // Taps belong to the show: a paused clip would leave this phone behind everyone else.
            className="pointer-events-none absolute inset-0 size-full"
          />
        ) : (
          <video
            ref={video}
            src={`${clip.url}#t=${clip.start},${clip.end}`}
            muted={muted}
            playsInline
            autoPlay
            onCanPlay={(e) => { const el = e.currentTarget; if (el.paused) el.play().catch(() => { el.muted = true; setForcedMute(true); el.play().catch(() => {}); }); }}
            onPlaying={() => { playing.current = true; }}
            onTimeUpdate={(e) => { if (e.currentTarget.currentTime >= clip.end) { e.currentTarget.pause(); done.current(); } }}
            onEnded={() => done.current()}
            onError={() => done.current()}
            className="pointer-events-none absolute inset-0 size-full object-contain"
          />
        )}
      </div>
      <button
        type="button"
        onClick={toggle}
        className="mx-auto flex min-h-11 items-center gap-2 rounded-2xl bg-line/50 px-5 font-poppins text-sm font-bold text-white hover:bg-line/80"
      >
        {muted ? <VolumeX className="size-5" aria-hidden /> : <Volume2 className="size-5" aria-hidden />}
        {muted ? (locale === 'ka' ? 'ხმის ჩართვა' : 'Turn sound on') : (locale === 'ka' ? 'ხმის გამორთვა' : 'Turn sound off')}
      </button>
    </div>
  );
}

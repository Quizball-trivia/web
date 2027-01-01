'use client';

/**
 * The moment in the episode a question came from. It is the reveal: the player hears the answer from the hosts first, so
 * `onEnd` (the clip has played out, or cannot be played) is what brings up the verdict. It starts with its sound on; a
 * browser that refuses that (iPhone) waits for a tap on the player instead of playing it silently.
 */

import { useEffect, useRef } from 'react';
import { ExternalLink } from 'lucide-react';
import type { PodcastQuizClip } from '@/lib/api/endpoints';

const PLAYER_ORIGIN = 'https://www.youtube-nocookie.com';
const ENDED = 0;
const PLAYING = 1;

export function ClipPlayer({ clip, episode, onEnd }: { clip: PodcastQuizClip; episode: number; onEnd: () => void }) {
  const title = `მომენტი გადაცემიდან: ორშაბათობა #${episode}`;
  const frame = useRef<HTMLIFrameElement>(null);
  const end = useRef(onEnd);
  useEffect(() => { end.current = onEnd; }, [onEnd]);

  const { youtube } = clip;
  useEffect(() => {
    if (!youtube) return;
    let heard = false;
    let played = false;
    const command = (func: string, ...args: unknown[]) => frame.current?.contentWindow?.postMessage(JSON.stringify({ event: 'command', func, args }), PLAYER_ORIGIN);
    const listen = (e: MessageEvent) => {
      if (e.origin !== PLAYER_ORIGIN || e.source !== frame.current?.contentWindow || typeof e.data !== 'string') return;
      if (!heard) {
        heard = true;
        // Errors are only told to those who ask.
        command('addEventListener', 'onError');
      }
      let message: { event?: unknown; info?: unknown };
      try { message = JSON.parse(e.data) as typeof message; } catch { return; }
      if (message.event === 'onError') { end.current(); return; }
      const state = message.event === 'onStateChange' ? message.info : (message.info as { playerState?: unknown } | null)?.playerState;
      if (state === PLAYING && !played) {
        played = true;
        // YouTube remembers a mute or a low volume from another video.
        command('unMute');
        command('setVolume', 100);
      }
      if (state === ENDED && played) end.current();
    };
    window.addEventListener('message', listen);
    // The player reports to whoever said hello, and only once it has loaded far enough to hear it.
    const hello = window.setInterval(() => {
      if (heard) window.clearInterval(hello);
      else frame.current?.contentWindow?.postMessage(JSON.stringify({ event: 'listening' }), PLAYER_ORIGIN);
    }, 250);
    return () => { window.removeEventListener('message', listen); window.clearInterval(hello); };
  }, [youtube]);

  return (
    <figure className="flex flex-col gap-2">
      <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-black ring-1 ring-line">
        {youtube ? (
          <iframe
            ref={frame}
            title={title}
            src={`${PLAYER_ORIGIN}/embed/${youtube}?${new URLSearchParams({
              autoplay: '1', start: String(Math.floor(clip.start)), end: String(Math.ceil(clip.end)), playsinline: '1', rel: '0', iv_load_policy: '3', enablejsapi: '1',
            }).toString()}`}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            referrerPolicy="strict-origin-when-cross-origin"
            className="absolute inset-0 size-full"
          />
        ) : (
          <video
            src={`${clip.url}#t=${clip.start},${clip.end}`}
            title={title}
            controls
            playsInline
            autoPlay
            onTimeUpdate={(e) => { if (e.currentTarget.currentTime >= clip.end) end.current(); }}
            onEnded={() => end.current()}
            onError={() => end.current()}
            className="absolute inset-0 size-full object-contain"
          />
        )}
      </div>
      <figcaption className="flex items-center justify-between gap-3 px-1 font-poppins text-sm font-semibold text-white/70">
        <span>ორშაბათობა #{episode}</span>
        {youtube && (
          <a
            href={`https://www.youtube.com/watch?v=${youtube}&t=${Math.floor(clip.start)}s`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center gap-1.5 hover:text-white"
          >
            YouTube-ზე ნახვა <ExternalLink className="size-4" aria-hidden />
          </a>
        )}
      </figcaption>
    </figure>
  );
}

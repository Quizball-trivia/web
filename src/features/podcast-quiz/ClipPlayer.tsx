'use client';

/**
 * The moment in the episode a question came from. It is the reveal: the player hears the answer from the hosts first, so
 * `onEnd` (the clip has played out, or cannot be played) is what brings up the verdict. It starts with its sound on.
 *
 * An iPhone (and Safari) plays sound only after a tap on the player itself, and remembers it for that player alone. So
 * one YouTube player stays on the page for the whole quiz, hidden between clips (`clip` null): the first clip may need a
 * tap, the next ones start by themselves.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import type { PodcastQuizClip } from '@/lib/api/endpoints';
import { cn } from '@/lib/utils';

const PLAYER_ORIGIN = 'https://www.youtube-nocookie.com';
const ENDED = 0;
const PLAYING = 1;
/** Still not playing after this long: most likely it waits for a tap. */
const TAP_HINT_MS = 3_000;

const embedUrl = (clip: PodcastQuizClip) => `${PLAYER_ORIGIN}/embed/${clip.youtube}?${new URLSearchParams({
  autoplay: '1', start: String(Math.floor(clip.start)), end: String(Math.ceil(clip.end)), playsinline: '1', rel: '0', iv_load_policy: '3', enablejsapi: '1',
}).toString()}`;

export function ClipPlayer({ clip, episode, onEnd }: { clip: PodcastQuizClip | null; episode: number | null; onEnd: () => void }) {
  const title = episode === null ? 'მომენტი გადაცემიდან' : `მომენტი გადაცემიდან: ორშაბათობა #${episode}`;
  const frame = useRef<HTMLIFrameElement>(null);
  const end = useRef(onEnd);
  useEffect(() => { end.current = onEnd; }, [onEnd]);
  // The address the player was opened with. Later clips are loaded into it: a new address would be a new player.
  const [src, setSrc] = useState<string | null>(null);
  if (clip?.youtube && src === null) setSrc(embedUrl(clip));
  const [waiting, setWaiting] = useState<PodcastQuizClip | null>(null);

  const command = useCallback((func: string, ...args: unknown[]) => frame.current?.contentWindow?.postMessage(JSON.stringify({ event: 'command', func, args }), PLAYER_ORIGIN), []);
  /** The clip that should be on (null: none), the one the player has, and whether it listens yet: before that, commands are lost. */
  const player = useRef<{ want: PodcastQuizClip | null; has: PodcastQuizClip | null; ready: boolean; playing: boolean }>({ want: null, has: null, ready: false, playing: false });
  const follow = useCallback(() => {
    const p = player.current;
    if (!p.ready) return;
    // Paused, not taken away, when the next question opens.
    if (!p.want) command('pauseVideo');
    else if (p.want !== p.has) {
      p.has = p.want;
      command('loadVideoById', { videoId: p.want.youtube, startSeconds: Math.floor(p.want.start), endSeconds: Math.ceil(p.want.end) });
    }
  }, [command]);
  useEffect(() => {
    if (!clip?.youtube) return;
    const p = player.current;
    p.playing = false;
    p.want = clip;
    p.has ??= clip;
    follow();
    const hint = window.setTimeout(() => { if (!p.playing) setWaiting(clip); }, TAP_HINT_MS);
    return () => { window.clearTimeout(hint); p.want = null; follow(); };
  }, [clip, follow]);

  useEffect(() => {
    if (!src) return;
    let heard = false;
    const listen = (e: MessageEvent) => {
      if (e.origin !== PLAYER_ORIGIN || e.source !== frame.current?.contentWindow || typeof e.data !== 'string') return;
      if (!heard) {
        heard = true;
        // Errors are only told to those who ask.
        command('addEventListener', 'onError');
        player.current.ready = true;
        follow();
      }
      let message: { event?: unknown; info?: unknown };
      try { message = JSON.parse(e.data) as typeof message; } catch { return; }
      if (!player.current.want) return;
      if (message.event === 'onError') { end.current(); return; }
      const state = message.event === 'onStateChange' ? message.info : (message.info as { playerState?: unknown } | null)?.playerState;
      if (state === PLAYING && !player.current.playing) {
        player.current.playing = true;
        setWaiting(null);
        // YouTube remembers a mute or a low volume from another video.
        command('unMute');
        command('setVolume', 100);
      }
      if (state === ENDED && player.current.playing) end.current();
    };
    window.addEventListener('message', listen);
    // The player reports to whoever said hello, and only once it has loaded far enough to hear it.
    const hello = window.setInterval(() => {
      if (heard) window.clearInterval(hello);
      else frame.current?.contentWindow?.postMessage(JSON.stringify({ event: 'listening' }), PLAYER_ORIGIN);
    }, 250);
    return () => { window.removeEventListener('message', listen); window.clearInterval(hello); };
  }, [src, command, follow]);

  if (!clip && !src) return null;
  const youtube = clip?.youtube;
  return (
    <figure className={clip ? 'flex flex-col gap-2' : 'hidden'}>
      <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-black ring-1 ring-line">
        {src && (
          <iframe
            ref={frame}
            title={title}
            src={src}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            referrerPolicy="strict-origin-when-cross-origin"
            className={cn('absolute inset-0 size-full', !youtube && 'hidden')}
          />
        )}
        {clip?.url && !youtube && (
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
      {waiting !== null && waiting === clip && (
        <p role="note" className="px-1 text-center font-poppins text-sm font-bold text-brand-yellow">დააჭირე ვიდეოს. შემდეგი ვიდეოები თავისით ჩაირთვება.</p>
      )}
      <figcaption className="flex items-center justify-between gap-3 px-1 font-poppins text-sm font-semibold text-white/70">
        <span>ორშაბათობა #{episode}</span>
        {clip && youtube && (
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

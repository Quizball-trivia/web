'use client';

/**
 * The moment in the episode a question came from. It is the reveal: the player hears the answer from the hosts first, so
 * `onEnd` (the clip has played out) is what brings up the verdict, stamped on the video itself. It starts with its sound
 * on. There is no way past a clip that plays; one that stands still for a while offers the answer without it.
 *
 * An iPhone (and Safari) plays sound only after a tap on the player itself, and remembers it for that player alone. So
 * one YouTube player stays on the page for the whole quiz, hidden between clips (`clip` null): the first clip may need a
 * tap, the next ones start by themselves.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { ExternalLink, RotateCcw } from 'lucide-react';
import type { PodcastQuizClip } from '@/lib/api/endpoints';
import { cn } from '@/lib/utils';
import { VerdictStamp, type Verdict } from './VerdictStamp';

const PLAYER_ORIGIN = 'https://www.youtube-nocookie.com';
const ENDED = 0;
const PLAYING = 1;
const PAUSED = 2;
const BUFFERING = 3;
/** Still not playing after this long: most likely it waits for a tap. */
const TAP_HINT_MS = 3_000;
/** Standing still for this long: the answer may be seen without the clip. */
const STUCK_MS = 8_000;
/** Seconds the player's own clock has to run beyond the end: a time left over from the clip before stands still. */
const BEYOND_S = 1;

const embedUrl = (clip: PodcastQuizClip) => `${PLAYER_ORIGIN}/embed/${clip.youtube}?${new URLSearchParams({
  autoplay: '1', start: String(Math.floor(clip.start)), end: String(Math.ceil(clip.end)), playsinline: '1', rel: '0', iv_load_policy: '3', enablejsapi: '1',
}).toString()}`;

type Player = {
  /** The clip that should be on (null: none), and the one the player has. */
  want: PodcastQuizClip | null;
  has: PodcastQuizClip | null;
  /** It listens: before that, commands are lost. */
  ready: boolean;
  /** This clip has started; where beyond its end it was first seen; it has been played out. */
  playing: boolean;
  beyond: number | null;
  over: boolean;
};

export function ClipPlayer({ clip, episode, verdict, onEnd }: { clip: PodcastQuizClip | null; episode: number | null; verdict: Verdict | null; onEnd: () => void }) {
  const title = episode === null ? 'მომენტი გადაცემიდან' : `მომენტი გადაცემიდან: ორშაბათობა #${episode}`;
  const frame = useRef<HTMLIFrameElement>(null);
  const file = useRef<HTMLVideoElement>(null);
  const end = useRef(onEnd);
  useEffect(() => { end.current = onEnd; }, [onEnd]);
  // The address the player was opened with. Later clips are loaded into it: a new address would be a new player.
  const [src, setSrc] = useState<string | null>(null);
  if (clip?.youtube && src === null) setSrc(embedUrl(clip));
  // Each holds the clip it is about, so the next clip starts clean.
  const [waiting, setWaiting] = useState<PodcastQuizClip | null>(null);
  const [stuck, setStuck] = useState<PodcastQuizClip | null>(null);
  const [replaying, setReplaying] = useState<PodcastQuizClip | null>(null);

  const command = useCallback((func: string, ...args: unknown[]) => frame.current?.contentWindow?.postMessage(JSON.stringify({ event: 'command', func, args }), PLAYER_ORIGIN), []);
  const player = useRef<Player>({ want: null, has: null, ready: false, playing: false, beyond: null, over: false });
  const load = useCallback((c: PodcastQuizClip) => command('loadVideoById', { videoId: c.youtube, startSeconds: Math.floor(c.start), endSeconds: Math.ceil(c.end) }), [command]);
  const follow = useCallback(() => {
    const p = player.current;
    if (!p.ready) return;
    // Paused, not taken away, when the next question opens.
    if (!p.want) command('pauseVideo');
    else if (p.want !== p.has) {
      p.has = p.want;
      load(p.want);
    }
  }, [command, load]);

  const stuckTimer = useRef<number | undefined>(undefined);
  /** The clip moves, or it stands still. */
  const moves = useCallback((on: boolean) => {
    window.clearTimeout(stuckTimer.current);
    stuckTimer.current = undefined;
    if (on) { setWaiting(null); setStuck(null); return; }
    stuckTimer.current = window.setTimeout(() => setStuck(clip), STUCK_MS);
  }, [clip]);
  const finish = useCallback(() => {
    const p = player.current;
    p.over = true;
    moves(true);
    setReplaying(null);
    if (p.ready) command('pauseVideo');
    file.current?.pause();
    // The verdict is stamped on the page, which a video on the full screen would cover.
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
    end.current();
  }, [command, moves]);

  useEffect(() => {
    if (!clip) return;
    const p = player.current;
    Object.assign(p, { playing: false, beyond: null, over: false });
    if (clip.youtube) {
      p.want = clip;
      p.has ??= clip;
      follow();
    }
    moves(false);
    const hint = window.setTimeout(() => { if (!p.playing && !p.over) setWaiting(clip); }, TAP_HINT_MS);
    return () => {
      window.clearTimeout(hint);
      window.clearTimeout(stuckTimer.current);
      p.want = null;
      follow();
    };
  }, [clip, follow, moves]);

  const onMessage = useRef<(data: string) => void>(() => {});
  useEffect(() => {
    onMessage.current = (data) => {
      const p = player.current;
      let message: { event?: unknown; info?: unknown };
      try { message = JSON.parse(data) as typeof message; } catch { return; }
      const info = typeof message.info === 'object' ? message.info as { playerState?: unknown; currentTime?: unknown } | null : null;
      const state = message.event === 'onStateChange' ? message.info : info?.playerState;
      if (!p.want || p.over) {
        // Nothing may play under a question: a pause sent while a clip was still loading can be lost.
        if (state === PLAYING) command('pauseVideo');
        return;
      }
      if (message.event === 'onError') { finish(); return; }
      if (state === PLAYING) {
        moves(true);
        if (!p.playing) {
          p.playing = true;
          // YouTube remembers a mute or a low volume from another video.
          command('unMute');
          command('setVolume', 100);
        }
      } else if ((state === PAUSED || state === BUFFERING) && stuckTimer.current === undefined) moves(false);
      if (!p.playing) return;
      if (state === ENDED) { finish(); return; }
      // Once somebody drags the bar, YouTube forgets where the clip ends and would play the episode on.
      const at = info?.currentTime;
      if (typeof at !== 'number') return;
      if (at <= Math.ceil(p.want.end) + 0.5) p.beyond = null;
      else if (p.beyond === null || at < p.beyond) p.beyond = at;
      else if (at - p.beyond >= BEYOND_S) finish();
    };
  }, [command, finish, moves]);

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
      onMessage.current(e.data);
    };
    window.addEventListener('message', listen);
    // The player reports to whoever said hello, and only once it has loaded far enough to hear it.
    const hello = window.setInterval(() => {
      if (heard) window.clearInterval(hello);
      else frame.current?.contentWindow?.postMessage(JSON.stringify({ event: 'listening' }), PLAYER_ORIGIN);
    }, 250);
    return () => { window.removeEventListener('message', listen); window.clearInterval(hello); };
  }, [src, command, follow]);

  const replay = () => {
    if (!clip) return;
    Object.assign(player.current, { playing: false, beyond: null, over: false });
    setReplaying(clip);
    if (clip.youtube) load(clip);
    else if (file.current) {
      file.current.currentTime = clip.start;
      void file.current.play().catch(() => {});
    }
  };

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
            ref={file}
            src={`${clip.url}#t=${clip.start},${clip.end}`}
            title={title}
            controls
            playsInline
            autoPlay
            onPlaying={() => { player.current.playing = true; moves(true); }}
            onPause={() => { if (!player.current.over) moves(false); }}
            onWaiting={() => { if (!player.current.over) moves(false); }}
            onTimeUpdate={(e) => { if (!player.current.over && e.currentTarget.currentTime >= clip.end) finish(); }}
            onEnded={() => { if (!player.current.over) finish(); }}
            onError={finish}
            className="absolute inset-0 size-full object-contain"
          />
        )}
        {clip && verdict && replaying !== clip && (
          <VerdictStamp verdict={verdict}>
            <button type="button" onClick={replay} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-black/60 px-4 font-poppins text-sm font-bold text-white ring-1 ring-line transition-colors hover:bg-black/80">
              <RotateCcw className="size-4" aria-hidden /> კიდევ ერთხელ
            </button>
          </VerdictStamp>
        )}
      </div>
      {waiting !== null && waiting === clip && !verdict && (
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
      {stuck !== null && stuck === clip && !verdict && (
        <button type="button" onClick={finish} className="min-h-12 rounded-2xl bg-line/40 px-5 font-poppins text-base font-bold text-white transition-colors hover:bg-line/60">ვიდეო არ ირთვება? პასუხის ნახვა</button>
      )}
    </figure>
  );
}

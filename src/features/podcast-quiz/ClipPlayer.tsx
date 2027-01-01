'use client';

/** The moment in the episode a question came from, with the player's own controls: nobody waits for it here. */

import { ExternalLink } from 'lucide-react';
import type { PodcastQuizClip } from '@/lib/api/endpoints';

export function ClipPlayer({ clip, episode }: { clip: PodcastQuizClip; episode: number }) {
  const title = `მომენტი გადაცემიდან: ორშაბათობა #${episode}`;
  return (
    <figure className="flex flex-col gap-2">
      <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-black ring-1 ring-line">
        {clip.youtube ? (
          <iframe
            title={title}
            src={`https://www.youtube-nocookie.com/embed/${clip.youtube}?${new URLSearchParams({
              autoplay: '1', start: String(Math.floor(clip.start)), end: String(Math.ceil(clip.end)), playsinline: '1', rel: '0', iv_load_policy: '3',
            }).toString()}`}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            referrerPolicy="strict-origin-when-cross-origin"
            className="absolute inset-0 size-full"
          />
        ) : (
          <video src={`${clip.url}#t=${clip.start},${clip.end}`} title={title} controls playsInline autoPlay className="absolute inset-0 size-full object-contain" />
        )}
      </div>
      <figcaption className="flex items-center justify-between gap-3 px-1 font-poppins text-sm font-semibold text-white/70">
        <span>ორშაბათობა #{episode}</span>
        {clip.youtube && (
          <a
            href={`https://www.youtube.com/watch?v=${clip.youtube}&t=${Math.floor(clip.start)}s`}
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

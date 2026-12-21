'use client';

import { Check, Copy } from 'lucide-react';
import type { FrameRef } from '@/features/flair/FlairFrame';
import { useMyLoadout } from '@/features/stage/myLoadout';
import { KEVO, MAR, PLAIN, YOU_FALLBACK, type Person } from '../fixtures';
import { GOLD, HonourIcons, Reveal } from '../honours';
import { FramedFigure, Phone } from '../shared';

const label = { fontSize: 11, letterSpacing: '0.08em' } as const;

const totsFrame = (words: boolean): FrameRef => ({ kind: 'season', tier: 'Legend', season: 3, stamp: words ? { top: 'Team of the Season · S3', bottom: MAR.name } : { top: '', bottom: '' } });

/** One roster seat (LobbyHeader): the framed figure, ready tick, host tag, name, then the marks where the title goes. */
function Member({ person, frame, ready, host, you, armband, on }: { person: Person; frame: FrameRef; ready: boolean; host?: boolean; you?: boolean; armband?: boolean; on: boolean }) {
  return (
    <div className="flex flex-col items-start" data-lobby-member={person.name}>
      <div className="flex w-16 flex-col items-center">
        <div className="relative mb-2">
          <FramedFigure frame={frame} look={person.look} width={52} feet={0.82} armband={armband} />
          {ready && (
            <span className="absolute -top-2 left-1/2 z-20 flex size-7 -translate-x-1/2 items-center justify-center rounded-full border-2 border-surface-card bg-brand-green">
              <Check className="size-4" strokeWidth={3.5} />
            </span>
          )}
          {host && <span className="absolute -right-2 -top-2 rounded-full bg-brand-orange px-1.5 py-[2px] text-[8px] font-semibold uppercase tracking-[0.06em]">Host</span>}
        </div>
        <div className="max-w-full truncate text-center text-[14px] font-semibold">{person.name}</div>
        <div className="mt-0.5 flex h-4 justify-center">
          <Reveal on={on}><HonourIcons honours={person.honours} size={14} /></Reveal>
        </div>
        <div className="mt-0.5 text-center text-[10px] font-semibold uppercase tracking-[0.16em] text-white/45">{you ? 'You' : ready ? 'Ready' : 'Waiting'}</div>
      </div>
    </div>
  );
}

export function LobbyScene({ on }: { on: boolean }) {
  const { look } = useMyLoadout(YOU_FALLBACK);
  const you: Person = { name: 'You', look, country: 'GE', rp: 0, tier: 'Key Player', honours: [] };
  return (
    <Phone height={720}>
      <div className="px-3 pt-5">
        <div className="rounded-[20px] bg-surface-card/40 p-5">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <h1 className="text-[20px] font-semibold uppercase leading-[1.05]">Party Quiz</h1>
              <div className="mt-2 flex items-center gap-1.5">
                <span className="font-semibold uppercase text-white/55" style={label}>Code</span>
                <span className="inline-flex h-7 items-center rounded-[8px] bg-surface-deep px-2 font-mono text-xs font-semibold uppercase tracking-wider">QB7K2</span>
                <span className="flex size-7 items-center justify-center rounded-[8px] border border-brand-yellow/55 bg-brand-yellow/20 text-brand-yellow"><Copy className="size-3.5" strokeWidth={2.5} /></span>
              </div>
            </div>
            <div className="text-right">
              <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/45">Lobby</div>
              <div className="mt-1 text-[22px] font-semibold tabular-nums leading-none">4<span className="ml-1 text-sm text-white/45">/ 6</span></div>
            </div>
          </div>
          <div className="mt-6 grid grid-cols-3 gap-2 gap-y-4">
            <Member person={you} frame={{ kind: 'store', id: 'frame_club_stripes' }} ready host you on={on} />
            <Member person={MAR} frame={on ? totsFrame(false) : { kind: 'store', id: 'frame_chalk' }} ready armband={on} on={on} />
            <Member person={KEVO} frame={{ kind: 'store', id: 'frame_kickabout' }} ready={false} on={on} />
            <Member person={PLAIN} frame={{ kind: 'store', id: 'frame_world' }} ready on={on} />
          </div>
        </div>
        {/* What the small seat shows, three times bigger: the Team of the Season frame and the armband on the arm. */}
        <div className="mt-4 flex items-center gap-4 rounded-2xl border border-dashed border-white/20 p-3">
          <FramedFigure frame={on ? totsFrame(true) : { kind: 'store', id: 'frame_chalk' }} look={MAR.look} width={150} top={0.08} feet={on ? 0.66 : 0.82} armband={on} words labelled />
          <div className="min-w-0 text-xs text-white/70">
            <p className="text-[10px] font-black uppercase tracking-[0.16em] text-white/45">Zoom ×3</p>
            <p className="mt-1 text-sm font-extrabold text-white">{MAR.name}</p>
            {on ? (
              <ul className="mt-2 space-y-1.5">
                <li><b style={{ color: GOLD.light }}>Ever-present armband</b> on the left arm: played every day of Season 3.</li>
                <li><b style={{ color: GOLD.light }}>Team of the Season</b> frame, engraved.</li>
              </ul>
            ) : (
              <p className="mt-2">A store frame (Chalk Lines), no armband.</p>
            )}
          </div>
        </div>
        <div className="mt-4 flex h-12 items-center justify-center rounded-full bg-brand-green text-sm font-extrabold uppercase tracking-wide">Start Party Quiz</div>
      </div>
    </Phone>
  );
}

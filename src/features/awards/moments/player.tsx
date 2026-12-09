'use client';

/**
 * Plays any unlock moment on top of a dev view: the shared unlock card (a queue), a completion award's own moment, a
 * result's Awards Night then its card, a sticker pack opening, or the ranked rank-up on the results screen.
 */

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { useLocale } from '@/contexts/LocaleContext';
import { RankedProgressionPanel } from '@/features/game/results/RankedProgressionPanel';
import { makePack } from '@/features/stickers/opening/fixtures';
import { PacketTear } from '@/features/stickers/opening/PacketTear';
import { spreadSlots, type Size } from '@/features/stickers/opening/shared';
import { UnlockMoment, type UnlockItem } from '@/features/unlock/UnlockMoment';
import { getNextTierBand, getRankedTierProgress, tierFromRp } from '@/utils/rankedTier';
import { getTierVisual } from '@/utils/tierVisuals';
import type { AwardDef } from '../catalog';
import { CompletionMoment } from '../ceremony/completion';
import { unlockQueue } from '../ceremony/faces';
import { useYou } from '../ceremony/figure';
import { HonourStage, sceneOf } from '../ceremony/honours';
import { useModalFocus } from '../ceremony/modal';

export type Play =
  | { kind: 'queue'; queue: UnlockItem[] }
  | { kind: 'completion'; award: AwardDef }
  | { kind: 'result'; award: AwardDef }
  | { kind: 'pack' }
  | { kind: 'rank' };

/** Plays `play` once, then calls `onClose`. Key it per play so a replay starts fresh. */
export function MomentPlayer({ play, onClose }: { play: Play; onClose: () => void }) {
  const you = useYou();
  const [stage, setStage] = useState<'scene' | 'card'>(() => (play.kind === 'result' && sceneOf(play.award) ? 'scene' : 'card'));
  const queue = useMemo(() => (play.kind === 'queue' ? play.queue : play.kind === 'result' ? unlockQueue(play.award, you) : []), [play, you]);
  if (play.kind === 'completion') return <CompletionMoment award={play.award} you={you} onDone={onClose} />;
  if (play.kind === 'pack') return <PackPlayer onClose={onClose} />;
  if (play.kind === 'rank') return <RankUpPlayer onClose={onClose} />;
  if (play.kind === 'result' && stage === 'scene') return <EscapeCloses onClose={onClose}><HonourStage award={play.award} you={you} onDone={() => setStage('card')} /></EscapeCloses>;
  return <UnlockMoment queue={queue} owner={you.look} onDone={onClose} />;
}

/** Escape leaves the whole moment (the scene alone would only skip ahead to its card). */
function EscapeCloses({ onClose, children }: { onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopImmediatePropagation();
      onClose();
    };
    window.addEventListener('keydown', key, { capture: true });
    return () => window.removeEventListener('keydown', key, { capture: true });
  }, [onClose]);
  return <>{children}</>;
}

function Overlay({ label, onClose, children }: { label: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useModalFocus(ref);
  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [onClose]);
  return (
    <div ref={ref} role="dialog" aria-modal="true" aria-label={label} className="fixed inset-0 z-[120] flex flex-col bg-[#070D1F] font-poppins text-white" data-moment-player={label}>
      <div className="flex h-14 shrink-0 items-center justify-between px-4">
        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-white/55">{label}</p>
        <button type="button" onClick={onClose} aria-label="Close" data-autofocus className="grid size-10 place-items-center rounded-full bg-white/10 hover:bg-white/15">
          <X className="size-4" />
        </button>
      </div>
      <div className="relative min-h-0 flex-1">{children}</div>
    </div>
  );
}

/** The sticker pack opening (the packet style the store and the road use), with an invented pack. */
function PackPlayer({ onClose }: { onClose: () => void }) {
  const [size, setSize] = useState<Size | null>(null);
  const pack = useMemo(() => makePack(1, { extra: false, allSpares: false }), []);
  const slots = useMemo(() => (size ? spreadSlots(pack.length, size, 'top') : []), [pack.length, size]);
  const done = useCallback(() => undefined, []);
  return (
    <Overlay label="Shmanini pack" onClose={onClose}>
      <div
        className="absolute inset-0 overflow-hidden"
        ref={(el) => {
          if (!el) return;
          const ro = new ResizeObserver(([e]) => setSize({ w: Math.round(e!.contentRect.width), h: Math.round(e!.contentRect.height) }));
          ro.observe(el);
          return () => ro.disconnect();
        }}
      >
        {size && <PacketTear pack={pack} size={size} slots={slots} onDone={done} />}
      </div>
    </Overlay>
  );
}

/** A promotion on the ranked results screen (World-Class → Legend), as RankedProgressionPanel plays it. */
const OLD_RP = 6760;
const NEW_RP = 6824;

function RankUpPlayer({ onClose }: { onClose: () => void }) {
  const { t } = useLocale();
  const you = useYou();
  const [phase, setPhase] = useState<'fill' | 'settled'>('fill');
  useEffect(() => {
    const id = window.setTimeout(() => setPhase('settled'), 1300);
    return () => window.clearTimeout(id);
  }, []);
  const tier = tierFromRp(NEW_RP);
  return (
    <Overlay label="Rank up · results screen" onClose={onClose}>
      <div className="absolute inset-0 overflow-y-auto px-4 pb-10">
        <RankedProgressionPanel
          matchType="ranked"
          t={t}
          avatarCustomization={you.look}
          showRankedRpCard
          isCancelledNoContest={false}
          rpChange={NEW_RP - OLD_RP}
          coinsAwarded={40}
          qpAwarded={null}
          refundedTickets={0}
          oldRP={OLD_RP}
          newRP={NEW_RP}
          rpTierInfo={getRankedTierProgress(NEW_RP)}
          oldRpTierInfo={getRankedTierProgress(OLD_RP)}
          tierChanged
          tierPromoted
          nextTierBand={getNextTierBand(NEW_RP)}
          isPlacementMatch={false}
          placementPlayed={5}
          placementRequired={5}
          placementMatchesLeft={0}
          justPlaced={false}
          hasServerReveal={false}
          revealTier={tier}
          revealTierVisual={getTierVisual(tier)}
          showRankReveal={false}
          tierTransitionPhase={phase}
        />
      </div>
    </Overlay>
  );
}

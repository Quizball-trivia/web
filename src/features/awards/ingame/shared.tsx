'use client';

import type { CSSProperties, ReactNode } from 'react';
import { type BallMetal } from '@/features/awards/art/GoldenBall';
import { HoldingGoldenBall } from '@/features/awards/art/HoldingTrophy';
import { FlairFrame, type FrameRef } from '@/features/flair/FlairFrame';
import { AvatarFullBody } from '@/features/zone-match/AvatarFullBody';
import { FULL_H, FULL_W } from '@/features/zone-match/zoneMatch.fullBody';
import { GOLD_BOOTS } from '@/features/zone-match/ZoneMatchFutReactions';
import { cn } from '@/lib/utils';
import type { AvatarCustomization } from '@/types/game';
import { EverPresentArmband } from './honours';

export type Mode = 'with' | 'without' | 'both';

/** A phone screen (390 wide at most). `transform` makes it the containing block for anything fixed inside. */
export function Phone({ children, height, className, style }: { children: ReactNode; height: number; className?: string; style?: CSSProperties }) {
  return (
    <div
      className={cn('relative mx-auto w-full max-w-[390px] shrink-0 overflow-hidden rounded-[30px] border border-white/15 bg-surface-page font-poppins text-white', className)}
      style={{ height, transform: 'translateZ(0)', ...style }}
      data-phone
    >
      {children}
    </div>
  );
}

const BOTH_GOLD = { L: GOLD_BOOTS, R: GOLD_BOOTS };

/**
 * A figure standing in a card frame (200:320), feet on `feet` (fraction of the card's height), with the honour gear a
 * holder wears: golden boots, the Ever-present armband.
 */
export function FramedFigure({ frame, look, width, feet = 0.82, top = 0.1, goldBoots = false, armband = false, holding, words = false, labelled = false, children, className }: {
  frame: FrameRef;
  look: AvatarCustomization;
  width: number;
  feet?: number;
  top?: number;
  goldBoots?: boolean;
  armband?: boolean;
  /** Holding their Ball trophy at the chest (the shared Golden Ball art). */
  holding?: BallMetal;
  words?: boolean;
  labelled?: boolean;
  children?: ReactNode;
  className?: string;
}) {
  const height = Math.round(width * 1.6);
  return (
    <div className={cn('relative shrink-0', className)} style={{ width, height }}>
      <FlairFrame frame={frame} size={width >= 120 ? 'card' : 'row'} words={words} labelled={labelled} />
      <div className="absolute inset-x-0 flex justify-center" style={{ top: height * top, height: height * (feet - top) }}>
        {holding ? (
          <div style={{ width: (height * (feet - top) * FULL_W) / FULL_H }}>
            <HoldingGoldenBall look={look} mode="chest" metal={holding} className="w-full" />
          </div>
        ) : (
          <AvatarFullBody customization={look} className="h-full" bootColors={goldBoots ? BOTH_GOLD : undefined} upperOverlay={armband ? <EverPresentArmband /> : undefined} />
        )}
      </div>
      {children}
    </div>
  );
}

export function Scene({ n, title, sub, items, children }: { n: number; title: string; sub: string; items: { on: string; off?: string }[]; children: ReactNode }) {
  return (
    <section className="border-t border-white/10 py-8 first:border-t-0" data-scene={n}>
      <div className="mx-auto mb-4 max-w-5xl">
        <p className="text-[11px] font-black uppercase tracking-[0.18em] text-brand-yellow">Scene {n}</p>
        <h2 className="mt-1 text-xl font-black leading-tight">{title}</h2>
        <p className="mt-1 max-w-2xl text-sm text-white/65">{sub}</p>
        <ul className="mt-2 flex flex-wrap gap-1.5">
          {items.map((i) => (
            <li key={i.on} className="rounded-full border border-[#D4AF37]/45 px-2.5 py-0.5 text-[11px] font-semibold text-[#F1D77A]">
              {i.on}
            </li>
          ))}
        </ul>
      </div>
      {children}
    </section>
  );
}

/** The scene once (with or without honours), or both side by side (stacked on phones). */
export function Compare({ mode, render }: { mode: Mode; render: (on: boolean) => ReactNode }) {
  if (mode !== 'both') return <div className="mx-auto max-w-[390px]">{render(mode === 'with')}</div>;
  return (
    <div className="mx-auto grid max-w-[812px] gap-6 lg:grid-cols-2">
      {[false, true].map((on) => (
        <div key={String(on)}>
          <p className={cn('mb-2 text-center text-[11px] font-black uppercase tracking-[0.16em]', on ? 'text-[#F1D77A]' : 'text-white/50')}>{on ? 'With honours' : 'Without'}</p>
          {render(on)}
        </div>
      ))}
    </div>
  );
}

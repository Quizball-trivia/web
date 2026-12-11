'use client';

/**
 * Showdown design E, face-off poster. The two figures stand big in their stances, facing each other, each in front
 * of their own stadium; the stadiums split on a diagonal at the centre, VS on the diagonal, each frame the poster's
 * border on its player's side. Each player's info is their frame panel, under their figure. Phone: the opponent top
 * right, you bottom left, on the same kind of split, each compact panel beside its figure.
 */

import type { CSSProperties } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { cn } from '@/lib/utils';
import { FramePanel, panelMetrics, type PanelOrient, type PanelSize } from './framePanel';
import { Fig, FrameBorder, FrameMark, Grass, StadiumPanorama, VsDisc, px, useKind, useU, type DesignProps, type Side } from './parts';

const T = { scene: 0, split: 0.35, fig: 0.3, vs: 0.75, text: 0.95, step: 0.15 };
const EASE = [0.2, 0.8, 0.2, 1] as const;

/** One side's poster half: its stadium, grass and frame border, clipped to its side of the diagonal. */
function Half({ s, clip, scene, from }: { s: Side; clip: string; scene: { top: string; height: string; x: string }; from: number }) {
  const reduce = !!useReducedMotion();
  const u = useU();
  const you = s.side === 'you';
  return (
    <motion.div initial={reduce ? { opacity: 0 } : { opacity: 0, x: from }} animate={{ opacity: 1, x: 0 }} transition={{ delay: T.scene, duration: 0.6, ease: EASE }}
      className="absolute inset-0" style={{ clipPath: clip }} data-showdown-scene={s.stadium} data-showdown-half={s.side}>
      <div className="absolute inset-x-0 overflow-hidden" style={{ top: scene.top, height: scene.height }}>
        <StadiumPanorama id={s.stadium} night={s.night} h="62%" bottom="14%" x={scene.x} />
        <Grass night={s.night} style={{ height: '16%' }} />
      </div>
      <FrameBorder s={s} b={px(u, 10)} />
      <div className={cn('absolute', you ? 'bottom-0 left-0' : 'right-0 top-0')}><FrameMark s={s} size={px(u, 34)} /></div>
    </motion.div>
  );
}

function Figure({ s, h, x, feet }: { s: Side; h: number; x: string; feet: number }) {
  const reduce = !!useReducedMotion();
  return (
    <div className="absolute" style={{ left: x, top: feet - h, height: h, transform: 'translateX(-50%)' }}>
      <motion.div initial={reduce ? { opacity: 0 } : { y: '8%', opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: T.fig, duration: 0.5, ease: EASE }} className="relative h-full">
        <div className="absolute inset-x-[16%] -bottom-[1%] h-[3%] rounded-[50%] bg-black/35" aria-hidden />
        <Fig s={s} mirror={s.side === 'opponent'} className="h-full" />
      </motion.div>
    </div>
  );
}

/** One side's frame panel. `end`: items aligned right. */
function Billing({ s, pair, w, size, orient, end, pingLabel, style }: { s: Side; pair?: Side; w: number; size: PanelSize; orient: PanelOrient; end: boolean; pingLabel: string; style: CSSProperties }) {
  const reduce = !!useReducedMotion();
  return (
    <motion.div initial={reduce ? { opacity: 0 } : { opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: T.text, duration: 0.35, ease: EASE }}
      className="absolute" style={style} data-showdown-side={s.side}>
      <FramePanel s={s} pair={pair} w={w} size={size} orient={orient} pingLabel={pingLabel} end={end} delay={T.text + 0.1} reduce={reduce} />
    </motion.div>
  );
}

export function DesignE({ you, them, layout, gameMode, ranked, pingLabel, w, h }: DesignProps) {
  const u = useU();
  const reduce = !!useReducedMotion();
  const { kind, kickoff } = useKind(ranked, gameMode);
  const b = px(u, 10);
  const vs = { initial: reduce ? { opacity: 0 } : { scale: 0.4, opacity: 0 }, animate: { scale: 1, opacity: 1 }, transition: { delay: T.vs, type: 'spring' as const, stiffness: 240, damping: 15 } };
  const bug = (size: number) => (
    <span className="max-w-full truncate rounded-[8px] bg-surface-page px-3 py-1.5 font-poppins font-semibold uppercase leading-none text-white" style={{ fontSize: size, boxShadow: '0 0 0 2px rgba(255,255,255,0.12)' }} data-showdown-bug>
      {gameMode && <span data-showdown-mode>{gameMode} · </span>}<span className="text-white/65"><span className="min-w-0 truncate">{kind} · {kickoff}</span></span>
    </span>
  );
  /** The split: a band in the page colour along the diagonal, each edge in its side's frame colour. `d`: half its width. */
  const split = (a: [number, number], b2: [number, number], d: [number, number], first: Side, second: Side) => {
    const pt = (p: [number, number], k: number) => `${p[0] + d[0] * k},${p[1] + d[1] * k}`;
    return (
      <svg className="pointer-events-none absolute inset-0 size-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden data-showdown-split>
        <motion.g initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: T.split, duration: 0.45, ease: EASE }}
          style={{ transformOrigin: '50% 50%', transformBox: 'fill-box' }}>
          <polygon points={`${pt(a, -1)} ${pt(a, 1)} ${pt(b2, 1)} ${pt(b2, -1)}`} fill="hsl(var(--surface-page))" />
          <line x1={a[0] - d[0]} y1={a[1] - d[1]} x2={b2[0] - d[0]} y2={b2[1] - d[1]} stroke={first.palette.base} strokeWidth={3} vectorEffect="non-scaling-stroke" />
          <line x1={a[0] + d[0]} y1={a[1] + d[1]} x2={b2[0] + d[0]} y2={b2[1] + d[1]} stroke={second.palette.base} strokeWidth={3} vectorEffect="non-scaling-stroke" />
        </motion.g>
      </svg>
    );
  };

  if (layout === 'vertical') {
    // The diagonal: from the left edge at 36% down to the right edge at 64%.
    const figH = h * 0.45;
    return (
      <div className="relative h-full w-full overflow-hidden" data-design="e">
        <Half s={them} clip="polygon(0 0, 100% 0, 100% 64%, 0 36%)" scene={{ top: '0', height: '57%', x: '68%' }} from={30} />
        <Half s={you} clip="polygon(0 36%, 100% 64%, 100% 100%, 0 100%)" scene={{ top: '0', height: '100%', x: '30%' }} from={-30} />
        {split([0, 36], [100, 64], [0, 0.7], them, you)}
        <Figure s={them} h={figH} x="72%" feet={h * 0.56} />
        <Figure s={you} h={figH} x="27%" feet={h * 0.975} />
        <Billing s={them} w={w * 0.5} size="sm" orient="tall" end={false} pingLabel={pingLabel} style={{ left: b + px(u, 8), top: b + px(u, 40) }} />
        <Billing s={you} w={w * 0.5} size="sm" orient="tall" end pingLabel={pingLabel} style={{ right: b + px(u, 8), bottom: b + px(u, 8) }} />
        <div className="absolute inset-x-0 flex justify-center" style={{ top: b + px(u, 8), padding: `0 ${px(u, 40)}px` }}>{bug(11)}</div>
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"><motion.div {...vs} data-showdown-vs><VsDisc size={px(u, 58)} /></motion.div></div>
      </div>
    );
  }
  // The diagonal: from 56% along the top to 44% along the bottom.
  // Each panel under its figure, inside its side of the diagonal (44% along the bottom).
  const pw = Math.min(w * 0.4 - b - px(u, 40), px(u, 600));
  const ph = panelMetrics(u, 'lg', 'wide', [you, them]).height;
  const below = b + px(u, 18);
  const feet = h - below - ph - px(u, 24);
  const figH = Math.min(h * 0.74, feet - b - px(u, 64));
  const yx = b + px(u, 22) + pw / 2;
  return (
    <div className="relative h-full w-full overflow-hidden" data-design="e">
      <Half s={you} clip="polygon(0 0, 56% 0, 44% 100%, 0 100%)" scene={{ top: '0', height: '100%', x: '27%' }} from={-40} />
      <Half s={them} clip="polygon(56% 0, 100% 0, 100% 100%, 44% 100%)" scene={{ top: '0', height: '100%', x: '73%' }} from={40} />
      {split([56, 0], [44, 100], [0.4, 0], you, them)}
      <Figure s={you} h={figH} x={`${yx}px`} feet={feet} />
      <Figure s={them} h={figH} x={`${w - yx}px`} feet={feet} />
      <Billing s={you} pair={them} w={pw} size="lg" orient="wide" end={false} pingLabel={pingLabel} style={{ left: b + px(u, 22), bottom: below }} />
      <Billing s={them} pair={you} w={pw} size="lg" orient="wide" end pingLabel={pingLabel} style={{ right: b + px(u, 22), bottom: below }} />
      <div className="absolute left-1/2 -translate-x-1/2" style={{ top: b + px(u, 14) }}>{bug(Math.max(11, px(u, 13)))}</div>
      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"><motion.div {...vs} data-showdown-vs><VsDisc size={px(u, 96)} /></motion.div></div>
    </div>
  );
}

'use client';

/**
 * Showdown design B, TV line-up. Each player's own stadium behind their half (its stands in their frame colour),
 * meeting at the halfway line over one shared pitch; the two figures face each other across the centre circle.
 * Under each figure their frame panel (all their info in their frame), the two mirrored across the seam. A TV score
 * bug on top: the game, VS, the match kind. Phone: the same stadium smaller, the figures side by side, the two compact
 * strips stacked below (the opponent's first). The sky fades into the app background at the top.
 *
 * Entrance: the camera settles (the stadium eases back), the score bug drops in, the figures run in from the sides,
 * the panels flip up, the rows tick in; reduced motion fades.
 */

import type { CSSProperties } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { cn } from '@/lib/utils';
import { FramePanel, panelMetrics, type PanelOrient, type PanelSize } from './framePanel';
import { Fig, Grass, StadiumPanorama, VsDisc, px, useKind, useU, type DesignProps, type Side } from './parts';

const T = { scene: 0, bug: 0.25, fig: 0.3, plate: 0.6, rows: 0.75, vs: 0.85 };
const EASE = [0.2, 0.8, 0.2, 1] as const;
const FADE_TOP = 'linear-gradient(to bottom, transparent 0, #000 22%)';

/** The pitch: mown stripes, the halfway line and the centre circle (an ellipse: seen from the stand). */
function Pitch({ night, top, circle }: { night: boolean; top: number; circle: { cy: number; rx: number; ry: number } }) {
  return (
    <div className="absolute inset-x-0 bottom-0" style={{ top }} aria-hidden>
      <Grass night={night} className="inset-y-0 h-auto" />
      <svg className="absolute inset-0 size-full" preserveAspectRatio="none">
        <line x1="50%" y1="0" x2="50%" y2="100%" stroke="#fff" strokeOpacity="0.55" strokeWidth="3" />
        <ellipse cx="50%" cy={circle.cy} rx={circle.rx} ry={circle.ry} fill="none" stroke="#fff" strokeOpacity="0.55" strokeWidth="3" />
        <ellipse cx="50%" cy={circle.cy} rx="5" ry="3" fill="#fff" fillOpacity="0.7" />
      </svg>
    </div>
  );
}

/** Each player's own stadium behind their half (its stands in their frame colour), meeting at the halfway line. */
function Grounds({ you, them, h, bottom }: { you: Side; them: Side; h: number; bottom: number }) {
  const half = (s: Side, cls: string) => (
    <div className={cn('absolute inset-y-0 w-1/2 overflow-hidden', cls)} data-showdown-scene={s.stadium}>
      <StadiumPanorama id={s.stadium} night h={`${h.toFixed(0)}px`} bottom={`${bottom.toFixed(0)}px`} tints={[s.palette.base, s.palette.base]} />
    </div>
  );
  return (
    <>
      {half(you, 'left-0')}
      {half(them, 'right-0')}
      <div className="absolute inset-y-0 left-1/2 w-[3px] -translate-x-1/2 bg-surface-page" style={{ bottom }} aria-hidden />
    </>
  );
}

function ScoreBug({ you, them, gameMode, ranked, size }: { you: Side; them: Side; gameMode?: string; ranked: boolean; size: number }) {
  const reduce = !!useReducedMotion();
  const { kind, kickoff } = useKind(ranked, gameMode);
  const chip = (s: Side) => <span className="shrink-0" style={{ width: size * 0.32, background: s.palette.base, boxShadow: `inset 0 0 0 1.5px ${s.palette.dark}` }} />;
  return (
    <motion.div initial={reduce ? { opacity: 0 } : { y: -size * 1.4, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: T.bug, duration: 0.4, ease: EASE }}
      className="flex max-w-full items-stretch overflow-hidden rounded-[8px] bg-surface-page text-white" style={{ height: size, boxShadow: '0 0 0 2px rgba(255,255,255,0.12)' }} data-showdown-bug>
      {chip(you)}
      {gameMode && <span className="flex min-w-0 items-center truncate whitespace-nowrap font-semibold uppercase leading-none" style={{ fontSize: Math.max(11, size * 0.36), padding: `0 ${size * 0.36}px` }} data-showdown-mode>{gameMode}</span>}
      <span className="flex shrink-0 items-center bg-brand-blue font-semibold uppercase leading-none" style={{ fontSize: Math.max(11, size * 0.36), padding: `0 ${size * 0.3}px` }}>VS</span>
      <span className="flex min-w-0 items-center truncate whitespace-nowrap bg-white/[0.08] font-semibold uppercase leading-none tracking-[0.12em] text-white/75" style={{ fontSize: Math.max(11, size * 0.27), padding: `0 ${size * 0.36}px` }} data-showdown-kind><span className="min-w-0 truncate">{kind} · {kickoff}</span></span>
      {chip(them)}
    </motion.div>
  );
}

/** A figure running in from its side, then standing (feet at `bottom` px, centred on `x`). */
function Runner({ s, x, bottom, h }: { s: Side; x: string; bottom: number; h: number }) {
  const reduce = !!useReducedMotion();
  const you = s.side === 'you';
  return (
    <div className="absolute" style={{ left: x, bottom, height: h, transform: 'translateX(-50%)' }}>
      <motion.div initial={reduce ? { opacity: 0 } : { x: you ? '-120%' : '120%', opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: T.fig, duration: 0.6, ease: EASE }} className="relative h-full">
        <div className="absolute inset-x-[16%] -bottom-[1%] h-[3%] rounded-[50%] bg-black/30" aria-hidden />
        <Fig s={s} mirror={!you} className="h-full" />
      </motion.div>
    </div>
  );
}

function Panel({ s, pair, w, size, orient, pingLabel, style }: { s: Side; pair?: Side; w: number; size: PanelSize; orient: PanelOrient; pingLabel: string; style: CSSProperties }) {
  const reduce = !!useReducedMotion();
  return (
    <motion.div initial={reduce ? { opacity: 0 } : { rotateX: -80, opacity: 0 }} animate={{ rotateX: 0, opacity: 1 }} transition={{ delay: T.plate, duration: 0.45, ease: EASE }}
      className="absolute" style={{ transformPerspective: 900, transformOrigin: '50% 100%', ...style }} data-showdown-side={s.side}>
      <FramePanel s={s} pair={pair} w={w} size={size} orient={orient} pingLabel={pingLabel} end={orient !== 'strip' && s.side === 'opponent'} delay={T.rows} reduce={reduce} />
    </motion.div>
  );
}

export function DesignB({ you, them, layout, gameMode, ranked, pingLabel, w, h }: DesignProps) {
  const u = useU();
  const reduce = !!useReducedMotion();
  const vs = { initial: reduce ? { opacity: 0 } : { scale: 0.5, opacity: 0 }, animate: { scale: 1, opacity: 1 }, transition: { delay: T.vs, type: 'spring' as const, stiffness: 220, damping: 15 } };

  if (layout === 'vertical') {
    const pad = px(u, 8);
    const pw = w - 2 * pad;
    const phYou = panelMetrics(u, 'sm', 'strip', [you]).height;
    const phThem = panelMetrics(u, 'sm', 'strip', [them]).height;
    const cards = h - phYou - phThem - 2 * pad - px(u, 6);
    const feet = cards - px(u, 14);
    const figH = Math.min(feet - px(u, 62), h * 0.4);
    const pitchTop = feet - Math.min(h * 0.2, figH * 0.62);
    return (
      <div className="relative h-full w-full overflow-hidden" data-design="b">
        <motion.div initial={reduce ? false : { scale: 1.12 }} animate={{ scale: 1 }} transition={{ duration: 1.1, ease: EASE }} className="absolute inset-x-0 top-0" style={{ height: cards, transformOrigin: '50% 60%' }}>
          <div className="absolute inset-0 overflow-hidden" style={{ maskImage: FADE_TOP, WebkitMaskImage: FADE_TOP }}>
            <Grounds you={you} them={them} h={Math.min(pitchTop * 0.92, (w / 2) * 1.05 * 0.6)} bottom={cards - pitchTop} />
            <Pitch night top={pitchTop} circle={{ cy: feet - pitchTop, rx: w * 0.16, ry: h * 0.022 }} />
          </div>
        </motion.div>
        <Runner s={you} x="27%" bottom={h - feet} h={figH} />
        <Runner s={them} x="73%" bottom={h - feet} h={figH} />
        <div className="absolute inset-x-0 flex justify-center" style={{ top: feet - figH * 0.62 }}>
          <motion.div {...vs} data-showdown-vs><VsDisc size={px(u, 46)} /></motion.div>
        </div>
        <div className="absolute inset-x-0 top-0 flex justify-center px-3" style={{ paddingTop: px(u, 10) }}>
          <ScoreBug you={you} them={them} gameMode={gameMode} ranked={ranked} size={px(u, 32)} />
        </div>
        <Panel s={them} w={pw} size="sm" orient="strip" pingLabel={pingLabel} style={{ left: pad, bottom: 2 * pad + phYou }} />
        <Panel s={you} w={pw} size="sm" orient="strip" pingLabel={pingLabel} style={{ left: pad, bottom: pad }} />
      </div>
    );
  }

  // Each panel under its figure, about 40% of its half (never narrower than its two columns need), near the seam.
  const half = w / 2;
  const seam = px(u, 44);
  const pw = Math.min(half - seam - px(u, 24), Math.max(half * 0.4, px(u, 500)));
  const ph = panelMetrics(u, 'lg', 'wide', [you, them]).height;
  const below = px(u, 20);
  const cx = half - seam - pw / 2;
  const feet = h - below - ph - px(u, 30);
  const figH = Math.min(h * 0.5, feet - px(u, 96));
  const pitchTop = Math.min(h * 0.5, feet - figH * 0.32);
  return (
    <div className="relative h-full w-full overflow-hidden" data-design="b">
      <motion.div initial={reduce ? false : { scale: 1.1 }} animate={{ scale: 1 }} transition={{ duration: 1.2, ease: EASE }} className="absolute inset-0" style={{ transformOrigin: '50% 55%' }}>
        <div className="absolute inset-0 overflow-hidden" style={{ maskImage: FADE_TOP, WebkitMaskImage: FADE_TOP }}>
          <Grounds you={you} them={them} h={Math.min(pitchTop * 0.9, (w / 2) * 0.95 * 0.6)} bottom={h - pitchTop} />
          <Pitch night top={pitchTop} circle={{ cy: feet - pitchTop - h * 0.01, rx: w * 0.13, ry: h * 0.045 }} />
        </div>
      </motion.div>
      <Runner s={you} x={`${cx}px`} bottom={h - feet} h={figH} />
      <Runner s={them} x={`${w - cx}px`} bottom={h - feet} h={figH} />
      <div className="absolute inset-x-0 flex justify-center" style={{ top: feet - figH * 0.6 }}>
        <motion.div {...vs} data-showdown-vs><VsDisc size={px(u, 84)} ring={0.07} /></motion.div>
      </div>
      <div className="absolute inset-x-0 top-0 flex justify-center" style={{ paddingTop: px(u, 22) }}>
        <ScoreBug you={you} them={them} gameMode={gameMode} ranked={ranked} size={px(u, 44)} />
      </div>
      <Panel s={you} pair={them} w={pw} size="lg" orient="wide" pingLabel={pingLabel} style={{ left: cx - pw / 2, bottom: below }} />
      <Panel s={them} pair={you} w={pw} size="lg" orient="wide" pingLabel={pingLabel} style={{ right: cx - pw / 2, bottom: below }} />
    </div>
  );
}

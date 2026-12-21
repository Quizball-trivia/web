'use client';

/**
 * Showdown design A, stadium panorama. Wide: each half is the player's stadium drawn wide (stands and skyline
 * extended either side, never stretched), their figure big in front with their ball, a thin echo of their frame
 * round the half, and under the figure their info as a card face in their own frame (FramePanel), both panels the
 * taller one's height. The halves meet at a seam with VS. Phone: two full-width bands (opponent on top), the stadium
 * the hero of each, the figure on its pitch, the framed info as a low strip on the band's bottom edge (or, `corner`,
 * a compact card in a lower corner); VS centred between the bands.
 *
 * Entrance: the halves slide in from their sides, the stadiums settle, the figures rise, the lower thirds wipe in, VS
 * lands; reduced motion fades.
 */

import { motion, useReducedMotion } from 'motion/react';
import { useCallback, useState } from 'react';
import {
  Fig, FrameBorder, Grass, StadiumPanorama, VsDisc, px, useKind, useU, type DesignProps, type MobilePanel, type Side,
} from './parts';
import { CornerMedallions, FramePanel, panelMetrics } from './framePanel';

const T = { side: 0.05, scene: 0.2, fig: 0.35, lower: 0.7, vs: 0.8 };
const EASE = [0.2, 0.8, 0.2, 1] as const;

/** The tifo whole on the stand beside the figure: hung at 44% of the half and 40% of the panorama wide, it would be cut by the edge. */
function tifoBeside(half: number, sceneH: number, figH: number, margin: number) {
  const hung = sceneH * 0.86 * (400 / 240) * 0.4;
  const free = half * 0.58 - figH * 0.27;
  // (An arm may cover its inner end.)
  const width = Math.min(hung, Math.max(80, free * 1.12 - margin));
  return { scale: width / hung, dx: margin + width / 2 - half * 0.44 };
}

/** One half (wide): the panorama inside the frame border, the figure, the lower third on the app background. */
function WideHalf({ s, pair, pingLabel, w, h }: { s: Side; pair: Side; pingLabel: string; w: number; h: number }) {
  const u = useU();
  const reduce = !!useReducedMotion();
  const you = s.side === 'you';
  const b = px(u, 5);
  const drawer = s.loadout.cardAnimation ? px(u, 86) : 0;
  const lower = panelMetrics(u, 'lg', 'wide', [s, pair], false).height + px(u, 22) + drawer;
  const sceneH = h - 2 * b - lower;
  const grass = sceneH * 0.2;
  const figH = sceneH * 0.8;
  const tifo = tifoBeside(w / 2 - 2 * b, sceneH, figH, px(u, 14));
  return (
    <motion.section
      initial={reduce ? { opacity: 0 } : { x: you ? '-30%' : '30%', opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: T.side, duration: 0.5, ease: EASE }}
      className="relative min-w-0 flex-1 overflow-hidden" data-showdown-side={s.side}>
      <div className="absolute overflow-hidden" style={{ left: b, right: b, top: b, height: sceneH }} data-showdown-scene={s.stadium}>
        <motion.div initial={reduce ? false : { scale: 1.08 }} animate={{ scale: 1 }} transition={{ delay: T.scene, duration: 0.9, ease: EASE }} className="absolute inset-0" style={{ transformOrigin: '50% 100%' }}>
          <StadiumPanorama id={s.stadium} night={s.night} h={`${(sceneH * 0.86).toFixed(0)}px`} bottom={`${(grass * 0.85).toFixed(0)}px`} x={you ? '44%' : '56%'} scene={s.loadout.stadiumScene}
            tifo={s.loadout.tifo && <div className="absolute inset-0" style={{ transform: `translateX(${you ? tifo.dx : -tifo.dx}px) scale(${tifo.scale})`, transformOrigin: '50% 56%' }}>{s.loadout.tifo}</div>} />
          <Grass night={s.night} style={{ height: grass }} />
        </motion.div>
        <div className="absolute" style={{ height: figH, bottom: grass * 0.3, left: you ? '58%' : '42%', transform: 'translateX(-50%)' }}>
          <motion.div initial={reduce ? { opacity: 0 } : { y: '14%', opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: T.fig, duration: 0.55, ease: EASE }} className="relative h-full">
            <div className="absolute inset-x-[16%] -bottom-[1%] h-[3%] rounded-[50%] bg-black/30" aria-hidden />
            <Fig s={s} mirror={!you} className="h-full" />
          </motion.div>
        </div>
      </div>
      <FrameBorder s={s} b={b} />
      {/* The flag and club crest in the screen's outer top corner: yours top left, theirs top right. */}
      <div className="absolute z-[3]" style={{ top: b + px(u, 16), ...(you ? { left: b + px(u, 16) } : { right: b + px(u, 16) }) }}>
        <CornerMedallions s={s} size={px(u, 52)} end={!you} delay={T.lower + 0.2} reduce={reduce} />
      </div>
      {s.loadout.featuredSticker && (
        <motion.div initial={reduce ? { opacity: 0 } : { y: 20, opacity: 0, rotate: you ? -14 : 14 }} animate={{ y: 0, opacity: 1, rotate: you ? -6 : 6 }} transition={{ delay: T.lower + 0.3, duration: 0.4, ease: EASE }}
          className="absolute z-[2]" style={{ bottom: lower - px(u, 10), height: px(u, 170), aspectRatio: '3 / 4', ...(you ? { left: b + px(u, 22) } : { right: b + px(u, 22) }) }} data-showdown-featured-sticker>
          {s.loadout.featuredSticker}
        </motion.div>
      )}
      <motion.div initial={reduce ? { opacity: 0 } : { y: '30%', opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: T.lower, duration: 0.45, ease: EASE }}
        className="absolute inset-x-0 bottom-0 flex flex-col items-center justify-center" style={{ height: lower }} data-showdown-lower-third>
        <FramePanel s={s} pair={pair} w={Math.min(w / 2 - px(u, 48), px(u, 720))} size="lg" orient="wide" pingLabel={pingLabel} end={!you} delay={T.lower + 0.15} reduce={reduce} medallions={false} />
        {s.loadout.cardAnimation && (
          <div className="relative -mt-px overflow-hidden" style={{ width: Math.min(w / 2 - px(u, 48), px(u, 720)) * 0.62, height: drawer - px(u, 6) }} data-showdown-card-animation>
            {s.loadout.cardAnimation}
          </div>
        )}
      </motion.div>
    </motion.section>
  );
}

/** One band (phone): the stadium as the hero, the figure on its pitch, the framed info on the bottom edge or in a corner. */
function Band({ s, pingLabel, w, h, place }: { s: Side; pingLabel: string; w: number; h: number; place: MobilePanel }) {
  const u = useU();
  const reduce = !!useReducedMotion();
  const you = s.side === 'you';
  const b = px(u, 4);
  const inner = h - 2 * b;
  const strip = place === 'strip';
  const pm = panelMetrics(u, 'sm', strip ? 'strip' : 'tall', [s], false);
  // The strip's own height once laid out: a rank that takes two lines makes it taller than the estimate.
  const [stripH, setStripH] = useState(0);
  const onStrip = useCallback((m: { height: number }) => setStripH(m.height), []);
  const inset = px(u, 6);
  // Strip: the scene above it, the strip on the grass along the bottom. Corner: the scene fills the band.
  const floor = strip ? Math.max(pm.height, stripH) + inset : 0;
  const sceneH = inner - floor;
  const grass = sceneH * 0.2;
  const figH = sceneH * (strip ? 0.9 : 0.84);
  // Opponent: figure right. You: figure left. The stadium's middle on the other side, so its stands stay in view.
  const figLeft = you ? '22%' : '78%';
  const ground = strip ? (you ? '62%' : '38%') : '50%';
  return (
    <motion.section
      initial={reduce ? { opacity: 0 } : { x: you ? '-25%' : '25%', opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: T.side, duration: 0.5, ease: EASE }}
      className="relative min-h-0 flex-1 overflow-hidden" data-showdown-side={s.side}>
      <div className="absolute overflow-hidden" style={{ inset: b }} data-showdown-scene={s.stadium}>
        <motion.div initial={reduce ? false : { scale: 1.1 }} animate={{ scale: 1 }} transition={{ delay: T.scene, duration: 0.9, ease: EASE }} className="absolute inset-0" style={{ transformOrigin: '50% 100%' }}>
          <StadiumPanorama id={s.stadium} night={s.night} h={`${(sceneH * (strip ? 0.96 : 0.86)).toFixed(0)}px`} bottom={`${(floor + grass * 0.8).toFixed(0)}px`} x={ground} scene={s.loadout.stadiumScene} tifo={s.loadout.tifo} />
          <Grass night={s.night} style={{ height: floor + grass }} />
        </motion.div>
        <div className="absolute" style={{ height: figH, bottom: floor + grass * 0.3, left: figLeft, transform: 'translateX(-50%)' }}>
          <motion.div initial={reduce ? { opacity: 0 } : { y: '14%', opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: T.fig, duration: 0.55, ease: EASE }} className="relative h-full">
            <div className="absolute inset-x-[16%] -bottom-[1%] h-[3%] rounded-[50%] bg-black/30" aria-hidden />
            <Fig s={s} mirror={!you} className="h-full" />
          </motion.div>
        </div>
        <motion.div initial={reduce ? { opacity: 0 } : strip ? { y: 30, opacity: 0 } : { x: you ? 30 : -30, opacity: 0 }} animate={{ x: 0, y: 0, opacity: 1 }} transition={{ delay: T.lower, duration: 0.4, ease: EASE }}
          className="absolute" style={strip ? { left: inset, right: inset, bottom: inset } : { bottom: inset, ...(you ? { right: inset } : { left: inset }) }} data-showdown-lower-third>
          <FramePanel s={s} w={strip ? w - 2 * b - 2 * inset : (w - 2 * b) * 0.52} size="sm" orient={strip ? 'strip' : 'tall'} pingLabel={pingLabel} end={!strip && you} delay={T.lower + 0.1} reduce={reduce} medallions={false} onMetrics={strip ? onStrip : undefined} />
        </motion.div>
        {(s.loadout.featuredSticker || s.loadout.cardAnimation) && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: T.lower + 0.25, duration: 0.3 }}
            className="absolute flex flex-col items-end" style={{ bottom: floor + inset, gap: inset, ...(you ? { right: inset } : { left: inset }), width: (w - 2 * b) * 0.36 }} data-showdown-band-extras>
            {s.loadout.featuredSticker && <div className={you ? 'rotate-[6deg]' : '-rotate-[6deg]'} style={{ height: sceneH * 0.42, aspectRatio: '3 / 4' }} data-showdown-featured-sticker>{s.loadout.featuredSticker}</div>}
            {s.loadout.cardAnimation && <div className="w-full overflow-hidden rounded-[8px]" style={{ height: sceneH * 0.24 }} data-showdown-card-animation>{s.loadout.cardAnimation}</div>}
          </motion.div>
        )}
      </div>
      <FrameBorder s={s} b={b} />
      {/* The flag and club crest in the top corner away from the figure, so they never cover the head. */}
      <div className="absolute z-[3]" style={{ top: b + px(u, 10), ...(you ? { right: b + px(u, 10) } : { left: b + px(u, 10) }) }}>
        <CornerMedallions s={s} size={px(u, 32)} end={you} delay={T.lower + 0.15} reduce={reduce} />
      </div>
    </motion.section>
  );
}

export function DesignA({ you, them, layout, gameMode, ranked, pingLabel, w, h, mobilePanel = 'strip', stakes }: DesignProps) {
  const u = useU();
  const reduce = !!useReducedMotion();
  const { kind } = useKind(ranked, gameMode);
  const vs = { initial: reduce ? { opacity: 0 } : { scale: 0.5, opacity: 0 }, animate: { scale: 1, opacity: 1 }, transition: { delay: T.vs, type: 'spring' as const, stiffness: 220, damping: 15 } };
  if (layout === 'vertical') {
    const strip = px(u, 54);
    const band = (h - strip) / 2;
    return (
      <div className="flex h-full w-full flex-col" data-design="a">
        <Band s={them} pingLabel={pingLabel} w={w} h={band} place={mobilePanel} />
        <motion.div {...vs} className="relative z-10 flex shrink-0 items-center justify-center gap-2.5 px-3" style={{ height: strip }} data-showdown-vs>
          {/* (A narrow phone gives the stakes the room: the tier pills name the game already.) */}
          {!(stakes && w < 380) && <span className="min-w-0 truncate text-right text-[12px] font-semibold uppercase leading-none text-white" data-showdown-mode>{gameMode}</span>}
          <VsDisc size={px(u, 42)} />
          {stakes ?? <span dir="auto" className="min-w-0 truncate text-left text-[11px] font-semibold uppercase leading-none tracking-[0.04em] text-white/60" data-showdown-kind>{kind}</span>}
        </motion.div>
        <Band s={you} pingLabel={pingLabel} w={w} h={band} place={mobilePanel} />
      </div>
    );
  }
  const b = px(u, 5);
  const sceneH = h - 2 * b - panelMetrics(u, 'lg', 'wide', [you, them], false).height - px(u, 22);
  return (
    <div className="relative flex h-full w-full" data-design="a">
      <WideHalf s={you} pair={them} pingLabel={pingLabel} w={w} h={h} />
      <WideHalf s={them} pair={you} pingLabel={pingLabel} w={w} h={h} />
      {/* The score bug over the seam, VS on the seam at the figures' chest height. */}
      <div className="absolute inset-x-0 z-10 flex justify-center" style={{ top: b + px(u, 18) }}>
        <motion.div initial={reduce ? { opacity: 0 } : { y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: T.vs - 0.2, duration: 0.35 }}
          className="flex items-stretch overflow-hidden rounded-[10px] bg-surface-page text-white" style={{ height: px(u, 40), boxShadow: '0 0 0 2px rgba(255,255,255,0.12)' }} data-showdown-bug>
          {gameMode && <span className="flex items-center whitespace-nowrap px-4 font-semibold uppercase leading-none" style={{ fontSize: px(u, 15) }} data-showdown-mode>{gameMode}</span>}
          <span className="flex items-center whitespace-nowrap bg-white/[0.08] px-4 font-semibold uppercase leading-none tracking-[0.12em] text-white/75" style={{ fontSize: px(u, 11.5) }} data-showdown-kind><span dir="auto" className="min-w-0 truncate">{kind}</span></span>
        </motion.div>
      </div>
      <div className="absolute inset-x-0 z-10 flex justify-center" style={{ top: b + sceneH * 0.5 - px(u, 52) }}>
        <motion.div {...vs} data-showdown-vs><VsDisc size={px(u, 104)} ring={0.07} /></motion.div>
      </div>
      {stakes && <div className="absolute inset-x-0 z-10 flex justify-center" style={{ top: b + sceneH * 0.5 + px(u, 66) }}>{stakes}</div>}
    </div>
  );
}

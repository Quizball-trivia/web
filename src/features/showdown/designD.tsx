'use client';

/**
 * Showdown design D, framed cards: each player is one framed card, the frame the border of their whole scene (home
 * stadium, figure, ball, held trophy inside its opening), tier and RP on its nameplate, the S3 medallion or the woven
 * tag. Their info in a matching frame panel under the card (wide) or beside it (phone); the flag and crest are the
 * panel's, so the card leaves them out.
 * Phones stack the halves (opponent on top), wide screens put the cards side by side with VS on the seam. Entrance:
 * the halves slide in, the cards flip in, VS, the rows tick in; reduced motion fades.
 */

import type { ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { useHideRank } from '@/contexts/HideRankContext';
import { useLocale } from '@/contexts/LocaleContext';
import { HonourCard } from '@/features/awards/card/HonourCard';
import { TIERS, type Tier } from '@/features/flair/catalog';
import { StadiumArt } from '@/features/stadiums/art/StadiumArt';
import type { MessageKey } from '@/lib/i18n/messages';
import { cn } from '@/lib/utils';
import type { AvatarCustomization } from '@/types/game';
import { type ShowdownLoadout } from './loadout';
import { FramePanel, panelMetrics } from './framePanel';
import { Fig, VsDisc, px, useKind, useU, type Layout, type PlayerInfo, type Side } from './parts';



/** Every size the template uses, per layout: the rows' heights are fixed, so both sides line up. */
const SIZE = {
  // Phone: one compact block of single-slot rows beside the card, centred on it.
  vertical: { rows: [28, 20, 20, 24, 26, 20, 22], gap: 10, name: 19, flag: 13, title: 11, woven: 'text-[10px]', club: 11.5, crest: 16, chip: 24, chipText: 10, medal: 25, pill: 21, pillText: 10.5, form: 19, formText: 10.5, vs: 46, vsText: 20 },
  // Wide: four rows of two slots under the card.
  horizontal: { rows: [36, 26, 30, 32], gap: 8, name: 28, flag: 22, title: 14, woven: 'text-[14px]', club: 14, crest: 22, chip: 30, chipText: 12, medal: 30, pill: 26, pillText: 12, form: 24, formText: 12, vs: 96, vsText: 42 },
} as const;

/** Entrance beats (seconds). */
const T = { side: 0.05, card: 0.4, vs: 0.75, rows: 0.95, step: 0.06 };

const isTier = (t: string | undefined): t is Tier => !!t && (TIERS as readonly string[]).includes(t);

/** Inside the card's opening: their ground and the mown pitch they stand on (the ball is the figure's). */
function CardScene({ stadium, night }: { stadium: NonNullable<ShowdownLoadout['stadium']>; night: boolean }) {
  const [a, b] = night ? ['#123B22', '#174829'] : ['#4E9A5A', '#58A664'];
  return (
    <div className="absolute inset-0 overflow-hidden" data-showdown-scene={stadium}>
      <div className="absolute inset-x-0 top-0 bottom-[11%]">
        <StadiumArt id={stadium} night={night} animate={false} align="xMidYMax" />
      </div>
      <div className="absolute inset-x-0 bottom-0 h-[13%]" style={{ background: `repeating-linear-gradient(90deg, ${a} 0 14%, ${b} 14% 28%)` }} aria-hidden>
        <div className="absolute inset-x-0 top-[10%] h-[3%] min-h-px bg-white/70" />
      </div>
    </div>
  );
}

const cardPct = (v: number, of: number) => `${((v / of) * 100).toFixed(3)}%`;

/** Something placed in a card-unit box (200 × 320) of the card. */
function inBox(win: NonNullable<ShowdownLoadout['sceneWindow']>, children: ReactNode) {
  return (
    <div className="absolute overflow-hidden" style={{ left: cardPct(win.x, 200), top: cardPct(win.y, 320), width: cardPct(win.w, 200), height: cardPct(win.h, 320) }}>
      {children}
    </div>
  );
}

interface SideProps {
  show: Side;
  info: PlayerInfo;
  loadout: ShowdownLoadout;
  side: 'you' | 'opponent';
  layout: Layout;
  showPing: boolean;
  pingLabel: string;
  /** The panel's width. */
  pw: number;
  /** The other side (wide: both panels the taller one's height). */
  pair: Side;
}

/** One player's half: their framed card (the whole scene inside), and their rows. */
function Half({ show, info, loadout, side, layout, pingLabel, pw, pair }: SideProps) {
  const { t } = useLocale();
  const hideRank = useHideRank();
  const reduce = !!useReducedMotion();
  const wide = layout === 'horizontal';
  const you = side === 'you';
  const look: AvatarCustomization = info.avatarCustomization ?? { base: info.avatar || 'avatar-1' };
  const tier: Tier = isTier(info.tier) ? info.tier : 'Academy';
  const tierKey = `tiers.${info.tier}` as MessageKey;
  const ranked = !!info.tier && !hideRank;
  const tierLabel = ranked ? (t(tierKey) === tierKey ? info.tier! : t(tierKey)) : '';
  const frame = loadout.frame ?? { kind: 'tier' as const, tier };
  const scene = <CardScene stadium={loadout.stadium ?? 'local'} night={loadout.night ?? true} />;
  // Cloth frames (drawn with their backdrop off): the scene sits in the frame's art box, behind the frame.
  const cloth = loadout.frameOverride && loadout.sceneWindow ? loadout.sceneWindow : null;
  const gear = { boots: loadout.boots, gloves: loadout.gloves, armband: loadout.armband, kit: loadout.kit };

  const enter = reduce ? { opacity: 0 } : wide ? { x: you ? '-100%' : '100%', y: 0 } : { x: 0, y: you ? '100%' : '-100%' };

  const card = (
    <motion.div
      initial={reduce ? { opacity: 0 } : { rotateY: 90, opacity: 0 }}
      animate={{ rotateY: 0, opacity: 1 }}
      transition={{ delay: T.card, duration: 0.45, ease: [0.2, 0.8, 0.2, 1] }}
      className={cn('relative shrink-0', !wide && 'h-[64%] self-center')}
      // Wide: as tall as the room allows, keeping 85 px clear on each side of its half (the VS column on the seam).
      style={{ aspectRatio: '200 / 320', transformPerspective: 900, height: wide ? 'min(100cqh, calc((100cqw - 170px) * 1.6))' : undefined }} data-showdown-card>
      <HonourCard frame={frame} frameOverride={cloth ? <>{inBox(cloth, scene)}{loadout.frameOverride}</> : loadout.frameOverride} scene={cloth ? undefined : scene}
        look={look} tierLabel={tierLabel} rpLabel={ranked && info.rankPoints !== undefined ? `${info.rankPoints}RP` : undefined}
        country={null} club={null} hold={loadout.hold} {...gear}
        // The card's own figure stays for its box; the moving one (with the ball) is drawn over it.
        sleeve={<Fig s={{ side, look, loadout }} mirror={!you} className="absolute inset-0" />} className="h-full w-auto [&_[data-card-figure]>:first-child]:invisible" />
    </motion.div>
  );
  const rows = <FramePanel s={show} pair={wide ? pair : undefined} w={pw} size={wide ? 'lg' : 'sm'} orient={wide ? 'wide' : 'tall'} pingLabel={pingLabel} end={!wide && !you} delay={T.rows} reduce={reduce} />;

  return (
    <motion.section initial={enter} animate={{ x: 0, y: 0, opacity: 1 }} transition={{ delay: T.side, duration: 0.45, ease: [0.2, 0.8, 0.2, 1] }}
      className={cn('relative flex min-h-0 min-w-0 flex-1 overflow-hidden',
        wide ? 'flex-col items-center gap-4 px-8 pb-5 pt-8' : cn('gap-2.5 px-2.5 py-1.5', you ? 'flex-row' : 'flex-row-reverse'))}
      data-showdown-side={side}>
      {wide ? (
        <>
          <div className="flex min-h-0 w-full flex-1 items-end justify-center" style={{ containerType: 'size' }}>{card}</div>
          <div className="shrink-0">{rows}</div>
        </>
      ) : <>{card}<div className="flex min-w-0 flex-1 items-center">{rows}</div></>}
    </motion.section>
  );
}

function Vs({ gameMode, ranked, layout }: { gameMode?: string; ranked: boolean; layout: Layout }) {
  const reduce = useReducedMotion();
  const wide = layout === 'horizontal';
  const z = SIZE[layout];
  const { kind, kickoff } = useKind(ranked, gameMode);
  const disc = <VsDisc size={z.vs} ring={wide ? 0.0625 : 0.087} />;
  return (
    <motion.div initial={reduce ? { opacity: 0 } : { scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: T.vs, type: 'spring', stiffness: 220, damping: 16 }}
      className={cn('min-w-0 items-center', wide ? 'flex w-[200px] flex-col gap-3' : 'grid w-full grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] gap-2.5 px-3')} data-showdown-vs>
      {wide ? (
        <>
          {gameMode && <span className="max-w-full truncate rounded-full bg-white/[0.07] px-4 py-2 font-poppins text-[14px] font-semibold uppercase leading-none text-white" data-showdown-mode>{gameMode}</span>}
          {disc}
          {/* Two short lines, so it never reaches the cards at the seam. */}
          <span className="flex max-w-full flex-col items-center gap-1 rounded-[12px] bg-white/[0.07] px-3 py-1.5 text-center font-poppins text-[11px] font-semibold uppercase leading-none tracking-[0.12em] text-white/70" data-showdown-kind>
            <span className="max-w-full truncate">{kind}</span>
            <span className="max-w-full truncate text-white/50">{kickoff}</span>
          </span>
        </>
      ) : (
        <>
          <span className="min-w-0 truncate text-right font-poppins text-[12px] font-semibold uppercase leading-none text-white" data-showdown-mode>{gameMode}</span>
          {disc}
          <span className="min-w-0 truncate text-left font-poppins text-[11px] font-semibold uppercase leading-none tracking-[0.04em] text-white/60" data-showdown-kind>{kind} · {kickoff}</span>
        </>
      )}
    </motion.div>
  );
}


export interface DesignDProps {
  youSide: Side;
  themSide: Side;
  you: PlayerInfo;
  them: PlayerInfo;
  playerLoadout: ShowdownLoadout;
  opponentLoadout: ShowdownLoadout;
  layout: Layout;
  gameMode?: string;
  ranked: boolean;
  showPing: boolean;
  pingLabel: string;
  w: number;
  h: number;
}

export function DesignD({ youSide, themSide, you, them, playerLoadout, opponentLoadout, layout, gameMode, ranked, showPing, pingLabel, w, h }: DesignDProps) {
  const u = useU();
  const wide = layout === 'horizontal';
  // Wide: under the card, as wide as its half allows (two columns). Phone: beside the card (64% of the half, 200:320).
  const vw = Math.min(w, 520);
  const pw = wide ? Math.min((w - 6) / 2 - 64, px(u, 620)) : vw - ((h - 52) / 2) * 0.64 * (200 / 320) - 30;
  const common = { layout, showPing, pingLabel, pw };
  if (layout === 'vertical') {
    return (
      <div className="mx-auto flex h-full w-full max-w-[520px] flex-col" data-design="d">
        <Half key="o-v" pair={youSide} show={themSide} info={them} loadout={opponentLoadout} side="opponent" {...common} />
        <div className="relative z-10 flex h-[52px] shrink-0 items-center border-y border-white/[0.08] bg-surface-page/80">
          <Vs gameMode={gameMode} ranked={ranked} layout={layout} />
        </div>
        <Half key="y-v" pair={themSide} show={youSide} info={you} loadout={playerLoadout} side="you" {...common} />
      </div>
    );
  }
  return (
    <div className="relative flex h-full w-full gap-[6px]" data-design="d">
      <Half key="y-h" pair={themSide} show={youSide} info={you} loadout={playerLoadout} side="you" {...common} />
      <Half key="o-h" pair={youSide} show={themSide} info={them} loadout={opponentLoadout} side="opponent" {...common} />
      <div className="pointer-events-none absolute inset-x-0 top-8 z-10 flex items-center justify-center" style={{ bottom: wide ? panelMetrics(u, 'lg', 'wide', [youSide, themSide]).height + 36 : 0 }}>
        <Vs gameMode={gameMode} ranked={ranked} layout={layout} />
      </div>
    </div>
  );
}

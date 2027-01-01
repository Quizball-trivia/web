'use client';

/**
 * The zone match's categories: both sides' five random categories revealed like a pack opening (cards flip one by one,
 * you on one side, them on the other, the same size), the kick-off board after it, and the category tile the attacker
 * picks from at the start of each round (ZoneMatchStage).
 */

/* eslint-disable @next/next/no-img-element -- Category art is a remote image of unknown size. */

import { motion } from 'motion/react';
import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import { TierFrameAvatar } from '@/components/TierFrameAvatar';
import { SEASON_3_ENABLED } from '@/lib/config';
import { tierFromRp } from '@/utils/rankedTier';
import type { DuelSide } from '@/features/numeric-question/numericDuel';
import type { Category } from './zoneMatch.machine';
import { MATCH_ROUNDS } from './zoneMatch.rules';
import type { RevealSeat } from './ZoneMatchCards';
import { FormPills, type FormResult } from './ZoneMatchFutCard';
import { FutMini } from './ZoneMatchSeatBadge';
import { fill } from './zoneMatch.copy';
import { useZoneCopy } from './useZoneCopy';
import { withBreaks } from './zoneMatch.words';

const poppins = { fontFamily: "'Poppins', sans-serif", } as const;
// Raw colours live in style objects (the brand-colour audit forbids hex Tailwind classes).
const SIDE_GRADIENT: Record<DuelSide, string> = {
  player: 'var(--color-friends)',
  opponent: 'var(--color-tictactoe)',
};
const CARD_BACK = 'repeating-linear-gradient(45deg, rgba(255,255,255,0.08) 0 6px, transparent 6px 12px)';

/** A category as a playing-card tile: art (or icon) and name; `used` stamps it, `muted` greys it. */
export function CategoryTile({
  category,
  side,
  used = false,
  muted = false,
  selected = false,
  layoutId,
  className,
}: {
  category: Category;
  side: DuelSide;
  used?: boolean;
  muted?: boolean;
  selected?: boolean;
  /** Shared-element id: the tile flies into the duel banner when picked. */
  layoutId?: string;
  className?: string;
}) {
  const { c } = useZoneCopy();
  const shortUsed = c.common.used.length <= 6;
  return (
    <motion.div
      layoutId={layoutId}
      className={cn(
        'relative flex aspect-[3/4] flex-col items-center justify-between overflow-hidden rounded-2xl p-1 text-white sm:p-1.5 ring-2',
        selected ? 'ring-brand-yellow' : 'ring-line',
        (used || muted) && 'opacity-45 grayscale',
        className,
      )}
      style={{ background: SIDE_GRADIENT[side] }}
    >
      <div className="grid w-full flex-1 place-items-center overflow-hidden rounded-xl bg-black/15">
        {category.imageUrl ? (
          <img src={category.imageUrl} alt="" className="size-full object-cover" draggable={false} />
        ) : (
          <span className="text-[min(9vw,40px)] leading-none">{category.icon ?? '❓'}</span>
        )}
      </div>
      <div className="-mx-1 mt-1 line-clamp-2 min-h-[2.2em] w-[calc(100%+8px)] text-center text-xs leading-tight [overflow-wrap:anywhere]" style={poppins}>
        {withBreaks(category.name)}
      </div>
      {used && (
        <span className="absolute inset-x-0 top-[38%] flex justify-center">
          <span className="-rotate-12 rounded-md bg-surface-page/90 px-2 py-0.5 text-xs font-black text-white ring-1 ring-line">
            <Check className={cn('inline size-3', shortUsed && 'mr-0.5')} strokeWidth={4} />
            {/* (A long word was cut off by the tile: the tick says it.) */}
            <span className={cn(!shortUsed && 'sr-only')}>{c.common.used}</span>
          </span>
        </span>
      )}
    </motion.div>
  );
}

/** A category's art or icon at a small fixed size, for the banner above each question and card step. */
export function CategoryMark({ category, size }: { category: Category | null; size: number }) {
  return (
    <span className={cn('grid shrink-0 place-items-center leading-none', !category?.imageUrl && 'overflow-hidden rounded-lg bg-black/25')} style={{ width: size, height: size, fontSize: size * 0.62 }}>
      {/* The whole logo, as big as the box (owner 2026-12-21: it read too small, cropped). */}
      {category?.imageUrl ? <img src={category.imageUrl} alt="" className="size-full object-contain drop-shadow-[0_1px_2px_rgba(0,0,0,0.35)]" draggable={false} /> : category?.icon ?? '⚽'}
    </span>
  );
}

/** "CATEGORY · World Cup", as the question's header (the pill) and over the card step: testers could not find it. */
export function CategoryBanner({ category, name, label, compact = false, wrap = false }: {
  category: Category | null;
  name: string;
  label?: string;
  compact?: boolean;
  /** Little width (the question's clock stands beside it): a long name takes two lines, and the narrowest phones drop the mark. */
  wrap?: boolean;
}) {
  const { c } = useZoneCopy();
  return (
    <span className="flex min-w-0 items-center justify-center gap-2.5" data-zm-category-banner>
      <span className={cn('shrink-0', wrap && 'max-[359px]:hidden')}><CategoryMark category={category} size={compact ? 34 : 44} /></span>
      <span className="min-w-0 text-left leading-none">
        <span className="block truncate text-xs text-white/70" style={poppins}>{label ?? c.banner.category}</span>
        <span className={cn('mt-0.5 text-base text-white sm:text-lg', wrap ? 'line-clamp-2 leading-tight' : 'block truncate')} style={poppins}>{name}</span>
      </span>
    </span>
  );
}

/** One card of the pack: its back first, then it flips over to the category. */
function FlipCard({ category, side, delay }: { category: Category; side: DuelSide; delay: number }) {
  return (
    <div className="relative" style={{ perspective: 700 }}>
      <motion.div
        className="relative"
        style={{ transformStyle: 'preserve-3d' }}
        initial={{ rotateY: 180, y: 40, opacity: 0, scale: 0.8 }}
        animate={{ rotateY: 0, y: 0, opacity: 1, scale: [0.8, 1.08, 1] }}
        transition={{ delay, duration: 0.7, ease: 'easeOut' }}
      >
        <div style={{ backfaceVisibility: 'hidden' }}>
          <CategoryTile category={category} side={side} />
        </div>
        {/* The back, seen until the flip passes 90°. */}
        <div
          className="absolute inset-0 grid place-items-center rounded-2xl ring-2 ring-line"
          style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)', background: `${CARD_BACK}, ${SIDE_GRADIENT[side]}` }}
        >
          <img src="/assets/brand/ball.webp" alt="" className="size-8 opacity-80" draggable={false} />
        </div>
      </motion.div>
      {/* A flash as the card lands face up. */}
      <motion.div
        className="pointer-events-none absolute inset-0 rounded-2xl"
        style={{ background: 'radial-gradient(circle, rgba(255,255,255,0.85), transparent 65%)' }}
        initial={{ opacity: 0, scale: 0.6 }}
        animate={{ opacity: [0, 0.9, 0], scale: [0.6, 1.25, 1.4] }}
        transition={{ delay: delay + 0.45, duration: 0.55 }}
      />
    </div>
  );
}

/** A seat as the match shows it; Season 3 adds their form (the FutCard's, oldest first). */
type HeadSeat = RevealSeat & { form?: FormResult[] };

function SeatHead({ seat, side }: { seat: HeadSeat; side: DuelSide }) {
  const { c } = useZoneCopy();
  const name = (
    <span className={cn('truncate text-lg ', side === 'player' ? 'text-info' : 'text-brand-red-soft')} style={poppins}>
      {side === 'player' ? c.common.you : seat.name}
    </span>
  );
  if (SEASON_3_ENABLED) {
    // The seat's FutCard in small: the same tier card and full-body figure as on the search, VS and ready gate.
    return (
      <div className="flex min-w-0 items-center gap-3">
        <FutMini seat={seat} width={44} mirror={side === 'opponent'} className="-my-1 drop-shadow-[0_6px_12px_rgba(0,0,0,0.35)]" />
        <div className="flex min-w-0 flex-col items-start">
          {name}
          {seat.form?.length ? <FormPills form={seat.form} size={16} /> : null}
        </div>
      </div>
    );
  }
  return (
    <div className="flex min-w-0 items-center gap-2">
      <TierFrameAvatar tier={tierFromRp(seat.rankPoints ?? 0)} avatarCustomization={seat.avatarCustomization ?? undefined} size="sm" mirrorAvatar={side === 'opponent'} />
      {name}
    </div>
  );
}

/** Both sides' five categories, dealt together; then a short countdown to the coin toss. */
export function CategoriesReveal({
  categories,
  seats,
  timeLeft,
  chosen = false,
}: {
  categories: Record<DuelSide, Category[]>;
  seats: Record<DuelSide, HeadSeat>;
  timeLeft: number | null;
  /** Each player drafted their own five (engine v4) rather than being dealt them. */
  chosen?: boolean;
}) {
  const { c } = useZoneCopy();
  const start = 0.2;
  return (
    <div className="flex flex-col gap-4 pb-6" data-zm-categories>
      <div className="text-center">
        <div className="text-xs font-black text-brand-yellow">{c.common.yourCategories}</div>
        <div className="text-3xl text-white" style={poppins}>{chosen ? c.categories.chosenTitle : c.categories.fiveEach}</div>
        <div className="mt-1 text-xs font-black text-white/70">
          {fill(c.categories.hint, { rounds: MATCH_ROUNDS, attacks: MATCH_ROUNDS / 2 })}
        </div>
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-[1fr_auto_1fr] md:items-start">
        {(['player', 'opponent'] as const).map((side) => (
          <section key={side} className={cn('rounded-xl bg-surface-page/90 p-3 ring-1 sm:p-4', side === 'player' ? 'ring-brand-blue/40 md:order-1' : 'ring-brand-red-soft/40 md:order-3')}>
            <div className="mb-3">
              <SeatHead seat={seats[side]} side={side} />
            </div>
            <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
              {categories[side].map((category, i) => (
                <FlipCard key={category.id} category={category} side={side} delay={start + i * 0.16} />
              ))}
            </div>
          </section>
        ))}
        <div className="hidden self-center text-3xl font-black italic text-white/50 md:order-2 md:block" style={poppins}>VS</div>
      </div>
      <div className="flex justify-center">
        <div className="rounded-full bg-line/30 px-4 py-2 text-xs font-black text-white/70" style={poppins}>
          {timeLeft !== null && timeLeft <= 3 ? fill(c.categories.coinTossIn, { s: timeLeft }) : chosen ? c.categories.drafted : c.categories.dealing}
        </div>
      </div>
    </div>
  );
}

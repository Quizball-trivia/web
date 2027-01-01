'use client';

import { useState } from 'react';
import { ArrowLeftRight, ArrowUpToLine, BrickWall, Compass, Crosshair, Flame, Footprints, Hand, HeartPulse, Rocket, Shield, Sparkles, Star, Swords, Target, Wand2, Zap, type LucideIcon } from 'lucide-react';
import { useLocale } from '@/contexts/LocaleContext';
import { AvatarPreview } from '@/components/AvatarPreview';
import { TierFrameAvatar } from '@/components/TierFrameAvatar';
import type { MessageKey } from '@/lib/i18n/messages';
import type { AvatarCustomization } from '@/types/game';
import { randomBotAvatar } from '@/features/auction/data/botAvatars';
import { POS_COLORS, poppins } from '@/features/auction/constants/auction.constants';
import type { Auction2Footballer, Auction2Seat, PositionGroup } from '../types';

/** Small shared pieces of the Auction 2.0 screens. */

export function SeatAvatar({
  seat,
  size = 40,
  selfCustomization,
}: {
  seat: Auction2Seat;
  size?: number;
  /** The viewer's own avatar, used for his seat when the server sent none. */
  selfCustomization?: AvatarCustomization | null;
}) {
  // Every seat without a stored avatar gets a generated one, the same way for
  // everyone, so an avatar never gives away who is a real player.
  const customization = (seat.avatarCustomization as AvatarCustomization | null)
    ?? selfCustomization
    ?? randomBotAvatar(seat.seatId);
  return (
    <div
      className="shrink-0 overflow-hidden rounded-full bg-line/50"
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <AvatarPreview customization={customization} width={size} />
    </div>
  );
}

/** A manager's full-body figure in his rank card, as on the leaderboard. */
export function SeatFigure({ seat, selfCustomization = null, small = false, className = '' }: { seat: Auction2Seat; selfCustomization?: AvatarCustomization | null; small?: boolean; className?: string }) {
  const customization = (seat.avatarCustomization as AvatarCustomization | null)
    ?? selfCustomization
    ?? randomBotAvatar(seat.seatId);
  return (
    <div className={`h-[62px] w-[44px] shrink-0 ${small ? '' : 'sm:h-[81px] sm:w-[58px]'} ${className}`} aria-hidden="true">
      <TierFrameAvatar
        fullBody
        tier={seat.tier ?? ''}
        ballId={seat.ballId}
        avatarCustomization={customization}
        size="md"
        className={`origin-top-left scale-[0.76] ${small ? '' : 'sm:scale-100'}`}
      />
    </div>
  );
}

export function FootballerPhoto({
  footballer,
  size,
  className = '',
}: {
  footballer: Auction2Footballer;
  size: number;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  if (!footballer.imageUrl || failed) {
    const initials = footballer.name.split(' ').map((word) => word[0]).join('').slice(0, 2).toUpperCase();
    return (
      <div
        className={`flex shrink-0 items-center justify-center rounded-full bg-line/50 font-bold text-white/70 ${className}`}
        style={{ width: size, height: size, fontSize: size * 0.34 }}
        aria-hidden="true"
      >
        {initials}
      </div>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element -- remote player photos of unknown size
    <img
      src={footballer.imageUrl}
      alt=""
      width={size}
      height={size}
      onError={() => setFailed(true)}
      className={`shrink-0 rounded-full bg-line/50 object-cover object-top ${className}`}
      style={{ width: size, height: size }}
    />
  );
}

export function PositionBadge({ position, small = false }: { position: PositionGroup; small?: boolean }) {
  return (
    <span
      className={`inline-flex items-center justify-center rounded-md font-bold text-black ${small ? 'h-4 min-w-7 px-1 text-xs' : 'h-6 min-w-10 px-2 text-xs'}`}
      style={{ ...poppins, backgroundColor: POS_COLORS[position] }}
    >
      {position}
    </span>
  );
}

/** The position on a card: the one he is known for, then the others he also plays. Falls back to his line when none is on file. */
export function CardPositions({ footballer, small = false }: { footballer: Pick<Auction2Footballer, 'position' | 'altPositions' | 'positionGroup'>; small?: boolean }) {
  if (!footballer.position) return <PositionBadge position={footballer.positionGroup} small={small} />;
  const others = (footballer.altPositions ?? []).filter((position) => position !== footballer.position);
  return (
    <span className="inline-flex shrink-0 items-center gap-1">
      <span
        className={`inline-flex items-center justify-center rounded-md font-bold text-black ${small ? 'h-4 min-w-7 px-1 text-xs' : 'h-6 min-w-10 px-2 text-xs'}`}
        style={{ ...poppins, backgroundColor: POS_COLORS[footballer.positionGroup] }}
      >
        {footballer.position}
      </span>
      {others.map((position) => (
        <span
          key={position}
          className={`inline-flex items-center justify-center rounded-md border font-bold ${small ? 'h-4 min-w-6 px-1 text-xs' : 'h-6 min-w-9 px-1.5 text-xs'}`}
          style={{ ...poppins, borderColor: POS_COLORS[footballer.positionGroup], color: POS_COLORS[footballer.positionGroup] }}
        >
          {position}
        </span>
      ))}
    </span>
  );
}

const VERSION_LOOK = {
  prime: { key: 'auction2.versionPrime', icon: Star, pill: 'bg-gradient-to-r from-[#f6d24a] to-[#c9931a] text-[#3a2800]', mark: 'bg-[#f6d24a] text-[#3a2800]' },
  today: { key: 'auction2.versionToday', icon: Zap, pill: 'bg-gradient-to-r from-[#7be04a] to-[#2f9e1b] text-[#0d2b06]', mark: 'bg-[#4BC81E] text-[#0d2b06]' },
} as const;

/** Which player this card is: the retired legend at his peak, or the active player as he is today. */
export function VersionTag({ version, size = 'md' }: { version: Auction2Footballer['version']; size?: 'sm' | 'md' | 'lg' }) {
  const { t } = useLocale();
  if (!version) return null;
  const look = VERSION_LOOK[version];
  const Icon = look.icon;
  const box = size === 'lg' ? 'gap-1.5 px-3 py-1 text-base' : size === 'sm' ? 'gap-0.5 px-1.5 py-0.5 text-xs' : 'gap-1 px-2 py-0.5 text-xs';
  return (
    <span className={`inline-flex shrink-0 items-center rounded-full font-bold ${box} ${look.pill}`} style={poppins}>
      <Icon className={size === 'lg' ? 'size-4' : size === 'sm' ? 'size-2.5' : 'size-3'} fill="currentColor" aria-hidden="true" />
      {t(look.key)}
    </span>
  );
}

/** The same, as a corner mark for a card too small for words. */
export function VersionMark({ version }: { version: Auction2Footballer['version'] }) {
  const { t } = useLocale();
  if (!version) return null;
  const look = VERSION_LOOK[version];
  const Icon = look.icon;
  return (
    <span className={`inline-flex size-4 items-center justify-center rounded-full ring-1 ring-black/40 ${look.mark}`} title={t(look.key)} aria-label={t(look.key)} role="img">
      <Icon className="size-2.5" fill="currentColor" aria-hidden="true" />
    </span>
  );
}

/** What kind of player he is, by the name the server gives it. One this page has never heard of is not shown. */
const PLAYER_TYPES: Record<string, { key: MessageKey; icon: LucideIcon }> = {
  shot_stopper: { key: 'auction2.typeShotStopper', icon: Hand },
  sweeper_keeper: { key: 'auction2.typeSweeperKeeper', icon: Footprints },
  stopper: { key: 'auction2.typeStopper', icon: BrickWall },
  cover: { key: 'auction2.typeCover', icon: Shield },
  ball_player: { key: 'auction2.typeBallPlayer', icon: Compass },
  wing_back: { key: 'auction2.typeWingBack', icon: ArrowUpToLine },
  destroyer: { key: 'auction2.typeDestroyer', icon: Swords },
  playmaker: { key: 'auction2.typePlaymaker', icon: Wand2 },
  engine: { key: 'auction2.typeEngine', icon: HeartPulse },
  goal_midfielder: { key: 'auction2.typeGoalMidfielder', icon: Flame },
  long_range: { key: 'auction2.typeLongRange', icon: Rocket },
  speedster: { key: 'auction2.typeSpeedster', icon: Zap },
  creator: { key: 'auction2.typeCreator', icon: Sparkles },
  inside_forward: { key: 'auction2.typeInsideForward', icon: ArrowLeftRight },
  poacher: { key: 'auction2.typePoacher', icon: Target },
  target_man: { key: 'auction2.typeTargetMan', icon: Crosshair },
};

export function PlayerTypeTag({ type, size = 'sm' }: { type?: string; size?: 'sm' | 'md' }) {
  const { t } = useLocale();
  const known = type && Object.prototype.hasOwnProperty.call(PLAYER_TYPES, type) ? PLAYER_TYPES[type] : null;
  if (!known) return null;
  const Icon = known.icon;
  return (
    <span className={`inline-flex shrink-0 items-center rounded-full bg-white font-bold text-black ${size === 'md' ? 'gap-1.5 px-3 py-1 text-sm' : 'gap-1 px-2 py-0.5 text-xs'}`} style={poppins} data-player-type={type}>
      <Icon className={size === 'md' ? 'size-4' : 'size-3'} aria-hidden="true" />
      {t(known.key)}
    </span>
  );
}

/** Rating chip: gold for the best, green for good, grey for the rest. */
export function RatingChip({ rating, size = 'md' }: { rating: number; size?: 'sm' | 'md' | 'xl' }) {
  const tone = rating >= 88 ? '#FDB301' : rating >= 82 ? '#4BC81E' : rating >= 75 ? '#7FA4FF' : '#8A98A5';
  const box = size === 'xl' ? 'h-20 w-20 text-4xl rounded-2xl' : size === 'sm' ? 'h-5 w-7 text-xs rounded' : 'h-7 w-9 text-sm rounded-md';
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center font-bold tabular-nums text-black ${box}`}
      style={{ ...poppins, backgroundColor: tone }}
    >
      {rating}
    </span>
  );
}

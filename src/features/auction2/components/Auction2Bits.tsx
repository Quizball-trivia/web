'use client';

import { useState } from 'react';
import { Star, Zap } from 'lucide-react';
import { useLocale } from '@/contexts/LocaleContext';
import { AvatarPreview } from '@/components/AvatarPreview';
import { TierFrameAvatar } from '@/components/TierFrameAvatar';
import type { AvatarCustomization } from '@/types/game';
import { randomBotAvatar } from '@/features/auction/data/botAvatars';
import { POS_COLORS, poppins } from '@/features/auction/constants/auction.constants';
import type { Auction2Footballer, Auction2Seat, PositionGroup } from '../types';

/**
 * How a manager looks. Every seat without a stored avatar gets a generated one, the same way for everyone, so an avatar
 * never gives away who is a real player.
 */
export const seatLook = (seat: Auction2Seat, selfCustomization?: AvatarCustomization | null): AvatarCustomization => (
  (seat.avatarCustomization as AvatarCustomization | null) ?? selfCustomization ?? randomBotAvatar(seat.seatId));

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
  const customization = seatLook(seat, selfCustomization);
  return (
    <div
      className="shrink-0 overflow-hidden rounded-full bg-white/10"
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
        className={`flex shrink-0 items-center justify-center rounded-full bg-white/10 font-bold text-white/60 ${className}`}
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
      className={`shrink-0 rounded-full bg-white/10 object-cover object-top ${className}`}
      style={{ width: size, height: size }}
    />
  );
}

export function PositionBadge({ position, small = false }: { position: PositionGroup; small?: boolean }) {
  return (
    <span
      className={`inline-flex items-center justify-center rounded-md font-bold text-black ${small ? 'h-4 min-w-7 px-1 text-[9px]' : 'h-6 min-w-10 px-2 text-xs'}`}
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
        className={`inline-flex items-center justify-center rounded-md font-bold text-black ${small ? 'h-4 min-w-7 px-1 text-[9px]' : 'h-6 min-w-10 px-2 text-xs'}`}
        style={{ ...poppins, backgroundColor: POS_COLORS[footballer.positionGroup] }}
      >
        {footballer.position}
      </span>
      {others.map((position) => (
        <span
          key={position}
          className={`inline-flex items-center justify-center rounded-md border font-bold ${small ? 'h-4 min-w-6 px-1 text-[8px]' : 'h-6 min-w-9 px-1.5 text-[11px]'}`}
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
  today: { key: 'auction2.versionToday', icon: Zap, pill: 'bg-gradient-to-r from-[#7be04a] to-[#2f9e1b] text-[#0d2b06]', mark: 'bg-[#58CC02] text-[#0d2b06]' },
} as const;

/** Which player this card is: the retired legend at his peak, or the active player as he is today. */
export function VersionTag({ version, size = 'md' }: { version: Auction2Footballer['version']; size?: 'sm' | 'md' | 'lg' }) {
  const { t } = useLocale();
  if (!version) return null;
  const look = VERSION_LOOK[version];
  const Icon = look.icon;
  const box = size === 'lg' ? 'gap-1.5 px-3 py-1 text-[15px]' : size === 'sm' ? 'gap-0.5 px-1.5 py-0.5 text-[9px]' : 'gap-1 px-2 py-0.5 text-[11px]';
  return (
    <span className={`inline-flex shrink-0 items-center rounded-full font-bold uppercase tracking-wide shadow-[inset_0_1px_0_rgba(255,255,255,0.45)] ${box} ${look.pill}`} style={poppins}>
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

/** Rating chip: gold for the best, green for good, grey for the rest. */
export function RatingChip({ rating, size = 'md' }: { rating: number; size?: 'sm' | 'md' | 'xl' }) {
  const tone = rating >= 88 ? '#FFD700' : rating >= 82 ? '#58CC02' : rating >= 75 ? '#1CB0F6' : '#8A98A5';
  const box = size === 'xl' ? 'h-20 w-20 text-4xl rounded-2xl' : size === 'sm' ? 'h-5 w-7 text-[11px] rounded' : 'h-7 w-9 text-sm rounded-md';
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center font-bold tabular-nums text-black ${box}`}
      style={{ ...poppins, backgroundColor: tone }}
    >
      {rating}
    </span>
  );
}

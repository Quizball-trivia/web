import Image from 'next/image';
import { CARD_ASPECT } from '@/features/flair/cardShape';
import { FlairFrame, type FrameRef } from '@/features/flair/FlairFrame';
import { FrameWindowFigure } from '@/features/flair/FrameWindowFigure';
import { CardRig } from '@/features/card-animations/CardFigure';
import { POSTER, PORTRAIT_POSE } from '@/features/card-animations/moves';
import { normalizeCountryCode } from '@/lib/geo/countryCode';
import { AvatarDisplay, AvatarFlag } from '@/components/AvatarDisplay';
import { SEASON_3_ENABLED } from '@/lib/config';
import type { AvatarCustomization } from '@/types/game';

const TIER_FRAME_SLUGS: Record<string, string> = {
  'Academy': 'academy',
  'Youth Prospect': 'youth_prospect',
  'Reserve': 'reserve',
  'Bench': 'bench',
  'Rotation': 'rotation',
  'Starting11': 'starting11',
  'Key Player': 'key_player',
  'Captain': 'captain',
  'World-Class': 'world_class',
  'Legend': 'legend',
  'GOAT': 'goat',
};

interface TierFrameAvatarProps {
  leaderboard?: boolean;
  tier: string;
  /** Localized accessible label for the tier artwork. */
  frameAlt?: string;
  avatarCustomization?: AvatarCustomization | null;
  avatarFallback?: string;
  countryCode?: string | null;
  size?: 'sm' | 'md' | 'lg';
  /** Horizontally mirror only the avatar character (not the frame). */
  mirrorAvatar?: boolean;
  ballId?: string | null;
  featured?: boolean;
  /** Season 3: a store, Weekend League or season frame (features/flair) drawn instead of the tier card. */
  flairFrame?: FrameRef | null;
  /** The full-body figure in its card even before Season 3 is switched on (games that already show bodies). */
  fullBody?: boolean;
  className?: string;
}

const SIZES = {
  sm: { frame: 44, avatarSize: 'xs' as const },
  md: { frame: 58, avatarSize: 'sm' as const },
  lg: { frame: 74, avatarSize: 'md' as const },
};

export function TierFrameAvatar({
  leaderboard = false,
  tier,
  frameAlt,
  avatarCustomization,
  avatarFallback = 'avatar-1',
  countryCode,
  size = 'md',
  mirrorAvatar = false,
  ballId,
  featured = false,
  flairFrame = null,
  fullBody = false,
  className,
}: TierFrameAvatarProps) {
  const slug = TIER_FRAME_SLUGS[tier] ?? 'academy';
  const { frame, avatarSize } = SIZES[size];
  const frameHeight = Math.round(frame * 1.4);
  const flair = flairFrame && flairFrame.kind !== 'tier' ? flairFrame : null;

  // Season 3 ranks have their own emblems (RankEmblem), so a board row draws a frame only where the player wears one.
  if (!leaderboard || (SEASON_3_ENABLED && !flair)) {
    const flag = normalizeCountryCode(countryCode);
    const flagSize = Math.round(frame * 0.24);
    return (
      <div className={`relative flex shrink-0 justify-center ${className ?? ''}`} style={{ width: frame, height: frameHeight }}>
        <CardRig
          customization={avatarCustomization ?? { base: avatarFallback }}
          ballId={ballId ?? null}
          frame={featured ? PORTRAIT_POSE : POSTER}
          style={{ height: '100%' }}
          className={mirrorAvatar ? '-scale-x-100' : undefined}
        />
        {flag && <AvatarFlag countryCode={flag} style={{ width: flagSize, height: flagSize, right: 0, top: '8%' }} />}
      </div>
    );
  }

  if (SEASON_3_ENABLED || fullBody) {
    // The card at its own shape (200:320), centred in the box.
    const cardW = frameHeight / CARD_ASPECT;
    return (
      <div className={`relative shrink-0 ${className ?? ''}`} style={{ width: frame, height: frameHeight }}>
        <div className="absolute top-0 h-full" style={{ left: (frame - cardW) / 2, width: cardW }}>
          {flair ? (
            <div className="pointer-events-none absolute inset-0"><FlairFrame frame={flair} size="row" /></div>
          ) : (
            <Image
              src={`/assets/ranks/${slug}_frame.png`}
              alt={frameAlt ?? tier}
              width={Math.round(cardW)}
              height={frameHeight}
              className="pointer-events-none absolute inset-0 size-full object-fill"
            />
          )}
          <FrameWindowFigure
            ballId={ballId}
            featured={featured}
            frame={flair}
            customization={avatarCustomization ?? { base: avatarFallback }}
            cardWidth={cardW}
            mirror={mirrorAvatar}
            countryCode={countryCode}
            flagSize={Math.round(frame * 0.24)}
          />
        </div>
      </div>
    );
  }

  return (
    <div className={`relative shrink-0 ${className ?? ''}`} style={{ width: frame, height: frameHeight }}>
      {/* Card frame — background */}
      <Image
        src={`/assets/ranks/${slug}_frame.png`}
        alt={frameAlt ?? tier}
        width={frame}
        height={frameHeight}
        className="absolute inset-0 w-full h-full object-contain pointer-events-none"
      />
      <div className={`absolute left-1/2 -translate-x-1/2 top-[12%] z-10 ${mirrorAvatar ? '-scale-x-100' : ''}`}>
        <AvatarDisplay
          customization={avatarCustomization ?? { base: avatarFallback }}
          size={avatarSize}
          countryCode={countryCode}
        />
      </div>
    </div>
  );
}

import Image from 'next/image';
import { FlairFrame, type FrameRef } from '@/features/flair/FlairFrame';
import { AvatarDisplay, AvatarFlag } from '@/components/AvatarDisplay';
import { AvatarPreview } from '@/components/AvatarPreview';
import { FIGURE_RATIO } from '@/components/AvatarFigure';
import { SEASON_3_ENABLED } from '@/lib/config';
import { normalizeCountryCode } from '@/lib/geo/countryCode';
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
  tier: string;
  /** Localized accessible label for the tier artwork. */
  frameAlt?: string;
  avatarCustomization?: AvatarCustomization | null;
  avatarFallback?: string;
  countryCode?: string | null;
  size?: 'sm' | 'md' | 'lg';
  /** Horizontally mirror only the avatar character (not the frame). */
  mirrorAvatar?: boolean;
  /** Season 3: a store, Weekend League or season frame (features/flair) drawn instead of the tier card. */
  flairFrame?: FrameRef | null;
  className?: string;
}

const SIZES = {
  sm: { frame: 44, avatarSize: 'xs' as const },
  md: { frame: 58, avatarSize: 'sm' as const },
  lg: { frame: 74, avatarSize: 'md' as const },
};

export function TierFrameAvatar({
  tier,
  frameAlt,
  avatarCustomization,
  avatarFallback = 'avatar-1',
  countryCode,
  size = 'md',
  mirrorAvatar = false,
  flairFrame = null,
  className,
}: TierFrameAvatarProps) {
  const flair = SEASON_3_ENABLED && flairFrame && flairFrame.kind !== 'tier' ? flairFrame : null;
  const slug = TIER_FRAME_SLUGS[tier] ?? 'academy';
  const { frame, avatarSize } = SIZES[size];
  const frameHeight = Math.round(frame * 1.4);

  return (
    <div className={`relative shrink-0 ${className ?? ''}`} style={{ width: frame, height: frameHeight }}>
      {/* Card frame — background */}
      {flair ? (
        <div className="pointer-events-none absolute inset-0"><FlairFrame frame={flair} size="row" /></div>
      ) : (
        <Image
          src={`/assets/ranks/${slug}_frame.png`}
          alt={frameAlt ?? tier}
          width={frame}
          height={frameHeight}
          className="absolute inset-0 w-full h-full object-contain pointer-events-none"
        />
      )}
      {SEASON_3_ENABLED ? (
        <FrameFigure
          customization={avatarCustomization ?? { base: avatarFallback }}
          frameHeight={frameHeight}
          flagSize={Math.round(frame * 0.36)}
          countryCode={countryCode}
          mirror={mirrorAvatar}
        />
      ) : (
        <div className={`absolute left-1/2 -translate-x-1/2 top-[12%] z-10 ${mirrorAvatar ? '-scale-x-100' : ''}`}>
          <AvatarDisplay
            customization={avatarCustomization ?? { base: avatarFallback }}
            size={avatarSize}
            countryCode={countryCode}
          />
        </div>
      )}
    </div>
  );
}

/** The figure's box is as tall as the card, raised so its blank headroom sits above the card's top edge. */
const FIGURE_TOP = -0.06;

/** Season 3: the whole player, hair to boots, standing inside the card. */
function FrameFigure({
  customization,
  frameHeight,
  flagSize,
  countryCode,
  mirror,
}: {
  customization: AvatarCustomization;
  frameHeight: number;
  /** px: small enough to hang off the card's corner beside the left boot rather than over it. */
  flagSize: number;
  countryCode?: string | null;
  mirror: boolean;
}) {
  const flag = normalizeCountryCode(countryCode);
  return (
    <>
      <div
        className={`absolute left-1/2 z-10 -translate-x-1/2 ${mirror ? '-scale-x-100' : ''}`}
        style={{ top: Math.round(frameHeight * FIGURE_TOP) }}
        data-frame-figure
      >
        <AvatarPreview customization={customization} width={Math.round(frameHeight * FIGURE_RATIO)} fullBody />
      </div>
      {flag && (
        <AvatarFlag
          countryCode={flag}
          className="-left-[6%] bottom-0 border-[1.5px]"
          style={{ width: flagSize, height: flagSize }}
        />
      )}
    </>
  );
}

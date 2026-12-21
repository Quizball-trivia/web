import { CardRig } from "@/features/card-animations/CardFigure";
import { POSTER } from "@/features/card-animations/moves";
import { AvatarPreview } from '@/components/AvatarPreview';
import { SEASON_3_ENABLED } from '@/lib/config';
import { useLocale } from '@/contexts/LocaleContext';
import type { AvatarCustomization } from '@/types/game';

// Keep seat dimensions fixed when players arrive.
const FRAME_ASPECT = 1.58;
const AVATAR_WIDTH_FRACTION = 0.92;

export function framedAvatarHeight(width: number): number {
  return Math.round(width * FRAME_ASPECT);
}

/** Occupied seats show the full player. Empty seats keep the same footprint. */
export function FramedAvatar({
  width,
  filled = true,
  ballId,
  customization,
  avatarSeed,
  rp,
}: {
  width: number;
  filled?: boolean;
  /** Layered avatar to render (preferred). Falls back to avatarSeed. */
  ballId?: string | null;
  customization?: AvatarCustomization | null;
  avatarSeed?: string | null;
  tier?: string | null;
  /** Ranked points, shown FUT-rating style in the frame's top-left. */
  rp?: number | null;
}) {
  const { t } = useLocale();
  const height = framedAvatarHeight(width);
  if (!filled) {
    return (
      <div
        className="rounded-[10px] border border-dashed border-white/15 bg-white/[0.03]"
        style={{ width, height }}
      />
    );
  }
  const resolved: AvatarCustomization = customization ?? { base: avatarSeed || 'avatar-1' };
  return (
    <div className="relative" style={{ width, height }}>
      {SEASON_3_ENABLED ? (
        <div className="absolute inset-x-0 bottom-0 top-0 z-10 flex items-end justify-center">
          <CardRig frame={POSTER} ballId={ballId ?? null} customization={resolved} style={{ width: Math.round(width * 0.76) }} />
        </div>
      ) : (
        <div className="absolute inset-x-0 bottom-[8%] top-[22%] z-10 flex items-center justify-center overflow-hidden">
          <AvatarPreview customization={resolved} width={Math.round(width * AVATAR_WIDTH_FRACTION)} />
        </div>
      )}
      {rp != null && (
        <div
          className="absolute left-[13%] top-[10%] z-20 text-center font-black leading-none text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.7)]"
          style={{ fontSize: Math.round(width * 0.14) }}
        >
          {rp}
          <div
            className="mt-0.5 font-bold uppercase tracking-wide text-white/80"
            style={{ fontSize: Math.round(width * 0.055) }}
          >
            {t('leaderboard.colRP')}
          </div>
        </div>
      )}
    </div>
  );
}

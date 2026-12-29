'use client';

import { PitchVisualization } from '@/features/possession/components/PitchVisualization';
import type { PitchVisualizationProps } from '@/features/possession/components/pitch/pitch.types';

/** The pitch's own drawing, wide or tall (its viewBox). */
const LANDSCAPE = 500 / 290;
/** Desktop: the pitch's share of the screen, beside the step card (as in the ranked quiz). */
export const FLAT_PITCH_SHARE = '38%';

/**
 * The ranked quiz's 2D pitch, for devices that get no 3D (support3d). On a desktop, and a phone held sideways, it stands on
 * the left with the step card beside it; on an upright phone it fills the band the overlays leave free.
 */
export function ZoneMatchFlatPitch({ pitch, top, bottom, beside = false }: { pitch: PitchVisualizationProps; top: number; bottom: number; beside?: boolean }) {
  const free = `(100dvh - ${top + (beside ? 0 : bottom) + 16}px)`;
  return (
    <div className="absolute inset-0 bg-surface-page-alt bg-[url('/assets/bg-pattern.webp')] bg-cover bg-center bg-no-repeat" data-zm-flat-pitch>
      <div
        dir="ltr"
        className="absolute left-0 flex items-center justify-center px-3"
        style={beside ? { top, bottom: 16, width: FLAT_PITCH_SHARE } : { top, bottom: bottom + 16, width: '100%' }}
      >
        <div
          className="overflow-hidden rounded-2xl"
          style={beside
            ? { width: `min(100%, calc(${free} / ${LANDSCAPE}))`, aspectRatio: `${1 / LANDSCAPE}` }
            : { width: `min(100%, calc(${free} * ${LANDSCAPE}))` }}
        >
          <PitchVisualization {...pitch} orientation={beside ? 'portrait' : 'landscape'} svgIdPrefix="zm-flat" />
        </div>
      </div>
    </div>
  );
}

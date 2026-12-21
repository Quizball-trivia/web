'use client';

import { YOU_PRESET } from '@/features/stage-games/fixtures';
import { GoldenBallIcon, GoldenBallTrophy } from './GoldenBall';
import { HoldingGoldenBall } from './HoldingTrophy';

/** /dev/awards?tab=ball: the trophy, the metals and the two holds, side by side. */
export function GoldenBallPreview() {
  return (
    <div className="flex flex-wrap items-end gap-6 bg-[#0B1619] p-6 pt-40" data-golden-ball-preview>
      <GoldenBallTrophy className="w-40" />
      <GoldenBallTrophy metal="silver" className="w-28" />
      <GoldenBallTrophy metal="bronze" className="w-28" />
      <GoldenBallIcon className="w-12" />
      <HoldingGoldenBall look={YOU_PRESET.look} mode="chest" className="w-48" />
      <HoldingGoldenBall look={YOU_PRESET.look} mode="lift" className="w-48" />
    </div>
  );
}

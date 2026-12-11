'use client';

import { YOU_PRESET } from '@/features/stage-games/fixtures';
import { HoldingTrophy } from './HoldingTrophy';
import { TROPHIES, trophyName, TROPHY_IDS } from './trophies';

const PLATE: Partial<Record<string, string>> = { 'season-cup': 'Name Chain', 'super-golden-ball': 'S3–S6' };

/** /dev/awards?tab=trophies: every trophy in every metal (300 px and 40 px), then the avatar holding each one. */
export function TrophiesPreview() {
  return (
    <div className="min-h-dvh bg-[#0B1619] p-6 font-poppins text-white" data-trophies-preview>
      <h2 className="mb-4 text-sm font-extrabold uppercase text-white/60">Trophies</h2>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-6" data-trophy-grid>
        {TROPHY_IDS.flatMap((id) =>
          TROPHIES[id].metals.map((metal) => {
            const { Component } = TROPHIES[id];
            return (
              <figure key={`${id}-${metal}`} className="flex flex-col items-center gap-2 rounded-xl bg-white/5 p-3" data-trophy={id} data-metal={metal}>
                <Component metal={metal} plate={PLATE[id]} className="h-56 w-auto" />
                <div className="flex items-end gap-3">
                  <Component metal={metal} plate={PLATE[id]} className="h-10 w-auto" />
                  <figcaption className="text-xs font-bold text-white/75">
                    {trophyName(id, metal)}
                  </figcaption>
                </div>
              </figure>
            );
          }),
        )}
      </div>
      <h2 className="mb-4 mt-10 text-sm font-extrabold uppercase text-white/60">Held</h2>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-6" data-hold-grid>
        {TROPHY_IDS.map((id) => (
          <figure key={id} className="flex flex-col items-center rounded-xl bg-white/5 p-3" data-hold={id}>
            <div className="flex items-end gap-2">
              <HoldingTrophy look={YOU_PRESET.look} trophy={id} plate={PLATE[id]} mode="chest" className="w-36" />
              <HoldingTrophy look={YOU_PRESET.look} trophy={id} plate={PLATE[id]} mode="lift" className="w-36" />
            </div>
            <figcaption className="mt-2 text-xs font-bold text-white/75">{trophyName(id)}</figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}

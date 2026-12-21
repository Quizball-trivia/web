'use client';

import { HonourCard } from '@/features/awards/card/HonourCard';
import { completionFrame } from '@/features/awards/profile/completion';
import { STORE_FRAME_BY_ID, TIERS, tierLabel } from '@/features/flair/catalog';
import { YOU_PRESET } from '@/features/stage-games/fixtures';
import { BOARD_CLUB_IDS } from '@/features/leaderboard/boards';
import type { AvatarCustomization } from '@/types/game';
import { COMPLETION_FRAME_OPTIONS, EARNED_FRAMES, STORE_FRAMES_SHOWN, completionId, frameRef } from './loadout';

/**
 * Dev check (`/dev/showdown?v=2&view=frames`): the honour card on every frame (tier, results, completion, Season Pass,
 * store) at 40 px (the leaderboard row), 120 and 300 px wide.
 */
export function CardFramesGrid() {
  const look = YOU_PRESET.look as AvatarCustomization;
  const club = BOARD_CLUB_IDS[0] ?? null;
  const frames = [
    ...TIERS.map((t) => ({ choice: 'tier', tier: t, name: tierLabel(t) })),
    ...EARNED_FRAMES.map((f) => ({ choice: `earned:${f.id}`, tier: 'GOAT' as const, name: f.name })),
    ...COMPLETION_FRAME_OPTIONS.map((f) => ({ choice: `completion:${f.id}`, tier: 'GOAT' as const, name: `${f.name} (cloth)` })),
    { choice: 'road', tier: 'GOAT' as const, name: 'Season Pass' },
    ...STORE_FRAMES_SHOWN.map((id) => ({ choice: `store:${id}`, tier: 'GOAT' as const, name: STORE_FRAME_BY_ID[id].name })),
  ];
  const card = (f: (typeof frames)[number], i: number, small: boolean) => {
    const done = completionId(f.choice);
    return (
      <HonourCard frame={frameRef(f.choice, f.tier, 'VARELO9')} frameOverride={done ? completionFrame(done, { date: '14 FEB 2027' }) : undefined} look={look} tierLabel={tierLabel(f.tier)}
        rpLabel={`${1200 + i * 97}RP`} country={small ? null : 'AR'} club={small ? null : club}
        hold={!small && i % 4 === 1 ? { trophy: 'golden-ball', metal: 'gold', plate: 'S3' } : null} boots={i % 3 === 0 ? 'gold' : null} className="w-full" />
    );
  };
  return (
    <div className="min-h-dvh bg-surface-page p-6 font-poppins text-white" data-frames-grid>
      <section className="mb-10" data-frames-40>
        <h2 className="mb-4 text-[13px] font-extrabold uppercase tracking-[0.14em] text-brand-yellow">40 px · leaderboard row</h2>
        <div className="flex flex-wrap items-end gap-2.5">
          {frames.map((f, i) => (
            <figure key={`${f.choice}-${f.tier}`} className="flex flex-col items-center gap-1" data-strip-frame={f.choice}>
              <div style={{ width: 40 }}>{card(f, i, true)}</div>
              <figcaption className="w-[52px] truncate text-center text-[8px] font-bold uppercase text-white/45">{f.name}</figcaption>
            </figure>
          ))}
        </div>
      </section>
      {[120, 300].map((w) => (
        <section key={w} className="mb-10">
          <h2 className="mb-4 text-[13px] font-extrabold uppercase tracking-[0.14em] text-brand-yellow">{w} px</h2>
          <div className="flex flex-wrap gap-5">
            {frames.map((f, i) => (
              <figure key={`${f.choice}-${f.tier}`} className="flex flex-col items-center gap-2" data-grid-frame={f.choice}>
                <div style={{ width: w }}>{card(f, i, false)}</div>
                <figcaption className="max-w-[120px] truncate text-[10px] font-bold uppercase text-white/50">{f.name}</figcaption>
              </figure>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

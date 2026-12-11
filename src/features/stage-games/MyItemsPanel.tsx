'use client';

/**
 * Dev: what you wear on the stage. By default it is what you bought (store and locker); a pick here overrides one
 * slot in this browser so any item can be seen in every game without buying it.
 */

import { X } from 'lucide-react';
import { BALL_ITEMS, CELEBRATION_ITEMS, TIFO_ITEMS } from '@/features/play-redesign/helplines/locker';
import { PICKABLE_STADIUMS, devPicks, useDevPicks, type DevPicks, type MyLoadout } from '@/features/stage/myLoadout';
import { ALL_AVATAR_PARTS } from '@/lib/avatars/parts';

const JERSEYS = ALL_AVATAR_PARTS.filter((p) => p.slot === 'jersey');

export function MyItemsPanel({ loadout, onClose }: { loadout: MyLoadout; onClose: () => void }) {
  const picks = useDevPicks();
  const rows: { key: keyof DevPicks; label: string; value: string; options: { id: string; name: string }[] }[] = [
    { key: 'stadium', label: 'Home stadium', value: loadout.stadium ?? 'none', options: [{ id: 'none', name: 'Default bowl' }, ...PICKABLE_STADIUMS.map((s) => ({ id: s.id, name: s.name }))] },
    { key: 'jersey', label: 'Jersey', value: loadout.look.jersey ?? '', options: JERSEYS.map((p) => ({ id: p.id, name: p.name })) },
    { key: 'ball', label: 'Ball', value: loadout.ball, options: BALL_ITEMS },
    { key: 'celebration', label: 'Celebration', value: loadout.celebration, options: CELEBRATION_ITEMS },
    { key: 'tifo', label: 'Tifo', value: loadout.tifo, options: TIFO_ITEMS },
  ];
  return (
    <aside className="absolute inset-x-3 bottom-3 z-40 max-h-[70dvh] overflow-y-auto rounded-2xl border border-white/10 bg-surface-page/95 p-4 text-white shadow-[0_0_40px_rgba(0,0,0,0.5)] sm:left-auto sm:w-[360px]" data-my-items-panel>
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-black uppercase">My items</h2>
        <button type="button" onClick={onClose} className="grid size-8 place-items-center rounded-full bg-white/10" aria-label="Close">
          <X className="size-4" />
        </button>
      </div>
      <p className="mt-1 text-[11px] font-semibold text-white/55">What you bought shows by default. A pick here tries any item in every game (this browser only).</p>
      <div className="mt-3 flex flex-col gap-2.5">
        {rows.map((r) => (
          <label key={r.key} className="flex items-center gap-2 text-xs font-bold">
            <span className="w-28 shrink-0 text-white/70">
              {r.label}
              {picks[r.key] ? <span className="ml-1 text-brand-orange">•</span> : null}
            </span>
            <select
              value={r.value}
              onChange={(e) => devPicks.set({ [r.key]: e.target.value } as DevPicks)}
              className="h-9 min-w-0 flex-1 rounded-xl border border-white/15 bg-surface-page px-2 text-xs font-bold text-white"
              data-pick={r.key}
            >
              {r.options.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name}
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>
      <button type="button" onClick={() => devPicks.clear()} className="mt-4 w-full rounded-xl bg-white/10 py-2 text-xs font-bold hover:bg-white/20">
        Back to what I own
      </button>
    </aside>
  );
}

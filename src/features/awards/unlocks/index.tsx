'use client';

/**
 * Unlock coverage (/dev/awards?tab=unlocks): every kind of thing a player can get, against the animation that plays
 * when they get it, with a Play per row. ✅ exists · 🆕 added now (the completion rewards' shared-card faces) ·
 * ❌ missing.
 */

import { useCallback, useMemo, useState } from 'react';
import { Play as PlayIcon } from 'lucide-react';
import { FixedLocaleProvider } from '@/contexts/LocaleContext';
import { useLayoutData } from '@/features/collection-layouts/data';
import type { Collectible } from '@/features/collection-layouts/model';
import { useHow } from '@/features/collection-layouts/shared';
import { cn } from '@/lib/utils';
import { AWARDS, GOAT_GAMES, awardById, type AwardDef, type AwardItemKind } from '../catalog';
import { unlockQueue } from '../ceremony/faces';
import { useYou, type You } from '../ceremony/figure';
import { MomentPlayer, type Play } from '../moments/player';

type Status = 'exists' | 'added' | 'missing';
const MARK: Record<Status, { icon: string; label: string; cls: string }> = {
  exists: { icon: '✅', label: 'Exists', cls: 'text-[#7BE08F]' },
  added: { icon: '🆕', label: 'Added now', cls: 'text-[#7FB0FF]' },
  missing: { icon: '❌', label: 'Missing', cls: 'text-[#FF8A80]' },
};

interface Row {
  id: string;
  item: string;
  animation: string;
  status: Status;
  /** What plays; none: it plays only on its own screen (named in `animation`). */
  play?: Play | null;
}
interface Group {
  id: string;
  name: string;
  line: string;
  rows: Row[];
}

const SLOTS: Collectible['slot'][] = ['badge', 'title', 'frame', 'card_animation', 'celebration', 'ball', 'stadium', 'tifo', 'kit', 'jersey'];
const SLOT_NAME: Partial<Record<Collectible['slot'], string>> = { card_animation: 'Card animation' };
const RANK: Record<string, number> = { iconic: 5, legendary: 4, epic: 3, rare: 2, common: 1, starter: 0 };

/** The award's shared unlock card for one of its items (the item kinds' new faces). */
function cardOf(award: AwardDef, kind: AwardItemKind, you: You): Play | null {
  const i = award.items.findIndex((it) => it.kind === kind);
  if (i < 0) return null;
  return { kind: 'queue', queue: [unlockQueue(award, you)[i]!] };
}

function useGroups(): Group[] {
  const you = useYou();
  const data = useLayoutData('fixture');
  const how = useHow();
  return useMemo(() => {
    const pick = (slot: Collectible['slot']) => [...data.items.filter((c) => c.slot === slot)].sort((a, b) => (RANK[b.entry.rarity ?? 'common'] ?? 0) - (RANK[a.entry.rarity ?? 'common'] ?? 0))[0];
    const a = (id: string) => awardById(id)!;
    const shared: Row[] = SLOTS.map((slot) => {
      const c = pick(slot);
      return {
        id: `slot:${slot}`,
        item: SLOT_NAME[slot] ?? slot[0]!.toUpperCase() + slot.slice(1),
        animation: 'Shared unlock card (UnlockMoment): rises face down, waits by rarity, turns over',
        status: 'exists',
        play: c ? { kind: 'queue', queue: [{ item: c, how: how(c) }] } : null,
      };
    });
    const cloth = (['collector', 'treble', 'grand-slam', 'complete-cabinet', 'perfect-season', 'road-complete'] as const).map((id): Row => ({
      id: `cloth:${id}`,
      item: `Cloth frame · ${a(id).items.find((it) => it.kind === 'frame')!.name.replace(/ \(.*\)$/, '')}`,
      animation: 'Shared unlock card with the real cloth frame and your figure',
      status: 'added',
      play: cardOf(a(id), 'frame', you),
    }));
    const added: Row[] = [
      ...cloth,
      { id: 'pin:crest', item: 'Page crest', animation: 'Shared unlock card: the page’s embroidered crest (its flag)', status: 'added', play: cardOf(a('album-page'), 'pin', you) },
      { id: 'pack:free', item: 'Free pack (Page Complete)', animation: 'Shared unlock card: the Shmanini pack', status: 'added', play: cardOf(a('album-page'), 'pack', you) },
      { id: 'pin:seal', item: '“100” seal', animation: 'Shared unlock card: the punched paper seal', status: 'added', play: cardOf(a('hall-of-famer'), 'pin', you) },
      { id: 'title:woven', item: 'Woven title · Name on the Shirt', animation: 'Shared unlock card: your name and the woven label', status: 'added', play: cardOf(a('every-title'), 'title', you) },
      { id: 'title:marble', item: 'Marble title · Perfect Season S3', animation: 'Shared unlock card: your name on the marble seal', status: 'added', play: cardOf(a('perfect-season'), 'title', you) },
      { id: 'sticker:00', item: 'Featured sticker No. 00', animation: 'Shared unlock card: your holo sticker', status: 'added', play: cardOf(a('all-extras'), 'featured_sticker', you) },
      { id: 'band:day', item: 'Day band (Ever-present)', animation: 'Shared unlock card: the teal band on your sleeve', status: 'added', play: cardOf(a('ever-present'), 'armband', you) },
      { id: 'anim:locker', item: 'Card animation · Locker door', animation: 'Shared unlock card: your card swings out of the locker', status: 'added', play: cardOf(a('full-locker'), 'card_animation', you) },
    ];
    const completion: Row[] = ['album-page', 'collector', 'all-extras', 'goat-darts-501', 'treble', 'grand-slam', 'hall-of-famer', 'complete-cabinet', 'every-title', 'ever-present', 'full-locker', 'road-complete', 'perfect-season'].map((id) => ({
      id: `moment:${id}`,
      item: id === 'goat-darts-501' ? `GOAT ×${GOAT_GAMES.length} (one per game)` : a(id).name,
      animation: a(id).milestone ? 'Its own 1.5 s moment: the seal stamps on your badge checklist' : 'Its own ≤ 6 s moment: last notch, its beat, the tag sewn on, one summary',
      status: 'exists',
      play: { kind: 'completion', award: a(id) },
    }));
    const results: Row[] = AWARDS.filter((x) => x.when === 'close' || x.when === 'era').map((x) => ({
      id: `result:${x.id}`,
      item: x.name,
      animation: 'Awards Night: receive and lift the trophy, then the shared unlock card for each reward',
      status: 'exists',
      play: { kind: 'result', award: x },
    }));
    const other: Row[] = [
      { id: 'pack', item: 'Shmanini sticker pack', animation: 'Pack opening: the packet tears, stickers turn over (store, road, rank tier)', status: 'exists', play: { kind: 'pack' } },
      { id: 'rank', item: 'Rank up (new tier)', animation: 'Results screen: the old tier frame dims, the new one springs in, “New rank unlocked”', status: 'exists', play: { kind: 'rank' } },
      { id: 'road', item: 'Season Road level up', animation: 'Season Road page: the level header turns over with the bar (plays there only)', status: 'exists', play: null },
      { id: 'badge-strip', item: 'Badge earned or graded up after a match', animation: 'Reward sheet: the new-badge strip (and the shared card through the unlock feed)', status: 'exists', play: null },
    ];
    return [
      { id: 'shared', name: 'Collectibles · shared unlock card', line: 'Everything in the Collection, through the one shared moment (lab: /dev/unlock)', rows: shared },
      { id: 'added', name: 'Completion rewards · shared card faces', line: 'The cloth frames, pins and marks had no card face of their own; they now draw their real art', rows: added },
      { id: 'completion', name: 'Completion awards · their own moments', line: 'During the season, the moment you complete it', rows: completion },
      { id: 'results', name: 'Results · trophy moments', line: 'Once at the season close (the era every 4th season)', rows: results },
      { id: 'other', name: 'Packs, ranks and the road', line: 'Moments that live on their own screens', rows: other },
    ];
  }, [data.items, how, you]);
}

export function UnlocksTab() {
  const groups = useGroups();
  const [play, setPlay] = useState<{ n: number; play: Play } | null>(null);
  const close = useCallback(() => setPlay(null), []);
  const all = groups.flatMap((g) => g.rows);
  const count = (s: Status) => all.filter((r) => r.status === s).length;
  return (
    <FixedLocaleProvider locale="en">
      <div className="mx-auto max-w-[980px] px-4 pb-16 pt-5 md:px-6" data-unlocks-tab>
        <header>
          <h1 className="text-[22px] font-extrabold uppercase leading-tight">Unlock coverage</h1>
          <p className="mt-1 max-w-[640px] text-[13px] leading-snug text-white/60">Every kind of thing you can get, and the animation that plays when you get it.</p>
          <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[12px] font-bold" data-unlock-counts>
            {(['exists', 'added', 'missing'] as const).map((s) => (
              <span key={s} className={MARK[s].cls} data-count={s}>{MARK[s].icon} {MARK[s].label} · {count(s)}</span>
            ))}
            <span className="text-white/50">{all.length} rows</span>
          </p>
        </header>
        {groups.map((g) => (
          <section key={g.id} className="mt-7" data-unlock-group={g.id}>
            <h2 className="text-[13px] font-extrabold uppercase tracking-[0.14em]">{g.name}</h2>
            <p className="mb-2 mt-0.5 text-[11px] text-white/50">{g.line}</p>
            <ul className="divide-y divide-white/[0.06] overflow-hidden rounded-[14px] bg-white/[0.04]">
              {g.rows.map((r) => (
                <li key={r.id} className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-0.5 px-3 py-2.5 md:grid-cols-[minmax(0,220px)_minmax(0,1fr)_110px_auto]" data-unlock-row={r.id} data-status={r.status}>
                  <span className="min-w-0 truncate text-[13px] font-bold">{r.item}</span>
                  <span className={cn('text-[11px] font-bold md:order-3', MARK[r.status].cls)}>{MARK[r.status].icon} {MARK[r.status].label}</span>
                  <span className="col-span-2 text-[11px] leading-snug text-white/55 md:order-2 md:col-span-1">{r.animation}</span>
                  <span className="col-span-2 md:order-4 md:col-span-1">
                    {r.play ? (
                      <button type="button" onClick={() => setPlay({ n: Date.now(), play: r.play! })} className="mt-1 inline-flex h-8 items-center gap-1 rounded-full bg-white px-3 text-[10.5px] font-bold uppercase text-[#0E1B3D] md:mt-0" data-unlock-play={r.id}>
                        <PlayIcon className="size-3" strokeWidth={2.5} /> Play
                      </button>
                    ) : (
                      <span className="text-[10px] font-bold uppercase text-white/35">On its own screen</span>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      {play && <MomentPlayer key={play.n} play={play.play} onClose={close} />}
    </FixedLocaleProvider>
  );
}

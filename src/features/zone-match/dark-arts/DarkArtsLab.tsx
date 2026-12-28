'use client';

/**
 * /dev/dark-arts: every celebration of the pack, by the moment it belongs to. `?art=caught&u=1.2` holds one still;
 * `&store` dresses the two as the Store's clips have them (public/assets/store/toxic) and takes their names off.
 */

import dynamic from 'next/dynamic';
import { useEffect, useMemo, useState } from 'react';
import type { AvatarCustomization } from '@/types/game';
import { CELEBRATION_LIST } from '../zoneMatch.celebrations';
import { createSceneHost } from './host/sceneHost';
import type { ScenePlay } from './host/play';
import { darkArtName } from './names';
import { DARK_ART_GOALS, MOMENTS, MOMENT_IDS, MOMENT_TIMING, type Moment } from './moments';

const SceneTheatre = dynamic(() => import('./host/SceneTheatre'), { ssr: false });
const YOU: AvatarCustomization = { skin: 'skin_male_white', jersey: 'jersey_green', hair: 'hair_boy_basic' };
const RIVAL: AvatarCustomization = { skin: 'skin_male_black', jersey: 'jersey_red', hair: 'hair_boy_basic' };
const STORE_YOU: AvatarCustomization = { skin: 'skin_male_white', jersey: 'jersey_gold_champion', hair: 'hair_side_part', glasses: 'glasses_aviator' };
const STORE_RIVAL: AvatarCustomization = { skin: 'skin_male_black', jersey: 'jersey_red', hair: 'hair_curly_crop' };
const COLORS: { you: [string, string]; them: [string, string] } = { you: ['#1CB0F6', '#FFFFFF'], them: ['#FF4B4B', '#FFFFFF'] };
const LABEL: Record<Moment | 'goal', string> = {
  goal: 'Kickoff · goal, penalty', kickoffSave: 'Kickoff · penalty saved', kickoffWon: 'Kickoff · match won', auctionWon: 'Auction · player won', auctionGoal: 'Auction · league goal', auctionTitle: 'Auction · tournament won',
  gridSquare: 'Tic Tac Toe · square taken', gridMiss: 'Tic Tac Toe · rival misses', gridWon: 'Tic Tac Toe · board won',
};
const nameOf = (id: string) => darkArtName(id, 'en') ?? CELEBRATION_LIST.find((c) => c.id === id)?.label ?? id;

export function DarkArtsLab() {
  const [host] = useState(createSceneHost);
  const [ready, setReady] = useState(false);
  const [flip, setFlip] = useState(false);
  const [slow, setSlow] = useState(false);
  const [on, setOn] = useState<{ art: string; moment: Moment | 'goal'; n: number } | null>(null);
  const [frozen, setFrozen] = useState<{ art: string; u: number; dir: 1 | -1 } | null>(null);
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const art = q.get('art');
    if (q.has('store')) setStore(true);
    if (art && q.has('u')) setFrozen({ art, u: Number(q.get('u')), dir: q.get('flip') ? -1 : 1 });
    (window as unknown as { darkArt?: (art: string, u: number, dir?: 1 | -1) => void }).darkArt = (a, u, dir = 1) => setFrozen({ art: a, u, dir });
  }, []);
  const [store, setStore] = useState(false);
  const people = useMemo(() => (store
    ? { scorer: { name: '', look: STORE_YOU, color: COLORS.you[0] }, victim: { name: '', look: STORE_RIVAL, color: COLORS.them[0] } }
    : { scorer: { name: 'Nika', look: YOU, color: COLORS.you[0] }, victim: { name: 'Marco', look: RIVAL, color: COLORS.them[0] } }), [store]);
  useEffect(() => {
    if (!ready) return;
    if (frozen) {
      host.clock = () => frozen.u;
      const same = host.current?.art === frozen.art && host.current.dir === frozen.dir;
      if (!same) host.play({ key: `${frozen.art}${frozen.dir}`, art: frozen.art, dir: frozen.dir, at: 0, length: 1e5, score: [1, 0], ...people });
      return;
    }
    if (!on) return;
    host.clock = () => performance.now() / 1000;
    const timing = on.moment === 'goal' ? { length: 3, rate: 1 } : MOMENT_TIMING[on.moment];
    const k = slow ? 0.35 : 1;
    const play: ScenePlay = { key: `${on.art}-${on.n}`, art: on.art, dir: flip ? -1 : 1, at: host.clock() + 0.12, length: timing.length / k, rate: timing.rate * k, score: [1, 0], ...people };
    host.play(play);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- a press plays it once, as set at that press
  }, [on, ready, frozen]);
  const groups = [['goal', DARK_ART_GOALS] as const, ...MOMENT_IDS.map((m) => [m, MOMENTS[m].filter((id) => m !== 'gridWon' || !(DARK_ART_GOALS as readonly string[]).includes(id))] as const)];
  return (
    <div className="flex h-dvh w-full flex-col bg-surface-page font-poppins text-white">
      <div className="relative min-h-0 flex-1" data-dark-lab={ready ? 'ready' : ''}><SceneTheatre host={host} colors={COLORS} zoom={store ? 1.22 : undefined} onReady={() => setReady(true)} /></div>
      {!frozen && (
        <div className="max-h-[42%] overflow-y-auto border-t border-white/10 bg-black/60 p-3">
          <div className="mb-2 flex gap-4 text-xs font-bold">
            <label className="flex items-center gap-1.5"><input type="checkbox" checked={slow} onChange={(e) => setSlow(e.target.checked)} />Slow motion</label>
            <label className="flex items-center gap-1.5"><input type="checkbox" checked={flip} onChange={(e) => setFlip(e.target.checked)} />Done to you</label>
          </div>
          {groups.map(([moment, ids]) => (
            <div key={moment} className="mb-2">
              <p className="mb-1 text-[11px] font-bold uppercase text-white/60">{LABEL[moment]}</p>
              <div className="flex flex-wrap gap-1.5">
                {ids.map((id) => <button key={id} type="button" onClick={() => setOn((p) => ({ art: id, moment, n: (p?.n ?? 0) + 1 }))} className={`rounded-full px-3 py-1.5 text-xs font-black ${on?.art === id ? 'bg-brand-yellow text-black' : 'bg-white/10'}`}>{nameOf(id)}</button>)}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

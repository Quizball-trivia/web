'use client';

/**
 * Reward Studio (/dev/awards?tab=studio&award=…&set=v5|v3|current; v5 by default): one award at a time, everywhere at once. What you get
 * it for, its unlock moment (played inline in a phone, at full or half speed), how it sits in the Collection, on the
 * profile, in the real showdown (design A, wide and phone) and in the other places, with each reward switchable on
 * and off, and stacked-player presets. Invented player and content only.
 */

import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useSearchParams } from 'next/navigation';
import { Check, Lock as LockIcon, Play as PlayIcon, RotateCcw } from 'lucide-react';
import { FixedLocaleProvider } from '@/contexts/LocaleContext';
import { Lock, TierTag } from '@/features/collection-layouts/shared';
import type { Collectible } from '@/features/collection-layouts/model';
import { ShowdownV2 } from '@/features/showdown/ShowdownV2';
import { BOARD_CLUB_IDS } from '@/features/leaderboard/boards';
import { CompletionCard } from '@/features/awards/art/completion';
import { RarityDot } from '@/features/store/rarity';
import { UnlockMoment } from '@/features/unlock/UnlockMoment';
import { cn } from '@/lib/utils';
import type { AwardDef } from '../catalog';
import { useCompletedPage } from '../ceremony/album';
import { CompletionMoment } from '../ceremony/completion';
import { unlockCard, unlockQueue } from '../ceremony/faces';
import { useYou, type You } from '../ceremony/figure';
import { AwardIcon } from '../ceremony/index';
import { Scaled } from '../moments/scaled';
import { STUDIO_FAMILIES, awardOfStudio, studioId, studioName, wearsOf, type SetId, type WearDef } from './rewards';
import { endSlowTime, slowTime } from './slow';
import { v3Spec } from './v3moments';
import { ResultScreens, V5Shelf, v5Spec } from './v5';
import { FigureOf, FrameOf, MiniCard, NameLine, ProfileExtras, RP, loadoutOf, merge, type Worn } from './worn';

type Preset = 'everything' | 'grand-slam' | 'perfect' | 'new';
/** v5 Everything: a Perfect Season player with every v5 reward (one frame, one ball at a time: the white frame, All Ten). */
const V5_EVERYTHING: Worn = {
  frame: 'perfect-season', crest: true, sticker: 'no00-move', special: 'goat-darts-501', celebration: 'three-touches', ball: 'all-ten', scarves: true,
  title: { text: 'Name on the Shirt', kind: 'flap' }, stance: 'clock-in', boots: 'stud', ground: 'finished', victory: 'bow',
};
const PRESETS: { id: Preset; name: string; worn: Record<SetId, Worn> }[] = [
  { id: 'everything', name: 'Everything (Perfect Season)', worn: { v5: V5_EVERYTHING, v3: { ground: 'finished', quilt: true, ball: 'finish', frame: 'last-space', sticker: 'no00', allTen: true, mark: 'darts-501' }, current: { frame: 'perfect-season', statue: true, title: { text: 'Perfect Season S3', kind: 'marble' }, dayBand: true, sticker: 'holo', goldKit: true } } },
  {
    id: 'grand-slam', name: 'Grand Slam player',
    worn: { v5: { ball: 'all-ten', celebration: 'three-touches', special: 'goat-darts-501' }, v3: { allTen: true, threeEnds: true, mark: 'darts-501' }, current: { goldKit: true, frame: 'grand-slam', special: 'goat-darts-501' } },
  },
  {
    id: 'perfect', name: 'Perfect Season player',
    worn: {
      v5: { frame: 'perfect-season', ground: 'finished', victory: 'bow', ball: 'finish-line' },
      v3: { ground: 'finished', quilt: true, ball: 'finish', frame: 'last-space', sticker: 'no00' },
      current: { frame: 'perfect-season', statue: true, title: { text: 'Perfect Season S3', kind: 'marble' }, dayBand: true, sticker: 'holo' },
    },
  },
  { id: 'new', name: 'New player', worn: { v5: {}, v3: {}, current: {} } },
];
const OPPONENT = { stadium: 'tbilisi', night: true, stance: 'landing' } as const;
const noop = () => undefined;
/** The preset players' clubs (real crests from the leaderboard's club set). */
const YOU_CLUB = BOARD_CLUB_IDS[0] ?? null;
const OPP_CLUB = BOARD_CLUB_IDS[1] ?? null;

export function StudioTab() {
  const q = useSearchParams();
  const [id, setId] = useState(() => studioId(q.get('award')));
  const [set, setSet] = useState<SetId>(() => (q.get('set') === 'current' ? 'current' : q.get('set') === 'v3' ? 'v3' : 'v5'));
  const [preset, setPreset] = useState<Preset | null>(() => (q.get('preset') === 'everything' ? 'everything' : null));
  const [off, setOff] = useState<Set<string>>(new Set());
  const you = useYou();
  const page = useCompletedPage();
  const award = awardOfStudio(id);
  const wears = useMemo(() => wearsOf(award, set, you, page), [award, set, you, page]);
  useEffect(() => {
    const url = new URL(window.location.href);
    url.searchParams.set('tab', 'studio');
    url.searchParams.set('award', id);
    url.searchParams.set('set', set);
    if (preset === 'everything') url.searchParams.set('preset', preset);
    else url.searchParams.delete('preset');
    window.history.replaceState(null, '', url);
  }, [id, set, preset]);
  const pick = useCallback((next: string) => {
    setId(next);
    setPreset(null);
    setOff(new Set());
  }, []);
  const worn: Worn = preset ? PRESETS.find((p) => p.id === preset)!.worn[set] : merge(wears.filter((w) => w.worn && !off.has(w.id)).map((w) => w.worn!));
  const wornKey = JSON.stringify(worn);

  return (
    <FixedLocaleProvider locale="en">
      <div className="mx-auto grid max-w-[1400px] gap-5 px-4 pb-16 pt-4 md:px-6 lg:grid-cols-[250px_minmax(0,1fr)]" data-studio={id} data-studio-set={set}>
        <AwardList id={id} set={set} onPick={pick} onSet={(s) => { setSet(s); setPreset(null); setOff(new Set()); }} />
        <main className="min-w-0 space-y-7">
          <Header award={award} wears={wears} set={set} />
          <WearBar wears={wears} off={off} preset={preset} onToggle={(w) => setOff((o) => { const n = new Set(o); if (n.has(w)) n.delete(w); else n.add(w); return n; })} onClear={() => setPreset(null)} />
          <Unlock award={award} wears={wears} you={you} set={set} />
          <Section title="Collection" where="The Collection page’s grid: earned (top) and still locked (bottom)">
            <CollectionTiles award={award} wears={wears} />
          </Section>
          <Section title="Profile" where="Your profile card and this award’s row in your cabinet, with the reward worn">
            <ProfileView award={award} wears={wears} w={worn} you={you} set={set} />
          </Section>
          <Section title="Showdown · the real VS intro (design A)" where="Before every match. You on the left, a plain opponent on the right for contrast">
            <ShowdownViews w={worn} you={you} k={wornKey} />
          </Section>
          {set === 'v5' && (
            <Section title="Result screen (mock)" where="After a win: Take a Bow (Perfect Season) and Three Touches (Treble), with the worn ball and boots">
              <ResultScreens w={worn} you={you} Phone={ResultPhoneFrame} />
            </Section>
          )}
          <Section title="Other places" where="Where else your card, name and marks are drawn">
            <OtherPlaces w={worn} you={you} wears={wears} award={award} />
          </Section>
          <Presets preset={preset} set={set} onPick={setPreset} />
        </main>
      </div>
    </FixedLocaleProvider>
  );
}

function Section({ title, where, children }: { title: string; where: string; children: ReactNode }) {
  return (
    <section className="min-w-0" data-studio-section={title}>
      <h2 className="text-[13px] font-extrabold uppercase tracking-[0.14em]">{title}</h2>
      <p className="mb-2.5 mt-0.5 text-[11px] leading-snug text-white/50">{where}</p>
      {children}
    </section>
  );
}

/* ── the award list ───────────────────────────────────────────────────── */

function AwardList({ id, set, onPick, onSet }: { id: string; set: SetId; onPick: (id: string) => void; onSet: (s: SetId) => void }) {
  return (
    <aside className="min-w-0 lg:sticky lg:top-14 lg:max-h-[calc(100dvh-72px)] lg:overflow-y-auto" data-studio-list>
      <div className="inline-flex rounded-full bg-white/10 p-0.5" role="group" aria-label="Reward set" data-studio-set-switch>
        {(['v5', 'v3', 'current'] as const).map((s) => (
          <button key={s} type="button" onClick={() => onSet(s)} aria-pressed={set === s} className={cn('rounded-full px-4 py-1.5 text-[11px] font-extrabold uppercase', set === s ? 'bg-white text-[#0E1B3D]' : 'text-white/70')} data-set={s}>
            {s === 'current' ? 'Current' : s === 'v3' ? 'v3' : 'v5'}
          </button>
        ))}
      </div>
      <div className="-mx-1 mt-3 flex gap-1 overflow-x-auto px-1 pb-1 lg:mx-0 lg:block lg:space-y-3 lg:overflow-visible lg:px-0">
        {STUDIO_FAMILIES.map((f) => (
          <div key={f.name} className="flex shrink-0 gap-1 lg:block">
            <p className="hidden text-[10px] font-bold uppercase tracking-[0.16em] text-white/40 lg:block">{f.name}</p>
            {f.ids.map((a) => {
              const def = awardOfStudio(a);
              return (
                <button key={a} type="button" onClick={() => onPick(a)} aria-pressed={a === id}
                  className={cn('flex shrink-0 items-center gap-2 whitespace-nowrap rounded-[10px] px-2.5 py-1.5 text-left text-[12px] font-bold lg:mt-1 lg:w-full', a === id ? 'bg-white/[0.14] text-white' : 'text-white/70 hover:bg-white/[0.06]')}
                  style={a === id ? { boxShadow: 'inset 0 0 0 1.5px #FFE500' } : undefined} data-studio-award={a}>
                  <RarityDot rarity={def.rarity} inline />
                  <span className="min-w-0 truncate">{studioName(def)}</span>
                  {def.milestone && <span className="ml-auto text-[9px] font-bold uppercase text-white/40">milestone</span>}
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </aside>
  );
}

/* ── header and the wear bar ──────────────────────────────────────────── */

function Header({ award, wears, set }: { award: AwardDef; wears: WearDef[]; set: SetId }) {
  return (
    <section className="rounded-[18px] bg-white/[0.05] p-4" data-studio-header>
      <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/45">{set === 'v5' ? 'v5 · owner direction 8 Dec · prototype' : set === 'v3' ? 'v3 proposal · superseded by v5' : 'Current set (the catalogue)'}</p>
      <h1 className="mt-0.5 text-[24px] font-extrabold uppercase leading-tight">{studioName(award)}</h1>
      <p className="mt-1 text-[14px] font-semibold leading-snug text-white/85" data-studio-requirement>{award.game ? 'Reach GOAT rank in a game’s ranked (each of the 10 games, on its own)' : award.how}</p>
      <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-white/45"><RarityDot rarity={award.rarity} inline />Usually {award.perSeason} {award.perSeason === '1' ? 'player' : 'players'} a season</p>
      {wears.length === 0 ? (
        <p className="mt-3 text-[12px] text-white/55">No reward in this set: {award.milestone ? 'a milestone on the way to Full Cabinet.' : 'not in the proposal.'}</p>
      ) : (
        <ul className={cn('mt-4 grid gap-3', wears.length > 1 && 'md:grid-cols-2')}>
          {wears.map((w) => (
            <li key={w.id} className="flex min-w-0 items-center gap-4 rounded-[14px] bg-black/25 p-3" data-studio-reward={w.id}>
              <span className={cn('grid shrink-0 place-items-center overflow-hidden rounded-[12px] bg-white/[0.04]', set !== 'current' ? 'min-h-[180px] min-w-0 max-w-[60%] p-2' : 'size-[84px] [&>*]:scale-[1.5]')}>{w.art}</span>
              <span className="min-w-0">
                <span className="block text-[15px] font-extrabold uppercase leading-tight text-[#FFE500]">{w.name}</span>
                <span className="mt-1 inline-block rounded-full border border-white/25 px-2 py-px text-[9.5px] font-bold uppercase text-white/70">{w.slot}</span>
                <span className="mt-1 block text-[12px] leading-snug text-white/65">{w.why}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function WearBar({ wears, off, preset, onToggle, onClear }: { wears: WearDef[]; off: Set<string>; preset: Preset | null; onToggle: (id: string) => void; onClear: () => void }) {
  const wearable = wears.filter((w) => w.worn);
  return (
    <div className="sticky top-12 z-20 flex flex-wrap items-center gap-2 rounded-[14px] bg-[#0E1B3D]/95 px-3 py-2 ring-1 ring-white/10 backdrop-blur" data-studio-wear-bar>
      <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/45">Wear it</span>
      {preset ? (
        <button type="button" onClick={onClear} className="rounded-full bg-[#FFE500] px-3 py-1 text-[11px] font-extrabold uppercase text-[#0E1B3D]" data-studio-preset-clear>
          Preset: {PRESETS.find((p) => p.id === preset)!.name} · clear
        </button>
      ) : wearable.length === 0 ? (
        <span className="text-[11px] text-white/50">Nothing to wear (view-only rewards)</span>
      ) : (
        wearable.map((w) => {
          const on = !off.has(w.id);
          return (
            <button key={w.id} type="button" onClick={() => onToggle(w.id)} aria-pressed={on} className={cn('inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold', on ? 'bg-white text-[#0E1B3D]' : 'bg-white/10 text-white/60')} data-studio-wear={w.id}>
              {on ? <Check className="size-3" strokeWidth={3} /> : <span className="size-3 rounded-full border border-white/40" />}
              <span className="max-w-[180px] truncate">{w.slot.split(' · ')[0]}: {w.name}</span>
            </button>
          );
        })
      )}
    </div>
  );
}

/* ── the unlock, inline in a phone ────────────────────────────────────── */

function Unlock({ award, wears, you, set }: { award: AwardDef; wears: WearDef[]; you: You; set: SetId }) {
  const [run, setRun] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [half, setHalf] = useState(false);
  const [card, setCard] = useState(false);
  useEffect(() => endSlowTime, []);
  const start = () => {
    slowTime(half ? 0.5 : 1);
    setRun((n) => n + 1);
    setPlaying(true);
  };
  const done = useCallback(() => {
    setPlaying(false);
    endSlowTime();
  }, []);
  const queue = useMemo(() => {
    if (set === 'current') return unlockQueue(award, you);
    return wears.map((w) => unlockCard({ key: w.id, name: w.name, slot: 'frame', rarity: award.rarity, how: award.how, kicker: `${studioName(award)} · ${w.slot.split(' · ')[0]}`, face: <div className="grid size-full place-items-center overflow-hidden">{w.art}</div> }));
  }, [set, award, you, wears]);
  return (
    <section className="grid gap-4 md:grid-cols-[minmax(0,330px)_minmax(0,1fr)]" data-studio-section="Unlock">
      <div className="min-w-0">
        <Scaled w={390} h={844} maxH={620} className="rounded-[28px] border border-white/15 bg-[#070D1F]">
          <div className="relative size-full overflow-hidden" style={{ transform: 'translateZ(0)' }} data-studio-phone>
            {playing ? (
              <CompletionMoment key={run} award={award} you={you} onDone={done} respec={set === 'v3' ? (b) => v3Spec(award, you, b) : set === 'v5' ? (b) => v5Spec(award, you, b) : undefined} />
            ) : (
              <div className="grid size-full place-items-center p-8 text-center">
                <div>
                  <AwardIcon award={award} />
                  <p className="mt-4 text-[22px] font-extrabold uppercase">{studioName(award)}</p>
                  <p className="mt-2 text-[15px] text-white/60">{run ? 'Played. Press Replay to watch again.' : 'Press Play unlock'}</p>
                </div>
              </div>
            )}
          </div>
        </Scaled>
      </div>
      <div className="min-w-0">
        <h2 className="text-[13px] font-extrabold uppercase tracking-[0.14em]">Unlock</h2>
        <p className="mb-3 mt-0.5 text-[11px] leading-snug text-white/50">The award’s own moment, the second you complete it (in a 390 × 844 phone). Escape or Skip stops it.</p>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={start} disabled={playing} className="inline-flex h-12 items-center gap-2 rounded-full bg-brand-yellow px-6 text-[13px] font-extrabold uppercase tracking-wide text-[#0E1B3D] disabled:opacity-50" data-studio-play>
            {run ? <RotateCcw className="size-4" strokeWidth={2.6} /> : <PlayIcon className="size-4" strokeWidth={2.6} />} {run ? 'Replay' : 'Play unlock'}
          </button>
          <button type="button" onClick={() => setHalf((h) => !h)} aria-pressed={half} disabled={playing} className={cn('inline-flex h-12 items-center rounded-full px-5 text-[12px] font-extrabold uppercase', half ? 'bg-white text-[#0E1B3D]' : 'bg-white/10 text-white/75')} data-studio-speed>
            {half ? '0.5× speed' : '1× speed'}
          </button>
          {queue.length > 0 && (
            <button type="button" onClick={() => setCard(true)} className="inline-flex h-12 items-center rounded-full bg-white/10 px-5 text-[12px] font-extrabold uppercase text-white/80 hover:bg-white/15" data-studio-card>
              Shared unlock card
            </button>
          )}
        </div>
        <ul className="mt-3 space-y-1 text-[11.5px] leading-snug text-white/55">
          <li>Speed: set it before Play; half speed slows the whole moment, timers included.</li>
          <li>Shared unlock card: the one card every single item plays (full screen in the app, so here too).</li>
          {set === 'v5' && <li>v5: last notch, the reward’s own beat, tag sewn, one summary listing the v5 rewards. Page crest and GOAT keep today’s moment.</li>}
          {set === 'v3' && <li>v3: same structure as today (last notch, the hero’s own beat, tag sewn, one summary), with the v3 hero’s beat and summary.</li>}
        </ul>
      </div>
      {card && <UnlockMoment queue={queue} owner={you.look} onDone={() => setCard(false)} />}
    </section>
  );
}

/* ── collection ───────────────────────────────────────────────────────── */

const asCollectible = (w: WearDef, award: AwardDef, owned: boolean): Collectible => ({ ...unlockCard({ key: w.id, name: w.name, slot: 'frame', rarity: award.rarity, how: '', kicker: '', face: null }).item, owned });

function CollectionTiles({ award, wears }: { award: AwardDef; wears: WearDef[] }) {
  if (wears.length === 0) return <p className="text-[12px] text-white/50">Nothing in the Collection for this award.</p>;
  return (
    <div className="space-y-3 font-poppins" data-studio-collection>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
        {wears.map((w) => {
          const c = asCollectible(w, award, true);
          return (
            <div key={w.id} className={cn('flex min-w-0 flex-col gap-1.5 rounded-[12px] bg-white/[0.035] p-2', c.iconic && 'ring-1 ring-inset ring-[#E9C85B]/50')} data-studio-tile="owned">
              <span className="relative block aspect-square">
                <span className="absolute inset-[6%] grid place-items-center overflow-hidden [&>*]:max-h-full [&>*]:max-w-full">{w.art}</span>
                <span className="absolute right-0 top-0 flex size-4 items-center justify-center rounded-full bg-brand-yellow text-surface-page"><Check className="size-2.5" strokeWidth={3} /></span>
              </span>
              <span className="line-clamp-2 min-h-[2.4em] text-[11.5px] font-bold leading-tight text-white">{w.name}</span>
              <span className="flex items-center gap-1.5"><TierTag c={c} className="text-[9.5px]" /></span>
            </div>
          );
        })}
      </div>
      <div className="divide-y divide-white/[0.06] rounded-[12px] bg-white/[0.02] px-3">
        {wears.map((w) => {
          const c = asCollectible(w, award, false);
          return (
            <div key={w.id} className="grid min-w-0 grid-cols-[52px_minmax(0,1fr)_auto] items-center gap-x-3 py-2.5" data-studio-tile="locked">
              <span className="relative size-[52px] overflow-hidden rounded-[10px] bg-white/[0.04]">
                <span className="absolute inset-[6%] grid place-items-center [&>*]:max-h-full [&>*]:max-w-full" style={{ filter: 'grayscale(0.8) brightness(0.72) contrast(1.05)' }}>{w.art}</span>
                <span className="absolute bottom-0.5 right-0.5 flex size-4 items-center justify-center rounded-full bg-black/60"><Lock className="size-2.5" /></span>
              </span>
              <span className="min-w-0">
                <span className="line-clamp-1 text-[13.5px] font-bold leading-tight text-white/90">{w.name}</span>
                <span className="mt-0.5 line-clamp-2 text-[12px] leading-snug text-white/60">{award.game ? 'Reach GOAT rank in Darts 501' : award.how}</span>
              </span>
              <TierTag c={c} className="text-right" />
            </div>
          );
        })}
      </div>
      <p className="text-[11px] text-white/40">Award rewards have no item sheet of their own: tapping one opens its cabinet row on the profile.</p>
    </div>
  );
}

/* ── profile ──────────────────────────────────────────────────────────── */

function ProfileView({ award, wears, w, you, set }: { award: AwardDef; wears: WearDef[]; w: Worn; you: You; set: SetId }) {
  return (
    <div className="grid gap-4 md:grid-cols-[auto_minmax(0,1fr)]" data-studio-profile>
      <div className="flex items-start gap-4 rounded-[16px] bg-white/[0.035] p-3">
        <CompletionCard frame={<FrameOf w={w} nick={you.nick} />} look={you.look} tierLabel="Legend" rpLabel={`${RP}RP`} figure={<FigureOf w={w} you={you} className="w-full" />} className="w-[132px] md:w-[150px]" />
        <div className="min-w-0 pt-1">
          <NameLine w={w} you={you} size={20} />
          <p className="mt-1.5 text-[11px] font-semibold text-white/55">Argentina · Atlético Aurora</p>
          <ProfileExtras w={w} you={you} className="mt-3" />
        </div>
      </div>
      <div className="min-w-0 rounded-[16px] bg-white/[0.035] p-3">
        <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/45">Cabinet · Season 3</p>
        <div className="mt-2 flex items-center gap-3 rounded-[12px] bg-white/[0.06] p-2.5" data-studio-cabinet-row>
          <span className="grid size-12 shrink-0 place-items-center rounded-[10px] bg-[#0E1B3D] p-1"><AwardIcon award={award} /></span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[14px] font-extrabold uppercase">{studioName(award)}</span>
            <span className="block text-[11px] text-[#7BE08F]">Earned · 14 Feb 2027</span>
          </span>
        </div>
        <ul className="mt-2 flex flex-wrap gap-1.5">
          {wears.map((x) => <li key={x.id} className="rounded-full bg-white/10 px-2.5 py-1 text-[10.5px] font-bold text-white/80">{x.name}</li>)}
        </ul>
        {set === 'v5' && <V5Shelf w={w} you={you} />}
      </div>
    </div>
  );
}

/* ── showdown ─────────────────────────────────────────────────────────── */

function ShowdownFor({ w, you, vertical }: { w: Worn; you: You; vertical: boolean }) {
  const loadout = useMemo(() => loadoutOf(w, you), [w, you]);
  return (
    <ShowdownV2
      wrapperClassName="h-full"
      design="a"
      variant={vertical ? 'vertical' : 'horizontal'}
      playerUsername={you.nick}
      playerAvatar="avatar-1"
      opponentUsername="ZORVIK_11"
      opponentAvatar="avatar-2"
      matchType="ranked"
      onComplete={noop}
      playerInfo={{ username: you.nick, avatar: 'avatar-1', avatarCustomization: you.look, rankPoints: RP, tier: 'Legend', countryCode: 'AR', recentForm: ['W', 'W', 'L'], pingMs: 62, favoriteClub: YOU_CLUB }}
      opponentInfo={{ username: 'ZORVIK_11', avatar: 'avatar-2', avatarCustomization: { skin: 'skin_male_dark', jersey: 'jersey_red', hair: 'hair_short_twists' }, rankPoints: 6120, tier: 'World-Class', countryCode: 'GE', recentForm: ['W', 'L', 'W'], pingMs: 71, favoriteClub: OPP_CLUB }}
      playerLoadout={loadout}
      opponentLoadout={OPPONENT}
      gameMode="Quiz Match · Ranked"
    />
  );
}

function ShowdownViews({ w, you, k }: { w: Worn; you: You; k: string }) {
  const [n, setN] = useState(0);
  return (
    <div className="space-y-4" data-studio-showdown>
      <button type="button" onClick={() => setN((x) => x + 1)} className="inline-flex h-8 items-center gap-1.5 rounded-full bg-white/10 px-3 text-[11px] font-bold uppercase hover:bg-white/15" data-studio-replay-intro>
        <RotateCcw className="size-3" /> Replay intro
      </button>
      <Scaled w={1280} h={720} maxH={560} className="rounded-[14px]">
        <ShowdownFor key={`w${k}${n}`} w={w} you={you} vertical={false} />
      </Scaled>
      <div className="w-full max-w-[340px]">
        <Scaled w={390} h={844} maxH={600} className="rounded-[28px] border border-white/15">
          <ShowdownFor key={`p${k}${n}`} w={w} you={you} vertical />
        </Scaled>
      </div>
    </div>
  );
}

function ResultPhoneFrame({ children }: { children: ReactNode }) {
  return (
    <Scaled w={390} h={844} maxH={600} className="rounded-[28px] border border-white/15">
      <div className="relative size-full overflow-hidden" style={{ transform: 'translateZ(0)' }}>{children}</div>
    </Scaled>
  );
}

/* ── other places ─────────────────────────────────────────────────────── */

function Place({ title, where, children }: { title: string; where: string; children: ReactNode }) {
  return (
    <div className="min-w-0" data-studio-place={title}>
      <p className="text-[11px] font-extrabold uppercase tracking-[0.1em]">{title}</p>
      <p className="mb-1.5 text-[10.5px] leading-snug text-white/45">{where}</p>
      {children}
    </div>
  );
}

function OtherPlaces({ w, you, wears, award }: { w: Worn; you: You; wears: WearDef[]; award: AwardDef }) {
  const plain: Worn = {};
  const other = { ...you, nick: 'LUMA_77', look: { skin: 'skin_female_light', jersey: 'jersey_blue', hair: 'hair_long_straight' } } as You;
  return (
    <div className="grid gap-5 sm:grid-cols-2" data-studio-other>
      <Place title="Leaderboard row" where="Every leaderboard: game ranks, season races, the friends board">
        <ol className="overflow-hidden rounded-[14px] bg-white/[0.035]">
          {[{ r: 1, x: other, ww: plain, rp: 9410 }, { r: 2, x: you, ww: w, rp: RP }, { r: 3, x: { ...other, nick: 'KIRO_09' } as You, ww: plain, rp: 2790 }].map((row) => (
            <li key={row.r} className={cn('flex items-center gap-3 px-3 py-2', row.x === you && 'bg-white/[0.07]')}>
              <span className="w-4 text-center text-[13px] font-extrabold tabular-nums text-white/70">{row.r}</span>
              <MiniCard w={row.ww} you={row.x} width={40} />
              <span className="min-w-0 flex-1"><NameLine w={row.ww} you={row.x} size={13} /></span>
              <span className="text-[12px] font-extrabold tabular-nums text-brand-yellow">{row.rp.toLocaleString('en')} RP</span>
            </li>
          ))}
        </ol>
      </Place>
      <Place title="In-game seat · HUD" where="The match HUD at the top of every 1v1 game">
        <div className="flex items-center gap-2 rounded-[14px] bg-[#0B1530] p-2.5">
          <MiniCard w={w} you={you} width={44} />
          <span className="min-w-0 flex-1"><NameLine w={w} you={you} size={12} /></span>
          <span className="text-center"><span className="block text-[20px] font-extrabold tabular-nums leading-none">3 – 1</span><span className="mt-0.5 block text-[9px] font-bold uppercase tracking-[0.14em] text-white/45">Q 5 / 10</span></span>
          <span className="min-w-0 flex-1 text-right"><span className="block truncate text-[12px] font-extrabold uppercase">ZORVIK_11</span></span>
          <MiniCard w={plain} you={other} width={44} />
        </div>
      </Place>
      <Place title="Friends · search row" where="Friends list, search results and challenge invites">
        <ul className="divide-y divide-white/[0.06] rounded-[14px] bg-white/[0.035]">
          {[{ x: you, ww: w, s: 'Online · in Darts 501' }, { x: other, ww: plain, s: 'Last seen 2 h ago' }].map((row) => (
            <li key={row.x.nick} className="flex items-center gap-3 px-3 py-2">
              <MiniCard w={row.ww} you={row.x} width={36} />
              <span className="min-w-0 flex-1"><NameLine w={row.ww} you={row.x} size={13} /><span className="block text-[11px] text-white/45">{row.s}</span></span>
              <span className="rounded-full bg-white/10 px-3 py-1.5 text-[10.5px] font-bold uppercase">{row.x === you ? 'Challenge' : 'Add'}</span>
            </li>
          ))}
        </ul>
      </Place>
      <Place title="Locker · store tile" where="Locker picker for that slot (owned, equip) · the store and other players see it locked">
        <div className="grid grid-cols-2 gap-2">
          {wears.slice(0, 1).flatMap((x) => [true, false].map((owned) => (
            <div key={`${x.id}${owned}`} className={cn('flex min-w-0 flex-col items-center gap-1.5 rounded-[14px] p-2.5', owned ? 'bg-white/[0.06]' : 'bg-white/[0.025]')} data-studio-locker={owned ? 'owned' : 'locked'}>
              <span className="grid h-[84px] w-full place-items-center overflow-hidden [&>*]:max-h-full [&>*]:max-w-full" style={owned ? undefined : { filter: 'grayscale(1)', opacity: 0.5 }}>{x.art}</span>
              <span className="w-full truncate text-center text-[11px] font-bold">{x.name}</span>
              {owned ? <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[10px] font-bold uppercase text-[#0E1B3D]"><Check className="size-3" />Equipped</span>
                : <span className="inline-flex max-w-full items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-bold text-white/70"><LockIcon className="size-3 shrink-0" /><span className="truncate">{studioName(award)}</span></span>}
            </div>
          )))}
        </div>
      </Place>
      <Place title="Chat · notification toast" where="None exists today: the shared unlock card is the only in-app notice">
        <p className="rounded-[12px] bg-white/[0.03] px-3 py-2 text-[11.5px] text-white/50">No toast or chat message for awards in the app yet.</p>
      </Place>
    </div>
  );
}

/* ── presets ──────────────────────────────────────────────────────────── */

function Presets({ preset, set, onPick }: { preset: Preset | null; set: SetId; onPick: (p: Preset | null) => void }) {
  return (
    <section className="rounded-[16px] bg-white/[0.035] p-3" data-studio-presets>
      <h2 className="text-[13px] font-extrabold uppercase tracking-[0.14em]">Stacked player</h2>
      <p className="mb-2.5 mt-0.5 text-[11px] text-white/50">Apply a whole player’s rewards ({set === 'v5' ? 'v5' : set === 'v3' ? 'v3 proposal' : 'current set'}) to every surface above.</p>
      <div className="flex flex-wrap gap-2">
        {PRESETS.map((p) => (
          <button key={p.id} type="button" onClick={() => { onPick(preset === p.id ? null : p.id); window.scrollTo({ top: 0, behavior: 'smooth' }); }} aria-pressed={preset === p.id}
            className={cn('rounded-full px-4 py-2 text-[12px] font-extrabold uppercase', preset === p.id ? 'bg-[#FFE500] text-[#0E1B3D]' : 'bg-white/10 text-white/80 hover:bg-white/15')} data-studio-preset={p.id}>
            {p.name}
          </button>
        ))}
      </div>
    </section>
  );
}

'use client';

/**
 * Season rewards (/dev/awards?tab=rewards): every during-season completion award by family, in the order you reach
 * them, each with what it asks in plain words and every reward drawn with its real art and where it shows. Play
 * unlock opens the award's own moment; frames link to "Frames on every screen". Then the results, given once at the
 * season close. Invented player and content only.
 */

import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { useSearchParams } from 'next/navigation';
import { ArrowRight, Play as PlayIcon } from 'lucide-react';
import { FixedLocaleProvider } from '@/contexts/LocaleContext';
import { RarityDot } from '@/features/store/rarity';
import { cn } from '@/lib/utils';
import { AWARDS, GOAT_GAMES, awardById, type AwardDef } from '../catalog';
import { GameItem } from '../ceremony/art';
import { useCompletedPage } from '../ceremony/album';
import { specOf } from '../ceremony/completion';
import { useYou, type You } from '../ceremony/figure';
import { AwardIcon } from '../ceremony/index';
import type { AlbumPage } from '../ceremony/album';
import { COMPLETION_ART } from '../profile/completion';
import { MomentPlayer, type Play } from '../moments/player';
import { PROPOSAL_NAME } from './proposal';
import { HeroGallery, Stacks, useV3 } from './v3';

type FamilyId = NonNullable<AwardDef['family']>;
const FAMILIES: { id: FamilyId; name: string; line: string; ids: string[] }[] = [
  { id: 'album', name: 'Shmanini album', line: 'Stick stickers: each page, then the whole album, then the Extras', ids: ['album-page', 'collector', 'all-extras'] },
  { id: 'games', name: 'Games', line: 'Reach GOAT rank in a game; three games, then all ten', ids: ['goat', 'treble', 'grand-slam'] },
  { id: 'cabinet', name: 'Cabinet', line: 'Badges and titles: the 100 seal on the way to every badge; every title', ids: ['hall-of-famer', 'complete-cabinet', 'every-title'] },
  { id: 'everyday', name: 'Every day', line: 'Play every day of the season', ids: ['ever-present'] },
  { id: 'locker', name: 'Locker', line: 'Fill every locker slot', ids: ['full-locker'] },
  { id: 'road', name: 'Season Road', line: 'Finish the road', ids: ['road-complete'] },
  { id: 'capstone', name: 'Capstone', line: 'Every award above in one season', ids: ['perfect-season'] },
];
const RESULTS = AWARDS.filter((a) => a.when === 'close' || a.when === 'era');

export function RewardsTab() {
  const you = useYou();
  const page = useCompletedPage();
  const q = useSearchParams();
  const [view, setView] = useState<'current' | 'v3'>(() => (q.get('view') === 'v3' ? 'v3' : 'current'));
  useEffect(() => {
    const url = new URL(window.location.href);
    url.searchParams.set('tab', 'rewards');
    if (view === 'v3') url.searchParams.set('view', 'v3');
    else url.searchParams.delete('view');
    window.history.replaceState(null, '', url);
  }, [view]);
  const v3 = view === 'v3';
  const proposal = useV3();
  const [play, setPlay] = useState<{ n: number; play: Play } | null>(null);
  const run = (p: Play) => setPlay({ n: Date.now(), play: p });
  const close = useCallback(() => setPlay(null), []);
  return (
    <FixedLocaleProvider locale="en">
      <div className="mx-auto max-w-[980px] px-4 pb-16 pt-5 md:px-6" data-rewards-tab>
        <header className="max-w-[640px]">
          <h1 className="text-[22px] font-extrabold uppercase leading-tight">Season 3 rewards</h1>
          <p className="mt-1 text-[13px] leading-snug text-white/60">
            What you can complete during the season, family by family, and exactly what each one gives you. Everything here unlocks the moment you finish it. Results come after, at the season close.
          </p>
        </header>
        <div className="mt-4 inline-flex rounded-full bg-white/10 p-0.5" role="group" aria-label="Reward set" data-rewards-view>
          {(['current', 'v3'] as const).map((v) => (
            <button key={v} type="button" onClick={() => setView(v)} aria-pressed={view === v} className={cn('rounded-full px-4 py-1.5 text-[11px] font-extrabold uppercase', view === v ? 'bg-white text-[#0E1B3D]' : 'text-white/70')} data-view={v}>
              {v === 'current' ? 'Current' : PROPOSAL_NAME}
            </button>
          ))}
        </div>
        {v3 && (
          <div className="mt-3 rounded-[14px] border-2 border-dashed border-[#FFB547]/70 bg-[#FFB547]/[0.08] px-3 py-2.5" data-v3-banner>
            <p className="text-[12px] font-black uppercase tracking-[0.12em] text-[#FFB547]">Proposal, not decided</p>
            <p className="mt-0.5 text-[12px] leading-snug text-white/75">One hero reward per award, each in a different slot, so a stacked player looks unmistakably different. One completion frame (The Last Space). The game still runs today’s set.</p>
          </div>
        )}
        {FAMILIES.map((f) => (
          <section key={f.id} className="mt-7" data-reward-family={f.id}>
            <h2 className="text-[13px] font-extrabold uppercase tracking-[0.14em]">{f.name}</h2>
            <p className="mb-2.5 mt-0.5 text-[11px] text-white/50">{f.line}</p>
            <div className="space-y-2">
              {f.ids.map((id, i) => (
                <div key={id}>
                  {i > 0 && <Then />}
                  {v3 ? (
                    proposal.row(
                      id,
                      id === 'goat' ? <Head award={awardById(`goat-${GOAT_GAMES[0]!.id}`)!} title="GOAT in a game · ×10" how="Reach GOAT rank in a game's ranked (each of the 10 games, on its own)" /> : <Head award={awardById(id)!} milestone={awardById(id)!.milestone} />,
                      you,
                    ) ?? <p className="rounded-[12px] bg-white/[0.03] px-3 py-2 text-[11px] text-white/50">{awardById(id)!.name}: a milestone on the way to Full Cabinet, unchanged.</p>
                  ) : id === 'goat' ? (
                    <GoatRow you={you} page={page} onPlay={run} />
                  ) : (
                    <AwardRow award={awardById(id)!} you={you} page={page} onPlay={run} />
                  )}
                </div>
              ))}
            </div>
          </section>
        ))}
        {v3 && <HeroGallery you={you} />}
        {v3 && <Stacks you={you} />}
        <Results onPlay={run} />
      </div>
      {play && <MomentPlayer key={play.n} play={play.play} onClose={close} />}
      {v3 && proposal.modal(you)}
    </FixedLocaleProvider>
  );
}

function Then() {
  return (
    <div className="flex items-center gap-1.5 py-0.5 pl-4 text-[10px] font-bold uppercase tracking-[0.16em] text-white/35" aria-hidden>
      <ArrowRight className="size-3 rotate-90" /> then
    </div>
  );
}

function Card({ children, data }: { children: ReactNode; data: string }) {
  return (
    <article className="rounded-[16px] bg-white/[0.05] p-3 md:p-4" data-reward-award={data}>
      {children}
    </article>
  );
}

function Head({ award, title, how, milestone }: { award: AwardDef; title?: string; how?: string; milestone?: boolean }) {
  return (
    <div className="min-w-0">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="text-[16px] font-extrabold uppercase leading-tight">{title ?? award.name}</h3>
        {milestone && <span className="rounded-full border border-white/25 px-2 py-px text-[9px] font-bold uppercase text-white/60" data-milestone>Milestone · not an award</span>}
      </div>
      <p className="mt-1 text-[13px] font-semibold leading-snug text-white/85" data-requirement>{how ?? award.how}</p>
      <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-white/45">
        <RarityDot rarity={award.rarity} inline />
        Usually {award.perSeason} {award.perSeason === '1' ? 'player' : 'players'} a season
      </p>
    </div>
  );
}

function Actions({ award, onPlay, label = 'Play unlock' }: { award: AwardDef; onPlay: (p: Play) => void; label?: string }) {
  const cloth = award.id in COMPLETION_ART;
  return (
    <div className="mt-3 flex flex-wrap gap-2">
      <button type="button" onClick={() => onPlay({ kind: 'completion', award })} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-brand-yellow px-4 text-[11px] font-bold uppercase tracking-wide text-[#0E1B3D]" data-reward-play={award.id}>
        <PlayIcon className="size-3.5" strokeWidth={2.5} /> {label}
      </button>
      {cloth && (
        <a href={`?tab=everywhere&frame=completion:${award.id}`} className="inline-flex h-9 items-center rounded-full bg-white/10 px-4 text-[11px] font-bold uppercase tracking-wide hover:bg-white/15" data-reward-frame-link={award.id}>
          See frame everywhere
        </a>
      )}
    </div>
  );
}

/** One award: what it asks, then each reward with its art and where it shows. */
function AwardRow({ award, you, page, onPlay }: { award: AwardDef; you: You; page: AlbumPage | null; onPlay: (p: Play) => void }) {
  const spec = specOf(award, you, page);
  return (
    <Card data={award.id}>
      <Head award={award} milestone={award.milestone} />
      <ul className="mt-3 grid gap-2 sm:grid-cols-2">
        {spec.rewards.map((r) => (
          <li key={r.name} className="flex items-center gap-3 rounded-[12px] bg-black/20 py-2 pl-2 pr-3" data-reward-item={r.name}>
            <span className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-[10px] bg-white/[0.04] [&>*]:scale-[1.15]">{r.icon}</span>
            <span className="min-w-0">
              <span className="block text-[12.5px] font-extrabold uppercase leading-tight">{r.name}</span>
              <span className="mt-0.5 block text-[11px] leading-snug text-white/55">{r.where}</span>
            </span>
          </li>
        ))}
      </ul>
      <Actions award={award} onPlay={onPlay} label={award.milestone ? 'Play seal' : 'Play unlock'} />
    </Card>
  );
}

/** The ten GOAT awards in one row: each game's golden item; tap one to play its unlock. */
function GoatRow({ you, page, onPlay }: { you: You; page: AlbumPage | null; onPlay: (p: Play) => void }) {
  const first = awardById(`goat-${GOAT_GAMES[0]!.id}`)!;
  const where = specOf(first, you, page).rewards[0]?.where.replace(GOAT_GAMES[0]!.name, 'that game') ?? '';
  return (
    <Card data="goat">
      <Head award={first} title="GOAT in a game · ×10" how="Reach GOAT rank in a game's ranked (each of the 10 games, on its own)" />
      <p className="mt-2 text-[11px] leading-snug text-white/55">Each gives that game’s golden item · {where}</p>
      <ul className="mt-2.5 grid grid-cols-5 gap-1.5 sm:grid-cols-10">
        {GOAT_GAMES.map((g) => (
          <li key={g.id}>
            <button type="button" onClick={() => onPlay({ kind: 'completion', award: awardById(`goat-${g.id}`)! })} title={`${g.name} · ${g.item}`}
              className="flex w-full flex-col items-center gap-1 rounded-[10px] bg-black/20 p-1.5 hover:bg-white/[0.08]" data-goat-item={g.id}>
              <span className="grid aspect-square w-full place-items-center rounded-[8px] bg-[#E4B43C] p-[14%]"><GameItem game={g.id} /></span>
              <span className="w-full truncate text-center text-[8.5px] font-bold uppercase leading-tight text-white/70">{g.name}</span>
            </button>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-[10.5px] text-white/40">Tap an item to play that game’s unlock.</p>
    </Card>
  );
}

/** Results: given once at the season close (the era every 4th season), metal trophies, then the unlock card. */
function Results({ onPlay }: { onPlay: (p: Play) => void }) {
  return (
    <section className="mt-10 rounded-[18px] border border-[#D4AF37]/30 bg-[#D4AF37]/[0.04] p-3 md:p-4" data-reward-results>
      <h2 className="text-[13px] font-extrabold uppercase tracking-[0.14em] text-[#E9C85B]">After the season: results</h2>
      <p className="mb-3 mt-0.5 text-[11px] text-white/50">Decided once from the final standings and handed over at the Awards Night. Not completions: only the best get them.</p>
      <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {RESULTS.map((a) => (
          <li key={a.id}>
            <button type="button" onClick={() => onPlay({ kind: 'result', award: a })} className="flex w-full items-center gap-3 rounded-[12px] bg-white/[0.05] p-2 text-left hover:bg-white/[0.09]" data-result={a.id}>
              <span className={cn('grid size-14 shrink-0 place-items-center rounded-[10px] bg-[#0E1B3D] p-1.5')}><AwardIcon award={a} /></span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[12.5px] font-extrabold uppercase">{a.name}</span>
                <span className="line-clamp-2 block text-[11px] leading-snug text-white/60">{a.how}</span>
                <span className="mt-0.5 block text-[10px] font-bold uppercase tracking-wide text-white/40">{a.perSeason === '1' ? 'One player' : `${a.perSeason} players`}{a.when === 'era' ? ' · every 4 seasons' : ''}</span>
              </span>
              <PlayIcon className="size-4 shrink-0 text-white/50" />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

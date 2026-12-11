'use client';

/**
 * "You get it": every honour's moment. During-season awards unlock right away (the big feats with a short scene first),
 * every result is handed over on an Awards Night and lifted, then the shared unlock card. "Season 3 results" plays the
 * demo player's results in Awards Night order.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { BadgeCheck, Landmark, Milestone, Play, RotateCcw, Shirt, Trophy as TrophyIcon } from 'lucide-react';
import { AWARDS, DEMO_EARNED, GOAT_GAMES, awardById, type AwardDef, type GoatGame } from '@/features/awards/catalog';
import { tierLabel, type Tier } from '@/features/flair/catalog';
import { RARITY_DOT } from '@/features/store/rarity';
import { UnlockMoment } from '@/features/unlock/UnlockMoment';
import { cn } from '@/lib/utils';
import { TROPHIES } from '@/features/awards/art/trophies';
import { DayBand, LockerDoor, Seal100 } from '@/features/awards/art/completion';
import { AlbumCover, Cabinet, GameItem, HOLO, TrebleCrest } from './art';
import { trophyHold, useYou, type You } from './figure';
import { unlockQueue } from './faces';
import { HonourStage, honourLength, sceneOf } from './honours';
import { CompletionMoment } from './completion';

const DURING = AWARDS.filter((a) => a.when === 'season');
/** The during-season awards by completion family; a milestone (the "100" seal) sits last in its family and is no award. */
const FAMILIES: { id: NonNullable<AwardDef['family']>; name: string }[] = [
  { id: 'album', name: 'Shmanini album' },
  { id: 'games', name: 'Games' },
  { id: 'cabinet', name: 'Cabinet' },
  { id: 'everyday', name: 'Every day' },
  { id: 'locker', name: 'Locker' },
  { id: 'road', name: 'Season Road' },
  { id: 'capstone', name: 'Every award' },
];
const DURING_BY_FAMILY = FAMILIES.map((f) => ({
  ...f,
  list: DURING.filter((a) => a.family === f.id).sort((a, b) => Number(!!a.milestone) - Number(!!b.milestone) || a.level - b.level),
})).filter((f) => f.list.length > 0);
const AWARD_COUNT = DURING.filter((a) => !a.milestone).length;
const ERA = AWARDS.filter((a) => a.when === 'era');

/** Awards Night order (owner): Season Cups → Challenger → Nations → the positions → Breakthrough → Team → the Balls. */
const NIGHT: { title: string; ids: string[] }[] = [
  { title: 'Season Cups · No. 1 in each game', ids: GOAT_GAMES.map((g) => `cup-${g.id}`) },
  { title: 'Challenger · Nations', ids: ['challenger-cup', 'nations-globe'] },
  { title: 'Positions', ids: ['the-wall', 'playmaker', 'golden-glove', 'bronze-boot', 'silver-boot', 'golden-boot'] },
  { title: 'Breakthrough · Team of the Season', ids: ['breakthrough', 'team-of-season'] },
  { title: 'The Balls', ids: ['bronze-ball', 'silver-ball', 'golden-ball'] },
];
const NIGHT_GROUPS = NIGHT.map((g) => ({ title: g.title, list: g.ids.map((id) => awardById(id)).filter((a): a is AwardDef => !!a && a.when === 'close') }));
const NIGHT_ORDER = NIGHT.flatMap((g) => g.ids);
const RESULTS = AWARDS.filter((a) => a.when === 'close');
const unordered = RESULTS.filter((a) => !NIGHT_ORDER.includes(a.id));

/** The demo player's final rank in each game (invented): GOAT in the three games of their Treble. */
const DEMO_FINAL: Record<GoatGame, Tier> = {
  'darts-501': 'GOAT',
  tenable: 'GOAT',
  'tic-tac-toe': 'GOAT',
  'quiz-match': 'Legend',
  'what-minute': 'Legend',
  'football-draft': 'World-Class',
  'played-for-both': 'Captain',
  'name-chain': 'Captain',
  minesweeper: 'Key Player',
  'closest-wins': 'Starting11',
};

const SEASON_CLOSE = DEMO_EARNED.map((id) => awardById(id))
  .filter((a): a is AwardDef => !!a && a.when === 'close')
  .sort((a, b) => NIGHT_ORDER.indexOf(a.id) - NIGHT_ORDER.indexOf(b.id));

type Phase = 'intro' | 'complete' | 'honour' | 'card';
interface Run {
  id: number;
  list: AwardDef[];
  i: number;
  phase: Phase;
  close: boolean;
}

/** During-season awards play the completion unlock (one summary); results their Awards Night, then the card. */
const firstPhase = (a: AwardDef): Phase => (a.when === 'season' ? 'complete' : sceneOf(a) ? 'honour' : 'card');

export function CeremonyTab() {
  const you = useYou();
  const [picked, setPicked] = useState<string>('goat-darts-501');
  const [run, setRun] = useState<Run | null>(null);
  const [last, setLast] = useState<{ list: AwardDef[]; close: boolean } | null>(null);
  const award = awardById(picked)!;

  // Never resets (a run ending sets `run` to null), so a replay always gets a new key and a fresh moment.
  const runs = useRef(0);
  const start = (list: AwardDef[], close: boolean) => {
    setLast({ list, close });
    runs.current += 1;
    setRun({ id: runs.current, list, i: 0, phase: close ? 'intro' : firstPhase(list[0]!), close });
  };
  // Keyed to the run and the step it leaves, so a double fire (a tap and a timer) never skips the next one and a
  // callback from an older run (still exiting) never moves the new one.
  const advance = (id: number, from: Phase, at: number) =>
    setRun((r) => {
      if (!r || r.id !== id || r.phase !== from || r.i !== at) return r;
      if (r.phase === 'intro') return { ...r, phase: firstPhase(r.list[0]!) };
      if (r.phase === 'honour') return { ...r, phase: 'card' };
      if (r.phase === 'complete') {
        const next = r.i + 1;
        return next < r.list.length ? { ...r, i: next, phase: firstPhase(r.list[next]!) } : null;
      }
      const i = r.i + 1;
      return i < r.list.length ? { ...r, i, phase: firstPhase(r.list[i]!) } : null;
    });

  const current = run ? run.list[run.i]! : null;
  const queue = useMemo(() => (current && run?.phase === 'card' ? unlockQueue(current, you) : []), [current, run?.phase, you]);

  return (
    <div className="mx-auto max-w-[980px] px-4 pb-40 pt-5" data-ceremony>
      <header className="max-w-[640px]">
        <h1 className="text-[22px] font-extrabold uppercase leading-tight">The moment you get it</h1>
        <p className="mt-1 text-[13px] leading-snug text-white/60">Pick an honour and press Play. What you complete during the season unlocks there and then: its own moment, the tag sewn on your card, one summary. Results arrive once, at the Season 3 Awards Night: you receive the trophy, lift it, then get the card. Tap anywhere to skip.</p>
      </header>

      <section className="mt-6" data-group="season">
        <GroupHead title="During the season · unlocks right away" line={`${AWARD_COUNT} awards by family · complete one and it’s yours there and then · the 100-badge seal is a milestone, not an award`} />
        {DURING_BY_FAMILY.map((f) => (
          <div key={f.id} className="mt-4 first:mt-0" data-season-family={f.id}>
            <h3 className="mb-2 text-[10px] font-bold uppercase tracking-[0.2em] text-white/40">{f.name}</h3>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {f.list.map((a) => (
                <AwardRow key={a.id} award={a} active={a.id === picked} onPick={() => setPicked(a.id)} />
              ))}
            </div>
          </div>
        ))}
      </section>

      <section className="mt-8 rounded-[18px] border border-[#D4AF37]/30 bg-[#D4AF37]/[0.04] p-3 sm:p-4" data-group="close">
        <GroupHead title="Season 3 results" line="Decided once, from the final standings · Awards Night order · you receive the trophy, then lift it" gold />
        {[...NIGHT_GROUPS, ...(unordered.length ? [{ title: 'Other results', list: unordered }] : [])].map(({ title, list }) => (
          <div key={title} className="mt-4 first:mt-0" data-night-group={title}>
            <h3 className="mb-2 text-[10px] font-bold uppercase tracking-[0.2em] text-white/40">{title}</h3>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {list.map((a) => (
                <AwardRow key={a.id} award={a} active={a.id === picked} onPick={() => setPicked(a.id)} />
              ))}
            </div>
          </div>
        ))}
      </section>

      <section className="mt-8" data-group="era">
        <GroupHead title="Across seasons" line="Given at the close of every 4th season, only if deserved · its own short night" />
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {ERA.map((a) => (
            <AwardRow key={a.id} award={a} active={a.id === picked} onPick={() => setPicked(a.id)} />
          ))}
        </div>
      </section>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-surface-page/95 px-4 pb-[max(12px,env(safe-area-inset-bottom))] pt-3 backdrop-blur" data-ceremony-bar>
        <div className="mx-auto flex max-w-[980px] flex-wrap items-center gap-2">
          <div className="mr-auto min-w-0 basis-full sm:basis-0 sm:flex-1">
            <p className="truncate text-[13px] font-extrabold uppercase">{award.name}</p>
            <p className="truncate text-[11px] text-white/50">{barLine(award)}</p>
          </div>
          <button type="button" onClick={() => start([award], false)} className="flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-brand-yellow px-5 text-[12px] font-bold uppercase tracking-[0.08em] text-[#0E1B3D] hover:opacity-90 sm:flex-none" data-ceremony-play>
            <Play className="size-4" strokeWidth={2.5} /> Play
          </button>
          <button type="button" disabled={!last} onClick={() => last && start(last.list, last.close)} aria-label="Replay" className="flex h-11 items-center justify-center gap-2 rounded-full bg-white/10 px-4 text-[12px] font-bold uppercase tracking-[0.08em] hover:bg-white/15 disabled:opacity-40" data-ceremony-replay>
            <RotateCcw className="size-4" strokeWidth={2.5} /> <span className="hidden sm:inline">Replay</span>
          </button>
          <button type="button" onClick={() => start(SEASON_CLOSE, true)} className="flex h-11 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-white/10 px-4 text-[12px] font-bold uppercase tracking-[0.08em] hover:bg-white/15 sm:flex-none" data-ceremony-season>
            <TrophyIcon className="size-4" strokeWidth={2.5} /> Season 3 results ({SEASON_CLOSE.length})
          </button>
        </div>
      </div>

      <AnimatePresence>
        {run?.phase === 'intro' && <SeasonIntro key={`intro-${run.id}`} you={you} list={run.list} onDone={() => advance(run.id, 'intro', 0)} />}
        {run?.phase === 'honour' && current && <HonourStage key={`h-${run.id}-${run.i}`} award={current} you={you} onDone={() => advance(run.id, 'honour', run.i)} />}
        {run?.phase === 'complete' && current && <CompletionMoment key={`m-${run.id}-${run.i}`} award={current} you={you} onDone={() => advance(run.id, 'complete', run.i)} />}
      </AnimatePresence>
      <UnlockMoment key={run ? `c-${run.id}-${run.i}` : 'idle'} queue={queue} owner={you.look} onDone={() => run && advance(run.id, 'card', run.i)} />
      {run?.close && run.phase !== 'intro' && (
        <div className="pointer-events-none fixed left-4 top-4 z-[96] rounded-full bg-white/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-white/70" data-close-progress>
          Season 3 results · {run.i + 1} / {run.list.length}
        </div>
      )}
    </div>
  );
}

function AwardRow({ award, active, onPick }: { award: AwardDef; active: boolean; onPick: () => void }) {
  const dot = award.rarity === 'starter' ? '#9AA4B2' : RARITY_DOT[award.rarity];
  return (
    <button
      type="button"
      onClick={onPick}
      aria-pressed={active}
      className={cn('flex min-h-[60px] w-full min-w-0 items-center gap-3 rounded-[14px] px-3 py-2 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-white/60', active ? 'bg-white text-[#0E1B3D]' : 'bg-white/[0.06] hover:bg-white/10')}
      data-award={award.id}
    >
      <span className={cn('grid size-11 shrink-0 place-items-center rounded-[10px] p-1', active ? 'bg-[#0E1B3D]' : 'bg-[#0E1B3D]/70')}>
        <AwardIcon award={award} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5">
          <span className="truncate text-[13px] font-extrabold uppercase">{award.name}</span>
          {award.proposal && <span className={cn('shrink-0 rounded-full px-1.5 py-px text-[8px] font-bold uppercase', active ? 'bg-[#0E1B3D]/10' : 'bg-white/10 text-white/60')}>idea</span>}
          {award.milestone && <span className={cn('shrink-0 rounded-full border px-1.5 py-px text-[8px] font-bold uppercase', active ? 'border-[#0E1B3D]/30' : 'border-white/25 text-white/60')} data-milestone>Milestone</span>}
        </span>
        <span className={cn('mt-0.5 flex items-center gap-1.5 text-[11px]', active ? 'text-[#0E1B3D]/65' : 'text-white/50')}>
          <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: dot }} />
          <span className="truncate">{award.how}</span>
        </span>
      </span>
    </button>
  );
}

function barLine(a: AwardDef) {
  if (a.when === 'season') return a.milestone ? 'During the season · a 1.5 s seal on your badge list, then the summary' : 'During the season · a 6 s unlock, then one summary';
  const ms = honourLength(a);
  const moment = ms ? `${(ms / 1000).toFixed(1)} s moment, then the card` : 'the shared card';
  if (a.when === 'close') return `Season 3 result · Awards Night ${moment}`;
  if (a.when === 'era') return `Season 3–6 · the era · ${moment}`;
  return `During the season · unlocks right away · ${moment}`;
}

export function AwardIcon({ award }: { award: AwardDef }) {
  if (award.trophy) {
    const { trophy, metal, plate, spot } = trophyHold(award);
    const { Component } = TROPHIES[trophy];
    return <Component metal={metal} plate={plate} spot={spot} className="h-full" />;
  }
  if (award.game) return <GameItem game={award.game} />;
  const gold = 'size-6 text-[#D4AF37]';
  switch (award.id) {
    case 'album-page':
      return (
        <span className="grid h-full w-[74%] grid-cols-2 content-center gap-[3px] rounded-[3px] bg-[#F4EFE2] p-[3px]">
          {['#1645FF', '#FB3101', '#38B60E', '#FFE500'].map((c) => (
            <span key={c} className="aspect-[3/4] rounded-[2px]" style={{ backgroundColor: c }} />
          ))}
        </span>
      );
    case 'collector':
      return <AlbumCover className="h-full w-[78%]" />;
    case 'all-extras':
      return <span className="block h-full w-[72%] rounded-[4px]" style={{ background: HOLO }} />;
    case 'hall-of-famer':
      return <Seal100 className="h-full" />;
    case 'complete-cabinet':
      return <Cabinet />;
    case 'treble':
      return <TrebleCrest stars={3} />;
    case 'grand-slam':
      return <Shirt className={gold} strokeWidth={2.2} />;
    case 'every-title':
      return <BadgeCheck className={gold} strokeWidth={2.2} />;
    case 'full-locker':
      return <LockerDoor name="" className="h-full" />;
    case 'road-complete':
      return <Milestone className={gold} strokeWidth={2.2} />;
    case 'perfect-season':
      return <Landmark className={gold} strokeWidth={2.2} />;
    case 'ever-present':
      return <DayBand days={120} className="w-full" />;
    default:
      return <TrophyIcon className={gold} strokeWidth={2.2} />;
  }
}

function GroupHead({ title, line, gold = false }: { title: string; line: string; gold?: boolean }) {
  return (
    <div className="mb-3">
      <h2 className={cn('text-[13px] font-extrabold uppercase tracking-[0.14em]', gold ? 'text-[#E9C85B]' : 'text-white')}>{title}</h2>
      <p className="mt-0.5 text-[11px] text-white/50">{line}</p>
    </div>
  );
}

/** "Season 3 is over": your final rank in every game, then the results play (tap starts them sooner). */
function SeasonIntro({ you, list, onDone }: { you: You; list: AwardDef[]; onDone: () => void }) {
  const reduce = useReducedMotion();
  const done = useRef(onDone);
  useEffect(() => void (done.current = onDone));
  useEffect(() => {
    const id = window.setTimeout(() => done.current(), 3400);
    return () => window.clearTimeout(id);
  }, []);
  return (
    <motion.div className="fixed inset-0 z-[90] flex flex-col items-center justify-center bg-[#070D1F] px-6 text-center font-poppins" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onDone} role="dialog" aria-modal="true" aria-label="Season 3 results" data-season-intro>
      <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#E9C85B]">Season 3 is over</p>
      <h2 className="mt-1 text-[28px] font-extrabold uppercase leading-tight">Your results</h2>
      <p className="mt-0.5 text-[12px] font-semibold uppercase tracking-[0.12em] text-white/50">{you.nick} · final rank per game</p>
      <ol className="mt-5 w-full max-w-[320px] space-y-1">
        {GOAT_GAMES.map((g, i) => {
          const tier = DEMO_FINAL[g.id];
          const goat = tier === 'GOAT';
          return (
            <motion.li key={g.id} className="flex h-7 items-center justify-between rounded-[8px] px-3 text-[12px] font-bold" style={{ backgroundColor: goat ? 'rgba(212,175,55,0.16)' : 'rgba(255,255,255,0.05)' }} initial={reduce ? false : { x: -16, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 0.2 + i * 0.07 }} data-final-rank={g.id}>
              <span className="truncate text-white/80">{g.name}</span>
              <span className="shrink-0 uppercase" style={{ color: goat ? '#D4AF37' : 'rgba(255,255,255,0.6)' }}>
                {tierLabel(tier)}
              </span>
            </motion.li>
          );
        })}
      </ol>
      <motion.p className="mt-5 text-[13px] text-white/70" initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.1 }}>
        {list.length} honours to collect
      </motion.p>
      <button type="button" autoFocus onClick={(e) => (e.stopPropagation(), onDone())} className="mt-4 h-10 rounded-full px-5 text-[11px] font-bold uppercase tracking-[0.2em] text-white/45 hover:text-white">
        Tap to start
      </button>
    </motion.div>
  );
}

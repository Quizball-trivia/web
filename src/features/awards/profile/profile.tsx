'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Check, ChevronDown, ChevronRight, Lock, Pencil, Trophy as TrophyIcon, X } from 'lucide-react';

import { CountryFlag } from '@/components/CountryFlag';
import { DayBand, HoloSticker, WovenTitleLabel } from '@/features/awards/art/completion';
import { MarbleSeal } from '@/features/awards/art/completion/marks';
import { useModalFocus } from '../ceremony/modal';
import { HonourCard, heldFromAward } from '@/features/awards/card/HonourCard';
import type { FrameRef } from '@/features/flair/FlairFrame';
import { PlayerTitle } from '@/features/flair/PlayerTitle';
import type { Tier } from '@/features/flair/catalog';
import { card, Label, poppins, Thumb, TierTag } from '@/features/profile/season3/sections';
import { StadiumPicture } from '@/features/stadiums/StadiumPicture';
import { RarityDot } from '@/features/store/rarity';
import { AvatarFullBody } from '@/features/zone-match/AvatarFullBody';
import { cn } from '@/lib/utils';
import type { AvatarCustomization } from '@/types/game';
import { AWARDS, awardById, type AwardDef, type AwardItem } from '../catalog';
import { HoldingTrophy } from '../art/HoldingTrophy';
import { GOLD_BOOTS, ItemToken, ResultTrophy, Statue, plateOf, trophyIdOf } from './art';
import { CompletionArt, CompletionCabinet, DaySleeve, SEASON_DAYS, isCompletionFrame, profileFrameOverride } from './completion';
import {
  ALBUM, DEMO_CLUB, DEMO_LOOK, GAME_SLUG, GRAND_SLAM_JERSEY, NICK, PROGRESS, RANKS, RESULT_IDS, SEASON_CLOSE, SHELVES, STANDINGS,
  STICKERS, WORN_BY_KIND, frameOf, gameDef, isResult, metalOf, oneOfText, titleOf, wonOn,
  type DemoRank, type Loadout, type Mode, type Phase, type View, type Worn,
} from './data';

const GOLD = '#D4AF37';
const RARITY_NAME: Record<string, string> = { common: 'Common', rare: 'Rare', epic: 'Epic', legendary: 'Legendary', iconic: 'Iconic' };
const sectionNote = 'font-poppins text-[11px] font-bold uppercase tracking-wide text-white/40';

export interface Ctx {
  mode: Mode;
  view: View;
  phase: Phase;
  earned: Set<string>;
  loadout: Loadout;
  setLoadout: (fn: (l: Loadout) => Loadout) => void;
  open: (id: string) => void;
  /** The completed album page (the album's first page, as loaded at runtime): its crest. */
  page: { code: string; name?: string; color: string; hem?: string };
  /** The album's 12 pages for the crest row (as loaded; the invented album until then). */
  pages: { code: string; name?: string; color: string }[];
}

const isSelf = (c: Ctx) => c.view === 'self';
const lookOf = (l: Loadout): AvatarCustomization => (l.worn.includes('kit') ? { ...DEMO_LOOK, jersey: GRAND_SLAM_JERSEY } : DEMO_LOOK);
const shortName = (a: AwardDef) => (a.game ? gameDef(a.game).name : a.name);
/** The trophy in hand, only while it is actually won in the state shown. */
const heldAward = (c: Ctx) => (c.loadout.hold && c.earned.has(c.loadout.hold) ? awardById(c.loadout.hold) ?? null : null);

/** The figure as the profile wears it (golden boots, armband, golden kit), holding a results trophy if one is picked. */
function Figure({ loadout, hold, className }: { loadout: Loadout; hold?: AwardDef | null; className?: string }) {
  const boots = loadout.worn.includes('boots') ? GOLD_BOOTS : undefined;
  const band = loadout.worn.includes('armband');
  const trophy = hold ? trophyIdOf(hold) : undefined;
  if (hold && trophy) {
    return <HoldingTrophy look={lookOf(loadout)} trophy={trophy} metal={hold.metal} plate={plateOf(hold)} spot={9} mode="chest" className={className} bootColors={boots} wear={band ? <DaySleeve held /> : undefined} />;
  }
  return <AvatarFullBody customization={lookOf(loadout)} bootColors={boots} upperOverlay={band ? <DaySleeve /> : undefined} className={className} />;
}

/**
 * The profile card: the shared HonourCard, a completion frame drawn through `frameOverride`. With Full Locker's door
 * worn, the card swings out like a locker door each time it changes.
 */
function ProfileCard({ c, tierLabel, rpLabel, tier }: { c: Ctx; tierLabel: string; rpLabel?: string; tier: Tier }) {
  const { loadout } = c;
  const reduce = useReducedMotion();
  const override = profileFrameOverride(c);
  const frame: FrameRef = (!isCompletionFrame(loadout.frame) && frameOf(loadout.frame)) || { kind: 'tier', tier };
  const hold = heldAward(c);
  const band = loadout.worn.includes('armband');
  const card = (
    <HonourCard frame={frame} frameOverride={override ?? undefined} look={DEMO_LOOK} tierLabel={tierLabel} rpLabel={rpLabel} hold={hold ? heldFromAward(hold) : null}
      boots={loadout.worn.includes('boots') ? 'gold' : null} kit={loadout.worn.includes('kit')} sleeve={band ? <DaySleeve held={!!hold} /> : undefined} className="w-[120px] md:w-[150px]" />
  );
  if (!loadout.locker || !c.earned.has('full-locker')) return card;
  return (
    <div style={{ perspective: 760 }} data-card-locker>
      <motion.div key={`${loadout.frame}-${loadout.title}`} style={{ transformOrigin: 'left center' }}
        initial={reduce ? { opacity: 0 } : { rotateY: -86 }} animate={reduce ? { opacity: 1 } : { rotateY: [-86, 12, -4, 0] }}
        transition={reduce ? { duration: 0.2 } : { delay: 0.2, duration: 0.95, times: [0, 0.55, 0.8, 1], ease: 'easeOut' }}>
        {card}
      </motion.div>
    </div>
  );
}

/** A banner on the stand behind the goal: the Golden Ball names a stand after you. */
function StandName({ className }: { className?: string }) {
  return (
    <div className={cn('pointer-events-none absolute flex items-center justify-center rounded-[3px] px-2 font-poppins font-black uppercase leading-none tracking-[0.08em] text-[#3A2A00]', className)}
      style={{ background: GOLD, boxShadow: 'inset 0 -3px 0 #A8740F' }} data-stand-name>
      The {NICK} End
    </div>
  );
}

const WORN_LABEL: Record<Worn, { label: string; kind: AwardItem['kind'] }> = {
  boots: { label: 'Golden boots', kind: 'boots' },
  armband: { label: 'Ever-present', kind: 'armband' },
  kit: { label: 'Golden kit', kind: 'kit' },
  gloves: { label: 'Golden gloves', kind: 'gloves' },
};

function BestChip({ row, cup }: { row: DemoRank; cup: boolean }) {
  return (
    <span className="inline-flex h-10 max-w-full items-center gap-2 rounded-full bg-white/[0.07] pl-1.5 pr-3.5 font-poppins text-[12px] font-bold uppercase leading-none tracking-wide text-white" data-profile-best>
      <Thumb slug={GAME_SLUG[row.game]} className="size-7 rounded-full" />
      {row.tier && <TierTag tier={row.tier} size="size-4" className="shrink-0 text-[12px] leading-none" />}
      <span aria-hidden className="size-1 shrink-0 rounded-full bg-white/35" />
      <span className="min-w-0 truncate">{gameDef(row.game).name}</span>
      {row.rank !== null && <span className="shrink-0 font-black tabular-nums text-brand-yellow">#{cup ? 1 : row.rank}</span>}
    </span>
  );
}

export function Header({ c }: { c: Ctx }) {
  const { mode, loadout, earned } = c;
  const best = RANKS[mode][0];
  const ranked = best.tier !== null;
  const woven = loadout.title === 'every-title' && earned.has('every-title');
  // Perfect Season's title sits on its own marble seal, not the metal star seal of the other titles.
  const marble = loadout.title === 'perfect-season' && earned.has('perfect-season');
  const title = woven || marble ? null : titleOf(loadout.title);
  const stadium = mode === 'new' ? null : 'floodlit';
  const stand = earned.has('golden-ball');
  const statue = earned.has('perfect-season');
  const hold = heldAward(c);

  const body = (
    <div className="flex items-center gap-4 md:gap-7">
      <button type="button" onClick={() => loadout.frame && c.open(loadout.frame)} className="relative shrink-0 rounded-[12px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70" aria-label="Your card" data-profile-card>
        <ProfileCard c={c} tier={best.tier ?? 'Academy'} tierLabel={ranked ? best.tier!.replace('Starting11', 'Starting 11') : 'Unranked'} rpLabel={ranked ? `${best.rp}RP` : undefined} />
      </button>
      <div className="min-w-0 flex-1 md:max-w-[52%]">
        <div className="flex items-center gap-2">
          <h1 className="truncate text-[26px] uppercase leading-none text-white md:text-[40px]" style={poppins} data-profile-name>{NICK}</h1>
          {isSelf(c) && <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-white/[0.07] text-white/60"><Pencil className="size-3.5" /></span>}
        </div>
        {title && (
          <button type="button" onClick={() => c.open(loadout.title!)} className="mt-1.5 block max-w-full text-left" data-profile-title>
            <PlayerTitle title={title} size="lg" />
          </button>
        )}
        {marble && (
          <button type="button" onClick={() => c.open('perfect-season')} className="mt-1.5 block max-w-full text-left" data-profile-title="marble">
            <MarbleSeal className="text-[11px] md:text-[13px]" />
          </button>
        )}
        {woven && (
          <button type="button" onClick={() => c.open('every-title')} className="mt-1.5 block max-w-full overflow-hidden text-left" data-profile-title="woven">
            <WovenTitleLabel text="Name on the Shirt" className="text-[12px] md:text-[14px]" />
          </button>
        )}
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 font-poppins text-[12px] font-semibold text-white/60">
          <span className="inline-flex items-center gap-1.5"><CountryFlag code="AR" className="h-3 w-[18px] overflow-hidden rounded-[2px]" />Argentina</span>
          <span className="max-w-[200px] truncate">{DEMO_CLUB}</span>
        </div>
        {(loadout.worn.length > 0 || hold) && (
          <ul className="mt-2.5 flex flex-wrap items-center gap-1.5" aria-label="Wearing" data-profile-worn>
            {hold && (
              <li title={`Holding: ${hold.name}`} className="inline-flex h-7 items-center gap-1 rounded-full bg-black/25 py-0.5 pl-1 pr-2.5 font-poppins text-[10.5px] font-bold uppercase tracking-wide text-[#F3E3B0]" data-holding={hold.id}>
                <ResultTrophy award={hold} className="h-6" />
                <span className="max-w-[110px] truncate">{hold.name}</span>
              </li>
            )}
            {loadout.worn.map((w) => (
              <li key={w} title={WORN_LABEL[w].label} className="inline-flex h-7 items-center gap-1.5 rounded-full bg-black/25 p-0.5 font-poppins text-[10.5px] font-bold uppercase tracking-wide text-[#F3E3B0] md:pr-2.5" data-worn={w}>
                {w === 'armband' ? <DayBand days={SEASON_DAYS} className="ml-0.5 h-[18px] w-auto" /> : <ItemToken kind={WORN_LABEL[w].kind} size={24} />}
                <span className="sr-only md:not-sr-only">{WORN_LABEL[w].label}</span>
              </li>
            ))}
          </ul>
        )}
        {ranked && <div className="mt-3 hidden md:block"><BestChip row={best} cup={earned.has(`cup-${best.game}`)} /></div>}
      </div>
    </div>
  );

  return (
    <>
      {stadium ? (
        <div className="relative overflow-hidden rounded-[20px] bg-surface-play-card px-3 py-4 md:px-6 md:py-6" data-profile-stadium={stadium}>
          <StadiumPicture id={stadium} align="xMidYMax" className="left-[18%] w-[82%] md:left-[34%] md:w-[66%]" />
          <div aria-hidden className="absolute inset-0 hidden md:block"
            style={{ background: 'linear-gradient(90deg, rgba(19,35,43,0.97) 0%, rgba(19,35,43,0.88) 34%, rgba(19,35,43,0.35) 68%, rgba(19,35,43,0.2) 100%), linear-gradient(0deg, rgba(19,35,43,0.55), rgba(19,35,43,0) 45%)' }} />
          <div aria-hidden className="absolute inset-0 md:hidden"
            style={{ background: 'linear-gradient(90deg, rgba(19,35,43,0.97) 0%, rgba(19,35,43,0.9) 55%, rgba(19,35,43,0.6) 82%, rgba(19,35,43,0.4) 100%)' }} />
          {/* Wide: the figure stands on the pitch in front of the named stand. */}
          <div aria-hidden className="absolute inset-y-0 right-0 hidden w-[44%] md:block" data-pitch-scene>
            {stand && <StandName className="left-[2%] top-[41%] h-6 w-[54%] text-[12px]" />}
            {statue && <Statue className="absolute bottom-3 left-[36%] h-[34%]" />}
            <span className="absolute bottom-1 right-[9%] w-[92px] lg:w-[100px]"><Figure loadout={loadout} hold={hold} className="w-full" /></span>
          </div>
          {/* Phone: the name column covers the stadium, so a named stand gets its own strip above. */}
          {stand && (
            <div className="relative -mx-3 -mt-4 mb-3 h-[120px] overflow-hidden md:hidden" data-stand-strip>
              <StadiumPicture id={stadium} align="xMidYMax" />
              <div aria-hidden className="absolute inset-x-0 bottom-0 h-1/3" style={{ background: 'linear-gradient(0deg, rgba(19,35,43,1), rgba(19,35,43,0))' }} />
              <StandName className="left-1/2 top-[30%] h-6 -translate-x-1/2 text-[11px]" />
              {statue && <Statue className="absolute bottom-1 left-[8%] h-[58%]" />}
              <span className="absolute bottom-0 right-[16%] w-[50px]"><Figure loadout={loadout} hold={hold} className="w-full" /></span>
            </div>
          )}
          <div className="relative">{body}</div>
        </div>
      ) : body}
      {ranked && <div className="mt-3 md:hidden"><BestChip row={best} cup={earned.has(`cup-${best.game}`)} /></div>}
    </>
  );
}

/** "Hold a trophy" (AWARDS-WHEN-AND-WHY §5): any results trophy you have won; your figure holds it on the profile and VS screen. */
export function HoldPicker({ c }: { c: Ctx }) {
  if (!isSelf(c)) return null;
  const won = AWARDS.filter((a) => isResult(a) && c.earned.has(a.id));
  const current = heldAward(c)?.id ?? null;
  const set = (hold: string | null) => c.setLoadout((l) => ({ ...l, hold }));
  return (
    <section className="mt-4" data-hold-picker>
      <div className="mb-2 flex items-baseline justify-between gap-2">
        <h2 className="font-poppins text-[11px] font-bold uppercase tracking-[0.1em] text-white/70">Hold a trophy</h2>
        {won.length > 0 && <span className="font-poppins text-[10.5px] font-semibold text-white/40">On your card and VS screen</span>}
      </div>
      {won.length === 0 ? (
        <p className="rounded-[12px] border border-dashed border-white/12 px-3 py-2.5 font-poppins text-[11.5px] font-semibold text-white/45">
          {c.phase === 'running' ? `Trophies are results: win one at season close (${SEASON_CLOSE}) and hold it here.` : 'No trophy won this season.'}
        </p>
      ) : (
        <div role="radiogroup" aria-label="Hold a trophy" className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none] md:mx-0 md:flex-wrap md:px-0">
          {[null, ...won].map((a) => {
            const on = (a?.id ?? null) === current;
            return (
              <button key={a?.id ?? 'none'} type="button" role="radio" aria-checked={on} onClick={() => set(a?.id ?? null)}
                className={cn('inline-flex h-11 shrink-0 items-center gap-1.5 rounded-[12px] pl-1.5 pr-3 font-poppins text-[11.5px] font-bold transition-colors',
                  on ? 'bg-white/[0.12] text-white' : 'bg-white/[0.04] text-white/60 hover:text-white')}
                style={on ? { boxShadow: `inset 0 0 0 1.5px ${GOLD}` } : undefined} data-hold-option={a?.id ?? 'none'}>
                {a ? <ResultTrophy award={a} className="h-8" /> : <span className="flex h-8 w-6 items-center justify-center text-white/40"><X className="size-4" /></span>}
                {a ? a.name : 'None'}
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}

/** The profile's tab strip (Overview · Collection · Stats), Overview open. */
export function TabStrip() {
  return (
    <div className="mt-6 flex gap-1 border-b border-white/10 lg:mt-8" aria-hidden>
      {['Overview', 'Collection', 'Stats'].map((t, i) => (
        <span key={t} className={cn('-mb-px flex h-11 items-center border-b-2 px-3.5 text-[13px] uppercase md:px-5 md:text-[14px]', i === 0 ? 'border-brand-yellow text-white' : 'border-transparent text-white/55')} style={poppins}>{t}</span>
      ))}
    </div>
  );
}

/** "GOAT · S3" pressed onto the rank row like an ink stamp (earned the moment you reach GOAT). */
function GoatStamp() {
  return (
    <span className="inline-flex shrink-0 -rotate-3 items-center rounded-[4px] border-[1.5px] px-1 py-px font-poppins text-[9px] font-black uppercase leading-none tracking-[0.08em]" style={{ borderColor: GOLD, color: '#E9C85B' }} data-goat-stamp>
      GOAT · S3
    </span>
  );
}

function RankRow({ row, c }: { row: DemoRank; c: Ctx }) {
  const goatId = `goat-${row.game}`;
  const cupId = `cup-${row.game}`;
  const goat = c.earned.has(goatId);
  const cup = c.earned.has(cupId);
  const itemOn = goat && !c.loadout.off.includes(goatId);
  const body = (
    <>
      <Thumb slug={GAME_SLUG[row.game]} className="size-12 md:size-14" />
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <span className="flex min-w-0 items-center gap-1.5">
            <span className="truncate font-poppins text-[13px] font-bold uppercase text-white md:text-[14px]">{gameDef(row.game).name}</span>
            {goat && <GoatStamp />}
          </span>
          {cup ? (
            <span className="shrink-0 rounded-[4px] px-1.5 py-0.5 font-poppins text-[11px] font-black tabular-nums text-[#3A2A00]" style={{ background: GOLD }} data-season-cup={row.game} title="Season Cup: No. 1 in the final table"><TrophyIcon className="mr-0.5 inline size-3 -translate-y-px" aria-hidden />#1</span>
          ) : row.rank !== null && (
            <span className="shrink-0 font-poppins text-[12px] font-black tabular-nums text-white">#{row.rank}</span>
          )}
        </div>
        {row.tier ? (
          <>
            <div className="mt-1 flex items-center justify-between gap-2">
              <TierTag tier={row.tier} className="text-[10px] text-white/80" size="size-3.5" />
              <span className="shrink-0 font-poppins text-[10px] font-bold uppercase tracking-wide text-white/45 tabular-nums">{row.rp.toLocaleString('en')} RP</span>
            </div>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-brand-yellow" style={{ width: `${row.progress ?? 100}%` }} /></div>
            <div className="mt-1 font-poppins text-[10px] font-semibold text-white/40">{row.next ? `${row.next.rpToGo} RP to ${row.next.tier}` : 'Top tier'}</div>
          </>
        ) : row.placement && (
          <>
            <div className="mt-1 font-poppins text-[10px] font-bold uppercase tracking-wide text-white/60">Placement {row.placement.played} / {row.placement.required}</div>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-brand-yellow" style={{ width: `${(row.placement.played / row.placement.required) * 100}%` }} /></div>
          </>
        )}
      </div>
      {goat && (
        <span className={cn('flex shrink-0 flex-col items-center gap-0.5', !itemOn && 'opacity-40')} title={gameDef(row.game).item} data-golden-item={row.game}>
          <ItemToken kind="game_item" game={row.game} size={30} />
          <span className="max-w-[54px] truncate font-poppins text-[8.5px] font-bold uppercase leading-none text-[#E9C85B]">{gameDef(row.game).item.replace('Golden ', '')}</span>
        </span>
      )}
    </>
  );
  const cls = 'flex w-full items-center gap-3 rounded-[12px] px-2 py-2.5 text-left md:gap-4 md:px-3';
  return goat || cup ? (
    <button type="button" onClick={() => c.open(cup ? cupId : goatId)} className={cn(cls, 'transition-colors hover:bg-white/[0.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60')} data-profile-rank={row.game}>{body}</button>
  ) : (
    <div className={cls} data-profile-rank={row.game}>{body}</div>
  );
}

export function Ranks({ c }: { c: Ctx }) {
  const rows = RANKS[c.mode];
  const [all, setAll] = useState(false);
  const shown = all ? rows : rows.slice(0, 5);
  const ranked = rows.filter((r) => r.tier).length;
  return (
    <section data-profile-ranks>
      <Label right={ranked > 0 ? <span className={sectionNote}>{ranked} ranked</span> : undefined}>{isSelf(c) ? 'My ranks' : 'Ranks'}</Label>
      <div className={cn(card, 'p-1.5 md:p-2')}>
        {shown.map((r) => <RankRow key={r.game} row={r} c={c} />)}
        {rows.length > 5 && (
          <button type="button" onClick={() => setAll((v) => !v)} className="flex w-full items-center justify-center gap-1 rounded-[10px] py-2.5 font-poppins text-[11px] font-bold uppercase tracking-wide text-white/55 hover:text-white">
            {all ? 'Show less' : `Show ${rows.length - 5} more`}
            <ChevronDown className={cn('size-3.5 transition-transform', all && 'rotate-180')} aria-hidden />
          </button>
        )}
      </div>
    </section>
  );
}

/**
 * The cabinet in two (AWARDS-WHEN-AND-WHY §5): "This season" is the completion cabinet (COMPLETION-AWARDS-DESIGN §4);
 * "Trophies" holds results, which only exist after the close; until then it shows where you stand.
 */
export function Cabinet({ c }: { c: Ctx }) {
  const full = c.earned.has('complete-cabinet');
  return (
    <>
      <CompletionCabinet c={c} />
      <Trophies c={c} full={full} />
    </>
  );
}

function Shell({ full, children }: { full: boolean; children: ReactNode }) {
  return (
    <div className={cn('rounded-[16px] p-3 md:p-4', full ? 'bg-[#D4AF37]/[0.08]' : 'bg-white/[0.035]')} style={full ? { boxShadow: `inset 0 0 0 1.5px ${GOLD}` } : undefined}>
      {children}
    </div>
  );
}

function SubHead({ name, n, of, self, full }: { name: string; n: number; of: number; self: boolean; full?: boolean }) {
  return (
    <div className="mb-1.5 flex items-baseline justify-between gap-2 px-0.5">
      <h3 className={cn('font-poppins text-[11px] font-bold uppercase tracking-[0.1em]', full ? 'text-[#E9C85B]' : 'text-white/70')}>{name}</h3>
      {self && <span className="font-poppins text-[11px] font-bold tabular-nums text-white/40">{n}/{of}</span>}
    </div>
  );
}

function Trophies({ c, full }: { c: Ctx; full: boolean }) {
  const self = isSelf(c);
  if (c.phase === 'running') {
    const rows = STANDINGS[c.mode];
    return (
      <section data-awards-trophies="running">
        <Label right={<span className={sectionNote}>Results {SEASON_CLOSE}</span>}>Trophies</Label>
        <div className={cn(card, 'p-1.5 md:p-2')}>
          <p className="px-2 pb-1 pt-1.5 font-poppins text-[11px] font-semibold text-white/50">Trophies are results, given at season close. Where {self ? 'you stand' : `${NICK} stands`} today:</p>
          {rows.map((r) => {
            const a = awardById(r.id)!;
            return (
              <button key={r.id} type="button" onClick={() => c.open(r.id)} className="flex w-full items-center gap-3 rounded-[10px] px-2 py-2 text-left hover:bg-white/[0.04]" data-standing={r.id}>
                <ResultTrophy award={a} lit={false} className="h-10 w-7 shrink-0" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-poppins text-[12.5px] font-bold text-white">{r.text}</span>
                  <span className="block truncate font-poppins text-[10px] font-semibold uppercase tracking-wide text-white/40">{a.name} · final at season close</span>
                </span>
                {r.lead && <span className="shrink-0 rounded-full border border-[#D4AF37]/60 px-2 py-0.5 font-poppins text-[9.5px] font-bold uppercase text-[#E9C85B]">On course</span>}
              </button>
            );
          })}
        </div>
      </section>
    );
  }
  const have = RESULT_IDS.filter((id) => c.earned.has(id)).length;
  const levels = SHELVES.map((s) => ({ ...s, awards: s.ids.map((id) => awardById(id)!).filter((a) => self || c.earned.has(a.id)) })).filter((s) => s.awards.length > 0);
  // Visitors see only what was won, so a few trophies share one shelf instead of one short shelf per group.
  const shelves = self || levels.length === 0 ? levels : [{ id: 'won', name: 'Won in Season 3', ids: levels.flatMap((s) => s.ids), awards: levels.flatMap((s) => s.awards) }];
  return (
    <section data-awards-trophies="over" data-full={full || undefined}>
      <Label right={<span className={sectionNote}>{self ? `${have} / ${RESULT_IDS.length}` : `${have} won`} · {SEASON_CLOSE}</span>}>Trophies</Label>
      <Shell full={full}>
        {shelves.length === 0 ? (
          <p className="py-6 text-center font-poppins text-[12px] font-semibold text-white/45">No trophies this season</p>
        ) : (
          <div className="space-y-4 md:space-y-5">
            {shelves.map((s) => (
              <div key={s.id} data-shelf={s.id}>
                <SubHead name={s.name} n={s.awards.filter((a) => c.earned.has(a.id)).length} of={s.ids.length} self={self} full={full} />
                <div className="grid grid-cols-4 gap-y-3 md:grid-cols-7">
                  {s.awards.map((a) => <TrophySlot key={a.id} a={a} c={c} full={full} />)}
                  <ShelfEnd count={s.awards.length} full={full} />
                </div>
              </div>
            ))}
          </div>
        )}
      </Shell>
    </section>
  );
}

/** Empty board to the end of the last row (4 a row on phones, 7 wide), so every shelf runs the full width. */
function ShelfEnd({ count, full }: { count: number; full: boolean }) {
  const phone = (4 - (count % 4)) % 4;
  const wide = (7 - (count % 7)) % 7;
  return Array.from({ length: Math.max(phone, wide) }, (_, i) => (
    <span key={i} aria-hidden className={cn('flex-col', i < phone ? 'flex' : 'hidden', i < wide ? 'md:flex' : 'md:hidden')}>
      <span className="h-[70px] md:h-[84px]" />
      <Board full={full} />
    </span>
  ));
}

function Board({ full }: { full: boolean }) {
  return <span aria-hidden className="block h-[6px]" style={{ background: full ? GOLD : '#2B3A42', boxShadow: `inset 0 2px 0 ${full ? '#F1CB70' : '#3D4E57'}` }} data-board={full ? 'gold' : 'wood'} />;
}

function TrophySlot({ a, c, full }: { a: AwardDef; c: Ctx; full: boolean }) {
  const lit = c.earned.has(a.id);
  const held = c.loadout.hold === a.id && lit;
  return (
    <button type="button" onClick={() => c.open(a.id)} className="group flex min-w-0 flex-col items-stretch text-center focus-visible:outline-none" data-trophy-slot={a.id} data-lit={lit || undefined}>
      <span className="relative flex h-[70px] items-end justify-center md:h-[84px]">
        <ResultTrophy award={a} lit={lit} className={cn('h-full transition-transform duration-200', lit && 'group-hover:-translate-y-0.5')} />
        {!lit && <span className="absolute bottom-1 right-[20%] flex size-4 items-center justify-center rounded-full bg-black/60"><Lock className="size-2.5 text-white/70" /></span>}
        {held && <span className="absolute right-[8%] top-0 rounded-full px-1.5 py-px font-poppins text-[8px] font-black uppercase text-[#3A2A00]" style={{ background: GOLD }}>Held</span>}
      </span>
      <Board full={full} />
      <span className={cn('mt-1.5 line-clamp-2 px-0.5 font-poppins text-[10.5px] font-bold leading-tight', lit ? 'text-white' : 'text-white/45')}>{shortName(a)}</span>
      {!lit && <span className="mt-0.5 line-clamp-2 px-0.5 font-poppins text-[9px] font-medium leading-tight text-white/35" data-how>{a.how}</span>}
    </button>
  );
}

/** Honours, season by season: only results that were actually given (owner 12-07). */
export function HonoursBySeason({ c }: { c: Ctx }) {
  const won = AWARDS.filter((a) => isResult(a) && c.earned.has(a.id)).sort((x, y) => y.level - x.level);
  const max = 7;
  return (
    <section data-honours-seasons>
      <Label>Honours</Label>
      <div className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-2 overflow-x-auto px-4 [scrollbar-width:none] md:mx-0 md:grid md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)] md:px-0">
        <div className={cn(card, 'w-[78%] shrink-0 snap-start p-3 md:w-auto')} data-season-honours={3}>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[13px] uppercase text-white" style={poppins}>Season 3</span>
            {c.phase === 'running' && <span className="rounded-full bg-brand-yellow px-2 py-0.5 font-poppins text-[9.5px] font-black uppercase text-black">Now</span>}
          </div>
          {won.length > 0 ? (
            <>
              <div className="mt-1 font-poppins text-[10.5px] font-semibold text-white/50">{won.length} {won.length === 1 ? 'trophy' : 'trophies'} · given {SEASON_CLOSE}</div>
              <div className="mt-2 flex items-end gap-1">
                {won.slice(0, max).map((a) => (
                  <button key={a.id} type="button" onClick={() => c.open(a.id)} title={a.name} className="shrink-0"><ResultTrophy award={a} className="h-10" /></button>
                ))}
                {won.length > max && <span className="ml-1 font-poppins text-[11px] font-bold text-white/50">+{won.length - max}</span>}
              </div>
            </>
          ) : (
            <div className="mt-3 font-poppins text-[11px] font-semibold text-white/45">{c.phase === 'running' ? `No results yet: given at season close, ${SEASON_CLOSE}` : 'No trophies this season'}</div>
          )}
        </div>
        {[2, 1].map((n) => (
          <div key={n} className="flex w-[40%] shrink-0 snap-start flex-col rounded-[16px] border border-dashed border-white/12 p-3 md:w-auto" data-season-honours={n}>
            <span className="text-[13px] uppercase text-white/55" style={poppins}>Season {n}</span>
            <span className="mt-auto pt-3 font-poppins text-[10.5px] font-semibold leading-snug text-white/35">No honours: they began in Season 3</span>
          </div>
        ))}
      </div>
    </section>
  );
}

/** The album strip, with the gold cover (Collector) and your own holographic sticker (Holo Me). */
export function AlbumStrip({ c }: { c: Ctx }) {
  const gold = c.earned.has('collector');
  const holo = c.earned.has('all-extras') && !!c.loadout.holo;
  const { have, total } = ALBUM[c.mode];
  const owned = (i: number) => have >= total || i < 3;
  return (
    <section data-profile-album-strip>
      <Label right={<span className="inline-flex items-center gap-0.5 font-poppins text-[12px] font-bold uppercase tracking-wide text-brand-yellow">Open album<ChevronRight className="size-3.5" /></span>}>Shmanini album</Label>
      <div className="flex items-stretch gap-2.5">
        <button type="button" onClick={() => gold && c.open('collector')} className="relative flex aspect-[5/7] w-[64px] shrink-0 flex-col items-center justify-between overflow-hidden rounded-[6px] px-1 py-2 text-center md:w-[76px]"
          style={gold ? { background: GOLD, boxShadow: 'inset -5px 0 0 #A8740F' } : { background: '#1B3A6B', boxShadow: 'inset -5px 0 0 #12294D' }} data-album-cover={gold ? 'gold' : 'standard'}>
          <span className={cn('font-poppins text-[7.5px] font-black uppercase tracking-[0.14em]', gold ? 'text-[#3A2A00]' : 'text-white/80')}>Shmanini</span>
          <span className={cn('text-[20px] leading-none md:text-[24px]', gold ? 'text-[#3A2A00]' : 'text-white')} style={poppins}>S3</span>
          <span className={cn('font-poppins text-[8px] font-bold tabular-nums', gold ? 'text-[#3A2A00]/80' : 'text-white/60')}>{have}/{total}</span>
        </button>
        <div className="min-w-0 flex-1">
          <div className="grid max-w-[460px] grid-cols-8 gap-1">
            {holo && (
              <button type="button" onClick={() => c.open('all-extras')} className="flex aspect-[5/7] items-center" aria-label="Your sticker, No. 00" data-holo-sticker-slot>
                <HoloSticker look={lookOf(c.loadout)} name={NICK} className="!w-full" />
              </button>
            )}
            {STICKERS.slice(0, holo ? 7 : 8).map((s, i) => owned(i) ? (
              <span key={s.num} className="relative block aspect-[5/7] overflow-hidden rounded-[4px] border border-white" style={{ background: s.accent }}>
                <span className="absolute inset-0 flex items-center justify-center font-poppins text-[11px] font-extrabold text-white/85">{s.initials}</span>
                <span className="absolute inset-x-0 bottom-0 h-[22%] bg-black/30" />
              </span>
            ) : (
              <span key={s.num} className="flex aspect-[5/7] items-center justify-center rounded-[4px] border border-dashed border-white/20 font-poppins text-[10px] font-bold text-white/30">{s.num}</span>
            ))}
          </div>
          <div className="mt-2 font-poppins text-[11px] font-semibold text-white/50">
            {have >= total ? <span className="text-[#E9C85B]">Complete · {have} / {total}</span> : `${have} / ${total} stickers`}
            {holo && <span className="text-white/50"> · your holo sticker is in</span>}
          </div>
        </div>
      </div>
    </section>
  );
}

/** What an item puts on the figure (the Nations captain armband is drawn with its globe, not worn on its own). */
const wornOf = (a: AwardDef, item: AwardItem) => (a.id === 'nations-globe' ? undefined : WORN_BY_KIND[item.kind]);

const EQUIP_KINDS = new Set<AwardItem['kind']>(['frame', 'title', 'boots', 'gloves', 'armband', 'kit', 'game_item']);
const SHOWN_NOTE: Partial<Record<AwardItem['kind'], string>> = {
  trophy: 'On your profile', sticker: 'In the album', album_cover: 'On your album', stand_name: 'On your home stadium', statue: 'Outside your stadium', celebration: 'In your locker', ball: 'Opponents see it in matches',
};

/** A sheet for any award: when and how rare, what it gave (Equip / Hold), or how to earn it and where you stand. */
export function AwardSheet({ id, c, onClose }: { id: string | null; c: Ctx; onClose: () => void }) {
  const reduce = useReducedMotion();
  const a = id ? awardById(id) : undefined;
  return <AnimatePresence>{a && <Sheet key="sheet" a={a} c={c} onClose={onClose} reduce={!!reduce} />}</AnimatePresence>;
}

function Sheet({ a, c, onClose, reduce }: { a: AwardDef; c: Ctx; onClose: () => void; reduce: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useModalFocus(ref);
  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [onClose]);
  return (
    <motion.div ref={ref} className="fixed inset-0 z-[200] flex items-end justify-center md:items-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: reduce ? 0 : 0.18 }}>
      <button type="button" aria-label="Close" tabIndex={-1} onClick={onClose} className="absolute inset-0 bg-black/60" />
      <motion.div role="dialog" aria-modal aria-label={a.name} tabIndex={-1}
        className="relative max-h-[88dvh] w-full overflow-y-auto rounded-t-[20px] bg-[#13232B] p-5 pb-7 outline-none md:max-w-[440px] md:rounded-[20px]"
        initial={reduce ? false : { y: 40 }} animate={{ y: 0 }} exit={reduce ? undefined : { y: 40 }} transition={{ type: 'spring', stiffness: 420, damping: 36 }} data-award-sheet={a.id}>
        <SheetBody a={a} c={c} />
        <button type="button" onClick={onClose} aria-label="Close" data-autofocus className="absolute right-3 top-3 flex size-9 items-center justify-center rounded-full bg-white/[0.07] text-white/70 hover:text-white"><X className="size-4" /></button>
      </motion.div>
    </motion.div>
  );
}

function SheetBody({ a, c }: { a: AwardDef; c: Ctx }) {
  const lit = c.earned.has(a.id);
  const self = isSelf(c);
  const result = isResult(a);
  const wears = Array.from(new Set(a.items.map((i) => wornOf(a, i)).filter((w): w is Worn => !!w)));
  const standing = STANDINGS[c.mode].find((r) => r.id === a.id)?.text;
  const progress = self && !result ? PROGRESS[c.mode][a.id] : undefined;
  const held = result && lit && c.loadout.hold === a.id;
  const preview: Loadout = { ...c.loadout, worn: Array.from(new Set([...c.loadout.worn, ...wears])) };
  return (
    <>
      <div className="flex items-end justify-center gap-4 pt-2">
        {result ? <ResultTrophy award={a} lit={lit} className="h-[124px]" /> : <CompletionArt id={a.id} lit={lit} c={c} />}
        {lit && (result || wears.length > 0) && (
          <div className="w-[72px]" data-sheet-figure={result ? 'holding' : 'wearing'}>
            <Figure loadout={result ? c.loadout : preview} hold={result ? a : null} className="w-full" />
          </div>
        )}
      </div>
      <div className="mt-3 text-center">
        <div className="text-[20px] uppercase text-white" style={poppins}>{a.name}</div>
        <div className="mt-1.5 flex items-center justify-center gap-1.5 font-poppins text-[11px] font-bold uppercase tracking-wide text-white/55">
          <RarityDot rarity={a.rarity} inline />
          {RARITY_NAME[a.rarity]}
          <span className="text-white/30">·</span>
          {a.when === 'season' ? 'During the season' : a.when === 'era' ? 'Era award' : 'Season result'}
          {a.proposal && <span className="ml-1 rounded-full border border-white/20 px-1.5 py-px text-[9px] text-white/50">Proposal</span>}
        </div>
        {lit ? (
          <div className="mt-3 space-y-0.5 font-poppins text-[12px] font-semibold text-white/75" data-sheet-earned>
            <div>{a.when === 'season' ? `Completed ${wonOn(a)} · Season 3` : `Season 3 · ${wonOn(a)}`}</div>
            {result && <div className="text-white/50">Engraved: {NICK} · {a.name} · {plateOf(a)}</div>}
            <div className="text-[#E9C85B]">{oneOfText(a)}</div>
          </div>
        ) : (
          <div className="mt-3 rounded-[12px] bg-white/[0.05] px-3 py-2.5 text-left font-poppins text-[12px] text-white/75" data-sheet-how>
            {result && c.phase === 'running' && (
              <div className="mb-2 border-b border-white/[0.07] pb-2" data-sheet-standing>
                <div className="text-[10px] font-bold uppercase tracking-wide text-white/45">{a.when === 'era' ? 'Decided after 4 seasons (S3–S6)' : `Decided at season close · ${SEASON_CLOSE}`}</div>
                {standing && <div className="mt-0.5 font-semibold text-[#E9C85B]">Right now: {standing}</div>}
              </div>
            )}
            {progress && (
              <div className="mb-2 border-b border-white/[0.07] pb-2" data-sheet-progress>
                <div className="text-[10px] font-bold uppercase tracking-wide text-white/45">Your progress</div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-brand-yellow" style={{ width: `${(progress.have / progress.of) * 100}%` }} /></div>
                <div className="mt-0.5 text-[11px] font-bold tabular-nums text-white/70">{progress.have} / {progress.of}</div>
              </div>
            )}
            <div className="text-[10px] font-bold uppercase tracking-wide text-white/45">How to earn</div>
            <div className="mt-0.5 font-semibold text-white">{a.how}</div>
            <div className="mt-1 text-[11px] text-white/45">Usually {a.perSeason} {a.perSeason === '1' ? 'player' : 'players'} a season</div>
          </div>
        )}
        {result && lit && self && (
          <button type="button" onClick={() => c.setLoadout((l) => ({ ...l, hold: held ? null : a.id }))}
            className={cn('mt-3 inline-flex h-10 items-center gap-1.5 rounded-full px-4 font-poppins text-[12px] font-bold uppercase', held ? 'bg-white/[0.08] text-white/80' : 'bg-brand-yellow text-black')} data-hold={a.id} data-on={held || undefined}>
            {held ? <><Check className="size-4" />Holding it on your profile</> : 'Hold this trophy'}
          </button>
        )}
      </div>
      <div className="mt-4">
        <div className="mb-1.5 font-poppins text-[10px] font-bold uppercase tracking-wide text-white/45">{lit ? (self ? 'It gave you' : 'It gave them') : 'You would get'}</div>
        <ul className="divide-y divide-white/[0.06] rounded-[12px] bg-white/[0.035]">
          {a.items.map((item) => <ItemRow key={item.kind + item.name} a={a} item={item} lit={lit} self={self} c={c} />)}
        </ul>
      </div>
    </>
  );
}

function ItemRow({ a, item, lit, self, c }: { a: AwardDef; item: AwardItem; lit: boolean; self: boolean; c: Ctx }) {
  const worn = wornOf(a, item);
  const metal = metalOf(a);
  const on =
    item.kind === 'frame' ? c.loadout.frame === a.id
      : item.kind === 'title' ? c.loadout.title === a.id
        : item.kind === 'game_item' ? !c.loadout.off.includes(a.id)
          : worn ? c.loadout.worn.includes(worn) : false;
  const toggle = () => c.setLoadout((l) => {
    if (item.kind === 'frame') return { ...l, frame: on ? null : a.id };
    if (item.kind === 'title') return { ...l, title: on ? null : a.id };
    if (item.kind === 'game_item') return { ...l, off: on ? [...l.off, a.id] : l.off.filter((x) => x !== a.id) };
    if (worn) return { ...l, worn: on ? l.worn.filter((w) => w !== worn) : [...l.worn, worn] };
    return l;
  });
  let right: ReactNode = null;
  if (lit && self && EQUIP_KINDS.has(item.kind)) {
    right = (
      <button type="button" onClick={toggle} className={cn('inline-flex h-8 shrink-0 items-center gap-1 rounded-full px-3 font-poppins text-[11px] font-bold uppercase', on ? 'bg-white/[0.08] text-white/80' : 'bg-brand-yellow text-black')} data-equip={item.kind} data-on={on || undefined}>
        {on ? <><Check className="size-3.5" />Equipped</> : 'Equip'}
      </button>
    );
  } else if (lit) {
    const note = item.kind === 'trophy' && isResult(a) ? 'In your trophies' : SHOWN_NOTE[item.kind];
    if (note) right = <span className="shrink-0 font-poppins text-[10px] font-semibold text-white/40">{note}</span>;
  }
  const where = item.kind === 'game_item' && a.game ? `Used in ${gameDef(a.game).name}` : null;
  const icon = item.kind === 'trophy' && isResult(a)
    ? <ResultTrophy award={a} lit={lit} className="h-[30px] w-[30px]" />
    : <ItemToken kind={item.kind} game={a.game} metal={item.kind === 'game_item' || item.kind === 'boots' || item.kind === 'gloves' ? (a.metal ?? 'gold') : metal} dim={!lit} size={30} />;
  return (
    <li className="flex items-center gap-3 px-3 py-2.5">
      {icon}
      <span className="min-w-0 flex-1">
        <span className={cn('block truncate font-poppins text-[12.5px] font-bold', lit ? 'text-white' : 'text-white/55')}>{item.kind === 'game_item' && a.game ? gameDef(a.game).item : item.name}</span>
        <span className="block truncate font-poppins text-[10px] font-semibold uppercase tracking-wide text-white/40">{where ?? KIND_WORD[item.kind]}</span>
      </span>
      {right}
    </li>
  );
}

const KIND_WORD: Record<AwardItem['kind'], string> = {
  trophy: 'Trophy', frame: 'Card frame', title: 'Title', ball: 'Match ball', boots: 'Boots', gloves: 'Gloves', kit: 'Kit', celebration: 'Card animation',
  armband: 'Armband', sticker: 'Sticker', album_cover: 'Album cover', game_item: 'Golden item', stand_name: 'Stadium', statue: 'Stadium',
  pin: 'Pin', featured_sticker: 'Featured sticker', card_animation: 'Card animation', pack: 'Pack',
};

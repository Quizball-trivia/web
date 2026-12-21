'use client';

/**
 * The completion cabinet on the profile (COMPLETION-AWARDS-DESIGN §4): the Perfect Season ring, then one row per
 * family, each showing the real reward (greyed until earned, then full colour with Wear). Cloth and paper art only;
 * results stay on the metal trophy shelf below.
 */

import { useState, type ReactNode } from 'react';
import { Check, ChevronDown } from 'lucide-react';

import {
  AlbumFrame, CabinetFrame, CompletionCard, DayBand, DayBandOnSleeve, FinisherFrame, HoloSticker, ItemIcon, LockerDoor, PageCrest, SashFrame, Seal100,
  StatueAtGate, TenFrame, WhiteCardFrame, WovenTag, WovenTitleLabel, type CompletionFrameId, type SashBand, type TagFamily,
} from '@/features/awards/art/completion';
import { MarbleSeal } from '@/features/awards/art/completion/marks';
import { ClassicIcon, type ClassicId } from '@/features/flair/art/BadgeIcons';
import { Label } from '@/features/profile/season3/sections';
import { cn } from '@/lib/utils';
import type { AvatarCustomization } from '@/types/game';
import { GOAT_GAMES, awardById, type GoatGame } from '../catalog';
import {
  DEMO_LOOK, GAME_COLOR, GRAND_SLAM_JERSEY, LOCKER_SLOTS, NICK, PROGRESS, RANKS, RING, SEASON_CLOSE, missingOf, pagesDone, wonOn,
  type Loadout, type Worn,
} from './data';
import type { Ctx } from './profile';

/** Days in Season 3 (the Ever-present band's count). */
export const SEASON_DAYS = 120;

/** The completion frames, by the award that gives them. */
export const COMPLETION_FRAMES = ['collector', 'treble', 'grand-slam', 'complete-cabinet', 'perfect-season', 'road-complete'] as const;
export const isCompletionFrame = (id: string | null | undefined) => !!id && (COMPLETION_FRAMES as readonly string[]).includes(id);

const FALLBACK_SASH: GoatGame[] = ['darts-501', 'tenable', 'tic-tac-toe'];
/** The Treble sash in the colours of the first three GOAT games. */
export function sashBands(goats: GoatGame[]): readonly [SashBand, SashBand, SashBand] {
  const g = [...goats, ...FALLBACK_SASH.filter((x) => !goats.includes(x))].slice(0, 3);
  return [0, 1, 2].map((i) => ({ game: g[i]!, color: GAME_COLOR[g[i]!] })) as unknown as readonly [SashBand, SashBand, SashBand];
}

/** A badge pinned on the Cabinet frame's shelf. */
export const shelfPin = (id: ClassicId) => (
  <svg viewBox="0 0 64 64" className="size-full overflow-visible" aria-hidden>
    <ClassicIcon id={id} />
  </svg>
);
const PROFILE_PINS: ClassicId[] = ['hat_trick_hero', 'clean_sheet', 'winning_streak'];

/** The art/completion frame each award gives. */
export const COMPLETION_ART: Record<(typeof COMPLETION_FRAMES)[number], CompletionFrameId> = {
  collector: 'album', treble: 'sash', 'grand-slam': 'ten', 'complete-cabinet': 'cabinet', 'perfect-season': 'white', 'road-complete': 'finisher',
};

/** A completion frame as HonourCard's `frameOverride`. `backdrop: false` leaves its art box clear for a scene behind. */
export function completionFrame(id: string, o: { goats?: GoatGame[]; date?: string; badges?: readonly ReactNode[]; backdrop?: boolean } = {}): ReactNode {
  const b = o.backdrop;
  switch (id) {
    case 'collector': return <AlbumFrame backdrop={b} />;
    case 'treble': return <SashFrame bands={sashBands(o.goats ?? FALLBACK_SASH)} backdrop={b} />;
    case 'grand-slam': return <TenFrame date={o.date ?? '26 FEB 2027'} backdrop={b} />;
    case 'complete-cabinet': return <CabinetFrame badges={o.badges ?? PROFILE_PINS.map(shelfPin)} backdrop={b} />;
    case 'perfect-season': return <WhiteCardFrame backdrop={b} />;
    case 'road-complete': return <FinisherFrame backdrop={b} />;
    default: return null;
  }
}

/** The completion date as the Ten frame stamps it ("26 FEB 2027"). */
const stampDate = (id: string) => {
  const a = awardById(id);
  return (a ? wonOn(a) : '26 Feb 2027').toUpperCase();
};

/** The profile's frame override for what the loadout wears, if it is a completion frame. */
export function profileFrameOverride(c: Ctx): ReactNode {
  const id = c.loadout.frame;
  if (!id || !isCompletionFrame(id) || !c.earned.has(id)) return null;
  return completionFrame(id, { goats: goatsOf(c), date: stampDate(id) });
}

/**
 * The teal Ever-present band on the figure's sleeve (AvatarFullBody's upper-canvas units). `held`: the arm is lowered
 * round a trophy, so the band follows it down, as the armband's held pose does.
 */
export function DaySleeve({ held = false }: { held?: boolean }) {
  if (!held) return <DayBandOnSleeve days={SEASON_DAYS} />;
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 aspect-[496/543] w-full" style={{ transform: 'translate(-7.7%, 7.5%) rotate(75deg)', transformOrigin: '86.3% 61.9%' }}>
      <DayBandOnSleeve days={SEASON_DAYS} />
    </div>
  );
}

const lookOf = (l: Loadout): AvatarCustomization => (l.worn.includes('kit') ? { ...DEMO_LOOK, jersey: GRAND_SLAM_JERSEY } : DEMO_LOOK);
const goatsOf = (c: Ctx) => GOAT_GAMES.filter((g) => c.earned.has(`goat-${g.id}`)).map((g) => g.id);

/* ── shared bits ─────────────────────────────────────────────────────── */

type Filter = 'progress' | 'earned';
const note = 'font-poppins text-[11px] font-bold uppercase tracking-wide text-white/40';
/** A family's colour on the dark page (its tag cloth, lifted where the cloth is too dark to read). */
const FAMILY_INK: Record<Exclude<TagFamily, 'season'>, string> = {
  album: '#E5484D', games: '#E4B43C', cabinet: '#B97A4A', everyday: '#14B3AF', locker: '#5B86F0', road: '#45A85B',
};

interface Wear { key: string; label: string; on: boolean; toggle: () => void }
interface Reward {
  id: string;
  name: string;
  gives: string;
  art: ReactNode;
  have: number;
  of: number;
  earned: boolean;
  /** "32 days to go" in place of "N left · see which". */
  leftText?: string;
  missing?: { shown: string[]; more: number };
  wear?: Wear[];
  /** Earned, nothing to wear: where it shows. */
  shows?: string;
  /** A step on the way (the "100" seal): shown in its family, never counted as an award. */
  milestone?: boolean;
}

/** The awards a family counts (milestones are shown but never counted). */
const counted = (rs: Reward[]) => rs.filter((r) => !r.milestone);

/** Greyed until earned: the real art, in grey. */
function Lit({ on, children, className }: { on: boolean; children: ReactNode; className?: string }) {
  return (
    <span className={cn('flex items-center justify-center', className)} style={on ? undefined : { filter: 'grayscale(1)', opacity: 0.42 }} data-lit={on || undefined}>
      {children}
    </span>
  );
}

function Bar({ have, of, color = '#FFE500', className }: { have: number; of: number; color?: string; className?: string }) {
  return (
    <span className={cn('block h-1 overflow-hidden rounded-full bg-white/10', className)} aria-hidden>
      <span className="block h-full rounded-full" style={{ width: `${Math.min(100, (have / of) * 100)}%`, background: color }} />
    </span>
  );
}

function MiniCard({ frame, look, className = 'w-[50px]' }: { frame: ReactNode; look: AvatarCustomization; className?: string }) {
  return <CompletionCard frame={frame} look={look} tierLabel="GOAT" className={className} />;
}

function WearButton({ w }: { w: Wear }) {
  return (
    <button type="button" onClick={w.toggle} aria-pressed={w.on}
      className={cn('inline-flex h-7 shrink-0 items-center gap-1 rounded-full px-2.5 font-poppins text-[10.5px] font-bold uppercase tracking-wide transition-colors',
        w.on ? 'bg-white text-[#0E1B3D]' : 'bg-white/[0.08] text-white hover:bg-white/[0.14]')}
      data-wear={w.key} data-on={w.on || undefined}>
      {w.on && <Check className="size-3" aria-hidden />}
      {w.on ? `Wearing ${w.label.toLowerCase()}` : `Wear ${w.label.toLowerCase()}`}
    </button>
  );
}

/** One reward: its art, what it gives, the count, what is left (expandable), and Wear once earned. */
function RewardTile({ r, c, show }: { r: Reward; c: Ctx; show: Filter }) {
  const [open, setOpen] = useState(false);
  const self = c.view === 'self';
  const left = r.of - r.have;
  return (
    <div className={cn('min-w-0 rounded-[12px] p-2.5', r.earned ? 'bg-white/[0.06]' : 'bg-white/[0.025]')} data-reward={r.id} data-earned={r.earned || undefined}>
      <div className="flex items-start gap-3">
        <button type="button" onClick={() => c.open(r.id)} className="flex h-[84px] w-[88px] shrink-0 items-center justify-center rounded-[8px] bg-black/20" aria-label={r.name} data-reward-art>
          <Lit on={r.earned}>{r.art}</Lit>
        </button>
        <div className="flex min-w-0 flex-1 flex-col self-stretch">
          <div className="flex items-baseline justify-between gap-2">
            <span className="flex min-w-0 items-center gap-1.5">
              <span className={cn('truncate font-poppins text-[13px] font-bold', r.earned ? 'text-white' : 'text-white/70')}>{r.name}</span>
              {r.milestone && <span className="shrink-0 rounded-full border border-white/20 px-1.5 py-px font-poppins text-[8.5px] font-bold uppercase tracking-wide text-white/55" data-milestone>Milestone</span>}
            </span>
            {self && <span className="shrink-0 font-poppins text-[11px] font-bold tabular-nums text-white/50" data-count>{r.have} / {r.of}</span>}
          </div>
          <span className={cn('mt-0.5 line-clamp-2 font-poppins text-[11px] font-semibold leading-snug', r.earned ? 'text-[#E9C85B]' : 'text-white/45')}>{r.gives}</span>
          {self && !r.earned && show === 'progress' && <Bar have={r.have} of={r.of} className="mt-1.5" />}
          <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-1.5">
            {!r.earned && self && (r.missing ? (
              <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} className="inline-flex items-center gap-0.5 font-poppins text-[11px] font-bold text-white/70 hover:text-white" data-see-which>
                {left} left · see which
                <ChevronDown className={cn('size-3.5 transition-transform', open && 'rotate-180')} aria-hidden />
              </button>
            ) : (
              <span className="font-poppins text-[11px] font-bold text-white/55">{r.leftText ?? `${left} left`}</span>
            ))}
            {r.earned && self && r.wear?.map((w) => <WearButton key={w.key} w={w} />)}
            {r.earned && (!self || !r.wear?.length) && r.shows && <span className="font-poppins text-[10.5px] font-semibold text-white/45">{r.shows}</span>}
          </div>
        </div>
      </div>
      {open && r.missing && (
        <ul className="mt-2 grid gap-x-3 gap-y-1 border-t border-white/[0.06] pt-2 sm:grid-cols-2" data-missing={r.id}>
          {r.missing.shown.map((m) => (
            <li key={m} className="flex min-w-0 items-center gap-1.5 font-poppins text-[11px] font-semibold text-white/60">
              <span aria-hidden className="size-2 shrink-0 rounded-full border border-dashed border-white/40" />
              <span className="truncate">{m}</span>
            </li>
          ))}
          {r.missing.more > 0 && <li className="font-poppins text-[11px] font-semibold text-white/40">and {r.missing.more} more</li>}
        </ul>
      )}
    </div>
  );
}

/* ── wear toggles ────────────────────────────────────────────────────── */

function wears(c: Ctx) {
  const set = c.setLoadout;
  return {
    frame: (id: string): Wear => ({ key: `frame:${id}`, label: 'Frame', on: c.loadout.frame === id, toggle: () => set((l) => ({ ...l, frame: l.frame === id ? null : id })) }),
    title: (id: string): Wear => ({ key: `title:${id}`, label: 'Title', on: c.loadout.title === id, toggle: () => set((l) => ({ ...l, title: l.title === id ? null : id })) }),
    worn: (w: Worn, label: string): Wear => ({ key: `worn:${w}`, label, on: c.loadout.worn.includes(w), toggle: () => set((l) => ({ ...l, worn: l.worn.includes(w) ? l.worn.filter((x) => x !== w) : [...l.worn, w] })) }),
    flag: (k: 'locker' | 'holo', label: string): Wear => ({ key: k, label, on: !!c.loadout[k], toggle: () => set((l) => ({ ...l, [k]: !l[k] })) }),
  };
}

/* ── the families ────────────────────────────────────────────────────── */

interface Family {
  id: Exclude<TagFamily, 'season'>;
  name: string;
  /** The family's own track (crests, item track, dots…), shown while In progress. */
  track: ReactNode;
  /** Earned view: what the track has earned on its own (the crests), if anything. */
  earnedTrack?: ReactNode;
  rewards: Reward[];
}

function families(c: Ctx): Family[] {
  const P = PROGRESS[c.mode];
  const e = (id: string) => c.earned.has(id);
  const p = (id: string, of = 1) => P[id] ?? { have: e(id) ? of : 0, of };
  const W = wears(c);
  const look = lookOf(c.loadout);
  const goats = goatsOf(c);
  const pages = Math.min(12, e('collector') ? 12 : pagesDone(c.mode));
  const ranks = RANKS[c.mode];
  const notGoat = GOAT_GAMES.filter((g) => !goats.includes(g.id)).map((g) => {
    const r = ranks.find((x) => x.game === g.id);
    return r?.tier ? `${g.name} · ${r.tier.replace('Starting11', 'Starting 11')}${r.next ? `, ${r.next.rpToGo} RP to go` : ''}` : `${g.name} · not ranked yet`;
  });
  const listOf = (items: string[], max = 8) => ({ shown: items.slice(0, max), more: Math.max(0, items.length - max) });
  const missing = (id: string) => {
    const q = p(id);
    return q.have < q.of ? missingOf(id, q.of - q.have) : undefined;
  };

  // The first page is the album's own first page, as loaded (the same one the Page Complete unlock shows).
  const pageList = [c.page, ...c.pages.filter((pg) => pg.code !== c.page.code)].slice(0, 12);
  const crests = (onlyEarned: boolean) => (
    <div className="grid grid-cols-6 gap-x-1.5 gap-y-1 md:grid-cols-12" data-crests={pages}>
      {pageList.map((pg, i) => (onlyEarned && i >= pages ? null : (
        <Lit key={pg.code} on={i < pages}>
          <PageCrest code={pg.code} name={pg.name} accent={pg.color} className="w-full max-w-[46px]" />
        </Lit>
      )))}
    </div>
  );

  const badges = p('complete-cabinet', 122);
  const titles = p('every-title', 29);
  const days = e('ever-present') ? { have: SEASON_DAYS, of: SEASON_DAYS } : p('ever-present', SEASON_DAYS);
  const locker = p('full-locker', 40);
  const road = p('road-complete', 50);
  const extras = p('all-extras', 12);

  return [
    {
      id: 'album', name: 'Shmanini album',
      track: (
        <div>
          <TrackHead left={`Pages ${pages} / 12`} right="Each page: 1 free pack + its crest" />
          {crests(false)}
        </div>
      ),
      earnedTrack: pages > 0 ? crests(true) : undefined,
      rewards: [
        { id: 'collector', name: 'Collector', gives: 'Album frame · gold cover · Collector title', art: <MiniCard frame={<AlbumFrame />} look={look} />, ...p('collector', 108), earned: e('collector'), missing: missing('collector'), wear: [W.frame('collector'), W.title('collector')] },
        { id: 'all-extras', name: 'Holo Me', gives: 'Your own sticker, No. 00, page 13', art: <HoloSticker look={look} name={NICK} tilt={-0.5} className="w-[54px]" />, ...extras, earned: e('all-extras'), missing: missing('all-extras'), wear: [W.flag('holo', 'Sticker')], shows: 'Featured on your profile' },
      ],
    },
    {
      id: 'games', name: 'Games',
      track: <GameTrack goats={goats} />,
      rewards: [
        { id: 'treble', name: 'Treble', gives: 'Sash frame in your 3 GOAT games', art: <MiniCard frame={<SashFrame bands={sashBands(goats)} />} look={look} />, have: Math.min(3, goats.length), of: 3, earned: e('treble'), missing: goats.length < 3 ? listOf(notGoat) : undefined, wear: [W.frame('treble')] },
        { id: 'grand-slam', name: 'Grand Slam', gives: 'Ten frame, dated · golden kit', art: <MiniCard frame={<TenFrame date={stampDate('grand-slam')} />} look={{ ...look, jersey: GRAND_SLAM_JERSEY }} />, have: goats.length, of: 10, earned: e('grand-slam'), missing: goats.length < 10 ? listOf(notGoat) : undefined, wear: [W.frame('grand-slam'), W.worn('kit', 'Kit')] },
      ],
    },
    {
      id: 'cabinet', name: 'Cabinet',
      track: (
        <div className="space-y-3">
          <BadgeTrack have={badges.have} of={badges.of} />
          <div>
            <TrackHead left={`Titles ${titles.have} / ${titles.of}`} />
            <Bar have={titles.have} of={titles.of} color={FAMILY_INK.cabinet} className="h-1.5" />
          </div>
        </div>
      ),
      rewards: [
        { id: 'complete-cabinet', name: 'Full Cabinet', gives: 'Cabinet frame with your 3 pins · Full Cabinet title', art: <MiniCard frame={<CabinetFrame badges={PROFILE_PINS.map(shelfPin)} />} look={look} />, ...badges, earned: e('complete-cabinet'), missing: missing('complete-cabinet'), wear: [W.frame('complete-cabinet'), W.title('complete-cabinet')] },
        { id: 'every-title', name: 'Every Title', gives: 'Name on the Shirt: a woven title only these players have', art: <WovenTitleLabel text="Name on the Shirt" className="text-[7.2px]" />, ...titles, earned: e('every-title'), missing: missing('every-title'), wear: [W.title('every-title')] },
        { id: 'hall-of-famer', name: '100 badges', milestone: true, gives: '“100” seal on your badge list, on the way to Full Cabinet', art: <Seal100 className="w-[58px]" />, have: Math.min(100, badges.have), of: 100, earned: e('hall-of-famer'), leftText: `${Math.max(0, 100 - badges.have)} badges to the seal`, shows: 'Stamped on your badge list' },
      ],
    },
    {
      id: 'everyday', name: 'Every day',
      track: <DayStrip have={days.have} of={days.of} />,
      rewards: [
        { id: 'ever-present', name: 'Ever-present', gives: `Teal sleeve band printed ${SEASON_DAYS}`, art: <DayBand days={SEASON_DAYS} className="w-[70px]" />, ...days, earned: e('ever-present'), leftText: `${days.of - days.have} days to go · given on the last day, ${SEASON_CLOSE}`, wear: [W.worn('armband', 'Band')] },
      ],
    },
    {
      id: 'locker', name: 'Locker',
      track: <LockerTrack have={locker.have} of={locker.of} />,
      rewards: [
        { id: 'full-locker', name: 'Full Locker', gives: 'Locker door: your card swings out like a locker door', art: <LockerDoor name={NICK} className="w-[38px]" />, ...locker, earned: e('full-locker'), missing: missing('full-locker'), wear: [W.flag('locker', 'Door')] },
      ],
    },
    {
      id: 'road', name: 'Season Road',
      track: <RoadTrack have={road.have} of={road.of} />,
      rewards: [
        { id: 'road-complete', name: 'Road Complete', gives: 'Finisher frame · Finisher title · celebration (the Road’s level-50 rewards)', art: <MiniCard frame={<FinisherFrame />} look={look} />, ...road, earned: e('road-complete'), leftText: `${road.of - road.have} levels to go`, wear: [W.frame('road-complete'), W.title('road-complete')] },
      ],
    },
  ];
}

function TrackHead({ left, right }: { left: string; right?: string }) {
  return (
    <div className="mb-1.5 flex items-baseline justify-between gap-2">
      <span className="shrink-0 whitespace-nowrap font-poppins text-[11px] font-bold tabular-nums text-white/70">{left}</span>
      {right && <span className="truncate font-poppins text-[10.5px] font-semibold text-white/40">{right}</span>}
    </div>
  );
}

/** Ten item silhouettes, the GOATs in gold first; markers under 3 (Treble) and 10 (Grand Slam). */
function GameTrack({ goats }: { goats: GoatGame[] }) {
  const order = [...goats, ...GOAT_GAMES.map((g) => g.id).filter((g) => !goats.includes(g))];
  return (
    <div data-game-track={goats.length}>
      <TrackHead left={`GOAT in ${goats.length} / 10 games`} right="Each GOAT: that game’s golden item" />
      <div className="relative grid grid-cols-10 gap-1 md:gap-2">
        <span aria-hidden className="absolute inset-x-[5%] top-1/2 h-px -translate-y-1/2 bg-white/10" />
        {order.map((g, i) => {
          const on = i < goats.length;
          const name = GOAT_GAMES.find((x) => x.id === g)!;
          return (
            <span key={g} title={`${name.name} · ${name.item}`} className={cn('relative flex aspect-square max-h-11 items-center justify-center justify-self-center rounded-[7px]', on ? 'bg-[#E4B43C]' : 'border border-dashed border-white/20 bg-[#13232B]')} style={{ width: '100%', maxWidth: 44 }} data-goat-slot={g} data-on={on || undefined}>
              <ItemIcon game={g} color={on ? '#0D1B3E' : 'rgba(255,255,255,0.28)'} bg={on ? '#E4B43C' : '#13232B'} className="size-[62%]" />
            </span>
          );
        })}
      </div>
      <div className="mt-1 grid grid-cols-10 gap-1 md:gap-2" aria-hidden>
        {Array.from({ length: 10 }, (_, i) => (
          <span key={i} className="flex flex-col items-center">
            {(i === 2 || i === 9) && (
              <>
                <span className={cn('h-1.5 w-px', goats.length > i ? 'bg-[#E4B43C]' : 'bg-white/30')} />
                <span className={cn('whitespace-nowrap font-poppins text-[9.5px] font-bold uppercase tracking-wide', goats.length > i ? 'text-[#E9C85B]' : 'text-white/45', i === 9 && 'self-end')}>{i === 2 ? 'Treble' : 'Grand Slam'}</span>
              </>
            )}
          </span>
        ))}
      </div>
    </div>
  );
}

/** Badges toward Full Cabinet, the "100" seal on the way. */
function BadgeTrack({ have, of }: { have: number; of: number }) {
  const at = (100 / of) * 100;
  return (
    <div data-badge-track={`${have}/${of}`}>
      <TrackHead left={`Badges ${have} / ${of}`} right="100: the seal · all: Full Cabinet" />
      <div className="relative pt-1">
        <Bar have={have} of={of} color={FAMILY_INK.cabinet} className="h-1.5" />
        <span className="absolute top-[-10px] -translate-x-1/2" style={{ left: `${at}%` }}>
          <Lit on={have >= 100}><Seal100 className="w-[26px]" /></Lit>
        </span>
      </div>
    </div>
  );
}

/** The season as a calendar: a dot per day, a column per week; played days teal, today ringed. */
function DayStrip({ have, of }: { have: number; of: number }) {
  return (
    <div data-day-strip={`${have}/${of}`}>
      <TrackHead left={`Day ${have} of ${of}`} right={have >= of ? 'Every day of the season' : 'Every day so far'} />
      <div className="grid grid-flow-col grid-rows-7 justify-start gap-[3px] md:gap-1">
        {Array.from({ length: of }, (_, i) => (
          <span key={i} className={cn('size-[9px] rounded-full md:size-[10px]', i < have ? 'bg-[#14B3AF]' : 'bg-white/[0.09]', i === have - 1 && have < of && 'ring-2 ring-white/80 ring-offset-1 ring-offset-[#13232B]')} />
        ))}
      </div>
    </div>
  );
}

/** One locker per slot, filling as its items come in (each slot: 5 items). */
function LockerTrack({ have, of }: { have: number; of: number }) {
  const per = of / LOCKER_SLOTS.length;
  return (
    <div data-locker-track={`${have}/${of}`}>
      <TrackHead left={`Items ${have} / ${of}`} right="Earn-only items + 1 per slot bought with coins from play" />
      <div className="grid grid-cols-8 gap-1.5 md:max-w-[420px]">
        {LOCKER_SLOTS.map((slot, i) => {
          const n = Math.max(0, Math.min(per, have - i * per));
          const full = n >= per;
          return (
            <span key={slot} title={`${slot} · ${n} / ${per}`} className="flex flex-col items-center gap-1" data-locker-slot={slot}>
              <span className={cn('relative block aspect-[3/5] w-full max-w-[34px] overflow-hidden rounded-[3px]', full ? 'bg-[#2F5FD0]' : 'bg-white/[0.06]')}>
                <span className="absolute inset-x-[22%] top-[12%] space-y-[2px]">
                  {[0, 1, 2].map((k) => <span key={k} className={cn('block h-[2px] rounded-full', full ? 'bg-[#1F3F96]' : 'bg-white/10')} />)}
                </span>
                {!full && <span className="absolute inset-x-0 bottom-0 bg-[#2F5FD0]/50" style={{ height: `${(n / per) * 100}%` }} />}
              </span>
              <span className="w-full truncate text-center font-poppins text-[8.5px] font-bold uppercase leading-none text-white/40">{slot}</span>
            </span>
          );
        })}
      </div>
    </div>
  );
}

/** Road levels to 50, with the checkered finish. */
function RoadTrack({ have, of }: { have: number; of: number }) {
  return (
    <div data-road-track={`${have}/${of}`}>
      <TrackHead left={`Level ${have} / ${of}`} />
      <div className="flex items-center gap-1.5">
        <div className="relative h-2 flex-1 overflow-hidden rounded-full bg-white/10">
          <span className="absolute inset-y-0 left-0 rounded-full bg-[#45A85B]" style={{ width: `${(have / of) * 100}%` }} />
          {[10, 20, 30, 40].map((l) => <span key={l} className="absolute inset-y-0 w-px bg-black/30" style={{ left: `${(l / of) * 100}%` }} />)}
        </div>
        <span aria-hidden className="grid h-3 w-4 grid-cols-4 grid-rows-3 overflow-hidden rounded-[2px]">
          {Array.from({ length: 12 }, (_, i) => <span key={i} className={(i + Math.floor(i / 4)) % 2 === 0 ? 'bg-white' : 'bg-[#111317]'} />)}
        </span>
      </div>
    </div>
  );
}

/* ── the Perfect Season ring ─────────────────────────────────────────── */

const RING_COLOR: Record<(typeof RING)[number], string> = {
  collector: FAMILY_INK.album, 'all-extras': FAMILY_INK.album, 'grand-slam': FAMILY_INK.games, 'complete-cabinet': FAMILY_INK.cabinet,
  'every-title': FAMILY_INK.cabinet, 'ever-present': FAMILY_INK.everyday, 'full-locker': FAMILY_INK.locker, 'road-complete': FAMILY_INK.road,
};

function arc(r: number, a0: number, a1: number) {
  const p = (a: number) => [50 + r * Math.sin(a), 50 - r * Math.cos(a)].map((v) => v.toFixed(2)).join(' ');
  return `M${p(a0)} A${r} ${r} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${p(a1)}`;
}

/** One segment per award; Games is twice as long and cut into 10 notches, one per GOAT. */
function PerfectRing({ done, goats, className }: { done: Set<string>; goats: number; className?: string }) {
  const units = RING.map((id) => (id === 'grand-slam' ? 2 : 1));
  const total = units.reduce((a, b) => a + b, 0);
  const gap = 0.07;
  const segs: ReactNode[] = [];
  let at = 0;
  RING.forEach((id, i) => {
    const span = (units[i]! / total) * Math.PI * 2;
    const [a0, a1] = [at + gap / 2, at + span - gap / 2];
    at += span;
    if (id === 'grand-slam') {
      const step = (a1 - a0) / 10;
      for (let k = 0; k < 10; k++) {
        segs.push(<path key={`g${k}`} d={arc(40, a0 + k * step + 0.012, a0 + (k + 1) * step - 0.012)} stroke={k < goats || done.has(id) ? RING_COLOR[id] : 'rgba(255,255,255,0.1)'} strokeWidth="11" fill="none" data-ring-notch={k} />);
      }
      return;
    }
    segs.push(<path key={id} d={arc(40, a0, a1)} stroke={done.has(id) ? RING_COLOR[id] : 'rgba(255,255,255,0.1)'} strokeWidth="11" fill="none" data-ring-seg={id} data-on={done.has(id) || undefined}><title>{awardById(id)?.name}</title></path>);
  });
  const n = RING.filter((id) => done.has(id)).length;
  return (
    <svg viewBox="0 0 100 100" className={className} role="img" aria-label={`Perfect Season: ${n} of ${RING.length}`} data-perfect-ring={n}>
      {segs}
      <text x="50" y="52" textAnchor="middle" fontFamily="Poppins, sans-serif" fontWeight={800} fontSize="17" fill="#fff">{n}/{RING.length}</text>
      <text x="50" y="64" textAnchor="middle" fontFamily="Poppins, sans-serif" fontWeight={700} fontSize="6.4" letterSpacing="0.6" fill="rgba(255,255,255,0.5)">AWARDS</text>
    </svg>
  );
}

function PerfectSeason({ c, show }: { c: Ctx; show: Filter }) {
  const self = c.view === 'self';
  const done = new Set(RING.filter((id) => c.earned.has(id)));
  const earned = c.earned.has('perfect-season');
  if (show === 'earned' && !earned) return null;
  const W = wears(c);
  const look = lookOf(c.loadout);
  return (
    <div className={cn('rounded-[16px] p-3 md:p-4', earned ? 'bg-[#FBFAF6]/[0.07]' : 'bg-white/[0.035]')} data-perfect-season data-earned={earned || undefined}>
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:gap-5">
        <div className="flex items-center gap-3 md:w-[300px] md:shrink-0">
          {self && <PerfectRing done={done} goats={goatsOf(c).length} className="w-[104px] shrink-0 md:w-[118px]" />}
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <WovenTag family="season" className="w-8 shrink-0" />
              <span className="font-poppins text-[15px] font-extrabold uppercase text-white">Perfect Season</span>
            </div>
            <p className="mt-1 font-poppins text-[11.5px] font-semibold leading-snug text-white/55">
              {earned ? 'Every award of Season 3. Each family’s tag is sewn on your white card.' : 'Complete every award below. Each one sews its tag onto a white card.'}
            </p>
          </div>
        </div>
        <div className="grid min-w-0 flex-1 grid-cols-[auto_minmax(0,1fr)] items-center gap-3">
          <button type="button" onClick={() => c.open('perfect-season')} className="flex items-center gap-2" aria-label="Perfect Season rewards">
            <Lit on={earned}><MiniCard frame={<WhiteCardFrame />} look={look} className="w-[56px]" /></Lit>
            <Lit on={earned}><StatueAtGate look={look} className="!w-[104px] rounded-[8px]" /></Lit>
          </button>
          <div className="min-w-0">
            <span className="block font-poppins text-[11px] font-semibold text-white/55">White card · your statue at your stadium gate · title</span>
            <Lit on={earned} className="mt-1 justify-start"><MarbleSeal className="px-2 py-0.5 text-[10px]" /></Lit>
            {earned && self && (
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                <WearButton w={W.frame('perfect-season')} />
                <WearButton w={W.title('perfect-season')} />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ── the cabinet ─────────────────────────────────────────────────────── */

function FamilyRow({ f, c, show }: { f: Family; c: Ctx; show: Filter }) {
  const self = c.view === 'self';
  const rewards = show === 'earned' ? f.rewards.filter((r) => r.earned) : f.rewards;
  const track = show === 'earned' ? f.earnedTrack : f.track;
  if (rewards.length === 0 && !track) return null;
  const got = counted(f.rewards).filter((r) => r.earned).length;
  return (
    <div className="rounded-[16px] bg-white/[0.035] p-3 md:p-4" data-family={f.id}>
      <div className="mb-2.5 flex items-center gap-2">
        <WovenTag family={f.id} className="w-8 shrink-0" />
        <h3 className="flex-1 truncate font-poppins text-[12px] font-extrabold uppercase tracking-[0.08em] text-white">{f.name}</h3>
        {self && <span className="shrink-0 font-poppins text-[11px] font-bold tabular-nums" style={{ color: got === counted(f.rewards).length ? FAMILY_INK[f.id] : 'rgba(255,255,255,0.45)' }}>{got} / {counted(f.rewards).length} rewards</span>}
      </div>
      {track && <div className="mb-3">{track}</div>}
      {rewards.length > 0 && (
        <div className={cn('grid gap-2', rewards.length > 1 && 'md:grid-cols-2')}>
          {rewards.map((r) => <RewardTile key={r.id} r={r} c={c} show={show} />)}
        </div>
      )}
    </div>
  );
}

/** What a visitor sees first: what this player wears from the completion awards. */
const COMPLETION_TITLE: Record<string, string> = { collector: 'Collector', 'complete-cabinet': 'Full Cabinet', 'road-complete': 'Finisher', 'perfect-season': 'Perfect Season S3' };
function Showcase({ c }: { c: Ctx }) {
  const l = c.loadout;
  const has = (id: string | null | undefined): id is string => !!id && c.earned.has(id);
  const items: { key: string; art: ReactNode; caption: string }[] = [];
  if (isCompletionFrame(l.frame) && has(l.frame)) {
    items.push({ key: 'frame', art: <MiniCard frame={completionFrame(l.frame, { goats: goatsOf(c), date: stampDate(l.frame) })} look={lookOf(l)} className="w-[40px]" />, caption: `${awardById(l.frame)?.items.find((i) => i.kind === 'frame')?.name.replace(/ \(.*\)$/, '') ?? 'Frame'}` });
  }
  if (l.title === 'every-title' && has(l.title)) items.push({ key: 'title', art: <WovenTitleLabel text="Name on the Shirt" className="text-[9px]" />, caption: 'Every Title' });
  else if (l.title === 'perfect-season' && has(l.title)) items.push({ key: 'title', art: <MarbleSeal className="px-2 text-[9px]" />, caption: 'Title' });
  else if (has(l.title) && COMPLETION_TITLE[l.title]) items.push({ key: 'title', art: <span className="rounded-[4px] bg-white/[0.08] px-1.5 py-1 font-poppins text-[10px] font-extrabold uppercase tracking-wide text-white">{COMPLETION_TITLE[l.title]}</span>, caption: 'Title' });
  if (l.worn.includes('armband') && has('ever-present')) items.push({ key: 'band', art: <DayBand days={SEASON_DAYS} className="w-[46px]" />, caption: 'Ever-present band' });
  if (l.worn.includes('kit') && has('grand-slam')) items.push({ key: 'kit', art: <span className="flex size-7 items-center justify-center rounded-full bg-[#E4B43C] font-poppins text-[9px] font-black text-[#0D1B3E]">KIT</span>, caption: 'Golden kit' });
  if (l.holo && has('all-extras')) items.push({ key: 'holo', art: <HoloSticker look={lookOf(l)} name={NICK} className="w-[30px]" />, caption: 'Sticker No. 00' });
  if (l.locker && has('full-locker')) items.push({ key: 'locker', art: <LockerDoor name={NICK} className="w-[20px]" />, caption: 'Locker door' });
  if (items.length === 0) return null;
  return (
    <div className="rounded-[16px] bg-white/[0.035] p-3" data-completion-showcase>
      <div className={cn(note, 'mb-2')}>Wearing</div>
      <ul className="flex flex-wrap items-end gap-x-4 gap-y-3">
        {items.map((it) => (
          <li key={it.key} className="flex flex-col items-center gap-1">
            <span className="flex min-h-[40px] items-center">{it.art}</span>
            <span className="font-poppins text-[9.5px] font-bold uppercase tracking-wide text-white/50">{it.caption}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function CompletionCabinet({ c }: { c: Ctx }) {
  const self = c.view === 'self';
  const [filter, setFilter] = useState<Filter>('progress');
  const show: Filter = self ? filter : 'earned';
  const fams = families(c);
  const all = counted(fams.flatMap((f) => f.rewards));
  const got = all.filter((r) => r.earned).length + (c.earned.has('perfect-season') ? 1 : 0);
  const rows = fams.map((f) => <FamilyRow key={f.id} f={f} c={c} show={show} />);
  const empty = show === 'earned' && got === 0 && pagesDone(c.mode) === 0;
  return (
    <section data-awards-this-season data-completion-cabinet={show}>
      <Label right={self ? (
        <div role="radiogroup" aria-label="Show" className="inline-flex rounded-full bg-white/[0.06] p-0.5">
          {(['progress', 'earned'] as const).map((f) => (
            <button key={f} type="button" role="radio" aria-checked={filter === f} onClick={() => setFilter(f)}
              className={cn('h-7 rounded-full px-3 font-poppins text-[10.5px] font-bold uppercase tracking-wide transition-colors', filter === f ? 'bg-white text-[#0E1B3D]' : 'text-white/60 hover:text-white')} data-cabinet-filter={f}>
              {f === 'progress' ? 'In progress' : `Earned · ${got}`}
            </button>
          ))}
        </div>
      ) : <span className={note}>{got} earned</span>}>This season</Label>
      {empty ? (
        <p className="rounded-[16px] bg-white/[0.035] py-6 text-center font-poppins text-[12px] font-semibold text-white/45">Nothing completed yet this season</p>
      ) : (
        <div className="space-y-2.5">
          {!self && <Showcase c={c} />}
          <PerfectSeason c={c} show={show} />
          {rows}
        </div>
      )}
    </section>
  );
}

/** The completion award's own art, large (the award sheet). */
export function CompletionArt({ id, lit, c }: { id: string; lit: boolean; c: Ctx }) {
  const look = lookOf(c.loadout);
  const fam = families(c).flatMap((f) => f.rewards).find((r) => r.id === id);
  let art: ReactNode = fam?.art ?? null;
  if (isCompletionFrame(id)) art = <MiniCard frame={completionFrame(id, { goats: goatsOf(c), date: stampDate(id) })} look={id === 'grand-slam' ? { ...look, jersey: GRAND_SLAM_JERSEY } : look} className="w-[78px]" />;
  else if (id === 'all-extras') art = <HoloSticker look={look} name={NICK} tilt={-0.5} className="w-[90px]" />;
  else if (id === 'hall-of-famer') art = <Seal100 className="w-[92px]" />;
  else if (id === 'ever-present') art = <DayBand days={SEASON_DAYS} className="w-[120px]" />;
  else if (id === 'every-title') art = <WovenTitleLabel text="Name on the Shirt" className="text-[13px]" />;
  else if (id === 'full-locker') art = <LockerDoor name={NICK} className="w-[64px]" />;
  else if (id === 'album-page') art = <PageCrest code={c.page.code} name={c.page.name} accent={c.page.color} className="w-[84px]" />;
  else if (id.startsWith('goat-')) {
    const g = id.slice(5) as GoatGame;
    art = <span className="flex size-[84px] items-center justify-center rounded-[14px] bg-[#E4B43C]"><ItemIcon game={g} color="#0D1B3E" bg="#E4B43C" className="size-[60%]" /></span>;
  }
  if (!art) return null;
  return <Lit on={lit} className="min-h-[124px]">{art}</Lit>;
}

'use client';

/**
 * The completion unlock (COMPLETION-AWARDS-DESIGN §3): one structure for every during-season award, at most 6 s, then
 * one summary (never a queue of cards).
 *   0–0.6 s   the progress bar fills its last notch
 *   0.6–3.5 s the award's own beat
 *   3.5–5 s   the woven tag is sewn onto your card (the award's own completion frame where it gives one)
 *   5–6 s     the summary: the reward(s), what earned them, Wear / Pin / View (they act on the profile tab's demo player)
 * Hall of Famer is a 100-badge milestone: its seal stamps on the badge checklist in about 1.5 s, no card, no tag.
 * Reduced motion: a 200 ms crossfade straight to the summary with the tag already sewn.
 */

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from 'motion/react';
import { Check, Shirt, Sparkles as Celebrate } from 'lucide-react';
import { GOAT_GAMES, DEMO_PROGRESS, type AwardDef } from '@/features/awards/catalog';
import { DayBand, HoloSticker, LockerDoor, LockerSwing, Seal100, StatueAtGate, WovenTitleLabel, type TagFamily } from '@/features/awards/art/completion';
import { MarbleSeal } from '@/features/awards/art/completion/marks';
import { PackFront } from '@/features/stickers/PackFront';
import { TIERS } from '@/features/flair/catalog';
import { cn } from '@/lib/utils';
import { GameItem } from './art';
import type { You } from './figure';
import { familyOf } from '../profile/data';
import { DEMO_STATE, EQUIP, loadoutFor, unlockDemo, updateLoadout, useDemoState, type Equip } from '../profile/store';
import { CollectorBeat, HoloMeBeat, PageCompleteBeat, PageCrestFor, useCompletedPage, type AlbumPage } from './album';
import { BadgeChecklist, BandFigure, CabinetBeat, EverPresentBeat, EveryTitleBeat, GoatBeat, GrandSlamBeat, HallOfFamerBeat, LockerBeat, PerfectBeat, RoadBeat, SEASON_DAYS, TrebleBeat } from './beats';
import { useModalFocus } from './modal';
import { FAMILY_INK, MomentCard, STAGE_CARD_W, TagAt, useTween, type CardKind } from './kit';
import { YouFigure } from './figure';

export type Phase = 'notch' | 'beat' | 'sew' | 'summary';
type Action = 'wear' | 'pin' | 'view';

export interface Reward {
  icon: ReactNode;
  name: string;
  /** Where it shows. */
  where: string;
  action: Action;
  /** Wear / Pin: what it switches on the demo player's profile. View rewards open the profile's cabinet instead. */
  equip?: Equip;
}

export interface Spec {
  family: keyof typeof FAMILY_INK;
  /** The bar's label and its last notch (have → of). */
  bar: { label: string; of: number; from?: string; to?: string };
  card: CardKind;
  /** The tag sewn on (the completion frames carry the season tag). */
  tag: TagFamily;
  beat: ReactNode;
  /** The card at the sew and in the summary; `card` is the card node (with the tag being sewn). */
  hero?: (card: ReactNode, phase: Phase) => ReactNode;
  cardProps?: Partial<Parameters<typeof MomentCard>[0]>;
  rewards: Reward[];
  /** The 100-badge milestone: no card, no sewing, about 1.5 s. */
  short?: boolean;
  /** The summary hero's width classes (default: by award). */
  heroClass?: string;
  /** The capstone summary's statue-and-seal strip (default: shown). */
  statueStrip?: boolean;
}

const FAMILY_NAME: Record<keyof typeof FAMILY_INK, string> = {
  album: 'Shmanini album',
  games: 'Games',
  cabinet: 'Cabinet',
  everyday: 'Every day',
  locker: 'Locker',
  road: 'Season Road',
  capstone: 'Every award',
};

const of = (id: string, fallback: number) => DEMO_PROGRESS[id]?.of ?? fallback;

/** A small frame for a reward row. */
function MiniCard({ kind, you, figure }: { kind: CardKind; you: You; figure?: ReactNode }) {
  return <MomentCard kind={kind} you={you} figure={figure} className="relative w-[25px]" />;
}

function TitleChip({ text }: { text: string }) {
  return <span className="grid h-[22px] place-items-center rounded-[4px] bg-[#F3EBD6] px-1 text-[7px] font-extrabold uppercase leading-none tracking-[0.06em] text-[#13234F]">{text}</span>;
}

/** Each during-season award's unlock: its bar, card, beat and rewards (the rewards with their art and where they show). */
export function specOf(award: AwardDef, you: You, page: AlbumPage | null): Spec {
  const pageName = page?.name ?? null;
  if (award.game) {
    const g = GOAT_GAMES.find((x) => x.id === award.game)!;
    return {
      family: 'games',
      bar: { label: `${g.name} rank`, of: TIERS.length, from: 'Legend', to: 'GOAT' },
      card: 'tier',
      tag: 'games',
      cardProps: { tier: 'GOAT', rp: '3410RP' },
      beat: <GoatBeat game={g.id} />,
      hero: (card) => (
        <div className="relative">
          {card}
          <div className="absolute left-[5%] top-[9.5%] grid aspect-square w-[21%] place-items-center rounded-full border-[0.9cqw] border-white/85 bg-[#0F1E36] p-[3%]" data-card-goat-item>
            <GameItem game={g.id} />
          </div>
        </div>
      ),
      rewards: [{ icon: <GameItem game={g.id} className="size-9" />, name: g.item, where: `Used in ${g.name}: your seat, HUD, VS name line and leaderboard row`, action: 'wear', equip: EQUIP.item(award.id) }],
    };
  }
  switch (award.id) {
    case 'album-page':
      return {
        family: 'album',
        bar: { label: pageName ? `${pageName} · stickers` : 'Page stickers', of: 9 },
        card: 'tier',
        tag: 'album',
        beat: <PageCompleteBeat page={page} />,
        hero: (card) => (
          <div className="relative">
            {card}
            <div className="absolute -right-[12%] top-[2%] w-[34%] rotate-[10deg]" data-card-crest>
              <PageCrestFor page={page} className="w-full" />
            </div>
          </div>
        ),
        rewards: [
          { icon: <PageCrestFor page={page} compact className="w-8" />, name: `${page?.name ?? 'Page'} crest`, where: 'Album page header · your album row on your profile', action: 'view' },
          { icon: <PackFront className="aspect-[5/7] h-9" />, name: '1 free pack', where: 'Waiting in your packs', action: 'view' },
        ],
      };
    case 'collector':
      return {
        family: 'album',
        bar: { label: 'Shmanini stickers', of: 108 },
        card: 'album',
        tag: 'season',
        cardProps: { scene: true },
        beat: <CollectorBeat you={you} />,
        rewards: [
          { icon: <MiniCard kind="album" you={you} />, name: 'Album frame', where: 'Your card, everywhere', action: 'wear', equip: EQUIP.frame('collector') },
          { icon: <GoldAlbum />, name: 'Gold album cover', where: 'Your profile’s album tile', action: 'view' },
          { icon: <GoldSticker />, name: 'Album Gold sticker', where: 'Page 13 of your album', action: 'view' },
          { icon: <TitleChip text="Collector" />, name: '“Collector” title', where: 'Under your name', action: 'wear', equip: EQUIP.title('collector') },
        ],
      };
    case 'all-extras':
      return {
        family: 'album',
        bar: { label: 'Extras', of: of('all-extras', 12) },
        card: 'tier',
        tag: 'album',
        beat: <HoloMeBeat you={you} />,
        hero: (card) => (
          <div className="relative">
            {card}
            <div className="absolute -right-[22%] bottom-[-5%] w-[50%] rotate-[7deg]" data-card-holo>
              <HoloSticker look={you.look} name={you.nick} className="!w-full" />
            </div>
          </div>
        ),
        rewards: [{ icon: <HoloSticker look={you.look} name={you.nick} className="!w-[28px]" />, name: 'Your sticker · No. 00', where: 'Featured on your profile and under your VS card · can’t be traded', action: 'pin', equip: EQUIP.flag('holo') }],
      };
    case 'treble':
      return {
        family: 'games',
        bar: { label: 'GOAT games', of: 3 },
        card: 'sash',
        tag: 'season',
        beat: <TrebleBeat you={you} />,
        rewards: [{ icon: <MiniCard kind="sash" you={you} />, name: 'Sash frame', where: 'Your card, everywhere · in your 3 games’ colours', action: 'wear', equip: EQUIP.frame('treble') }],
      };
    case 'grand-slam':
      return {
        family: 'games',
        bar: { label: 'GOAT games', of: 10 },
        card: 'ten',
        tag: 'season',
        beat: <GrandSlamBeat you={you} />,
        cardProps: { scene: true, figure: <YouFigure look={you.look} goldKit className="w-full" style={{ aspectRatio: '496 / 840' }} /> },
        rewards: [
          { icon: <Shirt className="size-7 text-[#E4B43C]" strokeWidth={2.2} />, name: 'Golden kit', where: 'Shirt, shorts, socks, boots: wherever your figure is drawn', action: 'wear', equip: EQUIP.worn('kit') },
          { icon: <MiniCard kind="ten" you={you} />, name: 'Ten frame', where: 'Your card, everywhere · dated, one tile per game', action: 'wear', equip: EQUIP.frame('grand-slam') },
        ],
      };
    case 'hall-of-famer':
      return {
        family: 'cabinet',
        bar: { label: 'Badges', of: 100 },
        card: 'tier',
        tag: 'cabinet',
        short: true,
        beat: <HallOfFamerBeat />,
        rewards: [{ icon: <Seal100 className="block w-10" />, name: '“100” seal', where: `A milestone on your badge checklist · on the way to Full Cabinet (${DEMO_PROGRESS['complete-cabinet']?.have ?? 117} / ${of('complete-cabinet', 122)})`, action: 'view' }],
      };
    case 'complete-cabinet':
      return {
        family: 'cabinet',
        bar: { label: 'Badges this season', of: of('complete-cabinet', 122) },
        card: 'cabinet',
        tag: 'season',
        cardProps: { scene: true },
        beat: <CabinetBeat you={you} />,
        rewards: [
          { icon: <MiniCard kind="cabinet" you={you} />, name: 'Cabinet frame', where: 'Your card, everywhere · your 3 pinned badges on its shelf', action: 'wear', equip: EQUIP.frame('complete-cabinet') },
          { icon: <TitleChip text="Full Cabinet" />, name: '“Full Cabinet” title', where: 'Under your name', action: 'wear', equip: EQUIP.title('complete-cabinet') },
        ],
      };
    case 'every-title':
      return {
        family: 'cabinet',
        bar: { label: 'Titles this season', of: of('every-title', 29) },
        card: 'tier',
        tag: 'cabinet',
        beat: <EveryTitleBeat you={you} />,
        hero: (card) => (
          <div className="flex flex-col items-center">
            {card}
            <p className="mt-2 max-w-full truncate text-[15px] font-extrabold uppercase leading-none">{you.nick}</p>
            <WovenTitleLabel text="Name on the Shirt" className="mt-1 text-[11px]" />
          </div>
        ),
        rewards: [{ icon: <WovenTitleLabel text="Aa" className="text-[11px]" />, name: 'Name on the Shirt', where: 'A woven-label title under your name, everywhere · only Every Title players have it', action: 'wear', equip: EQUIP.title('every-title') }],
      };
    case 'ever-present':
      return {
        family: 'everyday',
        bar: { label: 'Days played', of: SEASON_DAYS },
        card: 'tier',
        tag: 'everyday',
        beat: <EverPresentBeat you={you} />,
        cardProps: { figure: <BandFigure you={you} /> },
        rewards: [{ icon: <DayBand days={SEASON_DAYS} className="w-11" />, name: `${SEASON_DAYS}-day band`, where: 'On your sleeve wherever your figure is drawn · teal, never the captain’s gold', action: 'wear', equip: EQUIP.worn('armband') }],
      };
    case 'full-locker':
      return {
        family: 'locker',
        bar: { label: 'Locker items', of: of('full-locker', 40) },
        card: 'tier',
        tag: 'locker',
        beat: <LockerBeat you={you} />,
        hero: (card, phase) =>
          phase === 'summary' ? (
            <div className="flex justify-center" data-hero-locker>
              <LockerSwing name={you.nick.slice(0, 7)} replay={false} className="w-full">
                {card}
              </LockerSwing>
            </div>
          ) : (
            card
          ),
        rewards: [{ icon: <LockerDoor className="h-9" name="" />, name: 'Locker door', where: 'Your card swings out on your profile and in the VS intro', action: 'wear', equip: EQUIP.flag('locker') }],
      };
    case 'road-complete':
      return {
        family: 'road',
        bar: { label: 'Season Road level', of: 50 },
        card: 'finisher',
        tag: 'season',
        beat: <RoadBeat you={you} />,
        rewards: [
          { icon: <MiniCard kind="finisher" you={you} />, name: 'Finisher frame', where: 'Your card, everywhere', action: 'wear', equip: EQUIP.frame('road-complete') },
          { icon: <TitleChip text="Finisher" />, name: '“Finisher” title', where: 'Under your name', action: 'wear', equip: EQUIP.title('road-complete') },
          { icon: <Celebrate className="size-7 text-[#7BE08F]" strokeWidth={2.2} />, name: 'Road celebration', where: 'After your wins · in your locker', action: 'view' },
        ],
      };
    case 'perfect-season':
    default:
      return {
        family: 'capstone',
        bar: { label: 'Season 3 awards', of: of('perfect-season', 10) },
        card: 'white',
        tag: 'season',
        cardProps: { scene: true },
        beat: <PerfectBeat you={you} />,
        rewards: [
          { icon: <MiniCard kind="white" you={you} />, name: 'White card', where: 'Your card, everywhere · every family’s tag sewn on', action: 'wear', equip: EQUIP.frame('perfect-season') },
          { icon: <StatueAtGate look={you.look} className="!w-[54px] !rounded-[4px]" />, name: 'Your statue', where: 'At your stadium gate: your profile banner and the VS backdrop', action: 'view' },
          { icon: <span className="block h-[22px] w-[22px] rounded-full border border-[#B9C0C6] bg-[#E9E6DF]" />, name: '“Perfect Season S3” title', where: 'On a marble seal, under your name', action: 'wear', equip: EQUIP.title('perfect-season') },
        ],
      };
  }
}

function GoldAlbum() {
  return (
    <span className="relative block h-9 w-7 overflow-hidden rounded-[3px] bg-[#D4AF37]">
      <span className="absolute inset-y-0 left-0 w-[14%] bg-[#A8841F]" />
      <span className="absolute inset-x-0 top-[34%] text-center text-[9px] font-black text-[#5E4710]">S3</span>
    </span>
  );
}

function GoldSticker() {
  return (
    <span className="grid h-9 w-7 place-items-center rounded-[3px] border-2 border-white bg-[#D4AF37] text-[8px] font-black text-[#5E4710]">00</span>
  );
}

const ACTION_LABEL: Record<Action, [string, string]> = { wear: ['Wear', 'Wearing'], pin: ['Pin', 'Pinned'], view: ['View', 'View'] };

/**
 * Closes the moment and opens the profile tab at the award's cabinet row (the dev page switches tabs on its own nav,
 * so the moment presses that tab).
 */
function openCabinet(awardId: string, close: () => void) {
  const family = familyOf(awardId);
  const target = family === 'perfect' ? '[data-perfect-season]' : `[data-family="${family === 'capstone' ? 'games' : family}"]`;
  close();
  window.setTimeout(() => {
    document.querySelector<HTMLElement>('[data-awards-tabs] [data-tab="profile"]')?.click();
    let tries = 0;
    const seek = () => {
      const row = document.querySelector<HTMLElement>(target);
      if (!row) {
        if (tries++ < 60) requestAnimationFrame(seek);
        return;
      }
      const nav = document.querySelector('[data-awards-tabs]')?.getBoundingClientRect().height ?? 0;
      window.scrollTo({ top: row.getBoundingClientRect().top + window.scrollY - nav - 12 });
      row.setAttribute('tabindex', '-1');
      row.focus({ preventScroll: true });
    };
    requestAnimationFrame(seek);
  }, 0);
}

/** The unlock for one during-season award. `onDone` closes it. */
export function CompletionMoment({ award, you, onDone, respec }: {
  award: AwardDef;
  you: You;
  onDone: () => void;
  /** Dev views: the same structure with other rewards (a proposal's beat, card and summary). */
  respec?: (base: Spec) => Spec;
}) {
  const reduce = useReducedMotion();
  const page = useCompletedPage();
  const base = specOf(award, you, page);
  const spec = respec ? respec(base) : base;
  const [phase, setPhase] = useState<Phase>('notch');
  const [skipped, setSkipped] = useState(false);
  const done = useRef(onDone);
  useEffect(() => void (done.current = onDone));
  const ref = useRef<HTMLDivElement>(null);
  useModalFocus(ref);

  // The phase timers; Skip clears them (the beat unmounts with its own timers and animations).
  useEffect(() => {
    if (reduce || skipped) return;
    const plan: [number, Phase][] = spec.short ? [[400, 'beat'], [1500, 'summary']] : [[600, 'beat'], [3500, 'sew'], [5000, 'summary']];
    const ids = plan.map(([ms, p]) => window.setTimeout(() => setPhase(p), ms));
    return () => ids.forEach((id) => window.clearTimeout(id));
  }, [reduce, skipped, spec.short]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') done.current();
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, []);

  const shown: Phase = reduce || skipped ? 'summary' : phase;
  const summary = shown === 'summary';
  const ink = FAMILY_INK[spec.family]!;
  // The award is the demo player's once the summary shows: the profile tab has it from then on.
  useEffect(() => {
    if (summary) unlockDemo(award.id);
  }, [summary, award.id]);

  const card = (tag: number | undefined) => <MomentCard kind={spec.card} you={you} family={spec.tag} tag={tag} {...spec.cardProps} />;
  const hero = (node: ReactNode) => (spec.hero ? spec.hero(node, shown) : node);

  return (
    <MotionConfig reducedMotion="user">
      <motion.div
        ref={ref}
        tabIndex={-1}
        className="@container fixed inset-0 z-[90] flex flex-col overflow-hidden bg-[#070D1F] font-poppins text-white outline-none"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        onClick={summary ? undefined : () => setSkipped(true)}
        role="dialog"
        aria-modal="true"
        aria-label={`${award.name} unlocked`}
        data-completion-moment={award.id}
        data-phase={shown}
      >
        <header className="shrink-0 px-5 pt-[max(18px,env(safe-area-inset-top))] text-center">
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-white/55">{summary ? (award.milestone ? 'Milestone · Season 3' : 'Unlocked · Season 3') : `Season 3 · ${FAMILY_NAME[spec.family]}`}</p>
          <h2 className="mt-0.5 text-[26px] font-extrabold uppercase leading-tight">{award.name}</h2>
          {!summary && <NotchBar label={spec.bar.label} of={spec.bar.of} from={spec.bar.from} to={spec.bar.to} ink={ink} />}
        </header>

        <main className="relative min-h-0 flex-1">
          {!skipped && (
            <AnimatePresence>
              {shown === 'beat' && (
                <motion.div key="beat" className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }} data-beat={award.id}>
                  {spec.beat}
                </motion.div>
              )}
            </AnimatePresence>
          )}
          {shown === 'sew' && (
            <motion.div className="absolute inset-0 flex flex-col items-center justify-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.15 }} data-sew>
              <div className="@container" style={{ width: STAGE_CARD_W }}>
                {hero(<Sewing kind={spec.card} family={spec.tag} card={card} />)}
              </div>
              <motion.p className="mt-5 text-[11px] font-bold uppercase tracking-[0.18em] text-white/55" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}>
                Sewn onto your card
              </motion.p>
            </motion.div>
          )}
          {summary && <Summary award={award} spec={spec} you={you} hero={spec.short ? <BadgeChecklist stamped live={false} /> : hero(card(undefined))} short={!!spec.short} reduce={!!reduce} onDone={() => done.current()} />}
        </main>

        {!summary && (
          <footer className="flex h-14 shrink-0 items-center justify-center pb-[env(safe-area-inset-bottom)]">
            <button type="button" autoFocus onClick={(e) => (e.stopPropagation(), setSkipped(true))} className="h-10 rounded-full px-5 text-[11px] font-bold uppercase tracking-[0.2em] text-white/45 outline-none hover:text-white focus-visible:ring-2 focus-visible:ring-white/60" data-completion-skip>
              Tap to skip
            </button>
          </footer>
        )}
      </motion.div>
    </MotionConfig>
  );
}

/** The last notch of the progress bar fills (at most 12 notches shown: the last ones of a long count). */
function NotchBar({ label, of: total, from, to, ink }: { label: string; of: number; from?: string; to?: string; ink: string }) {
  const p = useTween(450, 80);
  const n = Math.min(total, 12);
  const full = p >= 1;
  return (
    <div className="mx-auto mt-3 w-full max-w-[340px]" data-notch-bar>
      <div className="flex items-baseline justify-between gap-3 text-[10px] font-bold uppercase tracking-[0.14em] text-white/55">
        <span className="truncate">{label}</span>
        <span className="shrink-0 tabular-nums text-white">{from && to ? (full ? to : from) : `${full ? total : total - 1} / ${total}`}</span>
      </div>
      <div className="mt-1.5 flex items-center gap-[3px]">
        {total > n && <span className="pr-0.5 text-[10px] font-bold leading-none text-white/35">…</span>}
        {Array.from({ length: n }, (_, i) => (
          <span key={i} className="relative h-2 flex-1 overflow-hidden rounded-[2px]" style={{ backgroundColor: i < n - 1 ? 'rgba(255,255,255,0.78)' : 'rgba(255,255,255,0.14)' }}>
            {i === n - 1 && <span className="absolute inset-y-0 left-0 block" style={{ width: `${p * 100}%`, backgroundColor: ink }} />}
          </span>
        ))}
      </div>
    </div>
  );
}

/** 3.5–5 s: the tag lands big over its place, the stitch runs round it, it shrinks into the card. */
function Sewing({ kind, family, card }: { kind: CardKind; family: TagFamily; card: (tag: number | undefined) => ReactNode }) {
  const t = useTween(1450) * 1450;
  const sewn = t >= 1380;
  const progress = Math.min(1, Math.max(0, (t - 120) / 950));
  const k = Math.min(1, Math.max(0, (t - 1080) / 300));
  const scale = 2.6 - 1.6 * (1 - (1 - k) * (1 - k));
  const pop = Math.min(1, t / 120);
  return (
    <div className="relative" data-sewing={sewn ? 'sewn' : 'sewing'}>
      {card(sewn ? undefined : 0)}
      {!sewn && (
        <div style={{ opacity: pop }}>
          <TagAt kind={kind} family={family} progress={progress} scale={scale} />
        </div>
      )}
    </div>
  );
}

function Summary({ award, spec, you, hero, short, reduce, onDone }: { award: AwardDef; spec: Spec; you: You; hero: ReactNode; short: boolean; reduce: boolean; onDone: () => void }) {
  const demo = useDemoState();
  const loadout = loadoutFor(DEMO_STATE.mode, DEMO_STATE.phase, demo);
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 2200);
    return () => window.clearTimeout(id);
  }, [toast]);
  const fade = (i: number) => (reduce ? {} : { initial: { opacity: 0, y: 10 }, animate: { opacity: 1, y: 0 }, transition: { delay: 0.25 + i * 0.08, duration: 0.25 } });
  const act = (r: Reward) => {
    if (!r.equip) return openCabinet(award.id, onDone);
    const on = r.equip.on(loadout);
    updateLoadout(DEMO_STATE.mode, DEMO_STATE.phase, r.equip.toggle);
    setToast(on ? `${r.name}: taken off your profile` : `${r.name}: on your profile now`);
  };
  return (
    <div className="absolute inset-0 overflow-y-auto" data-summary>
      <div className="flex min-h-full flex-col items-center justify-center gap-6 px-5 pb-6 pt-3 @3xl:flex-row @3xl:gap-12">
        <motion.div layout={!reduce} className={cn('shrink-0', spec.heroClass ?? (short ? 'w-[min(78vw,300px)]' : award.id === 'full-locker' ? 'w-[180px] @3xl:w-[210px]' : 'w-[164px] @3xl:w-[220px]'))} initial={reduce ? false : { scale: 1.12, opacity: 0.6 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.35, ease: [0.2, 0.8, 0.2, 1] }} data-summary-hero>
          <div className="@container">{hero}</div>
        </motion.div>
        <div className="flex w-full max-w-[380px] flex-col">
          <motion.p className="text-[12px] leading-snug text-white/65" {...fade(0)} data-summary-earned>
            <span className="font-bold text-white">Earned:</span> {award.how}
          </motion.p>
          <ul className="mt-3 flex flex-col gap-2" data-summary-rewards>
            {spec.rewards.map((r, i) => {
              const on = !!r.equip?.on(loadout);
              return (
                <motion.li key={r.name} className="flex items-center gap-3 rounded-[12px] bg-white/[0.06] py-2 pl-2 pr-2.5" {...fade(i + 1)} data-reward={r.name}>
                  <span className="grid h-11 w-12 shrink-0 place-items-center overflow-hidden">{r.icon}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-extrabold uppercase leading-tight">{r.name}</span>
                    <span className="mt-0.5 line-clamp-2 block text-[11px] leading-snug text-white/55">{r.where}</span>
                  </span>
                  <button type="button" onClick={() => act(r)} aria-pressed={r.equip ? on : undefined} className={cn('flex h-8 shrink-0 items-center gap-1 rounded-full px-3.5 text-[11px] font-bold uppercase tracking-[0.06em] outline-none focus-visible:ring-2 focus-visible:ring-white/70', on ? 'bg-white/10 text-white' : 'bg-white text-[#0E1B3D] hover:opacity-90')} data-reward-action={r.action} data-on={on || undefined}>
                    {on && <Check className="size-3.5" strokeWidth={3} />}
                    {ACTION_LABEL[r.action][on ? 1 : 0]}
                  </button>
                </motion.li>
              );
            })}
          </ul>
          <motion.div className="mt-4 flex gap-2" {...fade(spec.rewards.length + 1)}>
            <button type="button" onClick={() => openCabinet(award.id, onDone)} className="h-10 flex-1 rounded-full bg-white/10 text-[11px] font-bold uppercase tracking-[0.1em] hover:bg-white/15" data-summary-view>
              View in cabinet
            </button>
            <button type="button" autoFocus onClick={onDone} className="h-10 flex-1 rounded-full bg-brand-yellow text-[11px] font-bold uppercase tracking-[0.1em] text-[#0E1B3D] hover:opacity-90" data-summary-done>
              Done
            </button>
          </motion.div>
          {award.id === 'perfect-season' && spec.statueStrip !== false && (
            <motion.div className="mt-4 flex items-center gap-3 rounded-[12px] bg-white/[0.04] p-2" {...fade(spec.rewards.length + 2)}>
              <StatueAtGate look={you.look} className="!w-[120px] shrink-0 !rounded-[6px]" />
              <MarbleSeal className="text-[10px]" />
            </motion.div>
          )}
        </div>
      </div>
      <AnimatePresence>
        {toast && (
          <motion.div className="pointer-events-none fixed inset-x-0 bottom-6 z-[97] flex justify-center px-4" initial={{ y: 12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 12, opacity: 0 }} role="status">
            <span className="rounded-full bg-white px-4 py-2 text-[12px] font-bold text-[#0E1B3D]">{toast}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

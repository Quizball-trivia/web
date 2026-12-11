'use client';

import type { ReactNode } from 'react';
import { awardById } from '@/features/awards/catalog';
import { HonourCard, heldFromAward } from '@/features/awards/card/HonourCard';
import { ClassicIcon, type ClassicId } from '@/features/flair/art/BadgeIcons';
import { YOU_PRESET } from '@/features/stage-games/fixtures';
import { AvatarFullBody } from '@/features/zone-match/AvatarFullBody';
import { StadiumArt } from '@/features/stadiums/art/StadiumArt';
import type { StadiumId } from '@/features/stadiums/art/scenes';
import { AlbumFrame, CabinetFrame, FinisherFrame, FRAME_WINDOW, SashFrame, TenFrame, WhiteCardFrame, type SashBand } from './frames';
import { FALLBACK as INVENTED_ALBUM, usePaniniData } from '@/features/flair/proto/panini/data';
import { DayBand, DayBandOnSleeve, HoloSticker, HoloStickerLive, LockerDoor, LockerSwing, PageCrest, Seal100, StatueAtGate, WovenTitleLabel } from './marks';
import { CompletionCard, type CompletionFrameId } from './shared';
import { TAG_FAMILIES, WovenTag } from './WovenTag';

const LOOK = YOU_PRESET.look;
const NICK = 'VARELO9';

/** Invented demo: the three GOAT games' colours. */
const SASH: readonly [SashBand, SashBand, SashBand] = [
  { game: 'darts-501', color: '#D93A3A' },
  { game: 'tenable', color: '#F2B705' },
  { game: 'tic-tac-toe', color: '#1CB0F6' },
];

const pin = (id: ClassicId) => (
  <svg viewBox="0 0 64 64" className="size-full overflow-visible" aria-hidden>
    <ClassicIcon id={id} />
  </svg>
);

const FRAMES: { id: string; frame: string; award: string; make: (backdrop?: boolean) => ReactNode }[] = [
  { id: 'album', frame: 'Album frame', award: 'Collector · 108/108', make: (b) => <AlbumFrame backdrop={b} /> },
  { id: 'sash', frame: 'Sash frame', award: 'Treble · 3 GOATs', make: (b) => <SashFrame bands={SASH} backdrop={b} /> },
  { id: 'ten', frame: 'Ten frame', award: 'Grand Slam · 10 GOATs', make: (b) => <TenFrame date="14 FEB 2027" backdrop={b} /> },
  { id: 'cabinet', frame: 'Cabinet frame', award: 'Full Cabinet', make: (b) => <CabinetFrame badges={[pin('hat_trick_hero'), pin('clean_sheet'), pin('winning_streak')]} backdrop={b} /> },
  { id: 'white', frame: 'White card', award: 'Perfect Season', make: (b) => <WhiteCardFrame backdrop={b} /> },
  { id: 'finisher', frame: 'Finisher frame', award: 'Road level 50', make: (b) => <FinisherFrame backdrop={b} /> },
];

/** Completion frames ride on the tier card's layout (HonourCard draws no foot badge under an override). */
const OVERRIDE_REF = { kind: 'tier', tier: 'GOAT' } as const;

const SCENE_IDS: StadiumId[] = ['floodlit', 'tbilisi', 'madrid', 'desert', 'local', 'rio'];

/** A scene placed in a frame's art box (card units → %). */
function InWindow({ id, children }: { id: CompletionFrameId; children: ReactNode }) {
  const w = FRAME_WINDOW[id];
  return (
    <div className="absolute overflow-hidden" style={{ left: `${w.x / 2}%`, top: `${(w.y / 320) * 100}%`, width: `${w.w / 2}%`, height: `${(w.h / 320) * 100}%` }}>
      {children}
    </div>
  );
}

/** A showdown-style backdrop: the stadium over a strip of pitch (night). */
function SceneFill({ id }: { id: StadiumId }) {
  return (
    <div className="absolute inset-0 overflow-hidden bg-[#0B1A2E]">
      <div className="absolute inset-x-0 top-0 bottom-[19%]">
        <StadiumArt id={id} night animate={false} align="xMidYMax" />
      </div>
      <div className="absolute inset-x-0 bottom-0 h-[22%]" style={{ background: 'repeating-linear-gradient(90deg, #123B22 0 28px, #174829 28px 56px)' }} />
    </div>
  );
}

const H2 = 'mb-4 mt-10 text-sm font-extrabold uppercase text-white/60 first:mt-0';

function Card({ el, className }: { el: ReactNode; className: string }) {
  return <CompletionCard frame={el} look={LOOK} tierLabel="GOAT" rpLabel="3410RP" className={className} />;
}

function GoldenBallCard({ className }: { className: string }) {
  const ball = awardById('golden-ball')!;
  return (
    <HonourCard
      frame={{ kind: 'season', tier: 'GOAT', season: 3, stamp: { top: 'Golden Ball · S3', bottom: NICK } }}
      look={LOOK}
      tierLabel="GOAT"
      rpLabel="3410RP"
      hold={heldFromAward(ball)}
      className={className}
    />
  );
}

/** /dev/awards?tab=completion: the completion frames (300 px and 40 px), the marks, and results vs completion. */
export function CompletionPreview() {
  return (
    <div className="min-h-dvh bg-[#0B1619] p-6 font-poppins text-white" data-completion-preview>
      <h2 className={H2}>Completion frames · 300 px</h2>
      <div className="flex flex-wrap gap-6" data-completion-frames>
        {FRAMES.map((f) => (
          <figure key={f.id} className="flex flex-col items-center gap-2 rounded-xl bg-white/5 p-3" data-frame={f.id}>
            <Card el={f.make()} className="w-[300px]" />
            <div className="flex w-full items-end justify-between gap-3">
              <figcaption className="text-xs font-bold text-white/75">
                {f.frame}
                <span className="block font-semibold text-white/45">{f.award}</span>
              </figcaption>
              <Card el={f.make()} className="w-[40px]" />
            </div>
          </figure>
        ))}
      </div>

      <h2 className={H2}>Large (360 px) with a stadium scene in the window</h2>
      <div className="flex flex-wrap gap-6" data-completion-scene>
        {FRAMES.map((f, i) => (
          <CompletionCard key={f.id} frame={f.make(false)} scene={<InWindow id={f.id as CompletionFrameId}><SceneFill id={SCENE_IDS[i % SCENE_IDS.length]!} /></InWindow>} look={LOOK} tierLabel="GOAT" rpLabel="3410RP" className="w-[360px]" />
        ))}
      </div>

      <h2 className={H2}>At 40 px (leaderboard row), results last</h2>
      <div className="flex flex-wrap items-end gap-3 rounded-xl bg-white/5 p-4" data-completion-40>
        {FRAMES.map((f) => (
          <div key={f.id} className="flex flex-col items-center gap-1">
            <Card el={f.make()} className="w-[40px]" />
            <span className="text-[9px] font-bold uppercase text-white/50">{f.id}</span>
          </div>
        ))}
        <div className="mx-2 h-16 w-px bg-white/15" />
        <div className="flex flex-col items-center gap-1">
          <GoldenBallCard className="w-[40px]" />
          <span className="text-[9px] font-bold uppercase text-white/50">g. ball</span>
        </div>
      </div>

      <h2 className={H2}>Results vs completion</h2>
      <div className="flex flex-wrap items-start gap-8 rounded-xl bg-white/5 p-5" data-results-vs>
        <figure className="flex flex-col items-center gap-2">
          <GoldenBallCard className="w-[300px]" />
          <figcaption className="text-center text-xs font-bold text-white/75">
            Results · Golden Ball
            <span className="block font-semibold text-white/45">metal, engraved plate, medallion, trophy in hand</span>
          </figcaption>
        </figure>
        <figure className="flex flex-col items-center gap-2">
          <Card el={<AlbumFrame />} className="w-[300px]" />
          <figcaption className="text-center text-xs font-bold text-white/75">
            Completion · Collector
            <span className="block font-semibold text-white/45">paper and cloth, woven tag at the bottom-left</span>
          </figcaption>
        </figure>
      </div>

      <h2 className={H2}>In HonourCard via frameOverride (tier layout), with a flag</h2>
      <div className="flex flex-wrap items-end gap-4 rounded-xl bg-white/5 p-4" data-completion-override>
        {FRAMES.map((f) => (
          <HonourCard key={f.id} frame={OVERRIDE_REF} frameOverride={f.make()} look={LOOK} tierLabel="GOAT" rpLabel="3410RP" country="GE" className="w-[150px]" />
        ))}
      </div>

      <h2 className={H2}>Marks and items</h2>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-6" data-completion-marks>
        <Mark title="Woven tag" sub="family mark · each family · draw-on 0 → 1">
          <WovenTag className="w-28" title="Season 3 complete" />
          <div className="flex flex-wrap justify-center gap-1.5">
            {TAG_FAMILIES.map((f) => (
              <WovenTag key={f} family={f} className="w-12" />
            ))}
          </div>
          <div className="flex gap-2">
            {[0.1, 0.35, 0.6, 0.85, 1].map((p) => (
              <WovenTag key={p} progress={p} className="w-12" />
            ))}
          </div>
        </Mark>
        <Mark title="Page crest" sub="Page Complete · embroidered shield, the page’s flag, woven code ribbon · 24 / 48 / 160 px">
          <CrestSizes />
        </Mark>
        <Mark title="Holo sticker · No. 00" sub="Holo Me · tilt -1, 0, 1 · hover the big one">
          <div className="flex items-end gap-3">
            <HoloStickerLive look={LOOK} name={NICK} className="w-36" />
            <div className="flex flex-col gap-2">
              <HoloSticker look={LOOK} name={NICK} tilt={-1} className="w-16" />
              <HoloSticker look={LOOK} name={NICK} tilt={1} className="w-16" />
            </div>
          </div>
        </Mark>
        <Mark title="Day-count band" sub="Ever-present · teal, never the gold captain armband">
          <div className="flex items-center gap-4">
            <DayBand days={120} className="w-32" />
            <div className="relative w-28">
              <AvatarFullBody customization={LOOK} className="w-full" />
              <DayBandOnSleeve days={120} />
            </div>
          </div>
        </Mark>
        <Mark title="Woven title label" sub="Every Title · under your name">
          <WovenTitleLabel text="Name on the Shirt" className="text-lg" />
          <div className="flex flex-col items-center gap-1 rounded-lg bg-[#13232B] px-4 py-3">
            <span className="text-sm font-extrabold">{NICK}</span>
            <WovenTitleLabel text="Name on the Shirt" className="text-[11px]" />
          </div>
        </Mark>
        <Mark title="“100” seal" sub="100 badges · on the badge checklist">
          <div className="flex items-center gap-4">
            <Seal100 className="w-28" />
            <Seal100 className="w-10" />
          </div>
        </Mark>
        <Mark title="Locker door" sub="Full Locker · the card swings out">
          <div className="flex items-start gap-4">
            <LockerDoor name={NICK} className="w-24" />
            <LockerSwing name={NICK}>
              <Card el={<WhiteCardFrame />} className="w-full" />
            </LockerSwing>
          </div>
        </Mark>
        <Mark title="Statue at the stadium gate" sub="Perfect Season · profile banner, VS backdrop">
          <StatueAtGate look={LOOK} className="w-full max-w-[360px]" />
        </Mark>
      </div>
    </div>
  );
}

function Mark({ title, sub, children }: { title: string; sub: string; children: ReactNode }) {
  return (
    <figure className="flex flex-col items-center gap-4 rounded-xl bg-white/5 p-4" data-mark={title}>
      {children}
      <figcaption className="mt-auto text-center text-xs font-bold text-white/75">
        {title}
        <span className="block font-semibold text-white/45">{sub}</span>
      </figcaption>
    </figure>
  );
}

/** Three album pages (as loaded at runtime) and the invented fallback page, each at 24, 48 and 160 px wide. */
function CrestSizes() {
  const { data } = usePaniniData();
  const pick = ['GEO', 'TUR', 'WLD'].map((code) => data.pages.find((p) => p.code === code)).filter((p) => !!p);
  const list = [...(pick.length ? pick : data.pages.slice(0, 3)), { ...INVENTED_ALBUM.pages[0]!, invented: true }];
  return (
    <div className="flex flex-col gap-4" data-crest-sizes>
      {list.map((p) => (
        <div key={p.code + ('invented' in p ? '-inv' : '')} className="flex items-end gap-4" data-crest-row={'invented' in p ? 'invented' : p.code}>
          <PageCrest code={p.code} name={p.name} accent={p.accent} compact className="w-6 shrink-0" />
          <PageCrest code={p.code} name={p.name} accent={p.accent} className="w-12 shrink-0" />
          <PageCrest code={p.code} name={p.name} accent={p.accent} className="w-40 shrink-0" />
          <span className="pb-1 font-poppins text-[11px] font-bold uppercase text-white/60">{'invented' in p ? `${p.name} (invented fallback)` : p.name}</span>
        </div>
      ))}
    </div>
  );
}

'use client';

/**
 * Card faces for the shared unlock card (UnlockMoment's `face`), one per award item, and the queue each award plays.
 * The card face is about 200 × 280 px.
 */

import { useState, type ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { AvatarPreview } from '@/components/AvatarPreview';
import { FlairFrame, type FrameRef } from '@/features/flair/FlairFrame';
import { FrameWindowFigure } from '@/features/flair/FrameWindowFigure';
import { PlayerTitle } from '@/features/flair/PlayerTitle';
import type { Tier } from '@/features/flair/catalog';
import { STADIUM_BY_ID } from '@/features/stadiums/catalog';
import type { Collectible } from '@/features/collection-layouts/model';
import type { UnlockItem } from '@/features/unlock/UnlockMoment';
import { GOAT_GAMES, type AwardDef, type AwardItem, type AwardItemKind } from '@/features/awards/catalog';
import { AlbumCover, Armband, GOLD, GameItem, GoatStamp, GoldBoots, GoldGloves, TrebleCrest, type Metal } from './art';
import { HoldingTrophy } from '@/features/awards/art/HoldingTrophy';
import { METAL, NATION, NationFlag, YouFigure, trophyHold, type You } from './figure';
import { DayBand, DayBandOnSleeve, HoloSticker, LockerSwing, Seal100, StatueAtGate, WovenTitleLabel } from '@/features/awards/art/completion';
import { MarbleSeal } from '@/features/awards/art/completion/marks';
import { PackFront } from '@/features/stickers/PackFront';
import { AvatarFullBody } from '@/features/zone-match/AvatarFullBody';
import { COMPLETION_ART } from '../profile/completion';
import { Fit, PageCrestFor, YouSticker, useCompletedPage } from './album';
import { MomentCard } from './kit';

/** An engraved plate under an item. */
export function Plate({ lines, metal = GOLD }: { lines: string[]; metal?: Metal }) {
  return (
    <div className="rounded-[6px] px-2.5 py-1.5 text-center font-poppins leading-tight" style={{ backgroundColor: metal.dark, color: metal.pale }} data-plate>
      {lines.map((l, i) => (
        <p key={i} className={i === 0 ? 'truncate text-[11px] font-extrabold uppercase' : 'truncate text-[8.5px] font-bold uppercase tracking-[0.12em] opacity-80'}>
          {l}
        </p>
      ))}
    </div>
  );
}

function ItemWithPlate({ art, lines, metal }: { art: ReactNode; lines: string[]; metal?: Metal }) {
  return (
    <div className="flex size-full flex-col items-center justify-center gap-3">
      <div className="grid w-[78%] place-items-center">{art}</div>
      <div className="w-[92%]">
        <Plate lines={lines} metal={metal} />
      </div>
    </div>
  );
}

/* ── frames ──────────────────────────────────────────────────────────── */

const FRAME_STAMP: Record<string, { top: string; bottom: string; tier?: Tier }> = {
  breakthrough: { top: 'S3 · Best new player', bottom: 'Breakthrough' },
  'golden-ball': { top: 'Golden Ball · S3', bottom: '' },
  'silver-ball': { top: 'Silver Ball · S3', bottom: '', tier: 'Captain' },
  'bronze-ball': { top: 'Bronze Ball · S3', bottom: '', tier: 'Reserve' },
  'team-of-season': { top: 'S3 · Top 11', bottom: 'Team of the Season' },
};

/**
 * The award's engraved frame with your figure in it (the earned-frame art, stamped). With a `width` it is that size;
 * without, it fits the box it's in (the card face) and sits centred both ways.
 */
export function FrameFace({ award, you, width }: { award: string; you: You; width?: number }) {
  const [fit, setFit] = useState(0);
  if (width) return <FrameCard award={award} you={you} width={width} />;
  return (
    <div
      className="flex size-full items-center justify-center"
      ref={(el) => {
        if (!el) return;
        // The figure is drawn for the frame's pixel width, so the frame takes a measured size, not a shrinking one.
        const ro = new ResizeObserver(([e]) => setFit(Math.floor(Math.min(e!.contentRect.width, (e!.contentRect.height * 200) / 320))));
        ro.observe(el);
        return () => ro.disconnect();
      }}
      data-frame-fit
    >
      {fit > 0 && <FrameCard award={award} you={you} width={fit} />}
    </div>
  );
}

function FrameCard({ award, you, width }: { award: string; you: You; width: number }) {
  const s = FRAME_STAMP[award] ?? { top: 'Season 3', bottom: award };
  const frame: FrameRef = { kind: 'season', tier: s.tier ?? 'GOAT', season: 3, stamp: { top: s.top, bottom: s.bottom || you.nick } };
  return (
    <div className="relative aspect-[200/320] shrink-0" style={{ width }} data-frame-face={award}>
      <FlairFrame frame={frame} words />
      <FrameWindowFigure frame={frame} customization={you.look} cardWidth={width} />
    </div>
  );
}

/* ── titles ──────────────────────────────────────────────────────────── */

function TitleFace({ text, you }: { text: string; you: You }) {
  return (
    <div className="flex size-full flex-col items-center justify-center">
      <div className="w-[58%]">
        <AvatarPreview customization={you.look} width="100%" />
      </div>
      <div className="-mt-1 w-full rounded-[12px] bg-[#0E1B3D] px-3 py-3 text-center ring-1 ring-white/10">
        <p className="truncate font-poppins text-[14px] font-extrabold uppercase text-white">{you.nick}</p>
        <div className="mt-1.5 flex justify-center">
          <PlayerTitle title={{ text, seal: 'gold' }} size="lg" />
        </div>
      </div>
    </div>
  );
}

/* ── the stand named after you ─────────────────────────── */

/**
 * The stand named after you, as part of your home ground: a small plan of the ground with that end lit, then the
 * stand itself, its sign "THE {NICK} END" and, under it, who it's named after.
 */
export function StandName({ you }: { you: You }) {
  const reduce = useReducedMotion();
  const sign = `THE ${you.nick} END`;
  const ground = STADIUM_BY_ID[you.stadium]?.name ?? 'Your home ground';
  const fit = (text: string, max: number, per: number) => (text.length * per > max ? { textLength: max, lengthAdjust: 'spacingAndGlyphs' as const } : {});
  return (
    <svg viewBox="0 0 200 280" className="size-full" role="img" aria-label={`${sign}, a stand at ${ground} named after ${you.nick}`} data-stand-name={sign}>
      <rect width="200" height="280" rx="10" fill="#0E1B3D" />
      {/* The ground from above: four stands round the pitch, yours (the top end) in gold. */}
      <g data-stand-plan>
        <rect x="38" y="16" width="124" height="96" rx="16" fill="#24335F" />
        <rect x="58" y="34" width="84" height="60" rx="2" fill="#2F7A3A" />
        <g fill="none" stroke="#FFFFFF" strokeOpacity="0.55" strokeWidth="1.2">
          <rect x="62" y="38" width="76" height="52" />
          <line x1="62" y1="64" x2="138" y2="64" />
          <circle cx="100" cy="64" r="8" />
        </g>
        <motion.rect x="58" y="18" width="84" height="14" rx="3" fill={GOLD.base} initial={reduce ? false : { opacity: 0.25 }} animate={{ opacity: 1 }} transition={{ delay: 0.3, duration: 0.3 }} />
        <text x="100" y="128" textAnchor="middle" fontFamily="Poppins, sans-serif" fontWeight="700" fontSize="8" letterSpacing="1" fill="#FFFFFF" fillOpacity="0.6" {...fit(ground.toUpperCase(), 170, 5.6)}>
          {ground.toUpperCase()}
        </text>
      </g>
      {/* That stand, from the pitch: roof, sign, rows of seats. */}
      <path d="M8 146 L192 140 L192 152 L8 160 Z" fill="#C9D1DA" />
      {[30, 80, 130, 172].map((x) => (
        <rect key={x} x={x} y="150" width="3" height="22" fill="#8C939E" />
      ))}
      <path d="M8 160 L192 152 L192 262 L8 262 Z" fill="#13224D" />
      {Array.from({ length: 7 }, (_, r) => (
        <path key={r} d={`M8 ${208 + r * 8} L192 ${202 + r * 8.6} L192 ${205.5 + r * 8.6} L8 ${211.5 + r * 8} Z`} fill={r % 2 ? '#1645FF' : '#2E5BFF'} />
      ))}
      <motion.g initial={reduce ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5, type: 'spring', stiffness: 300, damping: 24 }}>
        <rect x="16" y="166" width="168" height="34" rx="3" fill="#070D1F" stroke={GOLD.dark} strokeWidth="1.5" />
        <text x="100" y="181" textAnchor="middle" fontFamily="Poppins, sans-serif" fontWeight="800" fontSize="12" fill={GOLD.base} {...fit(sign, 156, 8.4)}>
          {sign}
        </text>
        <text x="100" y="194" textAnchor="middle" fontFamily="Poppins, sans-serif" fontWeight="600" fontSize="7.5" fill="#FFFFFF" fillOpacity="0.8" {...fit(`named after ${you.nick}`, 150, 4.6)}>
          named after <tspan fontWeight="800" fill="#FFFFFF" fillOpacity="1">{you.nick}</tspan>
        </text>
      </motion.g>
      <rect x="8" y="262" width="184" height="10" rx="2" fill="#2F7A3A" />
    </svg>
  );
}

/* ── the face for each item ──────────────────────────────────────────── */

/** You holding the result's trophy at the chest (HoldingTrophy), with what you wear for it. */
function HeldFace({ award, you }: { award: AwardDef; you: You }) {
  const { wear, ...hold } = trophyHold(award);
  return (
    <div className="relative h-full" style={{ aspectRatio: '496 / 840' }}>
      <HoldingTrophy look={you.look} {...hold} mode="chest" wear={wear('chest')} className="absolute inset-x-0 bottom-0" />
    </div>
  );
}

/** The gold star over your flag (Nations Globe). */
function FlagStarFace() {
  return (
    <div className="flex size-full flex-col items-center justify-center gap-4">
      <div className="relative w-[78%]">
        <NationFlag className="block w-full rounded-[6px]" />
        <svg viewBox="0 0 24 23" className="absolute -right-[8%] -top-[18%] w-[30%]" aria-hidden>
          <path d="M12 0 L15 8 L24 8 L17 13 L20 22 L12 17 L4 22 L7 13 L0 8 L9 8 Z" fill={GOLD.base} stroke={GOLD.dark} strokeWidth="1" />
        </svg>
      </div>
      <div className="w-[92%]">
        <Plate lines={[`${NATION.name} · Nations champions`, 'Season 3']} />
      </div>
    </div>
  );
}

/* ── the completion rewards' own faces (cloth frames, woven and marble titles, pins, the No. 00 sticker, the band) ── */

/** A cloth completion frame (Album, Sash, Ten, Cabinet, White card, Finisher) with your figure, fitted to the face. */
export function ClothFrameFace({ award, you }: { award: keyof typeof COMPLETION_ART; you: You }) {
  return (
    <Fit ratio={200 / 320}>
      <MomentCard kind={COMPLETION_ART[award]} you={you} />
    </Fit>
  );
}

function SpecialTitleFace({ you, children }: { you: You; children: ReactNode }) {
  return (
    <div className="flex size-full flex-col items-center justify-center">
      <div className="w-[58%]">
        <AvatarPreview customization={you.look} width="100%" />
      </div>
      <div className="-mt-1 flex w-full flex-col items-center rounded-[12px] bg-[#0E1B3D] px-3 py-3 text-center ring-1 ring-white/10">
        <p className="truncate font-poppins text-[14px] font-extrabold uppercase text-white">{you.nick}</p>
        <div className="mt-1.5">{children}</div>
      </div>
    </div>
  );
}

function CrestFace() {
  const page = useCompletedPage();
  return (
    <div className="flex size-full flex-col items-center justify-center gap-4">
      <PageCrestFor page={page} className="w-[52%]" />
      <p className="font-poppins text-[11px] font-bold uppercase tracking-[0.16em] text-white/60">{page ? `${page.name} · page complete` : 'Page complete'}</p>
    </div>
  );
}

/** Your figure with the teal day band on the sleeve, the band itself under it. */
function DayBandFace({ you }: { you: You }) {
  return (
    <div className="flex size-full flex-col items-center justify-end gap-2">
      <div className="relative h-[70%]" style={{ aspectRatio: '496 / 840' }}>
        <AvatarFullBody customization={you.look} className="w-full" />
        <DayBandOnSleeve days={120} />
      </div>
      <DayBand days={120} className="w-[56%]" />
    </div>
  );
}

/** Full Locker's card animation: your card swings out of the locker door (plays once on the face). */
function LockerFace({ you }: { you: You }) {
  return (
    <div className="grid size-full place-items-center">
      <LockerSwing name={you.nick.slice(0, 7)} replay={false} className="w-[66%]">
        <MomentCard kind="tier" you={you} family="locker" />
      </LockerSwing>
    </div>
  );
}

const isCloth = (id: string): id is keyof typeof COMPLETION_ART => id in COMPLETION_ART;

function faceFor(award: AwardDef, item: AwardItem, you: You): ReactNode {
  const tall = (node: ReactNode) => <div className="relative h-full" style={{ aspectRatio: '496 / 840' }}>{node}</div>;
  const metal = award.metal ?? 'gold';
  switch (item.kind) {
    case 'frame':
      if (award.id === 'nations-globe') return <FlagStarFace />;
      if (isCloth(award.id)) return <ClothFrameFace award={award.id} you={you} />;
      return <FrameFace award={award.id} you={you} />;
    case 'title':
      if (award.id === 'every-title') return <SpecialTitleFace you={you}><WovenTitleLabel text="Name on the Shirt" className="text-[13px]" /></SpecialTitleFace>;
      if (award.id === 'perfect-season') return <SpecialTitleFace you={you}><MarbleSeal className="text-[11px]" /></SpecialTitleFace>;
      return <TitleFace text={item.name} you={you} />;
    case 'featured_sticker':
      return (
        <div className="grid size-full place-items-center">
          <HoloSticker look={you.look} name={you.nick} tilt={-0.4} className="!w-[78%]" />
        </div>
      );
    case 'pin':
      if (award.id === 'hall-of-famer') return <div className="grid size-full place-items-center"><Seal100 className="w-[82%]" /></div>;
      return <CrestFace />;
    case 'card_animation':
      return <LockerFace you={you} />;
    case 'pack':
      return <div className="grid size-full place-items-center"><PackFront className="aspect-[5/7] h-[78%]" /></div>;
    case 'album_cover':
      return <AlbumCover className="aspect-[3/4] h-[80%]" />;
    case 'ball':
      return <HeldFace award={award} you={you} />;
    case 'trophy':
      if (award.trophy) return <HeldFace award={award} you={you} />;
      return <ItemWithPlate art={<TrebleCrest stars={3} className="w-full" />} lines={[item.name, `${you.nick} · S3`]} />;
    case 'game_item': {
      const g = GOAT_GAMES.find((x) => x.id === (award.game ?? 'darts-501'))!;
      return (
        <ItemWithPlate
          art={
            <div className="relative aspect-square w-full">
              <GameItem game={g.id} />
              <GoatStamp top="S3 · GOAT" bottom={g.name} className="absolute -bottom-[4%] -right-[8%] size-[44%] -rotate-12 rounded-full bg-[#070D1F] text-[12px]" />
            </div>
          }
          lines={[g.item, `S3 · GOAT · ${g.name}`]}
        />
      );
    }
    case 'boots':
    case 'gloves':
      return (
        <div className="flex size-full flex-col items-center justify-end gap-2">
          <div className="relative h-[66%]" style={{ aspectRatio: '496 / 840' }}>
            <YouFigure look={you.look} boots={item.kind === 'boots' ? metal : undefined} goldGloves={item.kind === 'gloves'} className="size-full" />
          </div>
          {item.kind === 'boots' ? <GoldBoots metal={METAL[metal]} className="w-[46%]" /> : <GoldGloves className="w-[46%]" />}
        </div>
      );
    case 'kit':
      return tall(<YouFigure look={you.look} goldKit className="size-full" />);
    case 'celebration':
      return tall(<YouFigure look={you.look} motion="celebrate" className="size-full" />);
    case 'armband':
      if (award.id === 'ever-present') return <DayBandFace you={you} />;
      return (
        <div className="flex size-full flex-col items-center justify-end gap-1">
          <div className="relative h-[72%]" style={{ aspectRatio: '496 / 840' }}>
            <YouFigure look={you.look} armband className="size-full" />
          </div>
          <Armband className="w-[62%]" label={award.id === 'nations-globe' ? `CAPTAIN · ${NATION.name.toUpperCase()}` : undefined} />
        </div>
      );
    case 'sticker':
      return <YouSticker you={you} finish="shiny" code="LEG 01" page="Legends of S3" />;
    case 'stand_name':
      return <StandName you={you} />;
    case 'statue':
      return (
        <div className="grid size-full place-items-center">
          <StatueAtGate look={you.look} className="w-full" />
        </div>
      );
  }
}

const KICKER: Record<AwardItemKind, string> = {
  trophy: 'Trophy',
  frame: 'Frame',
  title: 'Title',
  ball: 'Ball',
  boots: 'Boots',
  gloves: 'Gloves',
  kit: 'Kit',
  celebration: 'Celebration',
  armband: 'Armband',
  sticker: 'Sticker',
  album_cover: 'Album cover',
  game_item: 'Golden item',
  stand_name: 'Your stand',
  statue: 'Your statue',
  pin: 'Pin',
  featured_sticker: 'Your sticker',
  card_animation: 'Card animation',
  pack: 'Pack',
};

const SLOT: Partial<Record<AwardItemKind, Collectible['slot']>> = { frame: 'frame', title: 'title', ball: 'ball', kit: 'kit', boots: 'kit', gloves: 'kit', armband: 'kit', celebration: 'celebration', card_animation: 'card_animation' };

/** Any item as a shared unlock card (the shape unlockQueue builds), for faces drawn outside the award catalogue. */
export function unlockCard({ key, name, slot, rarity, how, kicker, face }: { key: string; name: string; slot: Collectible['slot']; rarity: AwardDef['rarity']; how: string; kicker: string; face: ReactNode }): UnlockItem {
  const item: Collectible = {
    key,
    entry: { key, kind: 'item', slot, owned: true, rarity, earnedOnly: true },
    slot,
    owned: true,
    family: 'goat',
    step: 0,
    stepLabel: '',
    progress: null,
    ratio: 1,
    iconic: rarity === 'iconic',
    name,
  };
  return { item, how, kicker, face };
}

/** The award's items as shared unlock cards, in the catalogue's order. */
export function unlockQueue(award: AwardDef, you: You): UnlockItem[] {
  return award.items.map((item, i) => {
    const slot = SLOT[item.kind] ?? 'badge';
    const key = `award:${award.id}:${i}`;
    const name = item.kind === 'stand_name' ? 'Your stand' : item.name;
    const c: Collectible = {
      key,
      entry: { key, kind: 'item', slot, owned: true, rarity: award.rarity, earnedOnly: true },
      slot,
      owned: true,
      family: 'goat',
      step: 0,
      stepLabel: '',
      progress: null,
      ratio: 1,
      iconic: award.rarity === 'iconic',
      name,
    };
    const how = item.kind === 'stand_name' ? 'A stand at your home stadium now carries your name' : award.when === 'close' ? `Season 3 result · ${award.how}` : award.when === 'era' ? `Season 3–6 · the era · ${award.how}` : `Unlocked · ${award.how}`;
    return { item: c, how, kicker: `${award.name} · ${KICKER[item.kind]}`, face: faceFor(award, item, you) };
  });
}

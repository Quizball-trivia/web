'use client';

/**
 * Season rewards · Proposal v3 (not decided): one hero reward per award, each in a different slot. Each row: what the
 * award asks, the hero art large, its slot and where it shows, and a Preview (a showdown-style still with it applied).
 * Then every hero art large, and two stacked players.
 */

import { useCallback, useRef, useState, type ReactNode } from 'react';
import { Eye, X } from 'lucide-react';
import { GOAT_GAMES } from '../catalog';
import { PageCrestFor, useCompletedPage } from '../ceremony/album';
import { useModalFocus } from '../ceremony/modal';
import type { You } from '../ceremony/figure';
import { KitCheck, RewardFigure } from '../art/rewards/figure';
import { FinishedGroundArt } from '../art/rewards/ground';
import { BadgeEndQuilt, FinishTapeOnTurf, GoldenMark, LastSpaceFrame, MatchdayTape, NoZeroZero, RollCallLabel } from '../art/rewards/marks';
import { GAME_COLOR } from '../profile/data';
import { HEROES, STACKS, heroOf, type HeroArt, type HeroReward } from './proposal';
import { DEMO_TREBLE, RewardStageFit, type StageOpts } from './stage';
import { PackFront } from '@/features/stickers/PackFront';

const TREBLE_COLORS = [GAME_COLOR[DEMO_TREBLE[0]], GAME_COLOR[DEMO_TREBLE[1]], GAME_COLOR[DEMO_TREBLE[2]]] as const;

/** A hero reward's art, large (it fills a box about 200 px tall). */
export function HeroArtView({ k, you }: { k: HeroArt; you: You }): ReactNode {
  const page = useCompletedPage();
  switch (k) {
    case 'crest':
      return (
        <span className="flex items-center gap-4">
          <PageCrestFor page={page} className="w-[96px]" />
          <PackFront className="aspect-[5/7] h-[90px]" />
        </span>
      );
    case 'last-space':
      return <span className="relative block h-[200px] w-[125px]"><LastSpaceFrame /></span>;
    case 'no-00':
      return <NoZeroZero look={you.look} name={you.nick} className="!w-[140px]" />;
    case 'golden-marks':
      return (
        <span className="grid grid-cols-5 gap-2">
          {GOAT_GAMES.map((g) => <GoldenMark key={g.id} game={g.id} className="!size-11" />)}
        </span>
      );
    case 'three-ends':
      return (
        <span className="flex items-end gap-3">
          <RewardFigure look={you.look} threeEnds={{ games: DEMO_TREBLE, colors: TREBLE_COLORS }} className="h-[200px]" />
          <RewardFigure look={you.look} threeEnds={{ games: DEMO_TREBLE, colors: TREBLE_COLORS }} className="h-[64px]" />
        </span>
      );
    case 'all-ten':
      return <RewardFigure look={you.look} allTen className="h-[210px]" />;
    case 'badge-end':
      return <BadgeEndQuilt className="w-[300px] max-w-full" />;
    case 'roll-call':
      return <RollCallLabel text="Name on the Shirt" className="text-[16px]" />;
    case 'matchday-tape':
      return (
        <span className="flex items-center gap-3">
          <MatchdayTape className="w-[130px]" />
          <RewardFigure look={you.look} tape className="h-[180px]" />
        </span>
      );
    case 'kit-check':
      return (
        <span className="flex items-start gap-3">
          <KitCheck name={you.nick} className="!w-[170px]" />
          <KitCheck name={you.nick} animate className="!w-[170px]" />
        </span>
      );
    case 'finish-tape':
      return <FinishTapeOnTurf className="w-[220px]" />;
    case 'finished-ground':
      return <span className="relative block aspect-[5/3] w-[320px] max-w-full overflow-hidden rounded-[10px]"><FinishedGroundArt /></span>;
  }
}

function Preview({ title, o, you, onClose }: { title: string; o: StageOpts; you: You; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useModalFocus(ref);
  return (
    <div ref={ref} role="dialog" aria-modal="true" aria-label={`${title} preview`} className="fixed inset-0 z-[120] flex flex-col items-center justify-center gap-3 bg-[#070D1F]/95 p-4 font-poppins" onKeyDown={(e) => e.key === 'Escape' && onClose()} data-v3-preview={title}>
      <div className="flex w-full max-w-[900px] items-center justify-between">
        <p className="text-[12px] font-extrabold uppercase tracking-[0.16em] text-white/70">{title} · in the showdown</p>
        <button type="button" onClick={onClose} aria-label="Close" data-autofocus className="grid size-10 place-items-center rounded-full bg-white/10 hover:bg-white/15">
          <X className="size-4" />
        </button>
      </div>
      <div className="w-full max-w-[900px]">
        <RewardStageFit o={o} you={you} maxH={680} />
      </div>
    </div>
  );
}

function HeroRow({ h, head, you, onPreview }: { h: HeroReward; head: ReactNode; you: You; onPreview: (h: HeroReward) => void }) {
  return (
    <article className="rounded-[16px] bg-white/[0.05] p-3 md:p-4" data-reward-award={h.award} data-v3>
      {head}
      <div className="mt-3 grid min-h-[220px] place-items-center overflow-x-auto rounded-[14px] bg-black/25 p-3" data-v3-hero={h.art}>
        <HeroArtView k={h.art} you={you} />
      </div>
      <div className="mt-3 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 max-w-[620px]">
          <p className="flex flex-wrap items-center gap-2">
            <span className="text-[16px] font-extrabold uppercase leading-tight text-[#FFE500]">{h.name}</span>
            {h.plus && <span className="text-[12px] font-bold text-white/70">{h.plus}</span>}
            <span className="rounded-full border border-white/25 px-2 py-px text-[9.5px] font-bold uppercase text-white/70">{h.slot}</span>
          </p>
          <p className="mt-1 text-[12px] leading-snug text-white/70">{h.looks}</p>
          <p className="mt-0.5 text-[11px] leading-snug text-white/50">Shows: {h.where}</p>
        </div>
        <button type="button" onClick={() => onPreview(h)} className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-brand-yellow px-4 text-[11px] font-bold uppercase tracking-wide text-[#0E1B3D]" data-v3-preview-btn={h.award}>
          <Eye className="size-3.5" strokeWidth={2.5} /> Preview
        </button>
      </div>
    </article>
  );
}

/** The v3 rows (one per award id, in the families' order) and the stacked players. */
export function useV3() {
  const [preview, setPreview] = useState<{ title: string; o: StageOpts } | null>(null);
  const close = useCallback(() => setPreview(null), []);
  const open = useCallback((h: HeroReward) => setPreview({ title: h.name, o: h.preview }), []);
  const row = (award: string, head: ReactNode, you: You) => {
    const h = heroOf(award);
    return h ? <HeroRow h={h} head={head} you={you} onPreview={open} /> : null;
  };
  const modal = (you: You) => (preview ? <Preview title={preview.title} o={preview.o} you={you} onClose={close} /> : null);
  return { row, modal };
}

export function Stacks({ you }: { you: You }) {
  return (
    <section className="mt-10" data-v3-stacks>
      <h2 className="text-[13px] font-extrabold uppercase tracking-[0.14em]">Stacked players</h2>
      <p className="mb-3 mt-0.5 text-[11px] text-white/50">Everything they earned, in their half of the VS intro: recognisable before you read a word.</p>
      <div className="grid gap-4 lg:grid-cols-2">
        {STACKS.map((s) => (
          <figure key={s.id} data-v3-stack={s.id}>
            <RewardStageFit o={s.o} you={you} />
            <figcaption className="mt-1.5">
              <span className="block text-[13px] font-extrabold uppercase">{s.title}</span>
              <span className="block text-[11px] text-white/55">{s.line}</span>
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}

/** Every hero art large, on one sheet. */
export function HeroGallery({ you }: { you: You }) {
  return (
    <section className="mt-10" data-v3-gallery>
      <h2 className="text-[13px] font-extrabold uppercase tracking-[0.14em]">Every hero, large</h2>
      <div className="mt-3 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {HEROES.map((h) => (
          <div key={h.award} className="flex min-w-0 flex-col items-center gap-2 rounded-[14px] bg-white/[0.04] p-3" data-v3-gallery-item={h.art}>
            <div className="grid min-h-[220px] w-full place-items-center overflow-hidden"><HeroArtView k={h.art} you={you} /></div>
            <p className="text-[12px] font-extrabold uppercase">{h.name} <span className="font-bold text-white/45">· {h.slot.split(' · ')[0]}</span></p>
          </div>
        ))}
      </div>
    </section>
  );
}

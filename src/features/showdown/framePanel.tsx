'use client';

/**
 * The player's info as a card face in their equipped frame: the frame's material as the border, the name on its
 * nameplate, the flag top left and the club crest top right (HonourCard's convention), the rank line, title, award,
 * badges, form and club inside the window, the frame's mark on the bottom edge. Every design's one info object per
 * player. `orient` wide: a landscape plate, items in two columns; tall: a portrait plate, one column; strip: a low
 * plate along the bottom of a phone half (nameplate, club and ping, award left; rank, title, badges and form right). `size`
 * lg (wide screens) or sm (phones). Empty items take no room: the panel hugs what the player has; `pair` (the other
 * side, on wide screens) makes both panels the taller one's height.
 *
 * One skin per frame family: metal (tier and store colours, a bevel keyline, rivets), earned metal (season and WL:
 * the same plus stars either side of the medal) and cloth (the completion frames: woven fabric, a stitched line, a
 * woven-label nameplate, round stitched patches and the family's woven tag).
 */

import { useEffect, useLayoutEffect, useState, type ReactNode } from 'react';
import { motion } from 'motion/react';
import { CountryFlag } from '@/components/CountryFlag';
import { ALBUM_RED, CREAM } from '@/features/awards/art/completion/shared';
import { Shield } from 'lucide-react';
import { BoardBadge } from '@/features/leaderboard/components/BoardBadge';
import { cn } from '@/lib/utils';
import { FrameSkin, skinInsets, skinKey, skinSpec } from './frameSkin';
import { ClubSlot, FormPills, FrameMark, Medals, NameSlot, PingPill, ShowcaseRows, WEAVE, px, rankNeedsTwoLines, rowHeight, showSize, useU, type RowKey, type ShowSize, type Side } from './parts';

type Skin = 'metal' | 'earned' | 'cloth';
const skinOf = (s: Side): Skin => (s.palette.cloth ? 'cloth' : s.frame.kind === 'season' || s.frame.kind === 'wl' ? 'earned' : 'metal');
const NAVY = '#0B1220';
/** Light fabric (the white card): stitches and stripes in its dark colour instead. */
const isLight = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return ((n >> 16) & 255) * 0.299 + ((n >> 8) & 255) * 0.587 + (n & 255) * 0.114 > 186;
};

/** A round medallion on the frame: the flag or the club crest. */
function Medallion({ s, skin, size, children }: { s: Side; skin: Skin; size: number; children: ReactNode }) {
  const p = s.palette;
  const ring = Math.max(2.5, size * 0.08);
  const stitch = isLight(p.base) ? p.dark : p.light;
  return (
    <span className="relative flex shrink-0 items-center justify-center rounded-full" style={{ width: size, height: size, background: skin === 'cloth' ? p.base : NAVY, boxShadow: `0 0 0 ${ring}px ${p.base}, 0 0 0 ${ring + 1.5}px ${p.dark}` }}>
      {skin === 'cloth' && <span className="absolute rounded-full border border-dashed" style={{ inset: -ring * 0.55, borderColor: stitch, opacity: 0.8 }} aria-hidden />}
      <span className="block overflow-hidden rounded-full" style={{ width: size * 0.84, height: size * 0.84 }}>{children}</span>
    </span>
  );
}

function FlagFace({ s }: { s: Side }) {
  return s.flag ? <CountryFlag code={s.flag} shape="1x1" className="!block !size-full" style={{ backgroundSize: 'cover' }} /> : null;
}

function CrestFace({ s, skin }: { s: Side; skin: Skin }) {
  return s.clubId ? (
    <BoardBadge kind="club" value={s.clubId} className="size-full" />
  ) : (
    <span className="grid size-full place-items-center" data-showdown-no-club>
      <Shield className="size-[58%]" style={{ color: skin === 'cloth' ? s.palette.dark : 'rgba(255,255,255,0.4)' }} aria-hidden />
    </span>
  );
}

/** The flag and the club crest as a pair of medallions for a corner of the screen; `end`: the flag on the right. */
export function CornerMedallions({ s, size, end, delay, reduce }: { s: Side; size: number; end: boolean; delay: number; reduce: boolean }) {
  const skin = skinOf(s);
  return (
    <motion.div
      initial={reduce ? { opacity: 0 } : { scale: 0.6, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ delay, type: 'spring', stiffness: 300, damping: 18 }}
      className={cn('flex items-center', end && 'flex-row-reverse')}
      style={{ gap: size * 0.32 }}
      data-showdown-corner={s.side}
    >
      {s.flag && <span data-showdown-flag><Medallion s={s} skin={skin} size={size}><FlagFace s={s} /></Medallion></span>}
      <span data-showdown-crest><Medallion s={s} skin={skin} size={size}><CrestFace s={s} skin={skin} /></Medallion></span>
    </motion.div>
  );
}

export type PanelSize = 'lg' | 'sm';
export type PanelOrient = 'wide' | 'tall' | 'strip';

const COLS: Record<'wide' | 'tall', RowKey[][]> = { wide: [['rank', 'title', 'award'], ['club', 'badges', 'form']], tall: [['rank', 'title', 'award', 'badges', 'form', 'club']] };
/** Whether this side has anything for row `k` (empty rows take no room). Wide: the club leads the inner column, so both sides' clubs share a line. */
const has = (s: Side, k: RowKey) =>
  k === 'rank' ? s.ranked : k === 'title' ? !!s.loadout.title : k === 'award' ? !!s.award : k === 'badges' ? s.badges.length > 0 : k === 'form' ? s.form.length > 0 || s.ping !== null : k === 'club' ? !!s.club : true;
const stack = (s: Side, keys: RowKey[], z: ShowSize, extra: number[] = []) => {
  const hs = [...keys.filter((k) => has(s, k)).map((k) => rowHeight(k, z, s)), ...extra];
  return hs.reduce((a, b) => a + b, 0) + z.gap * Math.max(0, hs.length - 1);
};
/** The strip's chips line (badges and form) and its club line (club and ping). */
const chipsH = (z: ShowSize) => Math.max(z.medal, z.pill) + 2;
const clubH = (z: ShowSize) => Math.max(z.row, z.pill * 0.92) + 2;

const Z = {
  lg: { name: 26, text: 13.5, row: 24, chip: 28, medal: 28, pill: 24, gap: 7 },
  sm: { name: 16, text: 11, row: 17, chip: 23, medal: 21, pill: 20, gap: 3.5 },
} as const;

/** The panel's measures at unit `u` for these sides (its own, plus the other side's to match heights). */
/** `medallions` false: the flag and crest are shown elsewhere (the screen's corners), so the nameplate spans the window. */
export function panelMetrics(u: number, size: PanelSize, orient: PanelOrient, sides: Side[], medallions = true) {
  const z: ShowSize = showSize(u, Z[size]);
  const lg = size === 'lg';
  const strip = orient === 'strip';
  const B = px(u, strip ? 9 : lg ? 15 : 10);
  // The frame's own band on each edge (its art decides), the largest of the sides so both line up.
  const ins = sides.map((sd) => skinInsets(skinSpec(sd), B, lg ? 'lg' : 'sm'));
  const T = Math.max(...ins.map((i) => i.t));
  const L = Math.max(...ins.map((i) => i.l));
  const Bt = Math.max(...ins.map((i) => i.b + Math.max(i.hang, i.tagIn)));
  // Under the top ornament (the notch, the stars, the lanyard), so it stays in view.
  const Tt = Math.max(T, ...ins.map((i) => i.topH));
  const marked = sides.some(hasMark);
  if (strip) {
    const pad = px(u, 6);
    const NP = px(u, 28);
    const markSize = px(u, 22);
    const content = Math.max(...sides.map((s) => Math.max(stack(s, ['award'], z, [NP, clubH(z)]), stack(s, ['rank', 'title'], z, [chipsH(z)]))));
    const bottom = Bt + pad + (marked ? markSize * 0.3 : 0);
    return { z, B, L, M: 0, NP, markSize, medTop: 0, top: Tt + pad, winTop: Tt + pad, bottom, height: Math.ceil(content + Tt + pad + bottom) };
  }
  const tall = orient === 'tall';
  const M = px(u, lg ? (tall ? 40 : 46) : 28);
  const NP = px(u, lg ? (tall ? 40 : 46) : 30);
  const markSize = px(u, lg ? 36 : 26);
  // Inside the window, under the top band (its ornament stays in view): wide, the flag, the nameplate and the crest
  // in a row; tall, the flag and crest above a full-width nameplate.
  const medTop = Tt + px(u, lg ? 4 : 3);
  const top = !medallions ? medTop : tall ? medTop + M * 0.86 : medTop + M / 2 - NP / 2;
  const gap = px(u, lg ? 12 : 8);
  const winTop = top + NP + gap;
  const content = Math.max(...sides.flatMap((s) => COLS[orient].map((c) => stack(s, c, z))));
  const bottom = Bt + gap * 0.6 + (marked ? markSize * 0.4 : 0);
  return { z, B, L, M, NP, markSize, medTop, top, winTop, bottom, height: Math.ceil(winTop + content + bottom) };
}

/** Tier and earned frames carry the season medallion on their foot; store and cloth frames carry their own emblem. */
const hasMark = (s: Side) => /^(tier|season|wl):/.test(skinKey(s));

/** `end`: items aligned to the right (the panel sits right of its figure, or on the opponent's side). */
/** The width of the rank row inside a panel `w` wide whose frame band is `L`. */
function rankRowWidth(u: number, w: number, L: number, size: PanelSize, orient: PanelOrient) {
  const lg = size === 'lg';
  if (orient === 'strip') return (w - 2 * (L + px(u, 8)) - px(u, 10)) / 2;
  const inner = w - 2 * (L + px(u, lg ? 14 : 8));
  return orient === 'tall' ? inner : ((inner - px(u, lg ? 18 : 10)) * 1.3) / 2.3;
}

/**
 * `align` (panels side by side line up): its nameplate at least `top` down and the panel at least `height` tall;
 * `onMetrics` reports its own (and whether its rank needs two lines; `align.lines` 2 gives every panel two, so the rows
 * under it line up too). `center`: the rows centred under the nameplate (tall panels).
 */
export function FramePanel({ s: side, pair: pairSide, w, size, orient, pingLabel, end, delay, reduce, medallions = true, center = false, align, onMetrics }: {
  s: Side; pair?: Side; w: number; size: PanelSize; orient: PanelOrient; pingLabel: string; end: boolean; delay: number; reduce: boolean; medallions?: boolean;
  center?: boolean; align?: { top: number; height: number; lines?: 1 | 2 }; onMetrics?: (m: { top: number; height: number; lines: 1 | 2 }) => void;
}) {
  const u = useU();
  // The Elo is never dropped: when "tier · Elo" doesn't fit on one line it takes a second (measured once laid out).
  const [lines, setLines] = useState<[1 | 2, 1 | 2]>([1, 1]);
  const s = lines[0] === 2 || (align?.lines === 2 && side.ranked) ? { ...side, rankLines: 2 as const } : side;
  const pair = pairSide && lines[1] === 2 ? { ...pairSide, rankLines: 2 as const } : pairSide;
  const base = panelMetrics(u, size, orient, pairSide ? [side, pairSide] : [side], medallions);
  const rowW = rankRowWidth(u, w, base.L, size, orient);
  const rankKey = (sd?: Side) => (sd ? `${sd.ranked}|${sd.tierLabel}|${sd.rp}|${sd.rpText}|${sd.unit}` : '');
  // Measured again once the web fonts are in: the fallback font may fit where Poppins does not.
  const [fontTick, setFontTick] = useState(0);
  useEffect(() => {
    const fonts = typeof document === 'undefined' ? undefined : document.fonts;
    if (!fonts) return;
    let live = true;
    const bump = () => { if (live) setFontTick((n) => n + 1); };
    void fonts.ready.then(bump);
    fonts.addEventListener('loadingdone', bump);
    return () => { live = false; fonts.removeEventListener('loadingdone', bump); };
  }, []);
  const sideKey = rankKey(side);
  const pairKey = rankKey(pairSide);
  useLayoutEffect(() => {
    const two = (sd: Side | undefined): 1 | 2 => (sd && rankNeedsTwoLines(sd, base.z.pill, rowW) ? 2 : 1);
    const next: [1 | 2, 1 | 2] = [two(side), two(pairSide)];
    setLines((was) => (was[0] === next[0] && was[1] === next[1] ? was : next));
    // (The sides are new objects every render; their rank text is what matters.)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sideKey, pairKey, base.z.pill, rowW, fontTick]);
  const p = s.palette;
  const skin = skinOf(s);
  const light = isLight(p.base);
  const tall = orient === 'tall';
  const lg = size === 'lg';
  const metrics = panelMetrics(u, size, orient, pair ? [s, pair] : [s], medallions);
  const shift = Math.max(0, (align?.top ?? 0) - metrics.top);
  const { z, B, L, M, NP, markSize, medTop, bottom } = metrics;
  const top = metrics.top + shift;
  const winTop = metrics.winTop + shift;
  const h = Math.max(metrics.height + shift, align?.height ?? 0);
  useLayoutEffect(() => { onMetrics?.({ top: metrics.top, height: metrics.height, lines: lines[0] }); }, [onMetrics, metrics.top, metrics.height, lines]);
  const own = skinInsets(skinSpec(s), B, lg ? 'lg' : 'sm');
  const R = px(u, lg ? 16 : 12);
  const inX = L + px(u, lg ? 8 : 5);
  const plateX = tall || !medallions ? inX : inX + M + px(u, lg ? 10 : 6);
  const stripe = light ? p.dark : skin === 'cloth' ? p.base : ALBUM_RED;
  const cols = orient === 'strip' ? [] : COLS[orient].map((c) => c.filter((k) => has(s, k)));
  return (
    <div className="relative" style={{ width: w, height: h }} data-frame-panel={skin} data-showdown-side-panel={s.side}>
      <FrameSkin s={s} w={w} h={h} band={B} size={lg ? 'lg' : 'sm'} radius={R * 0.5} window={`color-mix(in srgb, ${p.dark} 26%, ${NAVY})`} />
      {orient === 'strip' ? (
        <div className="absolute flex" style={{ left: L + px(u, 8), right: L + px(u, 8), top, bottom, gap: px(u, 10) }}>
          <div className="flex min-w-0 flex-1 flex-col" style={{ gap: z.gap }}>
            <div className="flex shrink-0 items-center overflow-hidden" style={{
              height: NP, borderRadius: skin === 'cloth' ? 3 : 6, background: skin === 'cloth' ? CREAM : NAVY, backgroundImage: skin === 'cloth' ? WEAVE : undefined,
              boxShadow: skin === 'cloth' ? `inset 0 ${NP * 0.09}px 0 ${stripe}, inset 0 -${NP * 0.09}px 0 ${stripe}, 0 0 0 1.5px ${p.dark}` : `0 0 0 2px ${p.base}, 0 0 0 3.5px ${p.dark}`,
              padding: `0 ${px(u, 6)}px`,
            }} data-frame-nameplate>
              <NameSlot s={s} size={z.name} min={11} flag={medallions} ink={skin === 'cloth' ? '#13234F' : '#FFFFFF'} />
              {s.loadout.goldenMark && <span className="ml-[0.3em] flex shrink-0 items-center" style={{ height: z.name * 1.2, width: z.name * 1.2 }} data-showdown-golden-mark>{s.loadout.goldenMark}</span>}
            </div>
            <motion.div initial={reduce ? { opacity: 0 } : { opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay, duration: 0.24 }}
              className="flex w-full min-w-0 items-center justify-between overflow-hidden" style={{ height: clubH(z), gap: z.gap }} data-showdown-row="club">
              <ClubSlot s={s} size={z.text} />
              <PingPill s={s} h={z.pill * 0.92} label={pingLabel} />
            </motion.div>
            {has(s, 'award') && <ShowcaseRows s={s} z={z} pingLabel={pingLabel} delay={delay + 0.06} reduce={reduce} keys={['award']} className="w-full" />}
          </div>
          <div className="flex min-w-0 flex-1 flex-col items-start" style={{ gap: z.gap }}>
            <ShowcaseRows s={s} z={z} pingLabel={pingLabel} delay={delay + 0.1} step={0.06} reduce={reduce} keys={(['rank', 'title'] as RowKey[]).filter((k) => has(s, k))} className="w-full" />
            <motion.div initial={reduce ? { opacity: 0 } : { opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: delay + 0.25, duration: 0.24 }}
              className="flex w-full min-w-0 items-center overflow-hidden" style={{ height: chipsH(z), gap: z.gap * 1.6 }} data-showdown-row="chips">
              {s.badges.length > 0 && <span data-showdown-row="badges"><Medals s={s} size={z.medal} /></span>}
              <FormPills s={s} size={z.pill * 0.92} />
            </motion.div>
          </div>
        </div>
      ) : (
        <>
        {/* The nameplate, between the flag and the crest. */}
        <div className="absolute flex items-center justify-center overflow-hidden" style={{
          left: plateX, right: plateX, top, height: NP, borderRadius: skin === 'cloth' ? 3 : R * 0.45,
          background: skin === 'cloth' ? CREAM : NAVY, backgroundImage: skin === 'cloth' ? WEAVE : undefined,
          boxShadow: skin === 'cloth'
            ? `inset 0 ${NP * 0.09}px 0 ${stripe}, inset 0 -${NP * 0.09}px 0 ${stripe}, 0 0 0 1.5px ${p.dark}`
            : `0 0 0 2px ${p.base}, 0 0 0 3.5px ${p.dark}, inset 0 0 0 1px ${p.light}66`,
          padding: `0 ${px(u, lg ? 14 : 6)}px`,
        }} data-frame-nameplate>
          <NameSlot s={s} size={z.name} min={Math.max(11, z.name * 0.6)} flag={false} ink={skin === 'cloth' ? '#13234F' : '#FFFFFF'} className="justify-center" />
          {s.loadout.goldenMark && <span className="ml-[0.3em] flex shrink-0 items-center" style={{ height: z.name * 1.2, width: z.name * 1.2 }} data-showdown-golden-mark>{s.loadout.goldenMark}</span>}
        </div>
        {medallions && (
          <>
        <div className="absolute z-10" style={{ left: inX, top: medTop }} data-showdown-flag>
          <Medallion s={s} skin={skin} size={M}><FlagFace s={s} /></Medallion>
        </div>
        <div className="absolute z-10" style={{ right: inX, top: medTop }} data-showdown-crest>
          <Medallion s={s} skin={skin} size={M}><CrestFace s={s} skin={skin} /></Medallion>
        </div>
          </>
        )}
        {/* The items, in the window. */}
        {/* Wide: the first column (the wider: rank, title, award) on the outer side, aligned outward; the second inner. */}
        <div className={cn('absolute grid', end && !tall && '[direction:rtl]')} style={{ left: L + px(u, lg ? 14 : 8), right: L + px(u, lg ? 14 : 8), top: winTop, bottom, columnGap: px(u, lg ? 18 : 10), gridTemplateColumns: tall ? 'minmax(0, 1fr)' : 'minmax(0, 1.3fr) minmax(0, 1fr)' }}>
          {cols.map((keys, i) => (
            <div key={i} className="min-w-0 [direction:ltr]">
              <ShowcaseRows s={s} z={z} end={tall ? end : i === 0 ? end : !end} center={tall && center} pingLabel={pingLabel} delay={delay + i * 0.12} step={0.06} reduce={reduce} keys={keys} />
            </div>
          ))}
        </div>
        </>
      )}
      {/* The season medallion on the tier and earned frames' foot. */}
      {hasMark(s) && (
        <motion.div initial={reduce ? { opacity: 0 } : { scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: delay + 0.3, type: 'spring', stiffness: 260, damping: 16 }}
          className="absolute left-1/2 -translate-x-1/2" style={{ bottom: own.hang + own.b / 2 - markSize / 2 }} data-frame-mark-slot>
          <FrameMark s={s} size={markSize} />
        </motion.div>
      )}
    </div>
  );
}

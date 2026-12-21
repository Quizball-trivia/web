'use client';

/**
 * The info panel's frame, cut from the player's real frame art (FlairFrame, or the completion frame through
 * `loadout.frameOverride`): a nine-slice at one fixed scale. The corners and the top and bottom ornaments (the crown
 * notch, the stars, the lanyard, the ship, the sun, the pennant, the tag) are drawn once; the edges tile along the
 * panel's length and are never stretched. The portrait cards' long sides give the edge pattern: on the shield cards
 * (tier, store, earned) the side strip is turned to run along the top and bottom too, so a pattern that follows the
 * band (the Greek key, the bricks, the waves) follows it on every edge; the rectangular cloth cards cut their own top
 * and bottom edges.
 *
 * Every piece is a clip of the whole art at the same scale, so it is the frame's own drawing, never redrawn here.
 */

import type { CSSProperties, ReactNode } from 'react';
import { FlairFrame, frameKey } from '@/features/flair/FlairFrame';
import { TAG_FAMILIES, WovenTag, type TagFamily } from '@/features/awards/art/completion';
import type { Side } from './parts';

/** A region of the 200 × 320 card: x, y, w, h. */
type Region = readonly [number, number, number, number];

export interface SkinSpec {
  /** The band's depth on each edge (card units): outline to the inner edge. */
  depth: { t: number; s: number; b: number };
  /** The left edge's sample: [y, length]; the right edge samples its mirror. */
  side: readonly [number, number];
  /** The top and bottom runs: 'turn' (the side strips turned) or a sample [x, length] along the real edge. */
  top: 'turn' | readonly [number, number];
  bottom: 'turn' | readonly [number, number];
  /** The top-left corner [w, h] (the top-right is its mirror region); the bottom corners: real [w, h], or the top ones flipped. */
  corner: readonly [number, number];
  bottomCorner: 'flip' | readonly [number, number];
  /** Drawn once, centred on the top edge. */
  topOrn?: Region;
  /**
   * Drawn once on the bottom edge (centred, or at the left like a sewn tag): the card row `at` sits on the panel's
   * bottom line; what is below hangs out. `k`: its size against the frame's scale.
   */
  botOrn?: { r: Region; at: number; place?: 'center' | 'left' | 'right'; k?: number };
  /** A second bottom piece (the cloth cards' tag beside a centred emblem). */
  botOrn2?: { r: Region; at: number; place?: 'center' | 'left' | 'right'; k?: number };
  /**
   * The cloth cards' woven tag, drawn on its own (the slices are cut with it hidden): 'one', sewn into the bottom-left
   * corner; 'row', the White card's row of seven along the bottom edge.
   */
  tag?: 'one' | 'row';
  /** Every other edge tile mirrored along the run (the tier cards' gradients meet without a seam). */
  mirror?: boolean;
}

export type SkinSize = 'lg' | 'sm';
/** The ornaments drawn larger than the band's scale, so the ship or the sun reads on a low panel. */
const ORN_K: Record<SkinSize, { top: number; bottom: number }> = { lg: { top: 1.3, bottom: 1.4 }, sm: { top: 1.4, bottom: 1.5 } };
/** How far a bottom ornament may reach into the window (in bands); the rest of it hangs below the panel. */
const INTRUDE: Record<SkinSize, number> = { lg: 2.2, sm: 1.3 };

const SHIELD: SkinSpec = {
  depth: { t: 26, s: 26, b: 26 },
  side: [120, 60],
  top: 'turn',
  bottom: 'turn',
  corner: [70, 54],
  bottomCorner: 'flip',
  topOrn: [64, 0, 72, 30],
  botOrn: { r: [58, 256, 84, 64], at: 298 },
};
const shield = (o: Partial<SkinSpec>): SkinSpec => ({ ...SHIELD, ...o });
const RECT: SkinSpec = {
  depth: { t: 16, s: 16, b: 16 },
  side: [80, 60],
  top: [40, 60],
  bottom: [70, 60],
  corner: [30, 30],
  bottomCorner: [30, 30],
};
const rect = (o: Partial<SkinSpec>): SkinSpec => ({ ...RECT, ...o });

/** The tier cards: a thin rim on the tier's own colour, the crown notch, the soft point. */
const TIER = shield({ depth: { t: 30, s: 30, b: 30 }, side: [150, 24], topOrn: [70, 0, 60, 30], botOrn: { r: [64, 272, 72, 48], at: 302, k: 0.8 }, mirror: true });

const SPECS: Record<string, SkinSpec> = {
  // Cloth and paper (art/completion), rectangular.
  collector: rect({ depth: { t: 18, s: 18, b: 18 }, tag: 'one' }),
  treble: rect({ depth: { t: 18, s: 18, b: 24 }, top: [148, 22], bottom: [14, 40], topOrn: [52, 0, 96, 44], bottomCorner: [62, 50], tag: 'one' }),
  'grand-slam': rect({ depth: { t: 14, s: 40, b: 14 }, side: [48, 74], top: [60, 40], bottom: [60, 40], corner: [40, 14], bottomCorner: [40, 24], tag: 'one' }),
  'complete-cabinet': rect({ depth: { t: 22, s: 18, b: 14 }, side: [60, 80], top: [50, 50], bottom: [150, 20], corner: [34, 30], bottomCorner: [40, 30], tag: 'one' }),
  'perfect-season': rect({ depth: { t: 16, s: 16, b: 16 }, tag: 'row' }),
  'road-complete': rect({ depth: { t: 24, s: 14, b: 14 }, top: [10, 40], topOrn: [70, 0, 60, 32], tag: 'one' }),
  'last-space': rect({ depth: { t: 14, s: 14, b: 14 }, side: [200, 40], top: [70, 50], bottom: [80, 40], corner: [46, 46], bottomCorner: [30, 30], tag: 'one' }),
  // Earned metal: fluted columns, the arch with its stars, the plate and the medallion.
  season: shield({ topOrn: [40, 0, 120, 42], botOrn: { r: [20, 222, 160, 98], at: 272, k: 0.6 } }),
  wl: shield({ topOrn: [56, 0, 88, 40], botOrn: { r: [20, 222, 160, 98], at: 272, k: 0.6 } }),
  frame_road_finisher: shield({ depth: { t: 28, s: 28, b: 28 }, topOrn: [62, 0, 76, 46], botOrn: { r: [14, 270, 172, 50], at: 300 } }),
  // Store: the country, kit and club stories; each emblem from its foot.
  frame_greece: shield({ botOrn: { r: [64, 248, 72, 72], at: 298 } }),
  frame_england: shield({ botOrn: { r: [40, 250, 120, 62], at: 298 } }),
  frame_argentina: shield({ botOrn: { r: [56, 248, 88, 72], at: 296 } }),
  frame_brazil: shield({ botOrn: { r: [60, 276, 80, 44], at: 300 } }),
  frame_mexico: shield({ topOrn: [44, 0, 112, 40], botOrn: { r: [58, 262, 84, 58], at: 298 } }),
  frame_chalk: shield({ botOrn: { r: [58, 256, 84, 64], at: 298 } }),
  frame_kickabout: shield({ botOrn: { r: [40, 262, 120, 58], at: 298 } }),
  frame_club_stripes: shield({ botOrn: { r: [72, 276, 56, 44], at: 302 } }),
};

/** The frame's key: the completion id, else the flair key ('tier:GOAT', 'frame_greece', 'season:GOAT', 'wl:1'). */
export function skinKey(s: Side): string {
  if (s.loadout.frameOverride && s.loadout.frameId) return s.loadout.frameId;
  return frameKey(s.frame);
}

export function skinSpec(s: Side): SkinSpec {
  const k = skinKey(s);
  if (SPECS[k]) return SPECS[k];
  if (k.startsWith('tier:')) return TIER;
  if (k.startsWith('season:')) return SPECS.season!;
  if (k.startsWith('wl:')) return SPECS.wl!;
  if (k.startsWith('frame_kit_')) return shield({ depth: { t: 20, s: 20, b: 20 }, botOrn: { r: [66, 258, 68, 62], at: 298 } });
  return SHIELD;
}

/** The woven tag's width (px): the portrait card's 48 units at the ornament scale; the White card's row fits the width. */
const ONE_TAG = 48;
const ROW: TagFamily[] = ['season', ...TAG_FAMILIES];
const tagW = (spec: SkinSpec, sc: number, k: number, avail = Infinity) =>
  spec.tag === 'row' ? Math.min(avail / (ROW.length + 0.2 * (ROW.length - 1)), 30 * sc * k) : ONE_TAG * sc * k * 0.85;
const tagH = (w: number) => (w * 26) / 40;

/**
 * The scale (px per card unit) that gives a side band `band` px deep; the band on each edge; `topH`, how far down
 * the top ornament reaches; `hang`, how far the bottom ornament hangs below the panel's bottom line.
 */
export function skinInsets(spec: SkinSpec, band: number, size: SkinSize) {
  const sc = band / Math.min(spec.depth.s, spec.depth.t);
  const b = spec.depth.b * sc;
  const k = ORN_K[size];
  const drop = (o: SkinSpec['botOrn']) => {
    if (!o) return { top: 0, hang: 0 };
    const kk = (o.k ?? 1) * k.bottom;
    const into = Math.min((o.at - o.r[1]) * sc * kk, b * INTRUDE[size]);
    return { top: into, hang: Math.max(0, o.r[3] * sc * kk - into) };
  };
  const hang = Math.max(drop(spec.botOrn).hang, drop(spec.botOrn2).hang);
  const topH = spec.topOrn ? spec.topOrn[3] * sc * k.top : 0;
  // How far the tag reaches above the bottom band: two thirds of the sewn tag (its last third sits on the band), or
  // the whole row plus a stitch of air.
  const th = spec.tag ? tagH(tagW(spec, sc, k.bottom)) : 0;
  const tagIn = spec.tag === 'one' ? (th * 2) / 3 : spec.tag === 'row' ? th + sc * 4 : 0;
  return { sc, t: spec.depth.t * sc, l: spec.depth.s * sc, r: spec.depth.s * sc, b, hang, topH, tagIn, drop, k };
}

/** The art the slices are cut from, with the woven tags hidden (drawn once on their own, so no slice repeats one). */
function art(s: Side): ReactNode {
  return <div className="absolute inset-0 [&_[data-woven-tag]]:invisible">{s.loadout.frameOverride ?? <FlairFrame frame={s.frame} size="card" />}</div>;
}

/** The sewn tag in the bottom-left corner, or the White card's row centred along the bottom edge, inside the band. */
function Tags({ spec, w, H, l, b, band, sc, k }: { spec: SkinSpec; w: number; H: number; l: number; b: number; band: number; sc: number; k: number }) {
  if (!spec.tag) return null;
  if (spec.tag === 'one') {
    const tw = tagW(spec, sc, k);
    const th = tagH(tw);
    return (
      <div className="absolute" style={{ left: l + band * 0.5, top: H - b - (th * 2) / 3, width: tw, height: th }} data-skin-tag>
        <WovenTag family="season" className="block size-full" />
      </div>
    );
  }
  const avail = w - 2 * (l + band);
  const tw = tagW(spec, sc, k, avail);
  const th = tagH(tw);
  return (
    <div className="absolute flex justify-center" style={{ left: l + band, right: l + band, top: H - b - th - sc * 2, height: th, gap: tw * 0.2 }} data-skin-tag="row">
      {ROW.map((f) => <WovenTag key={f} family={f} className="block h-full shrink-0" />)}
    </div>
  );
}

/** One clip of the art: region `r` at scale `sc`; `turn`: turned a quarter clockwise; `flip`: mirrored top to bottom. */
function Piece({ a, sc, r, turn, flip, style }: { a: ReactNode; sc: number; r: Region; turn?: boolean; flip?: boolean; style?: CSSProperties }) {
  const [x, y, w, h] = r;
  const whole = <div className="absolute" style={{ left: -x * sc, top: -y * sc, width: 200 * sc, height: 320 * sc }}>{a}</div>;
  if (turn) {
    return (
      <div className="relative shrink-0 overflow-hidden" style={{ width: h * sc, height: w * sc, ...style }}>
        <div className="absolute left-0 top-0 overflow-hidden" style={{ width: w * sc, height: h * sc, transformOrigin: '0 0', transform: `translate(${h * sc}px, 0) rotate(90deg)` }}>{whole}</div>
      </div>
    );
  }
  return <div className="relative shrink-0 overflow-hidden" style={{ width: w * sc, height: h * sc, transform: flip ? 'scaleY(-1)' : undefined, ...style }}>{whole}</div>;
}

/** A run of whole tiles along an edge, centred, clipped at its ends (under the corners). */
function Run({ n, vertical, style, children }: { n: number; vertical?: boolean; style: CSSProperties; children: (i: number) => ReactNode }) {
  return (
    <div className={vertical ? 'absolute flex flex-col items-center justify-center overflow-hidden' : 'absolute flex items-center justify-center overflow-hidden'} style={style}>
      {Array.from({ length: n }, (_, i) => children(i))}
    </div>
  );
}

/**
 * The frame for a `w` × `h` panel: its window (inset by the band) in `window`'s colour, then the band, corners and
 * ornaments. The bottom ornament may hang `hang` px below the panel's bottom line (the box reserves it).
 */
export function FrameSkin({ s, w, h, band, size, window: win, radius }: { s: Side; w: number; h: number; band: number; size: SkinSize; window: string; radius: number }) {
  const spec = skinSpec(s);
  const a = art(s);
  const { sc, t, l, b, hang, drop, k: ok } = skinInsets(spec, band, size);
  const H = h - hang;
  const [cw, ch] = spec.corner;
  const [bcw, bch] = spec.bottomCorner === 'flip' ? spec.corner : spec.bottomCorner;
  const [sy, sl] = spec.side;
  const ds = spec.depth.s;
  const sideTile = sl * sc;
  const along = (len: number, tile: number) => Math.max(1, Math.ceil(len / tile) + 1);
  const topTile = spec.top === 'turn' ? sl * sc : spec.top[1] * sc;
  const botTile = spec.bottom === 'turn' ? sl * sc : spec.bottom[1] * sc;
  const orn = (o: NonNullable<SkinSpec['botOrn']>, key: string) => {
    const k = (o.k ?? 1) * ok.bottom;
    const ow = o.r[2] * sc * k;
    const top = H - drop(o).top;
    const x = o.place === 'left' ? l + band : o.place === 'right' ? w - l - band - ow : (w - ow) / 2;
    return <Piece key={key} a={a} sc={sc * k} r={o.r} style={{ position: 'absolute', left: x, top }} />;
  };
  const mir = (i: number, turn: boolean): CSSProperties | undefined => (spec.mirror && i % 2 ? { transform: turn ? 'scaleX(-1)' : 'scaleY(-1)' } : undefined);
  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden data-frame-skin={skinKey(s)}>
      <div className="absolute" style={{ left: l, right: l, top: t, height: H - t - b, borderRadius: radius, background: win }} />
      {/* The edges. */}
      <Run n={along(H - ch * sc - bch * sc, sideTile)} vertical style={{ left: 0, top: ch * sc, width: ds * sc, height: H - ch * sc - bch * sc }}>
        {(i) => <Piece key={i} a={a} sc={sc} r={[0, sy, ds, sl]} style={mir(i, false)} />}
      </Run>
      <Run n={along(H - ch * sc - bch * sc, sideTile)} vertical style={{ right: 0, top: ch * sc, width: ds * sc, height: H - ch * sc - bch * sc }}>
        {(i) => <Piece key={i} a={a} sc={sc} r={[200 - ds, sy, ds, sl]} style={mir(i, false)} />}
      </Run>
      <Run n={along(w - 2 * cw * sc, topTile)} style={{ left: cw * sc, top: 0, width: w - 2 * cw * sc, height: (spec.top === 'turn' ? ds : spec.depth.t) * sc }}>
        {(i) => (spec.top === 'turn'
          ? <Piece key={i} a={a} sc={sc} r={[0, sy, ds, sl]} turn style={mir(i, true)} />
          : <Piece key={i} a={a} sc={sc} r={[spec.top[0], 0, spec.top[1], spec.depth.t]} />)}
      </Run>
      <Run n={along(w - 2 * bcw * sc, botTile)} style={{ left: bcw * sc, top: H - (spec.bottom === 'turn' ? ds : spec.depth.b) * sc, width: w - 2 * bcw * sc, height: (spec.bottom === 'turn' ? ds : spec.depth.b) * sc }}>
        {(i) => (spec.bottom === 'turn'
          ? <Piece key={i} a={a} sc={sc} r={[200 - ds, sy, ds, sl]} turn style={mir(i, true)} />
          : <Piece key={i} a={a} sc={sc} r={[spec.bottom[0], 320 - spec.depth.b, spec.bottom[1], spec.depth.b]} />)}
      </Run>
      {/* The corners. */}
      <Piece a={a} sc={sc} r={[0, 0, cw, ch]} style={{ position: 'absolute', left: 0, top: 0 }} />
      <Piece a={a} sc={sc} r={[200 - cw, 0, cw, ch]} style={{ position: 'absolute', right: 0, top: 0 }} />
      {spec.bottomCorner === 'flip' ? (
        <>
          <Piece a={a} sc={sc} r={[0, 0, cw, ch]} flip style={{ position: 'absolute', left: 0, top: H - ch * sc }} />
          <Piece a={a} sc={sc} r={[200 - cw, 0, cw, ch]} flip style={{ position: 'absolute', right: 0, top: H - ch * sc }} />
        </>
      ) : (
        <>
          <Piece a={a} sc={sc} r={[0, 320 - bch, bcw, bch]} style={{ position: 'absolute', left: 0, top: H - bch * sc }} />
          <Piece a={a} sc={sc} r={[200 - bcw, 320 - bch, bcw, bch]} style={{ position: 'absolute', right: 0, top: H - bch * sc }} />
        </>
      )}
      {/* The ornaments, once. */}
      {spec.topOrn && <Piece a={a} sc={sc * ok.top} r={spec.topOrn} style={{ position: 'absolute', left: (w - spec.topOrn[2] * sc * ok.top) / 2, top: 0 }} />}
      {spec.botOrn && orn(spec.botOrn, 'b1')}
      {spec.botOrn2 && orn(spec.botOrn2, 'b2')}
      <Tags spec={spec} w={w} H={H} l={l} b={b} band={band} sc={sc} k={ok.bottom} />
    </div>
  );
}

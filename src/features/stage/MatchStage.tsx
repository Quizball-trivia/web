'use client';

/**
 * Any game, Quiz Match style (docs/season3/GAMES-IN-3D.md): the 3D stage behind, the game's own flat 2D UI in front.
 * Slots: `header` (the game's HUD, over a soft fade) and `children` (the game's body, over a dark see-through panel so
 * it reads on any stage). The seats' figures stand where the UI leaves room — a band under the header on a phone, the
 * wings beside the body column on a wide screen — and act out what the game tells `cue` (stageCue). The UI renders
 * at once and never waits: the canvas loads lazily behind it, fades in once it has painted, picks its quality from the
 * device and steps down when frames run late (the flat backdrop on no WebGL), and stops drawing in a hidden tab.
 */

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode, type RefObject } from 'react';
import { standTeams } from '@/features/zone-match/zoneMatch.crowd';
import type { BallStyle } from '@/features/zone-match/zoneMatch.ballSkin';
import { CardFigure } from '@/features/card-animations/CardFigure';
import type { CardAnimationId } from '@/features/card-animations/catalog';
import type { FrameRef } from '@/features/flair/FlairFrame';
import { PlayerTitle } from '@/features/flair/PlayerTitle';
import type { PlayerTitleValue } from '@/features/flair/catalog';
import type { StandTeams } from '@/features/stadium/Stadium3D';
import type { StadiumTheme } from '@/features/stadium/theme';
import type { SeatMoments } from '@/features/zone-match/dark-arts/moments';
import { useGroundKit, useGroundSettled } from '@/features/stadium/ground/load';
import type { StageShot } from './stageExtras';
import { StageSetContext, createStageSetLink, type StageSetLayout } from './set/stageSet';
import type { AvatarCustomization } from '@/types/game';
import { cn } from '@/lib/utils';
import { createFpsMeter, useFpsReading, useCadenceReady, useStageTier, type FpsMeter, type StageTier, type StageTierChoice } from './stageTier';
import { sceneBroke, sceneReplaced } from '@/lib/graphics/graphicsView';
import type { StageCue, StageEvent } from './stageCue';
import { useStageLab } from './lab/stageLab';
import type { StageLayout } from './stage.director';
import type { StageSceneInput, StageSeatView } from './StageScene';
import type { StreetTrick } from './streetKicks';

const StageScene = dynamic(() => import('./StageScene'), { ssr: false, loading: () => null });

/** What a seat brings to the stage: its look and the store items it wears. */
export interface StageSeat {
  name: string;
  look: AvatarCustomization;
  items: {
    celebration: string;
    ball: BallStyle;
    tifo: string | null;
    cardAnimation?: CardAnimationId | null;
    /** Claim tricks from bought card animations (locker-games/shuffle tricksOf); none: the default kicks. */
    tricks?: readonly StreetTrick[];
    frame?: FrameRef | null;
    title?: PlayerTitleValue | null;
    /** What this seat plays at the moments of the game it wins (features/zone-match/dark-arts). */
    moments?: SeatMoments;
  };
}

/**
 * A stadium's look, from the stadiums prototype (not built yet): today only the stands' colours can be overridden;
 * the stadium art itself will hang off this.
 */
export interface StageTheme {
  id: string;
  standColors?: StandTeams['colors'];
  /** The equipped home stadium (features/stadiums themes): the bowl's shape, seats, roof and signature pieces. */
  stadium?: StadiumTheme | null;
}

export interface MatchStageProps {
  seats: StageSeat[];
  /** Dev prototype: a ground board's claims as match kicks or street tricks. */
  kicks?: 'match' | 'street';
  /** Dev prototype: the stadium's grass, or an indoor futsal hall. */
  arena?: 'stadium' | 'futsal';
  cue: StageCue;
  header?: ReactNode;
  children: ReactNode;
  tier?: StageTierChoice;
  theme?: StageTheme | null;
  reduced?: boolean;
  /** The body column's width on a wide screen (px); the figures stand in the wings beside it. */
  column?: number;
  /** The figures' band under the header on a narrow screen (px). */
  band?: number;
  /** Over everything (panels, sheets). */
  overlay?: ReactNode;
  /** Small controls kept off the game's UI and the figures: the band's right edge, or the screen's bottom-right in wings. */
  controls?: ReactNode;
  /**
   * The body is a whole game screen that paints its own page background: keep its panels, drop the page fill so the
   * stage shows through (a dev-gallery stand-in for the `stageBackdrop` prop a live screen would take).
   */
  clearBody?: boolean;
  /** How the stage is laid out right now ('ground': the board lies on the pitch and kicks land in it). */
  onMode?: (mode: 'set' | 'ground' | 'wings' | 'band', o: { reduced: boolean }) => void;
  /** The tier in use, as it changes (dev readouts, measurements). */
  onTier?: (tier: StageTier | null) => void;
  /** Whether a cue called now will be played: the scene has painted, or there is none (the flat tier). */
  onReady?: (ready: boolean) => void;
  meter?: FpsMeter;
  /**
   * A board that lies on the pitch (the game's real 2D board element, laid out `width` px wide and mapped onto the
   * ground in perspective; the figures run to it and kick into it with cue.onKick). Once the stage has painted, on every 3D tier
   * (the low one kicks fewer ways); with no canvas it sits flat at the top of the body.
   */
  ground?: { board: ReactNode; width: number; uprights?: GroundUpright[] } | null;
  /**
   * The game's own set (features/stage/set): its 3D piece is the middle of the picture. `layout` gives the seats' spots
   * and the camera's frame (`tall`: a phone's picture); `pins` are its DOM pieces pinned into the scene. `dock` says
   * where the game's UI goes: under the picture, or in a column beside it on a wide screen.
   */
  set?: StageSet | null;
  /** The game's own 3D pieces inside the canvas (memoise it: a new node re-renders the scene). */
  scene?: ReactNode;
  /** A camera shot the game holds; null gives the camera back to the director. */
  shot?: RefObject<StageShot | null>;
}

export interface StageSet {
  layout: (tall: boolean) => StageSetLayout;
  dock: 'foot' | 'side';
  pins?: ReactNode;
  /** Over the figures, under the header and the foot: players of its own the game puts on for a moment. While the stage's root has `data-scene`, the figures leave the picture to them. */
  over?: ReactNode;
  /** Shown in the body while the set is not (no 3D, still loading): the game's flat board. */
  flat?: ReactNode;
}

/**
 * A cell of a ground board on screen (px in the stage's box, its centre as drawn): where a kick at it lands. null
 * outside a ground board (the board is flat: no kick, the game plays its plain moment instead).
 */
export function groundTarget(el: Element | null): { x: number; y: number } | null {
  const stage = el?.closest('[data-match-stage]');
  if (!el || !stage || !el.closest('[data-stage-ground]')) return null;
  const r = el.getBoundingClientRect();
  const s = stage.getBoundingClientRect();
  return { x: r.left + r.width / 2 - s.left, y: r.top + r.height / 2 - s.top };
}

/** Something stood upright over a ground board (a header, a name), at the spot of an element inside the board. */
export interface GroundUpright {
  key: string;
  /** A CSS selector inside the board. */
  anchor: string;
  node: ReactNode;
}

/** The space kept under a ground board for the game's controls (px). */
const GROUND_FOOT_PHONE = 138;
const GROUND_FOOT_WIDE = 100;
/** A docked foot is capped at this share of the stage; past its cap, the panel scrolls. */
const SET_FOOT_MAX_SHARE = 0.45;
/** What a short screen keeps for the set between the header and the foot (px; the camera never frames less than 90). */
const SET_MIN_OPEN = 150;
/** The foot stays this tall whatever is left: one row of the game's controls. */
const SET_FOOT_MIN = 72;

/** A phone on its side: under the header there is no height for a set and its foot, so the foot stands beside the set. */
export function footStandsBeside(stageW: number, stageH: number): boolean {
  return stageW >= 560 && stageW > stageH && stageH < 480;
}

/** The tallest a docked foot may be: its share of the stage, less where that would leave the set no room. */
export function setFootMax(stageH: number, headH: number): number {
  return Math.max(SET_FOOT_MIN, Math.min(Math.round(stageH * SET_FOOT_MAX_SHARE), Math.floor(stageH - headH - SET_MIN_OPEN)));
}

/** The space the camera keeps under a set for its docked foot: the panel as tall as it has been, never under the floor (nor over the cap). */
export function setFootReserve(floor: number, peak: number, max: number): number {
  return Math.min(max, Math.max(floor, Math.ceil(peak)));
}

/** The tallest a value has been since `key` last changed (the stage's size, a fold opened or closed). */
function usePeak(value: number, key: string): number {
  const [peak, setPeak] = useState({ key, value });
  if (peak.key !== key) setPeak({ key, value });
  else if (value > peak.value) setPeak({ key, value });
  return peak.key === key ? Math.max(peak.value, value) : value;
}

/** The ground board's width on the pitch (world units; the pitch is 50 × 30). */
const GROUND_WORLD_W = 12;

/** An element's own layout size (offset*: unaffected by the transform the scene puts on it). */
function useOffsetSize(): [{ w: number; h: number }, (el: HTMLElement | null) => void, HTMLElement | null] {
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [node, setNode] = useState<HTMLElement | null>(null);
  const observer = useRef<ResizeObserver | null>(null);
  const attach = useCallback((el: HTMLElement | null) => {
    observer.current?.disconnect();
    setNode(el);
    if (!el) return;
    const read = () => setSize((s) => (s.w === el.offsetWidth && s.h === el.offsetHeight ? s : { w: el.offsetWidth, h: el.offsetHeight }));
    read();
    observer.current = new ResizeObserver(read);
    observer.current.observe(el);
  }, []);
  return [size, attach, node];
}

/** Behind the canvas until its first frame, and the whole backdrop on the 2D tier: stands over a pitch, no WebGL. */
const FLAT_BACKDROP = 'linear-gradient(180deg, #07111d 0%, #142036 22%, #1d5c45 36%, #2c7f5c 100%)';
/** The header's fade into the stage (as Quiz Match's HUD). */
const HUD_FADE = 'linear-gradient(to bottom, rgba(5,11,18,0.9) 0%, rgba(5,11,18,0.72) 70%, rgba(5,11,18,0) 100%)';
/** Over a ground board's stadium: lighter, so the stands and the crowd show through behind the HUD. */
const HUD_FADE_LIGHT = 'linear-gradient(to bottom, rgba(5,11,18,0.9) 0%, rgba(5,11,18,0.72) 75%, rgba(5,11,18,0) 100%)';
/** Under the game's controls below a ground board. */
const FOOT_FADE = 'linear-gradient(to top, rgba(5,11,18,0.94) 0%, rgba(5,11,18,0.82) 75%, rgba(5,11,18,0) 100%)';
/** The body's panel: dark and see-through, so the 2D UI reads on any stage. */
const PANEL_BG = 'rgba(7,14,24,0.8)';
const WINGS_MIN = 230;

function useMedia(query: string): boolean {
  const subscribe = useCallback(
    (on: () => void) => {
      const m = window.matchMedia(query);
      m.addEventListener('change', on);
      return () => m.removeEventListener('change', on);
    },
    [query],
  );
  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches, () => false);
}

function useBox(): [{ w: number; h: number }, (el: HTMLElement | null) => void] {
  const [box, setBox] = useState({ w: 0, h: 0 });
  const observer = useRef<ResizeObserver | null>(null);
  const attach = useCallback((el: HTMLElement | null) => {
    observer.current?.disconnect();
    if (!el) return;
    const read = () => {
      const r = el.getBoundingClientRect();
      setBox((b) => (b.w === r.width && b.h === r.height ? b : { w: r.width, h: r.height }));
    };
    read();
    observer.current = new ResizeObserver(read);
    observer.current.observe(el);
  }, []);
  return [box, attach];
}

/** A docked foot's height, and whether a fold (`<details>`) in it is open: read together, so neither is ever stale to the other. */
function useFoot(): [{ h: number; open: boolean }, (el: HTMLElement | null) => void] {
  const [foot, setFoot] = useState({ h: 0, open: false });
  const observer = useRef<ResizeObserver | null>(null);
  const attach = useCallback((el: HTMLElement | null) => {
    observer.current?.disconnect();
    if (!el) return;
    const read = () => {
      const h = el.getBoundingClientRect().height;
      const open = el.querySelector('details[open]') !== null;
      setFoot((f) => (f.h === h && f.open === open ? f : { h, open }));
    };
    read();
    observer.current = new ResizeObserver(read);
    observer.current.observe(el);
  }, []);
  return [foot, attach];
}

/** The colour swell: a seat's half of the screen lit in their colour for a moment (DOM, so the 2D tier gets it too). */
function useSwell(cue: StageCue, el: HTMLDivElement | null, colors: string[], reduced: boolean) {
  const colorsRef = useRef(colors);
  useEffect(() => {
    colorsRef.current = colors;
  });
  useEffect(() => {
    if (!el || reduced) return;
    return cue.subscribe((e: StageEvent) => {
      if (e.seat === null || !['correct', 'score', 'win'].includes(e.kind)) return;
      const color = colorsRef.current[e.seat] ?? '#ffffff';
      const x = colorsRef.current.length <= 1 ? 50 : e.seat === 0 ? 12 : 88;
      el.style.background = `radial-gradient(70% 90% at ${x}% 70%, ${color} 0%, transparent 70%)`;
      const peak = e.kind === 'win' ? 0.55 : e.kind === 'score' ? 0.42 : 0.3;
      el.animate?.([{ opacity: 0 }, { opacity: peak, offset: 0.25 }, { opacity: 0 }], { duration: e.kind === 'win' ? 2400 : 1100, easing: 'ease-out' });
    });
  }, [cue, el, reduced]);
}

/** The stadium scoreboard: the line the game last put on it (cue.setBoard), LED style; dark when there is none. */
function Scoreboard({ cue, className, top }: { cue: StageCue; className?: string; top?: number }) {
  const [text, setText] = useState(cue.board);
  useEffect(() => cue.subscribe((e) => e.kind === 'board' && setText(cue.board)), [cue]);
  if (!text) return null;
  // dir="auto": bare numbers stay left to right, as the players stand on the pitch (the stage never mirrors).
  // Six three-digit scores (Darts 501) overflow the board on a phone at the normal size: tighten long lines instead.
  const long = text.length > 24;
  return (
    <div aria-hidden dir="auto" style={top === undefined ? undefined : { top }} className={cn('pointer-events-none rounded-md bg-black/80 px-2.5 py-1 font-mono text-xs font-bold text-brand-yellow', long && 'px-2 text-xs ', className)} data-stage-scoreboard>
      {text}
    </div>
  );
}

/** A seat in a header bar: figure doing its card animation, name, title. For screens whose HUD has no seats. */
export function StageSeatCard({ seat, color, align = 'left', animate = true, compact = false }: { seat: StageSeat; color: string; align?: 'left' | 'right'; animate?: boolean; compact?: boolean }) {
  const { title, cardAnimation } = seat.items;
  return (
    <div className={cn('flex min-w-0 items-center gap-2', align === 'right' && 'flex-row-reverse text-right', compact && 'gap-1')} data-stage-seat-card>
      <div className={cn('relative h-[58px] w-[40px] shrink-0', compact && 'origin-left scale-[0.8]')}>
        <div className="absolute left-1/2 top-0 w-[34px] -translate-x-1/2">
          <CardFigure customization={seat.look} animation={animate ? cardAnimation ?? null : null} />
        </div>
      </div>
      <div className="min-w-0">
        <div className="font-poppins text-xs font-black leading-tight text-white"><span dir="auto" className="inline-block max-w-full truncate align-bottom">{seat.name}</span></div>
        <div className="mt-0.5 h-0.5 w-8 rounded-full" style={{ background: color, marginLeft: align === 'right' ? 'auto' : undefined }} />
        {title && !compact && <PlayerTitle title={title} size="sm" className="mt-0.5" />}
      </div>
    </div>
  );
}

/** The seats in a row (two: you left, the rival right; more: a wrapping strip). */
export function StageSeatBar({ seats, colors, animate = true }: { seats: StageSeat[]; colors: string[]; animate?: boolean }) {
  if (seats.length === 2) {
    return (
      <div className="grid grid-cols-2 gap-3 px-3 py-1.5">
        <StageSeatCard seat={seats[0]} color={colors[0]} animate={animate} />
        <StageSeatCard seat={seats[1]} color={colors[1]} align="right" animate={animate} />
      </div>
    );
  }
  // Three or more: one row, compact (the titles only fit two across a phone).
  return (
    <div className="grid gap-2 px-3 py-1" style={{ gridTemplateColumns: `repeat(${seats.length}, minmax(0, 1fr))` }}>
      {seats.map((s, i) => (
        <StageSeatCard key={i} seat={s} color={colors[i]} animate={animate} compact />
      ))}
    </div>
  );
}

/** The stage's quality and frame rates (its own leaf: re-renders twice a second, nothing else does). */
export function StageReadout({ tier, meter, className }: { tier: StageTier | null; meter: FpsMeter | null; className?: string }) {
  const r = useFpsReading(meter);
  return (
    <span className={cn('tabular-nums', className)} data-stage-fps={r.page} data-stage-drawn={r.drawn} data-stage-frame-ms={r.frameMs} data-stage-tier-shown={tier ?? ''}>
      {(tier ?? '…').toUpperCase()} · {r.page} fps{meter ? ` · 3D ${r.drawn}/s` : ''}
    </span>
  );
}

/** The band over a set's 2D board (px): the height of the words shown in it. */
const FLAT_SET_BAND = 40;

export function MatchStage({ seats, cue, header, children, tier: choice = 'auto', theme = null, reduced: reducedProp = false, column = 448, band = 128, overlay, controls, clearBody = false, onTier, onReady, meter: meterProp, ground = null, set = null, onMode, scene, shot, kicks, arena }: MatchStageProps) {
  const { tier, onSlow } = useStageTier(choice);
  const [failed, setFailed] = useState<'crash' | 'context_lost' | false>(false);
  useEffect(() => setFailed(false), [choice]);
  const shownTier: StageTier | null = failed ? '2d' : tier;
  const [paintedTier, setPaintedTier] = useState<string | null>(null);
  const painted = paintedTier === shownTier;
  const [ownMeter] = useState(createFpsMeter);
  const meter = meterProp ?? ownMeter;
  const prefersReduced = useMedia('(prefers-reduced-motion: reduce)');
  const reduced = reducedProp || prefersReduced;
  useEffect(() => onTier?.(shownTier), [shownTier, onTier]);
  // No tier yet: the scene does not exist, and what is cued now would be skipped when it starts.
  const ready = shownTier === '2d' || (shownTier !== null && painted);
  useEffect(() => onReady?.(ready), [ready, onReady]);
  const lab = useStageLab();
  useEffect(() => (ready ? lab?.stage(cue, seats.length) : undefined), [lab, ready, cue, seats.length]);

  const [root, rootRef] = useBox();
  const [head, headRef] = useBox();
  const [foot, footRef] = useFoot();
  const [board, boardRef, boardEl] = useOffsetSize();
  const [front, setFront] = useState<HTMLDivElement | null>(null);
  // The uprights' elements and their anchors in the board, matched after each render (the board re-renders with the game).
  const uprightEls = useRef(new Map<string, HTMLDivElement>());
  const [uprights, setUprights] = useState<{ el: HTMLElement; anchor: HTMLElement }[]>([]);
  const uprightKey = (ground?.uprights ?? []).map((u) => u.key).join('|');
  useLayoutEffect(() => {
    const next = boardEl
      ? (ground?.uprights ?? []).flatMap((u) => {
          const el = uprightEls.current.get(u.key);
          const anchor = boardEl.querySelector<HTMLElement>(u.anchor);
          return el && anchor ? [{ el, anchor }] : [];
        })
      : [];
    setUprights((prev) => (prev.length === next.length && prev.every((p, i) => p.el === next[i].el && p.anchor === next[i].anchor) ? prev : next));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- keyed on the uprights' keys and the board element
  }, [uprightKey, boardEl, board.w, board.h]);
  // Once on the pitch the board stays there through a tier change (a remount would drop the kick in flight).
  const [latched, setLatched] = useState(false);
  const onGround = !!ground && (painted || latched) && shownTier !== null && shownTier !== '2d' && !failed;
  const onSet = !!set && (painted || latched) && shownTier !== null && shownTier !== '2d' && !failed;
  const [link] = useState(createStageSetLink);
  useEffect(() => {
    if (onGround || onSet) setLatched(true);
    else if ((!ground && !set) || failed || shownTier === '2d') setLatched(false);
  }, [onGround, onSet, ground, set, failed, shownTier]);
  const wings = root.w - column >= 2 * WINGS_MIN;
  // A wide screen without wings (a wide game) gets a taller band: the figures stay a readable size.
  // band ≤ 1 is a share of the screen's height (a 3D variant whose stage is the game).
  // A set's 2D board has no figures to stand in the band: only the called words need it, and a phone needs the height.
  const bandPx = set && shownTier === '2d' ? FLAT_SET_BAND : band <= 1 ? Math.round(root.h * band) : band;
  const bandH = wings ? 0 : root.w > 900 ? Math.max(bandPx, Math.round(root.h * 0.24)) : bandPx;

  const footBeside = onSet && set?.dock === 'foot' && footStandsBeside(root.w, root.h);
  const sideSet = footBeside || (onSet && set?.dock === 'side' && root.w >= 900);
  const sideW = footBeside ? Math.min(column, Math.round(root.w * 0.36)) : column;
  const footSet = onSet && set?.dock === 'foot' && !footBeside;
  const footFloor = root.w > 640 ? GROUND_FOOT_WIDE : GROUND_FOOT_PHONE;
  const footMax = setFootMax(root.h, head.h);
  // The camera follows the foot as it grows (a prompt), not back down every turn; opening or closing a fold (the rules)
  // starts over, so the set is full size again once they are closed.
  const footPeak = usePeak(foot.h, `${root.w}x${root.h}:${foot.open}`);
  const footH = footSet ? setFootReserve(footFloor, footPeak, footMax) : 0;
  const mode = onSet ? 'set' : onGround ? 'ground' : wings ? 'wings' : 'band';
  useEffect(() => onMode?.(mode, { reduced }), [mode, reduced, onMode]);

  const looks = seats.map((s) => s.look);
  const lookKey = JSON.stringify(looks);
  const teams = useMemo<StandTeams>(() => {
    const t = standTeams({ avatarCustomization: looks[0] ?? null }, { avatarCustomization: looks[1] ?? looks[0] ?? null });
    return { colors: theme?.standColors ?? t.colors, yourEnd: -1 };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- keyed on the looks' content, not the array
  }, [lookKey, theme?.standColors]);
  // Seat 0 is "you" (your half), every other seat wears the other half's colour.
  const colors = useMemo(() => seats.map((_, i) => (i === 0 ? teams.colors.you[0] : teams.colors.them[0])), [seats, teams]);
  const views = useMemo<StageSeatView[]>(() => seats.map((s, i) => ({ name: s.name, look: s.look, color: colors[i] })), [seats, colors]);
  const tifos = useMemo(() => seats.map((s) => s.items.tifo), [seats]);
  const balls = useMemo(() => seats.map((s) => s.items.ball), [seats]);

  const setOpen = onSet && set
    ? (() => {
        const right = sideSet ? sideW + 24 : 0;
        const share = set.layout(true).share ?? 0.44;
        // With a phone keyboard open the clue and answer controls need more
        // than half the remaining height. Keep the camera aligned with the
        // smaller visible stage and let the panel scroll on very short screens.
        const available = Math.max(0, root.h - head.h);
        const needed = root.w <= 640 && available < 600 ? Math.min(385, Math.max(0, available - 76)) : 0;
        const bottom = footSet ? footH : sideSet ? 0 : Math.max(needed, Math.round(available * (1 - share)));
        const tall = (root.w - right) / Math.max(1, root.h - head.h - bottom) < 1;
        return { right, bottom, tall, layout: set.layout(tall) };
      })()
    : null;
  // On a small screen with the figures beside the set, a nameplate would lie over its squares: the header names them.
  const plateless = onSet && (seats.length > 2 || (set?.dock === 'foot' && root.w < 900 && setOpen?.tall === false));
  const layout: StageLayout = setOpen
    ? { width: root.w, height: root.h, top: head.h, bottom: setOpen.bottom, left: 0, right: setOpen.right, clear: 0 }
    : onGround
    // A fixed reserve under the board: the controls there change height with every turn, the camera must not follow.
    ? { width: root.w, height: root.h, top: head.h, bottom: root.w > 640 ? GROUND_FOOT_WIDE : GROUND_FOOT_PHONE, left: 0, right: 0, clear: 0 }
    : wings
    ? { width: root.w, height: root.h, top: head.h, bottom: 0, left: 0, right: 0, clear: column / 2 + 16 }
    : { width: root.w, height: root.h, top: head.h, bottom: Math.max(0, root.h - head.h - bandH), left: 0, right: 0, clear: 0 };
  const sceneInput: StageSceneInput = {
    cue,
    layout,
    items: seats.map((s) => ({ celebration: s.items.celebration, tifo: s.items.tifo, ball: s.items.ball, tricks: s.items.tricks })),
    reduced,
    ground: onGround && ground && board.h > 0 ? { el: boardEl, w: board.w, h: board.h, world: { w: GROUND_WORLD_W, ratio: board.h / board.w }, uprights } : null,
    set: setOpen ? { layout: setOpen.layout, link } : null,
  };
  const [input] = useState(() => ({ current: sceneInput }));
  useLayoutEffect(() => {
    input.current = sceneInput;
  });

  const [swellEl, setSwellEl] = useState<HTMLDivElement | null>(null);
  useSwell(cue, swellEl, colors, reduced);
  const onPainted = useCallback(() => setPaintedTier(shownTier), [shownTier]);
  // One fresh canvas after a lost context (a GPU reset or a backgrounded tab often gives it back); a second loss is final.
  const [revived, setRevived] = useState(false);
  const onFailure = useCallback((why: 'crash' | 'context_lost') => {
    if (revived) setFailed(why);
    else {
      // (A lost graphics card has said so itself.)
      if (why === 'crash') sceneBroke();
      setRevived(true);
    }
  }, [revived]);
  useEffect(() => { if (failed) sceneReplaced(failed); }, [failed]);
  const timed = useCadenceReady();
  // Your home stadium as the real ground it is modelled on (not on the weakest tier); the scene waits for its code.
  const kit = useGroundKit((shownTier === 'high' || shownTier === 'medium') && arena !== 'futsal' && theme?.stadium ? theme.id : null);
  const groundReady = useGroundSettled(kit);
  const live3d = timed && shownTier !== null && shownTier !== '2d' && root.w > 0 && groundReady;

  return (
    <div ref={rootRef} className="relative h-dvh w-full overflow-hidden bg-surface-page font-poppins text-white" data-match-stage={mode} data-stage-painted={painted ? 'yes' : 'no'} data-stage-tier={shownTier ?? ''}>
      <div className="absolute inset-0" style={{ background: FLAT_BACKDROP }} aria-hidden />
      {live3d && (
        <div className="absolute inset-0" style={{ opacity: painted ? 1 : 0, transition: 'opacity 0.4s' }} aria-hidden>
          <StageScene namesOnScores={plateless} key={`${shownTier}:${revived ? 1 : 0}`} input={input} seats={views} teams={teams} tier={shownTier} meter={meter} onSlow={choice === 'auto' ? onSlow : noop} onPainted={onPainted} onFailure={onFailure} tifos={tifos} ballStyles={balls} front={onGround || onSet ? front : null} pins={link} extra={onSet || !set ? scene : null} shot={shot} stadium={theme?.stadium ?? null} kit={kit} kicks={kicks} arena={arena} />
        </div>
      )}
      <div ref={setSwellEl} className="pointer-events-none absolute inset-0 opacity-0" aria-hidden />
      {set ? (
        // One tree from the first paint to the set (and back to the flat tier): the game in it is never remounted, so
        // what a player is typing while the scene loads stays typed.
        <StageSetContext.Provider value={onSet ? link : null}>
          <div ref={headRef} className="absolute inset-x-0 top-0 z-20" style={{ background: !header ? undefined : onSet ? HUD_FADE_LIGHT : HUD_FADE }}>
            {header}
          </div>
          {onSet && <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden" data-stage-pins>{set.pins}</div>}
          {onSet && <div ref={setFront} className="pointer-events-none absolute inset-0 z-[14] overflow-hidden in-data-scene:invisible" aria-hidden />}
          {onSet && set.over && <div className="pointer-events-none absolute inset-0 z-[15]" aria-hidden>{set.over}</div>}
          {!onSet && !wings && <Scoreboard cue={cue} className="absolute left-1/2 z-20 max-w-[60%] -translate-x-1/2 truncate" top={head.h + bandH - 34} />}
          <div
            ref={footSet ? footRef : undefined}
            className={cn(
              'absolute z-20 flex flex-col overflow-y-auto overscroll-contain',
              footSet ? 'inset-x-0 bottom-0'
                : sideSet ? 'bottom-3 right-3 rounded-xl border border-line'
                : !onSet && wings ? 'bottom-3 rounded-xl border border-line'
                : 'inset-x-0 bottom-0 rounded-t-xl border-t border-line',
              clearBody && 'stage-clear-body',
            )}
            // A full game screen's fixed frame is held inside the panel (a transform makes the panel its containing block).
            style={footSet ? { background: FOOT_FADE, maxHeight: footMax } : {
              ...(sideSet ? { width: sideW, top: head.h + (footBeside ? 4 : 12) } : onSet ? { height: setOpen?.bottom } : wings ? { width: column, top: head.h, left: `calc(50% - ${column / 2}px)` } : { top: head.h + bandH }),
              background: PANEL_BG,
              // No blur on a foot beside the set: it would hold the game's full-screen answer sheet inside the panel.
              backdropFilter: shownTier === 'high' && !footBeside ? 'blur(10px)' : undefined,
              transform: clearBody ? 'translateZ(0)' : undefined,
            }}
            data-stage-body={footSet ? undefined : ''}
            data-stage-foot={footSet ? '' : undefined}
          >
            {!onSet && set.flat}
            <div className="mx-auto flex w-full flex-auto flex-col" style={{ maxWidth: set.dock === 'foot' ? column : undefined }}>{children}</div>
          </div>
          {controls && <div className="absolute bottom-3 left-3 z-30 flex items-center gap-2">{controls}</div>}
        </StageSetContext.Provider>
      ) : onGround && ground ? (
        <>
          <div ref={headRef} className="absolute inset-x-0 top-0 z-20" style={{ background: HUD_FADE_LIGHT }}>
            {header}
          </div>
          {/* The real board, mapped onto the pitch by the scene (hidden until the first mapping). */}
          <div ref={boardRef} className="absolute left-0 top-0 z-10 opacity-0" style={{ width: ground.width, transformOrigin: '0 0', pointerEvents: 'none' }} data-stage-ground>
            {ground.board}
          </div>
          <div ref={setFront} className="pointer-events-none absolute inset-0 z-[14] overflow-hidden" aria-hidden />
          <div className="pointer-events-none absolute inset-0 z-[13]" data-stage-uprights>
            {(ground.uprights ?? []).map((u) => (
              <div
                key={u.key}
                ref={(el) => {
                  if (el) uprightEls.current.set(u.key, el);
                  else uprightEls.current.delete(u.key);
                }}
                className="pointer-events-auto absolute left-0 top-0 opacity-0"
                data-upright={u.key}
              >
                {u.node}
              </div>
            ))}
          </div>
          <Scoreboard cue={cue} className="absolute left-1/2 z-20 max-w-[60%] -translate-x-1/2 truncate" top={head.h + 4} />
          <div className="absolute inset-x-0 bottom-0 z-20 max-h-[40%] overflow-y-auto" style={{ background: FOOT_FADE }} data-stage-foot>
            <div className="mx-auto w-full" style={{ maxWidth: Math.max(column, ground.width) }}>
              {children}
            </div>
          </div>
          {controls && <div className="absolute bottom-3 right-3 z-30 flex items-center gap-2">{controls}</div>}
        </>
      ) : (
        <div className="absolute inset-0 flex flex-col">
          <div ref={headRef} className="relative z-20 shrink-0" style={{ background: HUD_FADE }}>
            {header}
          </div>
          {bandH > 0 && (
            <div className="relative shrink-0" style={{ height: bandH }} data-stage-band>
              <Scoreboard cue={cue} className="absolute bottom-1.5 left-1/2 z-20 max-w-[60%] -translate-x-1/2 truncate" />
              {controls && <div className="absolute right-1.5 top-1/2 z-30 flex -translate-y-1/2 flex-col items-end gap-1.5">{controls}</div>}
            </div>
          )}
          <div className={cn('relative z-10 flex min-h-0 flex-1 justify-center', wings ? 'px-0 pb-3' : '')}>
            <div
              className={cn('relative flex min-h-0 w-full flex-col overflow-y-auto overscroll-contain', wings ? 'rounded-xl border border-line' : 'rounded-t-xl border-t border-line', clearBody && 'stage-clear-body')}
              // A full game screen's fixed frame is held inside the panel (a transform makes the panel its containing block).
              style={{ maxWidth: wings ? column : undefined, background: PANEL_BG, backdropFilter: shownTier === 'high' ? 'blur(10px)' : undefined, transform: clearBody ? 'translateZ(0)' : undefined }}
              data-stage-body
            >
              {ground && <div className="mx-auto w-full shrink-0 pt-3" style={{ maxWidth: ground.width }}>{ground.board}</div>}
              {children}
            </div>
          </div>
        </div>
      )}
      {!onSet && !onGround && wings && <Scoreboard cue={cue} className="absolute right-6 z-20" top={head.h + 12} />}
      {!set && !onGround && wings && controls && <div className="absolute bottom-4 right-4 z-30 flex items-center gap-2">{controls}</div>}
      {clearBody && <style>{CLEAR_BODY_CSS}</style>}
      {overlay}
    </div>
  );
}

// The page-level fills a full game screen paints (its frame's background colour and pattern image): cleared so the
// panel and the stage behind it show. Cards and panels inside the screen keep theirs.
const PAGE = ':is([class*="min-h-screen"],[class*="min-h-dvh"],[class*="h-dvh"],[class*="100dvh"],[class*="inset-0"],main)';
const DOCK = ':is(.answer-dock, .sticky:is([class*="bg-surface-page"],[class*="from-surface-page"],[class*="bg-slate-950"]))';
const CLEAR_BODY_CSS = [
  // A game's sticky bottom bar (answer box, power-ups) keeps no box of its own on the stage: what scrolls under it
  // fades into the panel's colour, out to the panel's edges (its body is padded 16px; wider bars are clipped).
  `.stage-clear-body { --answer-fade: rgba(7,14,24,0.92); overflow-x: hidden; }`,
  `.stage-clear-body ${DOCK} { background: transparent !important; border-top-color: transparent !important; backdrop-filter: none !important; box-shadow: none !important; isolation: isolate; }`,
  `.stage-clear-body ${DOCK}::before { content: ""; position: absolute; inset: -1.5rem -1rem 0; z-index: -1; pointer-events: none; background: linear-gradient(to top, transparent, var(--answer-fade) 1.25rem, var(--answer-fade) 62%, transparent); }`,
  // A bar pinned to the top (Codenames' clue) fades the other way, or what scrolls under it peeks above it.
  `.stage-clear-body ${DOCK}:is([class^="top-"],[class*=" top-"])::before { inset: 0 -1rem -0.75rem; background: linear-gradient(to bottom, var(--answer-fade), var(--answer-fade) 70%, transparent); }`,
  `.stage-clear-body [class*="bg-pattern"], .stage-clear-body [style*="bg-pattern"], .stage-clear-body ${PAGE}:is([class~="bg-surface-page-alt"],[class~="bg-surface-page"]) { background-color: transparent !important; background-image: none !important; }`,
  `.stage-clear-body :is([class*="min-h-screen"],[class*="min-h-dvh"]) { min-height: 100% !important; }`,
  `.stage-clear-body :is([class*="h-dvh"],[class*="100dvh"]):not([class*="min-h"]) { height: 100% !important; }`,
].join('\n');

const noop = () => {};

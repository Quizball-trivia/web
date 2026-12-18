'use client';

/**
 * The search screen (3D): the match's own stadium and avatar crowd under the evening lights, scarves twirling in the
 * stands, the camera drifting round. Your FUT card and a mystery player's card (a random
 * player in silhouette, "???") stand side by side, knocking a ball back and forth with street tricks (rallyPlays);
 * the helplines' tips rotate under them, the big screen counts the search. Found: the floodlights flare up, the stand
 * spells "VS <name>", the camera swoops in, the mystery card flips into the opponent's and the VS pops between them.
 */

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { addAfterEffect, Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { AnimatePresence, motion } from 'motion/react';
import { Stadium3D } from '@/features/stadium/Stadium3D';
import { StadiumPitch } from '@/features/stadium/StadiumLab';
import { findScene } from '@/features/stadium/crowd/scenes';
import { cn } from '@/lib/utils';
import { FRAME_ASPECT, FutCard, cardStatsHeight, hasCardStats, type FutSeat } from '../ZoneMatchFutCard';
import { HELPLINE_BY_ID, helplineArt, type HelplineId } from '@/features/play-redesign/helplines/helplineDefs';
import { useMediaQuery } from '../ZoneMatchCards';
import { CARD_BY_ID } from '../zoneMatch.cards';
import { CancelButton, clockText, mysterySeat, useSearchSeconds, type SearchScreenProps } from './searchShared';
import { RallyFlights, useRally } from './SearchRally';
import { releaseStill, stadiumTakingStill } from './stadiumHandoff';
import { useWebGL } from '../zoneMatch3d.webgl';
import { useCanvasDpr } from '@/features/stadium/canvasFrameBudget';
import { fill } from '../zoneMatch.copy';
import { useZoneCopy } from '../useZoneCopy';

/** In the room's 3 s showdown the VS pops with the flip (≈0.1 s in), so both cards and the VS hold ≥ 2.5 s. */
const VS_AFTER_FLIP_MS = 100;

/** The search state the 3D scene reads every frame: when the opponent was found (canvas clock, s). */
type Live = { found: number | null };

/** What the big screen shows: the search (its label, the clock, the seconds for the ring), or the two names. */
type ScreenShow = { kind: 'search'; label: string; clock: string; seconds: number } | { kind: 'pair'; left: string; right: string };

const SCREEN = { w: 1536, h: 384 };
const YELLOW = '#FFE500';
const BLUE = '#1645FF';

/** Fits `text` in `max` px, starting at `size` and shrinking to `min`. */
function fitFont(ctx: CanvasRenderingContext2D, text: string, size: number, min: number, max: number, weight = 900) {
  let px = size;
  ctx.font = `${weight} ${px}px Poppins, sans-serif`;
  while (px > min && ctx.measureText(text).width > max) {
    px -= 4;
    ctx.font = `${weight} ${px}px Poppins, sans-serif`;
  }
  return px;
}

/** The board's face: a dark LED panel, the search ring + label + clock, or the two names round a VS badge. */
function drawScreen(ctx: CanvasRenderingContext2D, show: ScreenShow) {
  const { w, h } = SCREEN;
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#0d1838');
  bg.addColorStop(1, '#050915');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  // A soft light pooled in the middle of the panel, as a lit LED wall reads from the stands.
  const pool = ctx.createRadialGradient(w / 2, h * 0.55, 20, w / 2, h * 0.55, w * 0.55);
  pool.addColorStop(0, 'rgba(22,69,255,0.28)');
  pool.addColorStop(1, 'rgba(22,69,255,0)');
  ctx.fillStyle = pool;
  ctx.fillRect(0, 0, w, h);

  ctx.textBaseline = 'middle';
  if (show.kind === 'search') {
    // The ring, then the label over the clock, the group centred on the panel.
    const ring = 104;
    ctx.font = '900 200px Poppins, sans-serif';
    const clockW = ctx.measureText(show.clock).width;
    const labelPx = fitFont(ctx, show.label, 64, 30, w - ring * 2 - 260, 800);
    const labelW = ctx.measureText(show.label).width;
    const textW = Math.max(clockW, labelW);
    const left = (w - (ring * 2 + 70 + textW)) / 2;
    const cx = left + ring;
    const cy = h / 2 + 4;
    // Twelve lamps, one lit per second with a fading tail.
    for (let i = 0; i < 12; i++) {
      const age = (show.seconds - i + 1200) % 12;
      const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * (ring - 16), cy + Math.sin(a) * (ring - 16), age === 0 ? 18 : 13, 0, Math.PI * 2);
      ctx.fillStyle = age === 0 ? YELLOW : age < 4 ? `rgba(255,229,0,${0.6 - age * 0.14})` : 'rgba(255,255,255,0.16)';
      ctx.shadowColor = YELLOW;
      ctx.shadowBlur = age === 0 ? 30 : 0;
      ctx.fill();
    }
    ctx.shadowBlur = 0;
    ctx.beginPath();
    ctx.arc(cx, cy, 30, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();

    const x = left + ring * 2 + 70;
    ctx.textAlign = 'left';
    ctx.font = `800 ${labelPx}px Poppins, sans-serif`;
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.fillText(show.label, x + 6, 96);
    ctx.font = '900 200px Poppins, sans-serif';
    ctx.fillStyle = YELLOW;
    ctx.shadowColor = 'rgba(255,229,0,0.6)';
    ctx.shadowBlur = 40;
    ctx.fillText(show.clock, x, 252);
    ctx.shadowBlur = 0;
  } else {
    const half = w / 2;
    const room = half - 170;
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'right';
    fitFont(ctx, show.left, 120, 48, room);
    ctx.fillText(show.left, half - 130, h / 2 + 6);
    ctx.textAlign = 'left';
    fitFont(ctx, show.right, 120, 48, room);
    ctx.fillText(show.right, half + 130, h / 2 + 6);
    ctx.beginPath();
    ctx.arc(half, h / 2, 92, 0, Math.PI * 2);
    ctx.fillStyle = BLUE;
    ctx.shadowColor = 'rgba(22,69,255,0.9)';
    ctx.shadowBlur = 40;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = 8;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.font = '900 92px Poppins, sans-serif';
    ctx.fillText('VS', half, h / 2 + 6);
  }

  // The LED rows: faint scan lines, light enough not to dim the panel from the stands.
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  for (let y = 0; y < h; y += 4) ctx.fillRect(0, y, w, 1);
}

/** The video board over the far stand: a dark housing with depth, its LED face, a light strip underneath. */
function BigScreen({ show }: { show: ScreenShow }) {
  const key = JSON.stringify(show);
  const texture = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = SCREEN.w;
    c.height = SCREEN.h;
    drawScreen(c.getContext('2d')!, JSON.parse(key) as ScreenShow);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }, [key]);
  useEffect(() => () => texture.dispose(), [texture]);
  return (
    <group position={[0, 13, -27]}>
      <mesh position={[0, 0, -0.5]}>
        <boxGeometry args={[27.4, 7.9, 0.9]} />
        <meshStandardMaterial color="#141a2a" metalness={0.55} roughness={0.45} />
      </mesh>
      <mesh position={[0, -4.05, -0.3]}>
        <boxGeometry args={[27.4, 0.22, 0.6]} />
        <meshBasicMaterial color="#1CB0F6" toneMapped={false} />
      </mesh>
      <mesh position={[0, 0, 0.01]}>
        <planeGeometry args={[26, 6.5]} />
        <meshBasicMaterial map={texture} toneMapped={false} />
      </mesh>
    </group>
  );
}

/** Searching: evening lights, the pitch clearly lit. Found: the floodlights flare up past full and settle there. */
/** How full the stands are `s` seconds into the search: scattered fans at first, nearly full by 15 s. */
const crowdFill = (s: number) => 0.06 + 0.94 * (1 - Math.exp(-Math.max(0, s) / 7));

const LIGHT = { search: { sky: 0.95, sun: 0.95, crowd: 0.95 }, found: { sky: 1.2, sun: 1.8, crowd: 1 } };
const FLARE = 0.6;

function Lights({ live }: { live: React.RefObject<Live> }) {
  const sky = useRef<THREE.HemisphereLight>(null);
  const sun = useRef<THREE.DirectionalLight>(null);
  useFrame(({ clock }) => {
    const found = live.current.found;
    const d = found === null ? -1 : clock.elapsedTime - found;
    const up = THREE.MathUtils.smoothstep(d, 0, 0.35);
    const flare = d < 0 ? 0 : Math.sin(Math.PI * Math.min(1, d / 0.9)) ** 2 * FLARE;
    if (sky.current) sky.current.intensity = THREE.MathUtils.lerp(LIGHT.search.sky, LIGHT.found.sky, up) * (1 + flare * 0.5);
    if (sun.current) sun.current.intensity = THREE.MathUtils.lerp(LIGHT.search.sun, LIGHT.found.sun, up) * (1 + flare);
  });
  return (
    <>
      {/* Cool night sky over warm floodlights. */}
      <hemisphereLight ref={sky} args={['#a9bcff', '#123a1c', LIGHT.search.sky]} />
      <directionalLight ref={sun} position={[20, 40, 25]} color="#fff0d8" intensity={LIGHT.search.sun} />
    </>
  );
}

function Camera({ live, phone, startedAt }: { live: React.RefObject<Live>; phone: boolean; startedAt: number }) {
  useFrame(({ camera, clock }) => {
    const t = clock.elapsedTime;
    const found = live.current.found;
    const swoop = found === null ? 0 : THREE.MathUtils.smootherstep(Math.min(1, (t - found) / 1.6), 0, 1);
    // From the search's start, not the canvas's: each search opens facing the big screen, and the room's stadium (a new
    // canvas) picks the drift up where the search left it.
    const angle = ((Date.now() - startedAt) / 1000) * 0.08;
    // Phones (portrait) stand further back so the big screen and the stands fit across.
    const r = THREE.MathUtils.lerp(phone ? 58 : 38, phone ? 26 : 18, swoop);
    camera.position.set(Math.sin(angle) * r, THREE.MathUtils.lerp(phone ? 16 : 13, 6, swoop), Math.cos(angle) * r);
    camera.lookAt(0, THREE.MathUtils.lerp(4, 1.5, swoop), 0);
  });
  return null;
}

export function SearchStadium3D({
  self,
  deck,
  startedAt,
  opponent,
  onCancel,
  helplines,
  mystery: givenMystery,
  reveal = false,
  still,
  hidden = false,
}: SearchScreenProps & {
  helplines?: HelplineId[];
  /** The silhouette to rally with (the search hands its own to the room, so the same one carries on). */
  mystery?: FutSeat;
  /**
   * Found, in the room (Season 3): the ready gate while `opponent` is null — the rally carries on, no Cancel, no tips —
   * then the found → VS reveal once it is set.
   */
  reveal?: boolean;
  /** Mounted ahead behind the pick screen: invisible, drawn on demand only (its WebGL is up when the search starts). */
  hidden?: boolean;
  /** The room's stadium: the search's last frame (null: none), shown until this canvas has painted its first frame. */
  still?: HTMLCanvasElement | null;
}) {
  const { c } = useZoneCopy();
  // Hidden (warming behind the pick screen): no clock, no rally, no cards, the stands empty — just the scene drawn once.
  const seconds = useSearchSeconds(startedAt, !hidden);
  // Without WebGL the gradient stands in for the stadium (the cards and controls stay).
  const webgl = useWebGL();
  const dpr = useCanvasDpr();
  const live = useRef<Live>({ found: null });
  const [clock] = useState(() => () => performance.now() / 1000);
  const [versus, setVersus] = useState(false);
  const [painted, setPainted] = useState(false);
  // The live canvas took over: the copy's pixels are not needed again.
  useEffect(() => {
    if (painted && still) releaseStill(still);
  }, [painted, still]);
  const elapsed = useRef(0);
  // A tip about one of your helplines (or playstyles), changing every few seconds.
  const tip = Math.floor(seconds / 4);
  const [viewport, boxRef] = useBoxSize();
  // Narrow by the screen's own width (it may sit in a narrower frame than the window), by the window until measured.
  const narrowWindow = useMediaQuery('(max-width: 640px)');
  const phone = viewport ? viewport.w <= 640 : narrowWindow;
  const cardW = phone ? 128 : CARD_W;
  // Near enough for the ball to carry between the two figures; the VS fits in the gap once found.
  const gap = Math.round(cardW * (phone ? 0.36 : 0.62));
  const cardH = Math.round(cardW * FRAME_ASPECT);
  const statsH = hasCardStats(self) || (opponent && hasCardStats(opponent)) ? cardStatsHeight(cardW) : 0;
  // Until the screen is measured the cards wait (placed at a guess, they'd fly across on the first measure).
  const lay = cardLayout(viewport ?? { w: 0, h: 0 }, phone, versus, cardW, cardH + statsH, gap);
  const placed = viewport !== null;
  // Who you're warming up with: a random player, in silhouette until the real one is found (your tier's card).
  const [mystery] = useState<FutSeat>(() => givenMystery ?? mysterySeat(self.rankPoints));
  // The two knock a ball about until someone is found (rallyPlays).
  const rally = useRally(!opponent && !hidden);
  const naming = helplines?.length && !opponent ? helplines[tip % helplines.length] : null;
  const tipCount = helplines ? helplines.length : deck.length;

  // Keyed to being found, not to the opponent's card: a later update of their form or club repaints the card only.
  const found = opponent !== null;
  useEffect(() => {
    if (!found) return;
    // The scene's clock is the canvas's; mark the moment on it.
    live.current.found = elapsed.current;
    const id = window.setTimeout(() => setVersus(true), reveal ? VS_AFTER_FLIP_MS : 1700);
    return () => window.clearTimeout(id);
  }, [found, reveal]);

  const lit = opponent ? LIGHT.found.crowd : LIGHT.search.crowd;
  const litRef = useRef(lit);
  useEffect(() => {
    litRef.current = lit;
  }, [lit]);
  const [brightness] = useState(() => () => litRef.current);
  // One crowd scene throughout: the card-mosaic "VS <name>" read as noise at this size (owner), so the fans stay fans.
  const scene = findScene('scarf-twirl');
  // The stands fill up while you wait (most of it in the first 15 s); found, everyone's in.
  // Read through refs: the canvas (and this callback) outlive a change of search (the warm stadium becomes the search).
  const timing = useRef({ startedAt, hidden });
  useEffect(() => {
    timing.current = { startedAt, hidden };
  }, [startedAt, hidden]);
  const [crowd] = useState(() => () => (live.current.found !== null ? 1 : timing.current.hidden ? 0 : crowdFill((Date.now() - timing.current.startedAt) / 1000)));
  // The floodlights: on while searching, flaring up as the opponent is found.
  const [glow] = useState(() => () => {
    const found = live.current.found;
    if (found === null) return 0.8;
    const d = elapsed.current - found;
    return 1.2 + 0.8 * Math.sin(Math.PI * Math.min(1, Math.max(0, d) / 0.9)) ** 2;
  });

  return (
    <div ref={boxRef} className={cn('overflow-hidden bg-[#0b1430] font-poppins text-white', hidden ? 'pointer-events-none invisible fixed inset-0 -z-10' : 'relative h-dvh')}
      style={{ background: SCENE_BACKDROP }} aria-hidden={hidden || undefined} data-zm-scene={hidden ? undefined : opponent ? 'reveal' : reveal ? 'gate' : 'search'}>
      {webgl !== false && (
      <Canvas camera={{ position: [0, 16, 44], fov: 42, near: 0.1, far: 400 }} gl={{ antialias: true }} dpr={dpr} frameloop={hidden ? 'demand' : 'always'}>
        <ClockTap elapsedRef={elapsed} />
        {still !== undefined ? <FirstFrame onPainted={() => setPainted(true)} /> : reveal ? <StillTap /> : null}
        <color attach="background" args={['#0b1430']} />
        {/* A night haze: the far stand a touch softer than the near pitch. */}
        <fog attach="fog" args={['#1a2442', 55, 190]} />
        <Lights live={live} />
        <StadiumPitch />
        <Stadium3D scene={scene} text="" clock={clock} brightness={brightness} fill={crowd} exterior glow={glow} cutaway />
        <BigScreen show={opponent || reveal ? { kind: 'pair', left: self.name, right: opponent?.name ?? '???' } : { kind: 'search', label: fill(c.search.screenSearching, { clock: '' }).trim(), clock: clockText(seconds), seconds }} />
        <Camera live={live} phone={phone} startedAt={startedAt} />
      </Canvas>
      )}
      {!hidden && (
        <>
      {still && !painted && <StillFrame still={still} />}
      {/* A soft vignette, darker behind the header so its text always reads. */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{ background: 'linear-gradient(180deg, rgba(5,9,22,0.72) 0%, rgba(5,9,22,0.25) 14%, transparent 26%), radial-gradient(130% 100% at 50% 50%, transparent 65%, rgba(3,6,16,0.28) 100%)' }}
      />
      <div className={cn('pointer-events-none absolute inset-x-0 text-center', phone ? 'top-[max(14px,env(safe-area-inset-top))] px-4' : 'top-6')}>
        <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-brand-yellow sm:text-xs">{c.search.eyebrow}</p>
        <h1 className={cn('mt-1 font-black uppercase drop-shadow-lg', phone ? 'text-xl' : 'text-3xl')}>{opponent || reveal ? c.search.found : c.search.finding}</h1>
        {phone && !opponent && !reveal && <p className="mt-0.5 font-mono text-sm text-white/80">{clockText(seconds)}</p>}
      </div>
      {/* The found moment's light burst, behind the cards. */}
      <AnimatePresence>
        {versus && (
          <motion.div
            key="burst"
            className="pointer-events-none absolute"
            style={{ left: lay.burst.x, top: lay.burst.y, width: lay.burst.r * 2, height: lay.burst.r * 2, marginLeft: -lay.burst.r, marginTop: -lay.burst.r }}
            initial={{ opacity: 0, scale: 0.3 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.7, ease: 'easeOut' }}
          >
            <div className="absolute inset-0 rounded-full" style={{ background: 'radial-gradient(closest-side, rgba(255,244,214,0.75), rgba(255,214,120,0.35) 40%, rgba(28,176,246,0.12) 70%, transparent)' }} />
            <motion.div
              className="absolute inset-0 rounded-full"
              style={{ background: 'repeating-conic-gradient(from 0deg, rgba(255,240,200,0.22) 0deg 6deg, transparent 6deg 22deg)', maskImage: 'radial-gradient(closest-side, black 20%, transparent 100%)', WebkitMaskImage: 'radial-gradient(closest-side, black 20%, transparent 100%)' }}
              animate={{ rotate: 360 }}
              transition={{ duration: 40, repeat: Infinity, ease: 'linear' }}
            />
          </motion.div>
        )}
      </AnimatePresence>
      {/* The two cards: side by side while searching, the ball going between them; found, the mystery card flips into
          the opponent's and both fly to the VS: bigger, centred (stacked on phones, you on top). */}
      {placed && (
        <>
          <motion.div className="pointer-events-none absolute left-0 top-0" style={{ width: cardW, height: cardH + statsH, x: '-50%', y: '-50%' }} initial={false} animate={{ left: lay.self.x, top: lay.self.y, scale: lay.scale }} transition={FLY}>
            <FutCard seat={self} width={cardW} slots={NO_SLOTS} reaction={rally.reactions.player} shineKey={seconds % 5 === 0 ? seconds : 0} />
          </motion.div>
          <motion.div className="pointer-events-none absolute left-0 top-0" style={{ width: cardW, height: cardH + statsH, x: '-50%', y: '-50%', perspective: 900 }} initial={false} animate={{ left: lay.rival.x, top: lay.rival.y, scale: lay.scale }} transition={FLY}>
            <motion.div initial={false} animate={{ rotateY: opponent ? 0 : 180 }} transition={{ duration: 0.6 }} style={{ transformStyle: 'preserve-3d' }} className="relative">
              <div style={{ backfaceVisibility: 'hidden' }}>
                {opponent ? (
                  <FutCard seat={opponent} width={cardW} mirror slots={NO_SLOTS} />
                ) : <div style={{ width: cardW, height: cardH }} />}
              </div>
              <div className="absolute inset-0" style={{ transform: 'rotateY(180deg)', backfaceVisibility: 'hidden' }}>
                <FutCard seat={mystery} width={cardW} slots={NO_SLOTS} reaction={rally.reactions.opponent} mirror mystery />
              </div>
            </motion.div>
          </motion.div>
          {!opponent && (
            <div className="pointer-events-none absolute" style={{ left: lay.self.x - cardW / 2, top: lay.self.y - (cardH + statsH) / 2, width: cardW * 2 + gap, height: cardH }}>
              <RallyFlights play={rally.play} width={cardW} gap={gap} />
            </div>
          )}
          <motion.div
            initial={false}
            animate={{ scale: versus ? 1 : 0, opacity: versus ? 1 : 0, rotate: versus ? -6 : -30 }}
            transition={{ type: 'spring', stiffness: 300, damping: 14 }}
            className="pointer-events-none absolute font-black italic leading-none text-brand-yellow"
            style={{ left: lay.vs.x, top: lay.vs.y, x: '-50%', y: '-50%', fontSize: lay.vs.size, textShadow: '0 4px 0 rgba(0,0,0,0.55), 0 0 24px rgba(255,214,0,0.55)' }}
          >
            VS
          </motion.div>
        </>
      )}
      {!opponent && !reveal && tipCount > 0 && (
        <div className={cn('pointer-events-none absolute inset-x-0 flex justify-center px-4', phone ? 'bottom-[12%]' : 'bottom-[5%]')}>
          <AnimatePresence mode="wait">
            <motion.p key={tip} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} className={cn('rounded-2xl bg-black/55 px-4 py-2 text-center backdrop-blur', phone ? 'max-w-full text-xs' : 'max-w-[46vw] text-sm')}>
              {naming ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={helplineArt(naming)} alt="" className="mr-1.5 inline-block size-6 align-middle" />
                  <b>{HELPLINE_BY_ID[naming].name}:</b> {HELPLINE_BY_ID[naming].what}
                </>
              ) : (
                <>
                  <span className="mr-1">{CARD_BY_ID[deck[tip % deck.length]]?.icon}</span>
                  <b>{c.cards[deck[tip % deck.length]]?.name}:</b> {c.cards[deck[tip % deck.length]]?.effect}
                </>
              )}
            </motion.p>
          </AnimatePresence>
        </div>
      )}
      {!opponent && !reveal && <CancelButton onCancel={onCancel} className={phone ? 'absolute bottom-[max(18px,env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2' : 'absolute right-6 top-6'} />}
        </>
      )}
    </div>
  );
}

/**
 * The found → VS moment on its own (the room's kick-off, Season 3): the stadium full and lit, the mystery card flips
 * into the opponent's a moment in, and both cards fly to the VS — so the search and the match read as one scene.
 */
export function StadiumVersus({ self, opponent, helplines }: { self: FutSeat; opponent: FutSeat; helplines?: HelplineId[] }) {
  const [startedAt] = useState(() => Date.now() - 60_000);
  const [shown, setShown] = useState<FutSeat | null>(null);
  useEffect(() => {
    const id = window.setTimeout(() => setShown(opponent), 350);
    return () => window.clearTimeout(id);
  }, [opponent]);
  return <SearchStadium3D self={self} deck={[]} helplines={helplines ?? []} startedAt={startedAt} opponent={shown} onCancel={NOOP} reveal />;
}

const NOOP = () => {};
const NO_SLOTS: null[] = [null, null, null];
const CARD_W = 190;
/** The cards' flight to the VS. */
const FLY = { type: 'spring', stiffness: 90, damping: 17 } as const;
/** Room the header takes at the top, and a margin kept at the bottom (px). */
const HEADER = { phone: 96, desktop: 112 };

/** The screen's own size (px), kept current (it may sit in a narrower frame than the window). */
function useBoxSize(): [{ w: number; h: number } | null, (el: HTMLDivElement | null) => void] {
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const observer = useRef<ResizeObserver | null>(null);
  const ref = useCallback((el: HTMLDivElement | null) => {
    observer.current?.disconnect();
    if (!el) return;
    const measure = () => setSize((s) => (s && s.w === el.clientWidth && s.h === el.clientHeight ? s : { w: el.clientWidth, h: el.clientHeight }));
    measure();
    observer.current = new ResizeObserver(measure);
    observer.current.observe(el);
  }, []);
  return [size, ref];
}

/**
 * Where the two cards (their centres), the VS and the light burst go, and the cards' scale. Searching: side by side
 * near the bottom. Found: centred under the header and as big as fits (up to 1.75×) — side by side on wide screens,
 * stacked on phones (you on top, the VS between).
 */
function cardLayout(view: { w: number; h: number }, phone: boolean, versus: boolean, w: number, h: number, gap: number) {
  if (!versus) {
    const y = view.h * (phone ? 0.78 : 0.88) - h / 2;
    const left = view.w / 2 - (2 * w + gap) / 2 + w / 2;
    return { scale: 1, self: { x: left, y }, rival: { x: left + w + gap, y }, vs: { x: view.w / 2, y: y - h * 0.05, size: w * 0.3 }, burst: { x: view.w / 2, y, r: w } };
  }
  if (phone) {
    const top = HEADER.phone;
    const vsGap = 64;
    const scale = Math.max(0, Math.min(1.5, (view.h - top - 28 - vsGap) / 2 / h, (view.w - 40) / w));
    const ch = h * scale;
    const mid = top + (view.h - top - 28) / 2;
    return {
      scale,
      self: { x: view.w / 2, y: mid - vsGap / 2 - ch / 2 },
      rival: { x: view.w / 2, y: mid + vsGap / 2 + ch / 2 },
      vs: { x: view.w / 2, y: mid, size: 56 },
      burst: { x: view.w / 2, y: mid, r: Math.min(view.w, view.h) * 0.75 },
    };
  }
  const top = HEADER.desktop;
  const scale = Math.max(1, Math.min(1.75, (view.h - top - 36) / h, (view.w - 120) / (2.7 * w)));
  const cw = w * scale;
  const between = cw * 0.7;
  const y = top + (view.h - top - 36) / 2;
  return {
    scale,
    self: { x: view.w / 2 - between / 2 - cw / 2, y },
    rival: { x: view.w / 2 + between / 2 + cw / 2, y },
    vs: { x: view.w / 2, y: y - h * scale * 0.04, size: cw * 0.42 },
    burst: { x: view.w / 2, y, r: Math.min(view.w * 0.55, (view.h - top) * 0.95) },
  };
}

/** Behind the canvas while it starts (its first frame can take a second on a cold page) or without WebGL: night sky over a lit pitch, not an empty page. */
const SCENE_BACKDROP = 'linear-gradient(180deg, #0b1430 0%, #17213f 34%, #24304f 44%, #1f7a35 47%, #2c9440 100%)';

/**
 * Once the match is handed off, copies every frame the search draws into the handoff's still (read straight after the
 * render, while the drawing buffer is whole), so the room opens on the very last one whenever the route swaps.
 */
function StillTap() {
  const gl = useThree((st) => st.gl);
  useEffect(() => addAfterEffect(() => {
    const handoff = stadiumTakingStill();
    if (!handoff) return;
    const src = gl.domElement;
    let copy = handoff.still;
    if (!copy) {
      copy = document.createElement('canvas');
      copy.style.cssText = 'width:100%;height:100%;display:block';
      handoff.still = copy;
    }
    if (copy.width !== src.width || copy.height !== src.height) {
      copy.width = src.width;
      copy.height = src.height;
    }
    copy.getContext('2d')?.drawImage(src, 0, 0);
  }), [gl]);
  return null;
}

/** Calls back once this canvas has rendered a frame. */
function FirstFrame({ onPainted }: { onPainted: () => void }) {
  const frames = useRef(0);
  useFrame(() => {
    frames.current += 1;
    if (frames.current === 2) onPainted();
  });
  return null;
}

function StillFrame({ still }: { still: HTMLCanvasElement }) {
  const box = useRef<HTMLDivElement>(null);
  // Before the first paint, so the room opens on it.
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    el.appendChild(still);
    return () => { still.remove(); };
  }, [still]);
  return <div ref={box} className="pointer-events-none absolute inset-0" aria-hidden />;
}

/** Keeps the canvas clock's time where the search component can read it. */
function ClockTap({ elapsedRef }: { elapsedRef: React.RefObject<number> }) {
  useFrame(({ clock }) => {
    elapsedRef.current = clock.elapsedTime;
  });
  return null;
}

'use client';

/**
 * Zone match 3D view — the WebGL half (client only; loaded through `next/dynamic` by ZoneMatch3D). A floodlit pitch
 * with the three zones, both goals, the pitch-side boards and the stadium backdrop from Road to Goal, and the ball.
 * The players are the seats' own avatar art as paper cut-outs (ZoneMatch3DCutouts, DOM projected onto the scene).
 * `DuelDirector` moves everything; this file only builds the scene, renders on demand (60 fps while something moves,
 * 30 when idle, nothing off-screen) and projects the players for the cut-outs and the HTML nameplates.
 */

import { Component, Suspense, memo, useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { Stadium3D, type SideCues, type StandTeams } from '@/features/stadium/Stadium3D';
import type { StadiumTheme, ThemeDetail } from '@/features/stadium/theme';
import type { GroundKit } from '@/features/stadium/ground/kit';
import { useCanvasDpr } from '@/features/stadium/canvasFrameBudget';
import { SEASON_3_ENABLED } from '@/lib/config';
import { findScene } from '@/features/stadium/crowd/scenes';
import { usePitchTurf } from '@/features/mini-games/components/footballVisuals';
import type { ZoneSide } from './zoneMatch.rules';
import { BALL_R, GOAL_X, PITCH_HALF_W, SIDE_COLOR, ZONE_LEN, columnX } from './zoneMatch3d.layout';
import { DuelDirector, type DirectorInput } from './zoneMatch3d.director';
import { CutoutDriver, type CutoutRegistry } from './ZoneMatch3DCutouts';
import type { CardFx } from './zoneMatch3d.fx';
import { CardEffectsEngine } from './zoneMatch3d.effects';
import { REAL_CLOCK, ZONE_3D_PAINTED, type SceneClock } from './zoneMatch3d.clock';
import { makeMatchBallMaterial, useBallSkin } from './zoneMatch3d.balls';
import { WheelieBin } from './ZoneMatch3DBin';
import { DarkArtProps } from './dark-arts/DarkArtProps';
import type { SceneWords } from './dark-arts/kit';
import { ClothGoal } from './ZoneMatchGoal3D';
import { useZoneCopy } from './useZoneCopy';
import { CROWD_TIMING, CrowdDirector, type CrowdInput } from './zoneMatch.crowd';
import { SceneSignal } from '@/lib/graphics/SceneSignal';

/**
 * Screen px covered by overlays on each edge of the full-screen view: the HUD on top, the question sheet and the hand
 * at the bottom, the question column on the right on desktop.
 */
export interface SceneInsets {
  top: number;
  bottom: number;
  left: number;
  right: number;
  /**
   * Desktop's step card floating in the middle: px from the open area's centre line to the card's edge plus a gap.
   * The players then stand clear of it, one each side (0: the usual duel framing).
   */
  split?: number;
  /** Frame both players whole (phone steps: they share the band above the card), not the ball-led duel framing. */
  both?: boolean;
}

export interface ZoneMatch3DSceneProps {
  input: RefObject<DirectorInput>;
  /** The covered edges: the camera frames the players in the open band between them. */
  insets: RefObject<SceneInsets>;
  /** The playstyle effects to show (zoneMatch3d.fx). */
  fx: RefObject<CardFx>;
  /** DOM overlays the effects drive. */
  overlays: { speed: RefObject<HTMLDivElement | null> };
  /** For a celebration that writes something down (the Dark Arts), and the players' kit colours. */
  words?: SceneWords | null;
  kits: Record<ZoneSide, string>;
  /** The players' cut-out DOM nodes (ZoneMatch3DCutouts). */
  cutouts: CutoutRegistry;
  plates: Record<ZoneSide, RefObject<HTMLDivElement | null>>;
  /** Invisible markers kept on each player's body (score flights land there; the bar battle sits behind it). */
  anchors?: Record<ZoneSide, RefObject<HTMLDivElement | null>>;
  /** The scene's sides stand in for the other seats (a shootout taken at one goal): the rings swap colours. */
  swapColors?: boolean;
  /** False while the view is scrolled away: nothing renders. */
  visible: RefObject<boolean>;
  onFailure: () => void;
  /** Real time unless given (the dev animation lab's slow motion). */
  clock?: SceneClock;
  /** Season 3: home and away halves and what the match says to them (zoneMatch.crowd); omitted: today's crowd. */
  teams?: StandTeams | null;
  crowd?: RefObject<CrowdInput | null>;
  /** Season 3: your home stadium (the profile's pick) and how much of it to draw; omitted: the default bowl. */
  stadium?: { theme: StadiumTheme; detail: ThemeDetail; /** Drawn as the real ground it is modelled on. */ kit?: GroundKit | null } | null;
  /** Yours and theirs, for the ground's screens. */
  score?: [number, number];
}

/** WebGL / three failures fall back to the 2D ball strip instead of crashing the match screen. */
class CanvasFailureBoundary extends Component<{ onFailure: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onFailure();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

const LINE = '#e6efdf';
const SIDES: ZoneSide[] = ['player', 'opponent'];

/* ── pitch ───────────────────────────────────────────────────────────── */

function useZoneMask() {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d')!;
    // An alpha map (read from the green channel, so drawn in opaque greys): a light wash inside the zone with a
    // brighter band along its two edges, fading out towards both touchlines.
    const g = ctx.createLinearGradient(0, 0, 128, 0);
    g.addColorStop(0, 'rgb(255,255,255)');
    g.addColorStop(0.06, 'rgb(64,64,64)');
    g.addColorStop(0.94, 'rgb(64,64,64)');
    g.addColorStop(1, 'rgb(255,255,255)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    const v = ctx.createLinearGradient(0, 0, 0, 128);
    v.addColorStop(0, 'rgba(0,0,0,0.85)');
    v.addColorStop(0.3, 'rgba(0,0,0,0)');
    v.addColorStop(0.7, 'rgba(0,0,0,0)');
    v.addColorStop(1, 'rgba(0,0,0,0.85)');
    ctx.fillStyle = v;
    ctx.fillRect(0, 0, 128, 128);
    const map = new THREE.CanvasTexture(canvas);
    return map;
  }, []);
  useEffect(() => () => texture.dispose(), [texture]);
  return texture;
}

function useLabelTexture(text: string) {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 96;
    const ctx = canvas.getContext('2d')!;
    ctx.font = '800 64px Poppins, "Arial Black", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(text, 256, 52, 500);
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    return map;
  }, [text]);
  useEffect(() => () => texture.dispose(), [texture]);
  return texture;
}

function ZoneLabel({ text, x }: { text: string; x: number }) {
  const map = useLabelTexture(text);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.012, -PITCH_HALF_W + 3.2]}>
      <planeGeometry args={[8, 1.5]} />
      <meshBasicMaterial map={map} transparent opacity={0.2} depthWrite={false} toneMapped={false} />
    </mesh>
  );
}

/** The three zones: faint dividers, names near the far touchline, and the ball's zone lit in the attacker's colour. */
function Zones({ director }: { director: DuelDirector }) {
  const { c } = useZoneCopy();
  const mask = useZoneMask();
  const materials = useRef<(THREE.MeshBasicMaterial | null)[]>([]);
  const colors = useMemo(() => ({ player: new THREE.Color(SIDE_COLOR.player), opponent: new THREE.Color(SIDE_COLOR.opponent) }), []);
  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1);
    materials.current.forEach((mat, column) => {
      if (!mat) return;
      const lit = director.lit.column === column;
      mat.opacity = THREE.MathUtils.damp(mat.opacity, lit ? 0.55 : 0, 5, dt);
      if (lit) mat.color.lerp(colors[director.lit.side], 1 - Math.exp(-6 * dt));
    });
  });
  const spans: [number, number][] = [[-GOAL_X, -ZONE_LEN / 2], [-ZONE_LEN / 2, ZONE_LEN / 2], [ZONE_LEN / 2, GOAL_X]];
  return (
    <group>
      {spans.map(([a, b], column) => (
        <mesh key={column} rotation={[-Math.PI / 2, 0, 0]} position={[(a + b) / 2, 0.008, 0]} renderOrder={1}>
          <planeGeometry args={[b - a, PITCH_HALF_W * 2]} />
          <meshBasicMaterial
            ref={(m) => { materials.current[column] = m; }}
            color={SIDE_COLOR.player}
            alphaMap={mask}
            transparent
            opacity={0}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      ))}
      {[-ZONE_LEN / 2, ZONE_LEN / 2].map((x) => (
        <group key={x}>
          {Array.from({ length: 15 }, (_, i) => (
            <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.01, -PITCH_HALF_W + 1 + i * 2]}>
              <planeGeometry args={[0.12, 1.1]} />
              <meshBasicMaterial color="#ffffff" transparent opacity={0.45} depthWrite={false} />
            </mesh>
          ))}
        </group>
      ))}
      <ZoneLabel text={c.pitch.painted[0]} x={columnX(0) - 2} />
      <ZoneLabel text={c.pitch.painted[1]} x={columnX(1)} />
      <ZoneLabel text={c.pitch.painted[2]} x={columnX(2) + 2} />
    </group>
  );
}

/** The plain bowl's grass (a home ground brings its own). */
function PlainTurf() {
  const { map, bumpMap } = usePitchTurf(10, 6);
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
        <planeGeometry args={[84, 48]} />
        <meshStandardMaterial map={map} bumpMap={bumpMap} bumpScale={0.006} roughness={0.94} metalness={0} />
      </mesh>
      {Array.from({ length: 12 }, (_, i) => (
        <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[-GOAL_X + 2.5 + i * (50 / 12), -0.015, 0]} receiveShadow>
          <planeGeometry args={[50 / 12, PITCH_HALF_W * 2]} />
          <meshStandardMaterial color={i % 2 ? '#bedb9f' : '#102c1b'} transparent opacity={0.05} depthWrite={false} roughness={1} />
        </mesh>
      ))}
    </>
  );
}

function Pitch({ grass }: { grass?: ReactNode }) {
  const box = 8;
  const boxHalf = 10;
  const six = 2.8;
  const sixHalf = 5.6;
  const lines: [number, number, number, number][] = [
    [0, -PITCH_HALF_W, GOAL_X * 2, 0.08],
    [0, PITCH_HALF_W, GOAL_X * 2, 0.08],
    [0, 0, 0.08, PITCH_HALF_W * 2],
  ];
  for (const s of [-1, 1]) {
    const gx = s * GOAL_X;
    lines.push(
      [gx, 0, 0.08, PITCH_HALF_W * 2],
      [gx - s * box, 0, 0.08, boxHalf * 2],
      [gx - (s * box) / 2, -boxHalf, box, 0.08],
      [gx - (s * box) / 2, boxHalf, box, 0.08],
      [gx - s * six, 0, 0.08, sixHalf * 2],
      [gx - (s * six) / 2, -sixHalf, six, 0.08],
      [gx - (s * six) / 2, sixHalf, six, 0.08],
    );
  }
  return (
    <group>
      {grass ?? <PlainTurf />}
      {lines.map(([x, z, w, d], i) => (
        <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.005, z]}>
          <planeGeometry args={[w, d]} />
          <meshBasicMaterial color={LINE} transparent opacity={0.75} depthWrite={false} />
        </mesh>
      ))}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.006, 0]}>
        <ringGeometry args={[4, 4.08, 96]} />
        <meshBasicMaterial color={LINE} transparent opacity={0.75} depthWrite={false} />
      </mesh>
      {[0, -(GOAL_X - 5.5), GOAL_X - 5.5].map((x) => (
        <mesh key={x} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.006, 0]}>
          <circleGeometry args={[0.12, 20]} />
          <meshBasicMaterial color={LINE} transparent opacity={0.8} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
}

/** Road to Goal's grandstand panorama, kept centred on what the camera sees, behind its LED boards. */
/** Floodlight Failure's blackout is on right now. */
const isDark = (fx: CardFx) => fx.dark !== null && Date.now() >= fx.dark.from && Date.now() < fx.dark.until;

/**
 * The stadium: 3D stands round the pitch (Stadium3D) whose crowd follows the match — a tifo at kick-off, a
 * slow jumping, flags and scarves while you're through on goal, a celebration when you score (quiet when they do), phone torches when the
 * floodlights fail, a scarf wall for Home Advantage. The stand on the camera's side is left out (it would only block
 * the touchline shots). Home Advantage also tints the boards on the far side in the owner's colour.
 */
function Stadium({ fx, input, clock, director, teams, crowd, stadium, score }: { score?: [number, number]; fx: RefObject<CardFx>; input: RefObject<DirectorInput>; clock: SceneClock; director: DuelDirector; teams?: StandTeams | null; crowd?: RefObject<CrowdInput | null>; stadium?: ZoneMatch3DSceneProps['stadium'] }) {
  if (teams && crowd) return <TeamStadium fx={fx} input={input} clock={clock} director={director} teams={teams} crowd={crowd} stadium={stadium ?? null} score={score} />;
  return <MixedStadium fx={fx} input={input} clock={clock} />;
}

function HomeBoards({ fx }: { fx: RefObject<CardFx> }) {
  const boards = useRef<THREE.MeshBasicMaterial>(null);
  useFrame((_, delta) => {
    const home = fx.current.home;
    if (!boards.current) return;
    if (home) boards.current.color.set(SIDE_COLOR[home]);
    boards.current.opacity = THREE.MathUtils.damp(boards.current.opacity, home ? 0.7 : 0, 5, Math.min(delta, 0.1));
  });
  return (
    <mesh position={[0, 0.62, -PITCH_HALF_W - 3.2 + 0.14]}>
      <planeGeometry args={[100, 0.92]} />
      <meshBasicMaterial ref={boards} transparent opacity={0} depthWrite={false} toneMapped={false} />
    </mesh>
  );
}

/**
 * Season 3: home and away. Each half of the stands wears its player's colours and reacts to them (zoneMatch.crowd's
 * CrowdDirector picks the scenes every frame; the fans themselves never touch React state). Your tifo can ask the
 * camera for a short wide shot of the stand.
 */
function TeamStadium({ fx, input, clock, director, teams, crowd, stadium, score }: { score?: [number, number]; fx: RefObject<CardFx>; input: RefObject<DirectorInput>; clock: SceneClock; director: DuelDirector; teams: StandTeams; crowd: RefObject<CrowdInput | null>; stadium: ZoneMatch3DSceneProps['stadium'] }) {
  const [base, setBase] = useState(() => findScene('idle'));
  const frame = useRef<{ sides: SideCues; dim: number }>({ sides: { you: null, them: null }, dim: 1 });
  const now = useMemo(() => () => clock.now(), [clock]);
  const [lit] = useState(() => () => (isDark(fx.current) ? 0.22 : frame.current.dim));
  const [lamps] = useState(() => () => (isDark(fx.current) ? 0.1 : 0.9));
  const [sides] = useState(() => () => frame.current.sides);
  const kit = stadium?.kit ?? null;
  const [crowdDirector] = useState(() => new CrowdDirector(kit?.ground.art?.some((a) => a.read && a.on.includes('far')) ? 'idle' : KICKOFF_TIFOS[Math.floor(Math.random() * KICKOFF_TIFOS.length)]));
  // A ground opens with its city's name on the far stand (a tifo you own goes up over it), and shows it again on goals.
  const [cards] = useState(() => {
    let from = -1;
    return () => {
      const t = performance.now() / 1000;
      if (from < 0) from = t;
      return director.showsStadium() || t - from < CROWD_TIMING.kickoff ? 1 : 0;
    };
  });
  useEffect(() => director.setGround(kit !== null), [director, kit]);
  // Before the stadium draws (lower priority runs first): the crowd's scenes for this frame.
  useFrame(() => {
    const c = crowd.current;
    if (!c) return;
    const f = crowdDirector.update(clock.now(), input.current, c, { dark: isDark(fx.current), home: fx.current.home });
    frame.current.sides = f.sides;
    frame.current.dim = f.dim;
    director.setCrowdShot(f.shot);
    if (f.base !== base) setBase(f.base);
  }, -2);
  return (
    <>
      <Stadium3D scene={base} clock={now} brightness={lit} hideNear exterior exteriorOptions={kit ? GROUND_EXTERIOR : MATCH_EXTERIOR} glow={lamps} teams={teams} sides={sides} kit={kit} score={score} cards={cards} theme={stadium?.theme ?? null} detail={stadium?.detail} sponsors="kickoff" />
      <HomeBoards fx={fx} />
    </>
  );
}

/** Today's crowd: one mixed crowd for the whole bowl. */
function MixedStadium({ fx, input, clock }: { fx: RefObject<CardFx>; input: RefObject<DirectorInput>; clock: SceneClock }) {
  const boards = useRef<THREE.MeshBasicMaterial>(null);
  const [sceneId, setSceneId] = useState(() => KICKOFF_TIFOS[Math.floor(Math.random() * KICKOFF_TIFOS.length)]);
  const crowd = useRef({ started: -1, holdUntil: 0, celebration: '' });
  const now = useMemo(() => () => clock.now(), [clock]);
  // Floodlight Failure: the crowd goes dark (their phone torches stay bright).
  const [lit] = useState(() => () => (isDark(fx.current) ? 0.22 : 1));
  // The floodlight banks go down with them.
  const [lamps] = useState(() => () => (isDark(fx.current) ? 0.1 : 0.9));
  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1);
    const f = fx.current;
    const home = f.home;
    if (boards.current) {
      if (home) boards.current.color.set(SIDE_COLOR[home]);
      boards.current.opacity = THREE.MathUtils.damp(boards.current.opacity, home ? 0.7 : 0, 5, dt);
    }
    const t = clock.now();
    const c = crowd.current;
    if (c.started < 0) c.started = t;
    const inp = input.current;
    let want: string;
    const goal = inp.mode === 'outcome' && inp.outcome?.kind === 'goal' ? inp.outcome.scorer : null;
    if (goal === 'player') {
      if (!c.celebration) c.celebration = GOAL_SCENES[Math.abs(inp.seed) % GOAL_SCENES.length];
      c.holdUntil = t + 6;
    } else if (goal === 'opponent') {
      c.celebration = '';
      c.holdUntil = 0;
    }
    if (t - c.started < 9) want = sceneId;
    else if (isDark(f)) want = 'torches';
    else if (c.celebration && t < c.holdUntil) want = c.celebration;
    else if (goal === 'opponent') want = 'idle';
    else if (home === 'player') want = 'ynwa-liverpool';
    else if (inp.mode !== 'outcome' && inp.possession.attacker === 'player' && inp.possession.zone === 'opponent') want = 'big-chance';
    else want = 'idle';
    if (!(c.celebration && t < c.holdUntil) && goal !== 'player') c.celebration = '';
    if (want !== sceneId) setSceneId(want);
  });
  return (
    <>
      {/* Season 3: the night outside too (sky, roof, concourse, hanging floodlights) — tuned for the match's low,
          close cameras: a sky inside their far plane, the near side's roof always out, faint beams, a soft pool. */}
      <Stadium3D scene={findScene(sceneId)} clock={now} brightness={lit} hideNear exterior={SEASON_3_ENABLED} exteriorOptions={MATCH_EXTERIOR} glow={lamps} sponsors="kickoff" />
      <mesh position={[0, 0.62, -PITCH_HALF_W - 3.2 + 0.14]}>
        <planeGeometry args={[100, 0.92]} />
        <meshBasicMaterial ref={boards} transparent opacity={0} depthWrite={false} toneMapped={false} />
      </mesh>
    </>
  );
}

const GROUND_EXTERIOR = { skyRadius: 160, cull: 'near', beams: 0.5, pool: 0.25 } as const;
const MATCH_EXTERIOR = { skyRadius: 125, cull: 'near', beams: 0.55, pool: 0.3 } as const;

/** Kick-off tifos (one at random), and the crowd's goal celebrations (picked by the duel). */
const KICKOFF_TIFOS = ['milan-devil', 'copenhagen-lion', 'celtic-lisbon', 'copenhagen-cannon', 'lens-giant-scarf', 'dortmund-binoculars'];
const GOAL_SCENES = ['poznan-lech', 'confetti-final', 'scarf-twirl', 'flags-marseille', 'torches-wave'];

const LIGHT_LEVELS = [0.32, 1.05, 2.6, 1.2, 1.6];

/** Floodlit night; Floodlight Failure cuts the floodlights and leaves a single spot on its victim. */
function Lights({ director, fx }: { director: DuelDirector; fx: RefObject<CardFx> }) {
  const key = useRef<THREE.DirectionalLight>(null);
  const lights = useRef<(THREE.Light | null)[]>([]);
  const spot = useRef<THREE.SpotLight>(null);
  const target = useMemo(() => new THREE.Object3D(), []);
  const spotTarget = useMemo(() => new THREE.Object3D(), []);
  const level = useRef({ dim: 0 });
  const point = useMemo(() => new THREE.Vector3(), []);
  useFrame((_, delta) => {
    const light = key.current;
    if (!light) return;
    const f = director.focus;
    light.position.set(f.x + 6, 15, f.z + 9);
    target.position.set(f.x, 0, f.z);
    target.updateMatrixWorld();
    const dark = fx.current.dark;
    const dim = (level.current.dim = THREE.MathUtils.damp(level.current.dim, isDark(fx.current) ? 1 : 0, 7, Math.min(delta, 0.1)));
    lights.current.forEach((l, i) => {
      if (l) l.intensity = LIGHT_LEVELS[i] * (1 - 0.88 * dim);
    });
    const s = spot.current;
    if (s) {
      s.visible = dim > 0.01 && dark !== null;
      const pelvis = dark ? director.pelvisOf(dark.victim, point) : null;
      if (s.visible && pelvis) {
        s.intensity = 260 * dim;
        s.position.set(pelvis.x + 1.5, 11, pelvis.z + 3);
        spotTarget.position.set(pelvis.x, 0, pelvis.z);
        spotTarget.updateMatrixWorld();
      }
    }
  });
  const keep = (i: number) => (l: THREE.Light | null) => {
    lights.current[i] = l;
  };
  return (
    <>
      <ambientLight ref={keep(0)} intensity={0.32} color="#C7DBFF" />
      <hemisphereLight ref={keep(1)} args={['#EAF5FF', '#163b2d', 1.05]} />
      <directionalLight
        ref={(l) => {
          key.current = l;
          lights.current[2] = l;
        }}
        target={target}
        intensity={2.6}
        color="#FFF8DF"
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-left={-14}
        shadow-camera-right={14}
        shadow-camera-top={12}
        shadow-camera-bottom={-12}
        shadow-camera-near={1}
        shadow-camera-far={45}
        shadow-normalBias={0.025}
        shadow-bias={-0.0001}
      />
      <directionalLight ref={keep(3)} position={[-10, 8, 6]} intensity={1.2} color="#9FC8FF" />
      <directionalLight ref={keep(4)} position={[4, 9, -8]} intensity={1.6} color="#bbdeff" />
      <spotLight ref={spot} target={spotTarget} angle={0.32} penumbra={0.55} decay={1} distance={0} color="#FFF4D6" visible={false} />
      <primitive object={target} />
      <primitive object={spotTarget} />
    </>
  );
}

/* ── players and ball ────────────────────────────────────────────────── */

interface PlatePlacement {
  x: number;
  y: number;
  w: number;
  h: number;
  on: boolean;
  /** Smaller while it is a label on something. */
  scale: number;
  /** Moved aside to keep clear of the other plate (eased, so two players crossing don't make them jump). */
  aside: number;
}

/** The gap kept between two plates side by side. */
const PLATE_GAP = 8;

function placePlate(plate: HTMLDivElement, p: PlatePlacement) {
  plate.style.opacity = p.on ? '1' : '0';
  plate.style.transform = `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0) translate(-50%, -100%) scale(${p.scale.toFixed(2)})`;
}

function placeAnchor(anchor: HTMLDivElement, x: number, y: number) {
  anchor.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
}

/** A ring under each player in their side's colour (blue = you, red = them), and the HTML nameplates above. */
function Markers({ director, plates, anchors, insets, swapColors = false }: { director: DuelDirector; plates: ZoneMatch3DSceneProps['plates']; anchors?: ZoneMatch3DSceneProps['anchors']; insets: ZoneMatch3DSceneProps['insets']; swapColors?: boolean }) {
  const rings = useRef<Partial<Record<ZoneSide, THREE.Mesh | null>>>({});
  const point = useMemo(() => new THREE.Vector3(), []);
  const placedRef = useRef<Record<ZoneSide, PlatePlacement>>({ player: { x: 0, y: 0, w: 0, h: 0, on: false, scale: 1, aside: 0 }, opponent: { x: 0, y: 0, w: 0, h: 0, on: false, scale: 1, aside: 0 } });
  /** Which plate stands on the left while the two are kept apart. */
  const leftRef = useRef<ZoneSide>('player');
  useFrame(({ camera, size }, delta) => {
    const placed = placedRef.current;
    for (const side of SIDES) {
      // The ring sits under the cut-out's base.
      const ring = rings.current[side];
      const pose = director.poseOf(side);
      if (ring) {
        // (Not under a player who is off his feet, or in something.)
        ring.visible = !pose.plate;
        ring.position.set(pose.x, 0.02, pose.z);
      }
      // The body marker: the middle of the player, on screen.
      const anchor = anchors?.[side].current;
      if (anchor) {
        point.set(pose.x, 1.35, pose.z).project(camera);
        placeAnchor(anchor, ((point.x + 1) / 2) * size.width, ((1 - point.y) / 2) * size.height);
      }
      const p = placed[side];
      const plate = plates[side].current;
      const head = director.headOf(side, point);
      p.on = false;
      if (!plate || !head) continue;
      if (!p.w) {
        p.w = plate.offsetWidth;
        p.h = plate.offsetHeight;
      }
      // (A label on what he is in, instead of over his head.)
      p.scale = pose.plate ? 0.68 : 1;
      if (pose.plate) head.copy(pose.plate);
      else head.y += 0.95;
      head.project(camera);
      p.on = head.z < 1 && Math.abs(head.x) < 1.1 && head.y > -1;
      // Keep the plate inside the open band, also when the head is above it (tight shots): never under the HUD.
      const edge = insets.current;
      p.x = THREE.MathUtils.clamp(((head.x + 1) / 2) * size.width, edge.left + p.w / 2 + 10, Math.max(edge.left + p.w / 2 + 10, size.width - edge.right - p.w / 2 - 6));
      p.y = Math.max(insets.current.top + p.h + 6, ((1 - head.y) / 2) * size.height);
    }
    const a = placed.player;
    const b = placed.opponent;
    // Two plates over each other (players close together on screen): moved apart sideways, as far as the screen allows.
    const clear = (a.w + b.w) / 2 + PLATE_GAP;
    if (Math.abs(a.x - b.x) > 14) leftRef.current = a.x < b.x ? 'player' : 'opponent';
    const [left, right] = leftRef.current === 'player' ? [a, b] : [b, a];
    const short = a.on && b.on && Math.abs(a.y - b.y) < (a.h + b.h) / 2 + 12 ? Math.max(0, clear - (right.x - left.x)) : 0;
    const roomLeft = Math.max(0, left.x - (insets.current.left + left.w / 2 + 10));
    const roomRight = Math.max(0, size.width - insets.current.right - right.w / 2 - 6 - right.x);
    const toLeft = Math.min(roomLeft, Math.max(short / 2, short - roomRight));
    const toRight = Math.min(roomRight, short - toLeft);
    left.aside = THREE.MathUtils.damp(left.aside, -toLeft, 14, Math.min(delta, 0.1));
    right.aside = THREE.MathUtils.damp(right.aside, toRight, 14, Math.min(delta, 0.1));
    a.x += a.aside;
    b.x += b.aside;
    // Still over each other (no room, or on their way): the farther one goes above.
    if (a.on && b.on && Math.abs(a.x - b.x) < (a.w + b.w) / 2 && Math.abs(a.y - b.y) < (a.h + b.h) / 2) {
      const [top, bottom] = a.y <= b.y ? [a, b] : [b, a];
      top.y = Math.min(top.y, bottom.y - (a.h + b.h) / 2 - 2);
      if (top.y < insets.current.top + top.h + 6) {
        top.y = insets.current.top + top.h + 6;
        bottom.y = top.y + (a.h + b.h) / 2 + 2;
      }
    }
    for (const side of SIDES) {
      const plate = plates[side].current;
      if (!plate) continue;
      placePlate(plate, placed[side]);
    }
  });
  return (
    <>
      {SIDES.map((side) => (
        <mesh key={side} ref={(m) => { rings.current[side] = m; }} rotation={[-Math.PI / 2, 0, 0]} visible={false} renderOrder={2}>
          <ringGeometry args={[0.72, 0.92, 48]} />
          <meshBasicMaterial color={SIDE_COLOR[swapColors ? (side === 'player' ? 'opponent' : 'player') : side]} transparent opacity={0.85} depthWrite={false} toneMapped={false} />
        </mesh>
      ))}
    </>
  );
}

function Ball({ director }: { director: DuelDirector }) {
  const style = useBallSkin();
  const geometry = useMemo(() => new THREE.SphereGeometry(BALL_R, 48, 32), []);
  const material = useMemo(() => makeMatchBallMaterial(style), [style]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => material.dispose(), [material]);
  const shadow = useRef<THREE.Mesh>(null);
  useFrame(() => {
    const s = shadow.current;
    if (!s) return;
    const b = director.ballPosition();
    s.position.set(b.x, 0.012, b.z);
    const height = Math.max(0, b.y - BALL_R);
    s.scale.setScalar(1 + height * 0.35);
    (s.material as THREE.MeshBasicMaterial).opacity = Math.max(0.05, 0.3 - height * 0.08);
  });
  return (
    <>
      <mesh ref={shadow} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.22, 24]} />
        <meshBasicMaterial color="#020805" transparent opacity={0.3} depthWrite={false} />
      </mesh>
      <mesh ref={(m) => director.attachBall(m)} geometry={geometry} material={material} castShadow />
    </>
  );
}

/* ── loop ────────────────────────────────────────────────────────────── */

/** The open area never frames smaller than this (a tiny phone with a tall sheet): the players then sit lower. */
const MIN_OPEN_PX = 140;

/**
 * Runs the director, framing for the open area between the overlays: the camera's frustum is set up for a virtual
 * viewport the size of that area (aspect and fit), then widened to the whole canvas with a view offset, so the
 * director's framing lands centred in the open area and the rest of the scene still fills the screen behind the
 * overlays. The area eases when a sheet slides, so the camera glides instead of jumping.
 */
function DirectorLoop({ director, input, insets, clock }: { director: DuelDirector; input: RefObject<DirectorInput>; insets: ZoneMatch3DSceneProps['insets']; clock: SceneClock }) {
  const area = useRef<SceneInsets | null>(null);
  useFrame((state, delta) => {
    const camera = state.camera as THREE.PerspectiveCamera;
    const now = clock.now();
    const width = Math.max(1, state.size.width);
    const height = Math.max(1, state.size.height);
    const target = insets.current;
    let a = area.current;
    if (!a) {
      a = area.current = { ...target, split: target.split ?? 0 };
    } else {
      const k = 1 - Math.exp(-6 * Math.min(delta, 0.1));
      let moving = false;
      const goal = { ...target, split: target.split ?? 0 };
      for (const edge of ['top', 'bottom', 'left', 'right', 'split'] as const) {
        const current = a[edge] ?? 0;
        // The split jumps (the director moves the players and the camera itself); the edges ease.
        const next = edge === 'split' ? goal[edge] : current + (goal[edge] - current) * k;
        a[edge] = Math.abs(goal[edge] - next) < 0.5 ? goal[edge] : next;
        if (a[edge] !== goal[edge]) moving = true;
      }
      if (moving) director.keepBusy(now + 0.15);
    }
    const openW = Math.min(width, Math.max(MIN_OPEN_PX, width - a.left - a.right));
    const openH = Math.min(height, Math.max(MIN_OPEN_PX, height - a.top - a.bottom));
    if (openW === width && openH === height && a.left === 0 && a.top === 0) {
      if (camera.view?.enabled) camera.clearViewOffset();
    } else {
      // Virtual viewport = the open area (its corner at left, top); the canvas shows that, plus what lies around it.
      camera.setViewOffset(openW, openH, -a.left, -a.top, width, height);
    }
    const aspect = openW / openH;
    if (Math.abs(camera.aspect - aspect) > 1e-4) {
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
    }
    // The card's reach as a share of the open area's half-width (the director spreads the players past it).
    const split = a.split ? Math.min(0.8, a.split / (openW / 2)) : 0;
    director.update(input.current, now, delta * clock.rate(), camera, aspect, split, target.both ?? false);
  }, -1);
  return null;
}

type Frameloop = 'always' | 'demand';

/**
 * Frame budget: the full loop while anything moves, ~30 fps on demand for the idle loops, nothing while scrolled
 * away. (Invalidating every frame in demand mode only reaches every other frame, so 60 fps switches the Canvas to
 * its 'always' loop.)
 */
function FrameDriver({ director, visible, onFrameloop }: { director: DuelDirector; visible: RefObject<boolean>; onFrameloop: (mode: Frameloop) => void }) {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    let raf = 0;
    let last = 0;
    let mode: Frameloop = 'demand';
    const loop = (ms: number) => {
      raf = requestAnimationFrame(loop);
      const fps = visible.current ? director.wantFps : 0;
      const next: Frameloop = fps >= 60 ? 'always' : 'demand';
      if (next !== mode) {
        mode = next;
        onFrameloop(next);
      }
      // A stopped loop only restarts on an invalidate; while it runs this is a no-op.
      if (fps >= 60) invalidate();
      else if (fps > 0 && ms - last >= 1000 / fps - 4) {
        last = ms;
        invalidate();
      }
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [director, invalidate, onFrameloop, visible]);
  return null;
}

/** The playstyle cards in the scene (zoneMatch3d.effects), after the director has placed everyone. */
function CardEffects({ director, engine, fx, overlays, clock }: { director: DuelDirector; engine: CardEffectsEngine; fx: RefObject<CardFx>; overlays: ZoneMatch3DSceneProps['overlays']; clock: SceneClock }) {
  useFrame(({ scene }, delta) => {
    const now = clock.now();
    engine.update(fx.current, now, Math.min(delta * clock.rate(), 0.1), scene, overlays.speed.current);
    if (engine.busy) director.keepBusy(now + 0.15);
  });
  return <primitive object={engine.root} />;
}

export { ZONE_3D_PAINTED };

function PaintSignal() {
  const sent = useRef(false);
  useFrame(() => {
    if (sent.current) return;
    sent.current = true;
    // After this frame is presented.
    requestAnimationFrame(() => window.dispatchEvent(new Event(ZONE_3D_PAINTED)));
  });
  return null;
}

function ZoneMatch3DScene({ input, insets, fx, cutouts, plates, anchors, swapColors, overlays, visible, onFailure, clock = REAL_CLOCK, teams, crowd, stadium: anyStadium, score, words = null, kits }: ZoneMatch3DSceneProps) {
  const stadium = SEASON_3_ENABLED ? anyStadium : null;
  const kit = stadium?.kit && teams ? stadium.kit : null;
  const sky = kit?.light ?? null;
  const director = useMemo(() => new DuelDirector(), []);
  const { c } = useZoneCopy();
  const engine = useMemo(() => new CardEffectsEngine(director, c.fx), [director, c.fx]);
  useEffect(() => () => engine.dispose(), [engine]);
  const [frameloop, setFrameloop] = useState<Frameloop>('demand');
  const dpr = useCanvasDpr();
  return (
    <CanvasFailureBoundary onFailure={onFailure}>
      <Canvas
        className="!absolute inset-0"
        frameloop={frameloop}
        dpr={dpr}
        shadows={{ type: THREE.PCFShadowMap }}
        camera={{ position: [0, 6, 14], fov: 36, near: 0.1, far: 300 }}
        gl={{ antialias: true, alpha: false, powerPreference: 'high-performance' }}
      >
        <color attach="background" args={[sky?.sky ?? '#07111d']} />
        <fog attach="fog" args={sky?.fog ?? ['#07111d', SEASON_3_ENABLED ? 55 : 45, SEASON_3_ENABLED ? 118 : 90]} />
        <PaintSignal />
        <SceneSignal />
        <Lights director={director} fx={fx} />
        <Suspense fallback={null}>
          <Stadium fx={fx} input={input} clock={clock} director={director} teams={SEASON_3_ENABLED ? teams : null} crowd={crowd} stadium={stadium} score={score} />
        </Suspense>
        <Pitch grass={kit ? <kit.MatchGrass key={kit.ground.id} ground={kit.ground} input={input} clock={clock} /> : undefined} />
        <Zones director={director} />
        {([-1, 1] as const).map((dir) => (
          <ClothGoal key={`${dir}${kit?.ground.id ?? ''}`} net={kit?.ground.side.net} position={[dir * GOAL_X, 0, 0]} rotation={[0, -dir * (Math.PI / 2), 0]} ball={() => director.ballPosition()} rate={() => clock.rate()} />
        ))}
        <Suspense fallback={null}>
          <Ball director={director} />
        </Suspense>
        <WheelieBin frame={() => director.scriptFx.bin ?? null} />
        <DarkArtProps frame={() => director.scriptFx.scene ?? null} words={words} colors={kits} />
        <CardEffects director={director} engine={engine} fx={fx} overlays={overlays} clock={clock} />
        <Markers director={director} plates={plates} anchors={anchors} insets={insets} swapColors={swapColors} />
        <CutoutDriver director={director} engine={engine} fx={fx} registry={cutouts} clock={clock} />
        <DirectorLoop director={director} input={input} insets={insets} clock={clock} />
        <FrameDriver director={director} visible={visible} onFrameloop={setFrameloop} />
      </Canvas>
      {/* Season 3: a soft vignette, darker at the top so the HUD over the sky always reads. */}
      {SEASON_3_ENABLED && (
        <div
          className="pointer-events-none absolute inset-0"
          style={{ background: 'linear-gradient(180deg, rgba(4,8,18,0.6) 0%, rgba(4,8,18,0.18) 16%, transparent 30%), radial-gradient(130% 95% at 50% 50%, transparent 60%, rgba(3,6,14,0.45) 100%)' }}
        />
      )}
    </CanvasFailureBoundary>
  );
}

/** Memoised: the match screen re-renders on every clock tick; the scene doesn't need to. */
export default memo(ZoneMatch3DScene);

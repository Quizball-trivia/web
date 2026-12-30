'use client';

/**
 * The 3D stadium: tiered stands round the zone match's pitch, filled with fans who play the 2D playground's crowd
 * scenes (card mosaics and tifos, scarves, flags, phone torches, bounces, waves…), and LED boards round the pitch
 * scrolling "POWERED BY quizball". Inside an R3F Canvas; the scene runs on the given clock (seconds).
 *
 * Fans are instanced (one draw per part: body, head, card, scarf, flag, arms, torch glow), their parts placed every
 * frame from the scene's per-fan state (CrowdDriver). The stands are one mesh of terrace steps.
 */

import { memo, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { CrowdDriver } from './crowdDriver';
import { CAP_FROM, FAN_ATLAS, FAN_VARIANTS, POSED_ATLAS, POSED_VARIANTS, buildFanAtlas, buildPosedFanAtlas } from './fanAtlas';
import { ARMS_UP, PROP_ARMS, PROP_FLAG, PROP_LINK, PROP_SCARF, PROP_TORCH, PROP_TWIRL, SHAPE_CARD } from './crowd/mechanics';
import { STANDS } from './crowd/seats';
import type { CrowdScene } from './crowd/scenes';
import { DEFAULT_PROFILE, OFFSET_TO_WORLD, TERRACE, TRACK_W, deepestRow, isOpenEnd, placeFans, seatFillers, terracePoint, trackEdge, type TerraceProfile } from './stadium3d.layout';
import type { TimeOfDay } from './timeOfDay';
import { StadiumExterior, glowTexture, type ExteriorOptions } from './StadiumExterior';
import { useCanvasFrameBudget } from './canvasFrameBudget';
import { profileOf, type StadiumTheme, type ThemeDetail } from './theme';
import { ThemeShell } from './ThemeShell';
import { useSponsorBoards } from '@/features/ads/sponsors/useSponsorBoards';
import { usePreviewBoards, type BoardPreview } from '@/features/ads/sponsors/usePreviewBoards';
import { tellPreviewShown, usePagePreview } from '@/features/ads/sponsors/pagePreview';
import type { GroundLive } from './ground/GroundShell';
import type { GroundKit } from './ground/kit';

/** Seat spacing along a stand (world units) and between rows: the size a held-up card needs to tile a mosaic. */
const CARD = { w: 0.72, h: 0.9, at: 0.7 };
/** A fan: one of the avatar sheet's cut-outs (FAN_ATLAS cells), its hands this high up it. */
const FAN = { w: 0.84, h: (0.84 * FAN_ATLAS.cellH) / FAN_ATLAS.cellW, sink: 0.16, hands: 0.62 };
/** What a fan can have in his hands. */
const HELD = ['card', 'scarf', 'flag', 'stick', 'glow'] as const;
type Part = 'fan' | (typeof HELD)[number];

/* ── the stands ──────────────────────────────────────────────────────── */

/** Terrace steps all the way round (riser + tread per row), a back wall on top; sampled round the track's edge. */
/** `skipNear`: leave out the stand on the camera's side (+z), which would only block the match's touchline shots. */
/** The stands' colours: the match's green concrete, or (`night`) blue seats with dark risers and a dark back wall. */
const TERRACE_COLORS = {
  day: { steps: ['#163a22', '#1b4529'], riser: '#0e2716', wall: '#0c1f13' },
  night: { steps: ['#24427f', '#2a4b8e'], riser: '#111c36', wall: '#0e1529' },
};

/** A ground's theme: its own seat colours and stand shape (`band`: the balcony front between tiers). */
type TerraceTheme = { seats: StadiumTheme['seats']; profile: TerraceProfile };

function terraceGeometry(rows: number, skipNear = false, night = false, theme: TerraceTheme | null = null): THREE.BufferGeometry {
  const palette = theme?.seats ?? TERRACE_COLORS[night ? 'night' : 'day'];
  const profile = theme?.profile ?? DEFAULT_PROFILE;
  // Round the track's edge: a point far out in each direction, projected onto it.
  const samples: { ex: number; ez: number; nx: number; nz: number }[] = [];
  const N = 220;
  for (let i = 0; i < N; i += 1) {
    const a = (i / N) * Math.PI * 2;
    const e = trackEdge(Math.cos(a) * 200, Math.sin(a) * 200);
    samples.push({ ex: e.ex, ez: e.ez, nx: e.nx, nz: e.nz });
  }
  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const stepColors = palette.steps.map((c) => new THREE.Color(c));
  const riser = new THREE.Color(palette.riser);
  const wall = new THREE.Color(palette.wall);
  const band = new THREE.Color(theme?.seats.band ?? palette.wall);
  let v = 0;
  const quad = (a: number[], b: number[], c: number[], d: number[], col: THREE.Color) => {
    positions.push(...a, ...b, ...c, ...d);
    for (let k = 0; k < 4; k += 1) colors.push(col.r, col.g, col.b);
    indices.push(v, v + 1, v + 2, v, v + 2, v + 3);
    v += 4;
  };
  const step = TERRACE.row / TERRACE.gain;
  for (let i = 0; i < N; i += 1) {
    const s0 = samples[i];
    const s1 = samples[(i + 1) % N];
    if (skipNear && (s0.nz > NEAR_NZ || s1.nz > NEAR_NZ)) continue;
    if (isOpenEnd(profile, s0.nx) || isOpenEnd(profile, s1.nx)) continue;
    for (let row = 0; row <= rows; row += 1) {
      const d0 = row * step - step / 2;
      const d1 = d0 + step;
      const [ax, ay, az] = terracePoint(s0.ex, s0.ez, s0.nx, s0.nz, Math.max(0, d0), profile);
      const [bx, by, bz] = terracePoint(s1.ex, s1.ez, s1.nx, s1.nz, Math.max(0, d0), profile);
      const [cx2, , cz2] = terracePoint(s1.ex, s1.ez, s1.nx, s1.nz, d1, profile);
      const [dx, , dz] = terracePoint(s0.ex, s0.ez, s0.nx, s0.nz, d1, profile);
      const y = ay - 0.02;
      // Tread (flat), then the riser up to the next row. A steep far stand changes height along a segment.
      const yb = profile === DEFAULT_PROFILE ? y : by - 0.02;
      quad([ax, y, az], [bx, yb, bz], [cx2, yb, cz2], [dx, y, dz], stepColors[row % 2]);
      const yNext = terracePoint(s0.ex, s0.ez, s0.nx, s0.nz, d1, profile)[1] - 0.02;
      const yNextB = profile === DEFAULT_PROFILE ? yNext : terracePoint(s1.ex, s1.ez, s1.nx, s1.nz, d1, profile)[1] - 0.02;
      const balcony = profile.tiers.some((t) => d0 < t && d1 >= t);
      quad([dx, y, dz], [cx2, yb, cz2], [cx2, yNextB, cz2], [dx, yNext, dz], balcony ? band : riser);
    }
    // The front wall below the first row, down to the track.
    const [fx, fy, fz] = terracePoint(s0.ex, s0.ez, s0.nx, s0.nz, 0, profile);
    const [gx, , gz] = terracePoint(s1.ex, s1.ez, s1.nx, s1.nz, 0, profile);
    quad([fx - s0.nx * 0.5, 0, fz - s0.nz * 0.5], [gx - s1.nx * 0.5, 0, gz - s1.nz * 0.5], [gx - s1.nx * 0.5, fy, gz - s1.nz * 0.5], [fx - s0.nx * 0.5, fy, fz - s0.nz * 0.5], riser);
    // The back wall and a roof lip over the top row.
    const top = (rows + 1) * step;
    const [tx, ty, tz] = terracePoint(s0.ex, s0.ez, s0.nx, s0.nz, top, profile);
    const [ux, uy, uz] = terracePoint(s1.ex, s1.ez, s1.nx, s1.nz, top, profile);
    const ty2 = profile === DEFAULT_PROFILE ? ty : uy;
    quad([tx, ty, tz], [ux, ty2, uz], [ux, ty2 + 3.2, uz], [tx, ty + 3.2, tz], wall);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

/* ── LED boards ──────────────────────────────────────────────────────── */

type BoardPanel = { bg: string; draw: (ctx: CanvasRenderingContext2D, x: number, w: number, h: number) => void };

const BOARD_TEX = { w: 1536, h: 96 };
const ORANGE = '#FB6A00';
const NAVY = '#0B1430';
const BLUE = '#1645FF';
const YELLOW = '#FFE500';

/** Writes `parts` ([text, colour, weight, size]) in one line, centred in the panel, shrunk to fit inside it. */
function line(ctx: CanvasRenderingContext2D, x: number, w: number, y: number, parts: [string, string, number, number][], gap = 14) {
  const measure = (k: number) => parts.map(([text, , weight, size]) => {
    ctx.font = `${weight} ${size * k}px Poppins, Arial, sans-serif`;
    return ctx.measureText(text).width;
  });
  const room = w - 40;
  const full = measure(1).reduce((s, v) => s + v, 0) + gap * (parts.length - 1);
  const k = Math.min(1, room / full);
  const widths = measure(k);
  let at = x + (w - (widths.reduce((s, v) => s + v, 0) + gap * k * (parts.length - 1))) / 2;
  parts.forEach(([text, colour, weight, size], i) => {
    ctx.font = `${weight} ${size * k}px Poppins, Arial, sans-serif`;
    ctx.fillStyle = colour;
    ctx.fillText(text, at, y);
    at += widths[i]! + gap * k;
  });
}

/** A ball mark: a white disc with a dark centre patch. */
function ballMark(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
    ctx.lineTo(cx + Math.cos(a) * r * 0.42, cy + Math.sin(a) * r * 0.42);
  }
  ctx.closePath();
  ctx.fillStyle = NAVY;
  ctx.fill();
}

const BRAND: BoardPanel = {
  bg: ORANGE,
  draw: (ctx, x, w, h) => {
    line(ctx, x, w, h * 0.27, [['POWERED BY', 'rgba(255,255,255,0.85)', 800, 17]]);
    line(ctx, x, w, h * 0.62, [['quizball', '#ffffff', 900, 50]]);
  },
};
const TRIVIA: BoardPanel = {
  bg: NAVY,
  draw: (ctx, x, w, h) => line(ctx, x, w, h * 0.52, [['1V1', YELLOW, 900, 42], ['FOOTBALL TRIVIA', '#ffffff', 900, 36]]),
};
const GO: BoardPanel = {
  bg: BLUE,
  draw: (ctx, x, w, h) => {
    line(ctx, x, w, h * 0.52, [['GO GO GO!', YELLOW, 900, 50]]);
    ballMark(ctx, x + 40, h / 2, 18);
    ballMark(ctx, x + w - 40, h / 2, 18);
  },
};
const ONLINE: BoardPanel = {
  bg: YELLOW,
  draw: (ctx, x, w, h) => line(ctx, x, w, h * 0.52, [['PLAY ONLINE', NAVY, 900, 44], ['▶', BLUE, 900, 34]], 16),
};

/** One LED board face: four panels side by side, with the modules' seams and scan lines of a real board. */
function boardTexture(panels: BoardPanel[]): THREE.CanvasTexture {
  const { w, h } = BOARD_TEX;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.textBaseline = 'middle';
  const pw = w / panels.length;
  panels.forEach((panel, i) => {
    const x = i * pw;
    ctx.fillStyle = panel.bg;
    ctx.fillRect(x, 0, pw, h);
    panel.draw(ctx, x, pw, h);
  });
  // A gloss on the top half, a little shade at the foot.
  const gloss = ctx.createLinearGradient(0, 0, 0, h);
  gloss.addColorStop(0, 'rgba(255,255,255,0.16)');
  gloss.addColorStop(0.45, 'rgba(255,255,255,0)');
  gloss.addColorStop(1, 'rgba(0,0,0,0.22)');
  ctx.fillStyle = gloss;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = 'rgba(0,0,0,0.14)';
  for (let y = 0; y < h; y += 3) ctx.fillRect(0, y, w, 1);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  for (let x = 0; x < w; x += 96) ctx.fillRect(x, 0, 2, h);
  const t = new THREE.CanvasTexture(canvas);
  t.wrapS = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** The board faces: the running message, and the two it flashes to in turn. */
const BOARD_FACES: BoardPanel[][] = [[BRAND, TRIVIA, BRAND, ONLINE], [GO, GO, GO, GO], [ONLINE, TRIVIA, ONLINE, TRIVIA]];
const homeFaces = ([a, b]: [string, string][]): BoardPanel[][] => {
  const trivia: BoardPanel = { bg: a[0], draw: (ctx, x, w, h) => line(ctx, x, w, h * 0.52, [['1V1', a[1], 900, 42], ['FOOTBALL TRIVIA', a[1], 900, 36]]) };
  const online: BoardPanel = { bg: b[0], draw: (ctx, x, w, h) => line(ctx, x, w, h * 0.52, [['PLAY ONLINE', b[1], 900, 44], ['▶', b[1], 900, 34]], 16) };
  return [[BRAND, trivia, BRAND, online], [GO, GO, GO, GO], [online, trivia, online, trivia]];
};
/** One board face (four panels) every this many units along a board. */
const FACE_LEN = 22;
const BOARD_H = 0.95;

/**
 * Boards on the track, all four sides: a dark housing leaning back a little, the LED face scrolling, and every few
 * seconds a flash to another message. Boards of the same length share their textures.
 *
 * QuizBall Ads (`sponsors`, features/ads/sponsors): in a slot a sponsor has booked, every board shows that sponsor's
 * face instead; in every other slot, and whenever no sponsor is served, the boards are exactly the ones below.
 */
function LedBoards({ clock, sponsors, preview, look, gap }: { clock: () => number; sponsors: string | false; preview?: BoardPreview | null; /** A home ground's own colours for two of the panels. */ look?: [string, string][]; /** Where its players come out between the boards. */ gap?: { side: string; at: number; half: number } | null }) {
  const inset = 1.1;
  const boards = useMemo(() => {
    const { hx, hz } = TRACK_W;
    const sides = [
      { pos: [0, 0.5, -(hz - inset)] as const, rot: 0, len: 2 * (hx - 5) },
      { pos: [0, 0.5, hz - inset] as const, rot: Math.PI, len: 2 * (hx - 5) },
      { pos: [-(hx - inset), 0.5, 0] as const, rot: Math.PI / 2, len: 2 * (hz - 5) },
      { pos: [hx - inset, 0.5, 0] as const, rot: -Math.PI / 2, len: 2 * (hz - 5) },
    ];
    const names = ['far', 'near', 'left', 'right'];
    const parts = sides.flatMap((side, i) => {
      if (gap?.side !== names[i]) return [side];
      // Two boards, one either side of the way out.
      return [[-side.len / 2, gap.at - gap.half], [gap.at + gap.half, side.len / 2]].map(([a, b]) => {
        const mid = (a + b) / 2;
        return { ...side, len: b - a, pos: [side.pos[0] + mid * Math.cos(side.rot), side.pos[1], side.pos[2] - mid * Math.sin(side.rot)] as const };
      });
    });
    const faces = look ? homeFaces(look) : BOARD_FACES;
    const byLen = new Map<number, THREE.CanvasTexture[]>();
    return parts.map((side) => {
      let textures = byLen.get(side.len);
      if (!textures) {
        textures = faces.map(boardTexture);
        for (const t of textures) t.repeat.set(side.len / FACE_LEN, 1);
        byLen.set(side.len, textures);
      }
      return { ...side, textures };
    });
  }, [look, gap]);
  useEffect(() => () => new Set(boards.flatMap((b) => b.textures)).forEach((t) => t.dispose()), [boards]);
  const materials = useRef<(THREE.MeshBasicMaterial | null)[]>([]);
  const groups = useRef<(THREE.Group | null)[]>([]);
  const faces = useRef<(THREE.Mesh | null)[]>([]);
  const shape = useMemo(() => ({ lens: boards.map((b) => b.len), height: BOARD_H, faceLen: FACE_LEN, panelsPerFace: 4, texture: boardTexture }), [boards]);
  // The Ads site's live games: this whole page shows one creative, and nothing on it is served or counted.
  const page = usePagePreview();
  const ads = useSponsorBoards(page ? false : sponsors, shape);
  // The Ads site's preview: one creative on every board, all the time (null everywhere else).
  const previewed = usePreviewBoards(preview ?? page, shape);
  useFrame(({ camera }) => {
    const t = clock();
    // Null unless a sponsor has this slot (always null with QuizBall Ads off): then everything below is as it was.
    const sponsored = previewed.frame((t * 0.05) % 1) ?? ads.frame(t, (t * 0.05) % 1, camera, faces.current, groups.current);
    if (page && sponsored) tellPreviewShown();
    const cycle = Math.floor(t / 7);
    const flash = cycle % 2 === 1 && t % 7 < 2.4;
    // The flashes take turns: GO GO GO, then PLAY ONLINE.
    const face = flash ? 1 + (Math.floor(cycle / 2) % 2) : 0;
    boards.forEach((board, i) => {
      // A camera outside the boards would see a board's dark back as a black band across the foreground.
      const g = groups.current[i];
      if (g) g.visible = (camera.position.x - board.pos[0]) * Math.sin(board.rot) + (camera.position.z - board.pos[2]) * Math.cos(board.rot) > 0;
      // Shared textures get the same offset twice: harmless.
      for (const tex of board.textures) tex.offset.x = (t * 0.05) % 1;
      const m = materials.current[i];
      if (!m) return;
      const sponsor = sponsored?.[i];
      if (sponsor) {
        if (m.map !== sponsor) {
          m.map = sponsor;
          m.needsUpdate = true;
        }
        m.color.setScalar(1);
        return;
      }
      const tex = board.textures[face]!;
      if (m.map !== tex) {
        m.map = tex;
        m.needsUpdate = true;
      }
      m.color.setScalar(face === 1 ? 0.88 + 0.2 * Math.abs(Math.sin(t * 9)) : 1);
    });
  });
  return (
    <>
      {boards.map((board, i) => (
        <group
          key={i}
          ref={(g) => {
            groups.current[i] = g;
          }}
          position={[board.pos[0], board.pos[1], board.pos[2]]}
          rotation={[0, board.rot, 0]}
        >
          {/* Leaning back from the pitch, as the boards round a real pitch do. */}
          <group rotation={[-0.14, 0, 0]}>
            <mesh position={[0, 0.02, -0.13]}>
              <boxGeometry args={[board.len + 0.3, BOARD_H + 0.2, 0.24]} />
              <meshBasicMaterial color="#0a0d16" />
            </mesh>
            <mesh
              ref={(mesh) => {
                faces.current[i] = mesh;
              }}
            >
              <planeGeometry args={[board.len, BOARD_H]} />
              <meshBasicMaterial
                ref={(m) => {
                  materials.current[i] = m;
                }}
                map={board.textures[0]}
                toneMapped={false}
              />
            </mesh>
          </group>
        </group>
      ))}
    </>
  );
}

/* ── the fans ────────────────────────────────────────────────────────── */

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _p = new THREE.Vector3();
const _s = new THREE.Vector3();
const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
/** A slow device's crowd pass: at most ~30 a second, whatever the canvas's rate. */
const SLOW_PASS_MS = 1000 / 30 - 4;
const _c = new THREE.Color();
const FULL = () => 1;
/** Each fan's mark for taking his seat as the stands fill (0–1, scattered round the bowl); none arrived yet. */
function newArrivals(seed: ArrayLike<number>) {
  const at = new Float32Array(seed.length).fill(-1);
  const mark = new Float32Array(seed.length);
  for (let i = 0; i < mark.length; i += 1) {
    const h = Math.sin(i * 12.9898 + seed[i] * 0.0007) * 43758.5453;
    mark[i] = h - Math.floor(h);
  }
  return { at, mark, started: false };
}
/** The cutaway: fans and steps facing the camera this squarely are hidden. */
const CUT_DOT = 0.62;
/** Camera flashes in the crowd at once (at most). */
const FLASHES = 14;
/** A fan taking his seat: how long he walks in for (s) and from how far along the row (world units). */
const ARRIVE_S = 1.1;
const WALK_IN = 2.2;
/** Seats and steps facing the pitch from the camera's side (their outward normal points at +z). */
const NEAR_NZ = 0.45;
/** The near stand drops out for a camera on its side closer than this to the centre and lower than this (the match's
 * touchline shots; an aerial or outside view keeps the whole bowl); seats past this dot of direction drop out. */
const NEAR_FADE_R = 70;
const NEAR_FADE_Y = 24;
const NEAR_CUT_DOT = 0.45;
/** How strongly a team's colour replaces the atlas shirts (the rest of the avatar keeps its own colours). */
const TEAM_MIX = 0.9;
/** The mosaic stand (the 2D south stand): it stays with the stadium-wide scene while that is a tifo. */
const FAR_STAND = STANDS.indexOf('south');

/**
 * Home and away (Season 3 match): the stands split at the halfway line, each half in its team's two colours (shirts,
 * scarves, flags), `yourEnd` the end (+1 = +x) whose half backs you.
 */
export interface StandTeams {
  colors: { you: [string, string]; them: [string, string] };
  yourEnd: 1 | -1;
}

/** A reaction one half of the stands plays over the stadium-wide scene; `key` restarts it. */
export interface SideCue {
  scene: CrowdScene;
  key: string;
  /** Brightness on that half (1.15: a little brighter while reacting, below 1: subdued). */
  boost: number;
  /** Leave the mosaic stand to the stadium-wide scene (a tifo is up). */
  keepFar: boolean;
}
export type SideCues = { you: SideCue | null; them: SideCue | null };

// Memoised: its parent screens re-render on their own clocks; the stands only need their props.
export const Stadium3D = memo(function Stadium3D({
  scene,
  text = '',
  replay = 0,
  clock,
  hideNear = false,
  brightness = FULL,
  fill,
  exterior = false,
  exteriorOptions,
  glow,
  cutaway = false,
  teams = null,
  sides,
  theme: anyTheme = null,
  kit = null,
  onCrowd,
  score,
  cards,
  detail = 'full',
  time,
  holdAbove = Infinity,
  sponsors = false,
  sponsorPreview = null,
}: {
  /** The Ads site's preview only: this creative on every board, all the time, never counted. */
  sponsorPreview?: BoardPreview | null;
  /** QuizBall Ads on the LED boards: the short name this stadium's views are reported under. Omitted (or false): this
   * stadium never shows sponsors. Only the stadiums that name themselves carry them. */
  sponsors?: string | false;
  /** A ground (features/stadiums themes): its seat colours, stand shape, roof, skin and signature pieces. Omitted:
   * the default bowl, exactly as before. */
  theme?: StadiumTheme | null;
  /** A real-looking ground (ground/kit, fetched only for a player who has one): its own stands, roof and home crowd in
   * place of the theme's. */
  kit?: GroundKit | null;
  /** The crowd's picture has loaded: from the next frame the fans are in their seats. */
  onCrowd?: () => void;
  /** What a ground's screens show. */
  score?: [number, number] | null | false;
  /** A ground's far stand holds up its cards (read every frame), 0 to 1. */
  cards?: () => number;
  /** How much of the theme to draw (the stage's quality tier): colours only, + shape, + signature pieces. */
  detail?: ThemeDetail;
  /** Day, dusk or night (sky, lights, lit skins); defaults to night with `exterior`, day without, as before. */
  time?: TimeOfDay;
  /** Home and away colours (and the poses the reactions need); omitted: one crowd in mixed colours, as before. */
  teams?: StandTeams | null;
  /** Each half's reaction this frame (read every frame; no React state per fan). */
  sides?: () => SideCues;
  /** Hide the stand between the camera and the pitch, wherever the camera goes. */
  cutaway?: boolean;
  /** How full the stands are, 0–1 (the search fills them as the wait goes on): each fan takes his seat once it
   * passes his own mark, walking in along the row. Omitted: full. */
  fill?: () => number;
  /** The night outside: sky, roof, concourse and floodlights (StadiumExterior), `glow` their lamps' strength (1 =
   * full); `exteriorOptions` tunes it for a camera (sky radius, which roof sectors hide, beam and pool strength). */
  exterior?: boolean;
  exteriorOptions?: ExteriorOptions;
  glow?: () => number;
  scene: CrowdScene;
  text?: string;
  /** Bump to restart the scene. */
  replay?: number;
  clock: () => number;
  /** Leave out the stand on the camera's side (the match's touchline shots). */
  hideNear?: boolean;
  /** How lit the crowd is, 0–1 (a blackout darkens it). */
  brightness?: () => number;
  /** The crowd holds still while the camera is higher than this (too far up to see a fan move): no fan pass. */
  holdAbove?: number;
}) {
  const driver = useMemo(() => new CrowdDriver(), []);
  const ground = kit?.ground ?? null;
  const theme = ground ? null : anyTheme;
  const posed = teams !== null || ground !== null;
  // The two halves' own reactions, each a driver of its own (made once; idle until a cue arrives).
  const sideDrivers = useMemo(() => [new CrowdDriver(), new CrowdDriver()] as const, []);
  const sideRun = useRef<{ key: (string | null)[]; tables: THREE.Color[][] }>({ key: [null, null], tables: [[], []] });
  const profile = useMemo(() => profileOf(theme, detail), [theme, detail]);
  const onGround = useMemo(() => (kit ? kit.placeOnGround(driver.crowd, kit.ground) : null), [driver, kit]);
  const places = useMemo(() => onGround ?? placeFans(driver.crowd, profile), [onGround, driver, profile]);
  const timeOfDay: TimeOfDay = time ?? ground?.time ?? (exterior ? 'night' : 'day');
  const isNight = timeOfDay !== 'day';
  // A ground is always the whole bowl; for a close camera on the near side (the match's touchline shots) the near
  // stand drops out per frame instead of being left out of the geometry.
  const nearFade = (theme !== null || ground !== null) && hideNear;
  const skipNear = hideNear && !nearFade;
  // Fans on an open end (no stand there) never show.
  const gone = useMemo(() => {
    if (onGround) return onGround.gone;
    const g = new Uint8Array(driver.crowd.count);
    if (profile.openEnd) for (let i = 0; i < g.length; i += 1) g[i] = isOpenEnd(profile, places.nx[i]) ? 1 : 0;
    return g;
  }, [driver, places, profile, onGround]);
  /** Which half each fan is in (0: yours, 1: theirs) and whether he is in the mosaic stand. */
  const halves = useMemo(() => {
    const side = new Uint8Array(driver.crowd.count);
    const far = new Uint8Array(driver.crowd.count);
    const end = teams?.yourEnd ?? 1;
    // At a ground everyone is with you but the visitors' block.
    const visitor = kit ? kit.awayBlock(kit.ground, end) : null;
    for (let i = 0; i < side.length; i += 1) {
      const spot = onGround?.spots[i];
      side[i] = visitor ? (spot && visitor(spot) ? 1 : 0) : Math.sign(places.x[i]) === end ? 0 : 1;
      far[i] = driver.crowd.stand[i] === FAR_STAND ? 1 : 0;
    }
    return { side, far };
  }, [driver, places, teams?.yourEnd, kit, onGround]);
  const rows = useMemo(() => Math.ceil(deepestRow(driver.crowd) / (TERRACE.row / TERRACE.gain)) + 1, [driver]);
  const terraceTheme = useMemo(() => (theme ? { seats: theme.seats, profile } : null), [theme, profile]);
  const terraces = useMemo(() => (ground ? null : terraceGeometry(rows, skipNear, isNight, terraceTheme)), [ground, rows, skipNear, isNight, terraceTheme]);
  const shaped = theme !== null && detail !== 'colors';
  const outside = useMemo<ExteriorOptions | undefined>(
    () => (ground ? { ...exteriorOptions, roof: 'none', time: timeOfDay } : shaped ? { ...exteriorOptions, profile, roof: theme.floodlights === 'masts' ? 'none' : 'lamps', time: timeOfDay } : time ? { ...exteriorOptions, time } : exteriorOptions),
    [ground, shaped, exteriorOptions, profile, theme, time, timeOfDay],
  );
  // Cut away on the camera's side (a floating camera, never a stand right in front of the lens): the steps through a
  // shader test, the fans in the loop below.
  const cut = useMemo(() => ({ value: new THREE.Vector3(0, 1, 2) }), []);
  const terraceMaterial = useMemo(() => {
    const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 });
    if (!cutaway && !nearFade) return material;
    material.onBeforeCompile = (shader) => {
      shader.uniforms.uCut = cut;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec2 vWorldXZ;')
        .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWorldXZ = (modelMatrix * vec4(transformed, 1.0)).xz;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec2 vWorldXZ;\nuniform vec3 uCut;')
        .replace('void main() {', 'void main() {\n if (dot(normalize(vWorldXZ), uCut.xy) > uCut.z) discard;');
    };
    return material;
  }, [cutaway, nearFade, cut]);
  useEffect(() => () => terraceMaterial.dispose(), [terraceMaterial]);
  const flashRef = useRef<THREE.InstancedMesh | null>(null);
  const flashMap = useMemo(() => (exterior ? glowTexture() : null), [exterior]);
  useEffect(() => () => flashMap?.dispose(), [flashMap]);
  const flashes = useRef<{ fan: Int32Array; at: Float32Array } | null>(null);
  useEffect(() => () => terraces?.dispose(), [terraces]);
  const meshes = useRef<Partial<Record<Part, THREE.InstancedMesh | null>>>({});
  // Filling up: each fan's own mark (0–1, scattered round the bowl) and when he arrived (−1: not yet).
  const arrivalsRef = useRef<{ at: Float32Array; mark: Float32Array; started: boolean } | null>(null);
  const tableColors = useRef<THREE.Color[]>([]);
  const last = useRef<number | null>(null);
  // The fans are drawn once their avatar sheet is; with a fill, their props wait for them too (no floating scarves).
  const atlasReady = useRef(false);
  const seated = useRef(onCrowd);
  useEffect(() => {
    seated.current = onCrowd;
  });
  const sheet = useRef<THREE.Texture | null>(null);
  const groundLive = useRef<GroundLive>({ party: [0, 0], near: false, lit: 1, cards: 0, slow: false, full: fill ? 0 : 1 });
  // On a slow device the crowd moves at ~30 fps (its matrices are most of a frame's script).
  const slow = useCanvasFrameBudget();
  const lastPass = useRef(-1);
  /** The fans and their props: hidden while the crowd holds (see holdAbove). */
  const crowdGroup = useRef<THREE.Group>(null);
  /** What each fan's instance holds now (his light; −1 while he is hidden), so only what changed is written. */
  const shownRef = useRef<{ mesh: THREE.InstancedMesh; lit: Float32Array } | null>(null);

  useEffect(() => {
    driver.setScene(scene, text);
    tableColors.current = driver.colorTable.map((c) => new THREE.Color(c));
    last.current = null;
  }, [driver, scene, text, replay]);

  const n = driver.crowd.count;
  const geometries = useMemo(
    () => ({
      fan: new THREE.PlaneGeometry(FAN.w, FAN.h).translate(0, FAN.h / 2, 0),
      card: new THREE.PlaneGeometry(CARD.w, CARD.h),
      scarf: new THREE.BoxGeometry(0.95, 0.13, 0.04),
      flag: new THREE.PlaneGeometry(0.85, 0.55).translate(0.42, 0, 0),
      stick: new THREE.BoxGeometry(0.04, 1.0, 0.04).translate(0, 0.5, 0),
      glow: new THREE.PlaneGeometry(0.5, 0.5),
    }),
    [],
  );
  useEffect(() => () => Object.values(geometries).forEach((g) => g.dispose()), [geometries]);

  // The avatar sheet; each fan shows one cell of it (aCell), lit by its instance colour (darkened in a blackout).
  const teamMix = useMemo(() => ({ value: 0 }), []);
  const caps = useMemo(() => ({ value: ground ? 1 : 0 }), [ground]);
  const fanMaterial = useMemo(() => {
    const material = new THREE.MeshBasicMaterial({ alphaTest: 0.5, side: THREE.DoubleSide, toneMapped: false, transparent: false });
    const { cols, rows } = posed ? POSED_ATLAS : FAN_ATLAS;
    material.onBeforeCompile = (shader) => {
      if (!posed) {
        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', '#include <common>\nattribute float aCell;')
          .replace(
            '#include <uv_vertex>',
            `#include <uv_vertex>
            #ifdef USE_MAP
              vMapUv = vec2((mod(aCell, ${cols}.0) + uv.x) / ${cols}.0, 1.0 - (floor(aCell / ${cols}.0) + 1.0 - uv.y) / ${rows}.0);
            #endif`,
          );
        return;
      }
      // Posed sheet: the cell is the pose's block plus the avatar; shirts (alpha 1) take the fan's team colour.
      shader.uniforms.uTeamMix = teamMix;
      shader.uniforms.uCaps = caps;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nattribute float aCell;\nattribute float aPose;\nattribute vec3 aTeam;\nvarying vec3 vTeam;\nvarying float vCap;\nvarying float vHigh;\nvarying float vFar;')
        .replace('#include <project_vertex>', '#include <project_vertex>\nvFar = smoothstep(14.0, 44.0, -mvPosition.z);')
        .replace(
          '#include <uv_vertex>',
          `#include <uv_vertex>
          vTeam = aTeam;
          vHigh = uv.y;
          vCap = step(fract(float(gl_InstanceID) * 0.6180339), 0.5);
          #ifdef USE_MAP
            float cell = aPose * ${POSED_VARIANTS}.0 + aCell;
            vMapUv = vec2((mod(cell, ${cols}.0) + uv.x) / ${cols}.0, 1.0 - (floor(cell / ${cols}.0) + 1.0 - uv.y) / ${rows}.0);
          #endif`,
        );
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vTeam;\nvarying float vCap;\nvarying float vHigh;\nvarying float vFar;\nuniform float uTeamMix;\nuniform float uCaps;')
        .replace(
          '#include <map_fragment>',
          `#include <map_fragment>
          #ifdef USE_MAP
            float shirt = smoothstep(0.86, 0.96, sampledDiffuseColor.a);
            float lum = dot(sampledDiffuseColor.rgb, vec3(0.3, 0.59, 0.11));
            diffuseColor.rgb = mix(diffuseColor.rgb, vTeam * (0.5 + 0.75 * lum), shirt * uTeamMix);
            // At a real-looking ground half the fans wear a cap in their colour.
            diffuseColor.rgb = mix(diffuseColor.rgb, vTeam * 0.94, uCaps * vCap * (1.0 - shirt) * step(${CAP_FROM}, vHigh));
            // Far away a face is a dot: the stand keeps the colour of its shirts.
            diffuseColor.rgb = mix(diffuseColor.rgb, vTeam * (0.5 + 0.35 * vHigh), uCaps * 0.78 * vFar * (1.0 - shirt));
          #endif`,
        );
    };
    return material;
  }, [posed, teamMix, caps]);
  useEffect(() => {
    let cancelled = false;
    let texture: THREE.Texture | null = null;
    atlasReady.current = false;
    void (posed ? buildPosedFanAtlas() : buildFanAtlas()).then((canvas) => {
      if (cancelled) return;
      texture = new THREE.Texture(canvas);
      texture.needsUpdate = true;
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = 4;
      fanMaterial.map = texture;
      sheet.current = texture;
      fanMaterial.needsUpdate = true;
      if (meshes.current.fan) meshes.current.fan.visible = true;
      if (fillerMesh.current) fillerMesh.current.visible = true;
      atlasReady.current = true;
      seated.current?.();
    }, () => {
      // No crowd came down the line: the stands stay empty, and the next stadium asks again.
    });
    return () => {
      cancelled = true;
      sheet.current = null;
      texture?.dispose();
      fanMaterial.dispose();
    };
  }, [fanMaterial, posed]);
  // Which avatar each fan is (spread so neighbours differ).
  const cells = useMemo(() => {
    const a = new Float32Array(n);
    const variants = posed ? POSED_VARIANTS : FAN_VARIANTS;
    for (let i = 0; i < n; i += 1) a[i] = (driver.crowd.seed[i] * 7 + i * 13) % variants;
    return a;
  }, [driver, n, posed]);
  // Posed crowd: each fan's arm pose (per frame) and shirt colour (his half's first colour, one in four the second).
  const poses = useMemo(() => new Float32Array(n), [n]);
  const shirts = useMemo(() => new Float32Array(n * 3), [n]);
  useEffect(() => {
    teamMix.value = teams || kit ? TEAM_MIX : 0;
    if (kit && onGround) {
      const c = new THREE.Color();
      onGround.spots.forEach((spot, i) => {
        if (spot) c.set(kit.shirtOf(kit.ground, spot, i, halves.side[i] && teams ? teams.colors.them : null)).toArray(shirts, i * 3);
      });
      const attr = meshes.current.fan?.geometry.getAttribute('aTeam');
      if (attr) attr.needsUpdate = true;
      return;
    }
    if (!teams) return;
    const pair = [teams.colors.you, teams.colors.them].map((c) => c.map((hex) => new THREE.Color(hex)));
    for (let i = 0; i < n; i += 1) {
      const c = pair[halves.side[i]][driver.crowd.seed[i] % 4 === 0 ? 1 : 0];
      shirts[i * 3] = c.r;
      shirts[i * 3 + 1] = c.g;
      shirts[i * 3 + 2] = c.b;
    }
    const attr = meshes.current.fan?.geometry.getAttribute('aTeam');
    if (attr) attr.needsUpdate = true;
  }, [teams, halves, n, driver, shirts, teamMix, kit, onGround]);
  // The fans' per-instance attributes (avatar cell, arm pose, shirt colour) on the shared fan geometry.
  useLayoutEffect(() => {
    const g = geometries.fan;
    g.setAttribute('aCell', new THREE.InstancedBufferAttribute(cells, 1));
    g.setAttribute('aPose', new THREE.InstancedBufferAttribute(poses, 1));
    g.setAttribute('aTeam', new THREE.InstancedBufferAttribute(shirts, 3));
  }, [geometries, cells, poses, shirts]);

  // A ground's theme fills every empty seat (aisles, bare corners) with a still, seated fan from the same sheet.
  const fillerMesh = useRef<THREE.InstancedMesh | null>(null);
  const fillers = useMemo(() => (theme && !fill ? seatFillers(places, n, rows, profile) : null), [theme, fill, places, n, rows, profile]);
  const fillerGeometry = useMemo(() => {
    if (!fillers) return null;
    const g = geometries.fan.clone();
    const k = fillers.count;
    const cell = new Float32Array(k);
    const team = new Float32Array(k * 3).fill(1);
    const variants = posed ? POSED_VARIANTS : FAN_VARIANTS;
    for (let i = 0; i < k; i += 1) cell[i] = (i * 17 + 5) % variants;
    if (teams) {
      const pair = [teams.colors.you, teams.colors.them].map((c) => new THREE.Color(c[0]));
      for (let i = 0; i < k; i += 1) {
        const c = pair[Math.sign(fillers.x[i]) === teams.yourEnd ? 0 : 1];
        team.set([c.r, c.g, c.b], i * 3);
      }
    }
    g.setAttribute('aCell', new THREE.InstancedBufferAttribute(cell, 1));
    g.setAttribute('aPose', new THREE.InstancedBufferAttribute(new Float32Array(k), 1));
    g.setAttribute('aTeam', new THREE.InstancedBufferAttribute(team, 3));
    return g;
  }, [fillers, geometries, posed, teams]);
  useEffect(() => () => fillerGeometry?.dispose(), [fillerGeometry]);
  /** What the fillers were last placed for: the near stand out or in, and the crowd's brightness. */
  const fillerState = useRef<{ mesh: THREE.InstancedMesh | null; near: boolean | null; lit: number }>({ mesh: null, near: null, lit: -1 });

  useFrame(({ camera }) => {
    // Skipped frames only delay a pass: the scene's own clock (dt) still covers them, and the first pass always runs.
    const wall = performance.now();
    if (slow.current && lastPass.current >= 0 && wall - lastPass.current < SLOW_PASS_MS) return;
    // Held: hidden too, so the GPU isn't handed tens of thousands of fan instances no one can see.
    const held = camera.position.y > holdAbove;
    if (crowdGroup.current) crowdGroup.current.visible = !held;
    if (lastPass.current >= 0 && held) return;
    lastPass.current = wall;
    const now = clock();
    const bright = brightness();
    const dt = last.current === null ? 0 : Math.max(0, now - last.current);
    last.current = now;
    driver.advance(dt);
    // Each half's reaction: a new cue restarts that half's driver.
    const cues = sides?.() ?? null;
    const run = sideRun.current;
    const active: (SideCue | null)[] = [cues?.you ?? null, cues?.them ?? null];
    for (let s = 0; s < 2; s += 1) {
      const cue = active[s];
      if (!cue) {
        run.key[s] = null;
        continue;
      }
      if (cue.key !== run.key[s]) {
        run.key[s] = cue.key;
        sideDrivers[s].setScene(cue.scene);
        run.tables[s] = sideDrivers[s].colorTable.map((c) => new THREE.Color(c));
      } else sideDrivers[s].advance(dt);
    }
    const m = meshes.current;
    const colour = (d: CrowdDriver, table: THREE.Color[], i: number) => table[d.colorIndex(i)] ?? table[0];
    const propColour = (d: CrowdDriver, table: THREE.Color[], i: number) => {
      const pal = d.palette;
      return pal.length ? table[5 + (d.state.propColor[i] % pal.length) * 3 + 1] ?? table[0] : table[1];
    };
    let posesChanged = false;
    let litChanged = false;
    // What the fans hold: written one after another, so the card draws the scarves and flags in the air and no others.
    const inHand = { card: 0, scarf: 0, flag: 0, stick: 0, glow: 0 };
    const place = (part: Exclude<Part, 'fan'>, matrix: THREE.Matrix4, color?: THREE.Color) => {
      const mesh = m[part];
      if (!mesh) return;
      const slot = inHand[part];
      inHand[part] += 1;
      mesh.setMatrixAt(slot, matrix);
      if (color) mesh.setColorAt(slot, color);
    };
    const fans = m.fan ?? null;
    if (!fans) return;
    if (shownRef.current?.mesh !== fans) shownRef.current = { mesh: fans, lit: new Float32Array(n).fill(NaN) };
    const shown = shownRef.current;
    const matrices = fans.instanceMatrix.array;
    const lights = fans.instanceColor!.array;
    const full = fill ? fill() : 1;
    // The camera's side, for the cutaway (its direction from the centre, on the ground).
    const camLen = Math.hypot(camera.position.x, camera.position.z) || 1;
    const camX = camera.position.x / camLen;
    const camZ = camera.position.z / camLen;
    // The near stand drops out only while the camera is close in on its side (never for a wide or outside view).
    const nearOn = nearFade && camera.position.z > 0 && camLen < NEAR_FADE_R && camera.position.y < NEAR_FADE_Y;
    const gl = groundLive.current;
    gl.near = nearOn;
    gl.lit = bright;
    gl.slow = slow.current;
    gl.full = full;
    gl.cards = cards?.() ?? 0;
    gl.party[0] = active[0] && active[0].boost >= 1.19 ? 1 : 0;
    gl.party[1] = active[1] && active[1].boost >= 1.19 ? 1 : 0;
    if (cutaway) cut.value.set(camX, camZ, CUT_DOT);
    else cut.value.set(0, 1, nearOn ? NEAR_CUT_DOT : 2);
    arrivalsRef.current ??= newArrivals(driver.crowd.seed);
    const arrivals = arrivalsRef.current;
    for (let i = 0; i < n; i += 1) {
      // This fan follows his half's reaction, or the stadium-wide scene.
      const half = halves.side[i];
      const cue = active[half];
      const own = cue !== null && !(cue.keepFar && halves.far[i]);
      const d = own ? sideDrivers[half] : driver;
      const st = d.state;
      const table = own ? run.tables[half] : tableColors.current;
      const lit = own ? bright * cue.boost : bright;
      // A mosaic hides the fans round it; at a ground they stay in their seats.
      const scale = st.scale[i];
      // Not here yet, or still walking in along his row (a bob in his step) to his seat.
      let walk = 0;
      let bob = 0;
      let seated = true;
      if (fill) {
        if (arrivals.at[i] < 0 && full >= arrivals.mark[i]) arrivals.at[i] = arrivals.started ? now : now - ARRIVE_S;
        seated = arrivals.at[i] >= 0;
        const u = seated ? Math.min(1, (now - arrivals.at[i]) / ARRIVE_S) : 1;
        if (u < 1) {
          walk = (1 - u) * (1 - u) * WALK_IN * (driver.crowd.seed[i] % 2 ? 1 : -1);
          bob = 0.16 * Math.abs(Math.sin(u * Math.PI * 5)) * (1 - u);
        }
      }
      const cutAway = cutaway && -Math.sin(places.yaw[i]) * camX - Math.cos(places.yaw[i]) * camZ > CUT_DOT;
      const hidden = !seated || gone[i] === 1 || (!!fill && !atlasReady.current) || (scale <= 0.001 && !ground) || ((skipNear || nearOn) && places.nz[i] > NEAR_NZ) || cutAway;
      // A coloured fan (mosaics, text walls) holds a card of that colour in front of his face, facing the pitch. At a
      // ground the far stand's cards make one whole sheet: over an aisle or an empty seat too.
      const holds = st.shape[i] === SHAPE_CARD || st.color[i] !== 0;
      const sheeted = holds && seated && !cutAway && onGround !== null && onGround.tifo.w[i] > 0;
      if (sheeted) {
        const { x: cx, y: cy, z: cz, yaw: facing, w, h } = onGround.tifo;
        const face = facing[i];
        _q.setFromEuler(_e.set(-0.08 + 0.06 * Math.sin(now * 7 + driver.crowd.seed[i]), face, 0));
        _m.compose(_p.set(cx[i] + Math.sin(face) * 0.12, cy[i] + CARD.at + Math.max(-0.4, -st.oy[i] * OFFSET_TO_WORLD.up) * h[i], cz[i] + Math.cos(face) * 0.12), _q, _s.set(w[i], h[i], 1));
        place('card', _m, _c.copy(colour(d, table, i)).multiplyScalar(lit));
      }
      if (hidden) {
        if (shown.lit[i] !== -1) {
          shown.lit[i] = -1;
          matrices.fill(0, i * 16, i * 16 + 16);
        }
        continue;
      }
      const lift = Math.max(-0.4, -st.oy[i] * OFFSET_TO_WORLD.up) + bob;
      const along = st.ox[i] * OFFSET_TO_WORLD.along + walk;
      const x = places.x[i] + places.tx[i] * along;
      const z = places.z[i] + places.tz[i] * along;
      const y = places.y[i] + lift;
      const yaw = places.yaw[i];
      const k = Math.min(1.25, 0.8 + 0.2 * scale) * (ground ? 0.9 : 1);
      // The fan faces the camera (a cut-out, like the players), turned about his own upright axis only.
      const dx = camera.position.x - x;
      const dz = camera.position.z - z;
      const turn = k / (Math.sqrt(dx * dx + dz * dz) || 1);
      const at = i * 16;
      matrices[at] = dz * turn;
      matrices[at + 2] = -dx * turn;
      matrices[at + 5] = k;
      matrices[at + 8] = dx * turn;
      matrices[at + 10] = dz * turn;
      matrices[at + 12] = x;
      matrices[at + 13] = y - FAN.sink;
      matrices[at + 14] = z;
      matrices[at + 15] = 1;
      if (shown.lit[i] !== Math.fround(lit)) {
        shown.lit[i] = lit;
        lights[i * 3] = lights[i * 3 + 1] = lights[i * 3 + 2] = lit * (0.86 + 0.14 * ((driver.crowd.seed[i] % 7) / 6));
        litChanged = true;
      }
      if (posed) {
        const pose = st.arms[i] || (st.prop[i] === PROP_ARMS && st.propA[i] > 0.45 ? ARMS_UP : 0);
        if (poses[i] !== pose) {
          poses[i] = pose;
          posesChanged = true;
        }
      }
      if (holds && !sheeted) {
        const flutter = 0.06 * Math.sin(now * 7 + driver.crowd.seed[i]);
        _q.setFromEuler(_e.set(-0.08 + flutter, yaw, 0));
        _m.compose(_p.set(x + Math.sin(yaw) * 0.12, places.y[i] + CARD.at + lift, z + Math.cos(yaw) * 0.12), _q, _s.set(1, 1, 1));
        place('card', _m, _c.copy(colour(d, table, i)).multiplyScalar(lit));
      }
      // Props.
      const prop = st.prop[i];
      if (prop === PROP_SCARF || prop === PROP_LINK || prop === PROP_TWIRL) {
        const twirl = prop === PROP_TWIRL ? st.propA[i] : 0;
        const high = prop === PROP_LINK ? FAN.hands - 0.25 : FAN.hands + 0.1;
        _q.setFromEuler(_e.set(0, yaw, twirl));
        _m.compose(_p.set(x, y + high, z), _q, _s.set(prop === PROP_LINK ? 1.3 : 1, 1, 1));
        place('scarf', _m, propColour(d, table, i));
      } else if (prop === PROP_FLAG) {
        _q.setFromEuler(_e.set(0, yaw + 0.5 * Math.sin(st.propA[i] || now * 3 + i), 0));
        _m.compose(_p.set(x + 0.15, y + FAN.hands - 0.3, z), _q, _s.set(1, 1, 1));
        place('stick', _m);
        _m.compose(_p.set(x + 0.15, y + FAN.hands + 0.45, z), _q, _s.set(1, 1, 1));
        place('flag', _m, propColour(d, table, i));
      } else if (prop === PROP_TORCH) {
        // A flare (propB) burns bigger than a phone.
        const pulse = (0.75 + 0.35 * Math.sin(now * 5 + driver.crowd.seed[i])) * (1 + st.propB[i]);
        _q.setFromEuler(_e.set(0, yaw, 0));
        _m.compose(_p.set(x, y + FAN.hands + 0.15, z), _q, _s.setScalar(pulse));
        place('glow', _m, propColour(d, table, i));
      }
    }
    arrivals.started = true;
    // Night: phone cameras flashing round the bowl (a fan in his seat, a blink, someone else a moment later).
    const fm = flashRef.current;
    if (fm && exterior) {
      flashes.current ??= { fan: new Int32Array(FLASHES).fill(-1), at: new Float32Array(FLASHES).fill(-10) };
      const fl = flashes.current;
      for (let k = 0; k < FLASHES; k += 1) {
        const age = now - fl.at[k];
        if (age > 0.9 + (k % 5) * 0.55) {
          const i = Math.floor(Math.random() * n);
          const ok = (!fill || arrivals.at[i] >= 0) && !(cutaway && -Math.sin(places.yaw[i]) * camX - Math.cos(places.yaw[i]) * camZ > CUT_DOT);
          fl.fan[k] = ok ? i : -1;
          fl.at[k] = now + Math.random() * 0.6;
        }
        const i = fl.fan[k];
        const a = now - fl.at[k];
        if (i < 0 || a < 0 || a > 0.14) {
          fm.setMatrixAt(k, ZERO);
          continue;
        }
        _m.compose(_p.set(places.x[i], places.y[i] + FAN.hands + 0.25, places.z[i]), camera.quaternion, _s.setScalar(1.4 * (1 - a / 0.14) + 0.3));
        fm.setMatrixAt(k, _m);
      }
      fm.instanceMatrix.needsUpdate = true;
    }
    const fm2 = fillerMesh.current;
    const fs = fillerState.current;
    if (fm2 && fillers && (fs.mesh !== fm2 || fs.near !== nearOn || cutaway)) {
      fs.mesh = fm2;
      fs.near = nearOn;
      for (let i = 0; i < fillers.count; i += 1) {
        const out = (nearOn && fillers.nz[i] > NEAR_NZ) || (cutaway && -Math.sin(fillers.yaw[i]) * camX - Math.cos(fillers.yaw[i]) * camZ > CUT_DOT);
        _q.setFromEuler(_e.set(0, fillers.yaw[i], 0));
        _m.compose(_p.set(fillers.x[i], fillers.y[i] - FAN.sink, fillers.z[i]), _q, _s.setScalar(0.92));
        fm2.setMatrixAt(i, out ? ZERO : _m);
      }
      fm2.instanceMatrix.needsUpdate = true;
    }
    if (fm2 && fillers && Math.abs(fs.lit - bright) > 0.02) {
      fs.lit = bright;
      for (let i = 0; i < fillers.count; i += 1) fm2.setColorAt(i, _c.setScalar(bright * (0.84 + 0.12 * ((i % 7) / 6))));
      if (fm2.instanceColor) fm2.instanceColor.needsUpdate = true;
    }
    if (posesChanged) {
      const attr = m.fan?.geometry.getAttribute('aPose');
      if (attr) attr.needsUpdate = true;
    }
    fans.instanceMatrix.needsUpdate = true;
    if (litChanged) fans.instanceColor!.needsUpdate = true;
    for (const part of HELD) {
      const mesh = m[part];
      if (!mesh) continue;
      const count = inHand[part];
      mesh.count = count;
      mesh.visible = count > 0;
      if (!count) continue;
      for (const attr of [mesh.instanceMatrix, mesh.instanceColor]) {
        if (!attr || (part === 'stick' && attr === mesh.instanceColor)) continue;
        attr.clearUpdateRanges();
        attr.addUpdateRange(0, count * attr.itemSize);
        attr.needsUpdate = true;
      }
    }
  });

  const instanced = (part: Part, material: React.ReactNode) => (
    <instancedMesh
      key={part}
      ref={(mesh) => {
        meshes.current[part] = mesh;
        if (!mesh || mesh.instanceColor) return;
        mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3);
        mesh.frustumCulled = false;
        // Empty until the first pass puts something in their hands.
        mesh.visible = false;
      }}
      args={[geometries[part], undefined, n]}
    >
      {material}
    </instancedMesh>
  );

  return (
    <group>
      {kit && onGround ? <kit.Shell ground={kit.ground} places={onGround} map={sheet} live={groundLive} clock={clock} cut={cut} away={teams?.colors.them ?? null} yourEnd={teams?.yourEnd ?? 1} score={score} /> : terraces && <mesh geometry={terraces} material={terraceMaterial} receiveShadow />}
      {exterior && (
        <instancedMesh
          ref={(mesh) => {
            flashRef.current = mesh;
            if (mesh) mesh.frustumCulled = false;
          }}
          args={[geometries.glow, undefined, FLASHES]}
        >
          <meshBasicMaterial map={flashMap} color="#f4f8ff" transparent opacity={0.95} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
        </instancedMesh>
      )}
      <LedBoards clock={clock} sponsors={sponsors} preview={sponsorPreview} look={kit?.ground.side.boards} gap={kit?.gap} />
      {exterior && <StadiumExterior rows={rows} glow={glow} options={outside} />}
      {shaped && <ThemeShell theme={theme} detail={detail} rows={rows} profile={profile} night={isNight} hideNear={skipNear} cut={cutaway || nearFade ? cut : null} />}
      <group ref={crowdGroup}>
      {fillers && (
        <instancedMesh
          ref={(mesh) => {
            fillerMesh.current = mesh;
            if (mesh) {
              mesh.frustumCulled = false;
              if (atlasReady.current) mesh.visible = true;
            }
          }}
          args={[fillerGeometry!, fanMaterial, fillers.count]}
          visible={false}
        />
      )}
      <instancedMesh
        ref={(mesh) => {
          meshes.current.fan = mesh;
          if (mesh && !mesh.instanceColor) {
            mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3);
            mesh.frustumCulled = false;
          }
        }}
        args={[geometries.fan, fanMaterial, n]}
        // Shown once the avatar sheet has been drawn (until then the fans would be blank planes).
        visible={false}
      />
      {instanced('card', <meshBasicMaterial side={THREE.DoubleSide} toneMapped={false} />)}
      {instanced('scarf', <meshStandardMaterial roughness={0.8} />)}
      {instanced('flag', <meshStandardMaterial side={THREE.DoubleSide} roughness={0.9} />)}
      {instanced('stick', <meshStandardMaterial color="#d8d8d8" />)}
      {instanced('glow', <meshBasicMaterial transparent opacity={0.9} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />)}
      </group>
    </group>
  );
});

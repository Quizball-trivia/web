import * as THREE from 'three';

/**
 * The auction room's back wall, drawn once into textures: `base` is the wall itself (dimmed with the house lights),
 * `glow` is what gives off light (lamps, floodlights), added on top and never dimmed. Everything is invented: no clubs,
 * no crests, no real places.
 */
export type WallStyle =
  | 'quizball'
  | 'pitch'
  | 'studio'
  | 'doodles'
  | 'bokeh'
  | 'trophies'
  | 'wood'
  | 'brown'
  | 'plain'
  | 'panelled'
  | 'curtain'
  | 'lounge'
  | 'gallery';
export const WALL_STYLES = [
  'quizball',
  'pitch',
  'studio',
  'doodles',
  'bokeh',
  'trophies',
  'wood',
  'brown',
  'plain',
  'panelled',
  'curtain',
  'lounge',
  'gallery',
] as const satisfies readonly WallStyle[];
/** The room's wall unless told otherwise. */
export const DEFAULT_WALL: WallStyle = 'gallery';

/** The painted part of the wall, in room units: centred on x = 0, from the floor up. */
export const WALL_ART = { width: 60, height: 16 } as const;
const PX = 48;
const W = WALL_ART.width * PX;
const H = WALL_ART.height * PX;
const X = (x: number) => (x + WALL_ART.width / 2) * PX;
const Y = (y: number) => (WALL_ART.height - y) * PX;
const S = (size: number) => size * PX;

type Ctx = CanvasRenderingContext2D;

function rand(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state ^ (state >>> 15), 0x2c1b3c6d) + 0x9e3779b9) >>> 0;
    return state / 0x100000000;
  };
}

function canvas(): [HTMLCanvasElement, Ctx] {
  const el = document.createElement('canvas');
  el.width = W;
  el.height = H;
  return [el, el.getContext('2d') as Ctx];
}

function vertical(ctx: Ctx, from: number, to: number, stops: [number, string][]) {
  const gradient = ctx.createLinearGradient(0, Y(to), 0, Y(from));
  for (const [at, color] of stops) gradient.addColorStop(at, color);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, Y(to), W, Y(from) - Y(to));
}

function glowAt(ctx: Ctx, x: number, y: number, radius: number, color: string, strength: number, squash = 1) {
  ctx.save();
  ctx.translate(X(x), Y(y));
  ctx.scale(1, squash);
  const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, S(radius));
  gradient.addColorStop(0, `rgba(${color},${strength})`);
  gradient.addColorStop(0.35, `rgba(${color},${strength * 0.45})`);
  gradient.addColorStop(1, `rgba(${color},0)`);
  ctx.fillStyle = gradient;
  ctx.fillRect(-S(radius), -S(radius), S(radius * 2), S(radius * 2));
  ctx.restore();
}

/** Dark wood panelling up to `top`, with a chair rail and a gold line. */
function wainscot(ctx: Ctx, top: number) {
  ctx.fillStyle = '#3a2113';
  ctx.fillRect(0, Y(top), W, Y(0) - Y(top));
  for (let x = -30; x < 30; x += 1.8) {
    const left = X(x + 0.2);
    const right = X(x + 1.6);
    const high = Y(top - 0.35);
    const low = Y(0.42);
    ctx.fillStyle = '#4a2a17';
    ctx.fillRect(left, high, right - left, low - high);
    ctx.lineWidth = S(0.05);
    ctx.strokeStyle = '#6b4026';
    ctx.beginPath();
    ctx.moveTo(left, low);
    ctx.lineTo(left, high);
    ctx.lineTo(right, high);
    ctx.stroke();
    ctx.strokeStyle = '#21110a';
    ctx.beginPath();
    ctx.moveTo(right, high);
    ctx.lineTo(right, low);
    ctx.lineTo(left, low);
    ctx.stroke();
  }
  ctx.fillStyle = '#2a170b';
  ctx.fillRect(0, Y(top + 0.2), W, S(0.24));
  ctx.fillStyle = '#c9a04a';
  ctx.fillRect(0, Y(top + 0.2), W, S(0.04));
  ctx.fillStyle = '#1c0f07';
  ctx.fillRect(0, Y(0.3), W, S(0.3));
}

/** A green wall with a quiet damask lattice. */
function damask(ctx: Ctx, from: number, to: number, base: [string, string, string]) {
  vertical(ctx, from, to, [[0, base[0]], [0.55, base[1]], [1, base[2]]]);
  ctx.fillStyle = 'rgba(160, 220, 190, 0.07)';
  for (let row = 0; from + row * 0.9 < to; row += 1) {
    const y = from + 0.45 + row * 0.9;
    for (let x = -30 + (row % 2) * 0.375; x < 30; x += 0.75) {
      ctx.save();
      ctx.translate(X(x), Y(y));
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-S(0.11), -S(0.11), S(0.22), S(0.22));
      ctx.restore();
      ctx.beginPath();
      for (const [dx, dy] of [[0, 0.26], [0, -0.26], [0.26, 0], [-0.26, 0]]) ctx.arc(X(x + dx), Y(y + dy), S(0.035), 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function sconce(ctx: Ctx, x: number, y: number) {
  ctx.fillStyle = '#a8792b';
  ctx.beginPath();
  ctx.ellipse(X(x), Y(y - 0.15), S(0.08), S(0.16), 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(X(x - 0.025), Y(y + 0.05), S(0.05), S(0.22));
  ctx.fillStyle = '#f1dfb8';
  ctx.beginPath();
  ctx.moveTo(X(x - 0.12), Y(y + 0.42));
  ctx.lineTo(X(x + 0.12), Y(y + 0.42));
  ctx.lineTo(X(x + 0.2), Y(y + 0.08));
  ctx.lineTo(X(x - 0.2), Y(y + 0.08));
  ctx.closePath();
  ctx.fill();
}

const SCONCES = [-14.2, -9.4, -4.6, 4.6, 9.4, 14.2];

function panelled(): [HTMLCanvasElement, HTMLCanvasElement] {
  const [base, ctx] = canvas();
  damask(ctx, 2.8, 16, ['#1b4537', '#1d4a3c', '#0f261f']);
  wainscot(ctx, 2.6);
  // Picture rail.
  ctx.fillStyle = '#2f1a0d';
  ctx.fillRect(0, Y(8.4), W, S(0.14));
  ctx.fillStyle = '#c9a04a';
  ctx.fillRect(0, Y(8.26), W, S(0.035));
  for (const x of SCONCES) sconce(ctx, x, 6.1);
  const [glow, light] = canvas();
  for (const x of SCONCES) {
    glowAt(light, x, 6.35, 2.2, '255,196,120', 0.42, 1.15);
    glowAt(light, x, 6.35, 0.5, '255,230,180', 0.85);
  }
  return [base, glow];
}

function curtain(): [HTMLCanvasElement, HTMLCanvasElement] {
  const [base, ctx] = canvas();
  const next = rand(7);
  for (let x = -30; x < 30;) {
    const width = 0.7 + next() * 0.45;
    const gradient = ctx.createLinearGradient(X(x), 0, X(x + width), 0);
    gradient.addColorStop(0, '#2f050c');
    gradient.addColorStop(0.32, '#7d1423');
    gradient.addColorStop(0.5, '#a8283a');
    gradient.addColorStop(0.72, '#6a0f1c');
    gradient.addColorStop(1, '#2f050c');
    ctx.fillStyle = gradient;
    ctx.fillRect(X(x), 0, S(width) + 1, H);
    x += width;
  }
  vertical(ctx, 0, 3.2, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,0.45)']]);
  // The pelmet: swags with a gold fringe.
  ctx.fillStyle = '#5a0b17';
  ctx.fillRect(0, Y(9.2), W, S(1.4));
  for (let x = -30; x < 30; x += 3) {
    ctx.fillStyle = '#6e0f1d';
    ctx.beginPath();
    ctx.moveTo(X(x), Y(8.0));
    ctx.quadraticCurveTo(X(x + 1.5), Y(6.9), X(x + 3), Y(8.0));
    ctx.lineTo(X(x + 3), Y(8.6));
    ctx.lineTo(X(x), Y(8.6));
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#d7a53a';
    ctx.lineWidth = S(0.07);
    ctx.beginPath();
    ctx.moveTo(X(x), Y(8.0));
    ctx.quadraticCurveTo(X(x + 1.5), Y(6.9), X(x + 3), Y(8.0));
    ctx.stroke();
    ctx.fillStyle = '#d7a53a';
    ctx.beginPath();
    ctx.ellipse(X(x), Y(7.75), S(0.09), S(0.28), 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#c9a04a';
  ctx.fillRect(0, Y(8.62), W, S(0.05));
  const [glow, light] = canvas();
  // A spotlight on the curtain behind the board, and the footlights' wash.
  glowAt(light, 0, 4.4, 6.5, '255,170,120', 0.28, 0.7);
  const wash = light.createLinearGradient(0, Y(2.2), 0, Y(0));
  wash.addColorStop(0, 'rgba(255,160,90,0)');
  wash.addColorStop(1, 'rgba(255,160,90,0.22)');
  light.fillStyle = wash;
  light.fillRect(0, Y(2.2), W, S(2.2));
  return [base, glow];
}

const TOWERS = [-27, -18, -8.5, 8.5, 18, 27];

function lounge(): [HTMLCanvasElement, HTMLCanvasElement] {
  const [base, ctx] = canvas();
  const next = rand(11);
  ctx.fillStyle = '#20130a';
  ctx.fillRect(0, 0, W, H);
  const sill = 1.3;
  const head = 9.2;
  const horizon = 3.7;
  // Through the glass: the night sky, the far stand with its crowd, the floodlight towers.
  vertical(ctx, horizon, head, [[0, '#04070f'], [0.7, '#0a1730'], [1, '#14284a']]);
  vertical(ctx, sill, horizon, [[0, '#0b111c'], [1, '#121b2b']]);
  for (let tier = 0; tier < 3; tier += 1) {
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    ctx.fillRect(0, Y(sill + 0.75 + tier * 0.78), W, S(0.04));
  }
  const crowd = ['255,255,255', '255,214,90', '255,90,90', '110,170,255'];
  for (let k = 0; k < 9000; k += 1) {
    const x = -30 + next() * 60;
    const y = sill + 0.15 + next() * (horizon - sill - 0.3);
    ctx.fillStyle = `rgba(${crowd[Math.floor(next() * crowd.length)]},${0.18 + next() * 0.4})`;
    ctx.fillRect(X(x), Y(y), 2, 2);
  }
  // The roof's edge.
  ctx.fillStyle = '#0d1524';
  ctx.fillRect(0, Y(horizon + 0.32), W, S(0.32));
  ctx.fillStyle = 'rgba(200,225,255,0.55)';
  ctx.fillRect(0, Y(horizon + 0.05), W, S(0.04));
  for (const x of TOWERS) {
    ctx.fillStyle = '#0a101c';
    ctx.fillRect(X(x - 0.05), Y(7.4), S(0.1), Y(horizon) - Y(7.4));
    ctx.fillStyle = '#1a2436';
    ctx.fillRect(X(x - 0.55), Y(7.9), S(1.1), S(0.55));
    ctx.fillStyle = '#eef6ff';
    for (let i = 0; i < 5; i += 1) for (let j = 0; j < 2; j += 1) ctx.fillRect(X(x - 0.46 + i * 0.2), Y(7.8 - j * 0.24), S(0.12), S(0.13));
  }
  // Reflections on the glass.
  ctx.fillStyle = 'rgba(255,255,255,0.035)';
  for (let x = -30; x < 30; x += 5.3) {
    ctx.beginPath();
    ctx.moveTo(X(x), Y(head));
    ctx.lineTo(X(x + 0.9), Y(head));
    ctx.lineTo(X(x + 3.4), Y(sill));
    ctx.lineTo(X(x + 2.5), Y(sill));
    ctx.closePath();
    ctx.fill();
  }
  // The window's frame: mullions, a transom, the sill and the wall over it.
  ctx.fillStyle = '#140b05';
  for (let x = -30; x <= 30; x += 3.3) ctx.fillRect(X(x - 0.07), Y(head), S(0.14), Y(sill) - Y(head));
  ctx.fillRect(0, Y(7.0 + 0.05), W, S(0.1));
  ctx.fillStyle = '#2b190d';
  ctx.fillRect(0, Y(16), W, Y(head) - Y(16));
  ctx.fillStyle = '#c9a04a';
  ctx.fillRect(0, Y(head), W, S(0.04));
  ctx.fillStyle = '#4a2d18';
  ctx.fillRect(0, Y(sill), W, S(0.16));
  ctx.fillStyle = '#2a170b';
  ctx.fillRect(0, Y(sill - 0.16), W, Y(0) - Y(sill - 0.16));
  const [glow, light] = canvas();
  for (const x of TOWERS) {
    glowAt(light, x, 7.65, 2.4, '190,215,255', 0.45);
    glowAt(light, x, 7.65, 0.7, '240,248,255', 0.9);
  }
  const haze = light.createLinearGradient(0, Y(horizon + 1.6), 0, Y(horizon - 0.2));
  haze.addColorStop(0, 'rgba(140,180,255,0)');
  haze.addColorStop(1, 'rgba(140,180,255,0.16)');
  light.fillStyle = haze;
  light.fillRect(0, Y(horizon + 1.6), W, S(1.8));
  return [base, glow];
}

/** Where the gallery's framed shirts hang (frame centres): beside the board on a wide screen, a row over it on a phone. */
export const SHIRT_FRAME = { width: 1.45, height: 1.7 } as const;
export const GALLERY_FRAMES: readonly [number, number][] = [
  ...[0, 1, 2, 3].flatMap((i): [number, number][] => [
    [-(4.6 + i * 2), 4.5],
    [4.6 + i * 2, 4.5],
  ]),
  ...[-10, -8, -6, -4, -2, 0, 2, 4, 6, 8, 10].map((x): [number, number] => [x, 8.4]),
];

/** The shirts themselves are separate pictures (see roomWallPieces); the wall only gives them a shadow and a lamp. */
function gallery(): [HTMLCanvasElement, HTMLCanvasElement] {
  const [base, ctx] = canvas();
  damask(ctx, 2.8, 16, ['#132b3a', '#173548', '#0b1a24']);
  wainscot(ctx, 2.6);
  const [glow, light] = canvas();
  const { width, height } = SHIRT_FRAME;
  for (const [x, y] of GALLERY_FRAMES) {
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(X(x - width / 2 + 0.06), Y(y + height / 2 - 0.1), S(width), S(height));
    ctx.fillStyle = '#a8792b';
    ctx.fillRect(X(x - 0.32), Y(y + height / 2 + 0.2), S(0.64), S(0.08));
    ctx.fillRect(X(x - 0.03), Y(y + height / 2 + 0.2), S(0.06), S(0.2));
    glowAt(light, x, y + 0.35, 1.25, '255,214,150', 0.3, 1.25);
  }
  return [base, glow];
}

/** The gallery's wall with nothing hung on it: damask over dark wood panelling (the bidding room). */
function wood(): [HTMLCanvasElement, HTMLCanvasElement] {
  const [base, ctx] = canvas();
  damask(ctx, 2.8, 16, ['#132b3a', '#173548', '#0b1a24']);
  wainscot(ctx, 2.6);
  const [glow] = canvas();
  return [base, glow];
}

/** A quiet brown wall for bidding: wide wood panels with faint seams, lit softly in the middle, nothing hung on it. */
function brown(): [HTMLCanvasElement, HTMLCanvasElement] {
  const [base, ctx] = canvas();
  vertical(ctx, 0, 16, [[0, '#2e1a0c'], [0.35, '#3d2413'], [0.75, '#2a170b'], [1, '#1d1008']]);
  const next = rand(5);
  // Grain: long faint streaks.
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = next() < 0.5 ? 'rgba(0,0,0,0.05)' : 'rgba(255,220,170,0.025)';
    ctx.fillRect(X(-30 + next() * 60), Y(1.1 + next() * 15), S(0.02 + next() * 0.04), S(0.6 + next() * 3));
  }
  // Panel seams.
  for (let x = -30; x <= 30; x += 2.4) {
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(X(x - 0.025), Y(16), S(0.05), Y(1.1) - Y(16));
    ctx.fillStyle = 'rgba(255,220,170,0.05)';
    ctx.fillRect(X(x + 0.025), Y(16), S(0.03), Y(1.1) - Y(16));
  }
  // Darker towards the sides.
  const sides = ctx.createLinearGradient(X(-14), 0, X(14), 0);
  sides.addColorStop(0, 'rgba(0,0,0,0.35)');
  sides.addColorStop(0.3, 'rgba(0,0,0,0)');
  sides.addColorStop(0.7, 'rgba(0,0,0,0)');
  sides.addColorStop(1, 'rgba(0,0,0,0.35)');
  ctx.fillStyle = sides;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(0, 0, X(-14), H);
  ctx.fillRect(X(14), 0, W - X(14), H);
  // Skirting board with a thin gold line.
  ctx.fillStyle = '#1a0e06';
  ctx.fillRect(0, Y(1.1), W, Y(0) - Y(1.1));
  ctx.fillStyle = '#c9a04a';
  ctx.fillRect(0, Y(1.14), W, S(0.04));
  const [glow, light] = canvas();
  glowAt(light, 0, 4.8, 8, '255,190,130', 0.1, 0.55);
  return [base, glow];
}

/** The trophy room's glass cases: columns `width` wide, glass shelves at `shelves`, lit from `top`. */
export const TROPHY_CASES = { width: 3.3, shelves: [1.5, 3.05, 4.6, 6.15, 7.75, 9.3], top: 10.6 } as const;

function trophies(): [HTMLCanvasElement, HTMLCanvasElement] {
  const [base, ctx] = canvas();
  vertical(ctx, 0, 16, [[0, '#02050f'], [1, '#050b24']]);
  const [glow, light] = canvas();
  const { width, shelves, top } = TROPHY_CASES;
  const bottom = 1.3;
  for (let cx = -width * 9; cx <= width * 9; cx += width) {
    const left = cx - width / 2 + 0.09;
    const back = ctx.createLinearGradient(0, Y(top), 0, Y(bottom));
    back.addColorStop(0, '#16307e');
    back.addColorStop(0.5, '#0b1a52');
    back.addColorStop(1, '#071038');
    ctx.fillStyle = back;
    ctx.fillRect(X(left), Y(top), S(width - 0.18), Y(bottom) - Y(top));
    // Each shelf has its own downlight: a pool of light on the back panel.
    for (const shelf of shelves) {
      if (shelf + 0.2 > top) continue;
      glowAt(light, cx, shelf + 0.55, 1.5, '150,175,255', 0.16, 0.5);
      ctx.fillStyle = 'rgba(210,222,255,0.55)';
      ctx.fillRect(X(left), Y(shelf), S(width - 0.18), S(0.035));
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.fillRect(X(left), Y(shelf - 0.035), S(width - 0.18), S(0.12));
      light.fillStyle = 'rgba(190,205,255,0.10)';
      light.fillRect(X(left), Y(shelf + 0.04), S(width - 0.18), S(0.1));
    }
    // A lit strip along the case's top edge.
    ctx.fillStyle = '#FFE500';
    ctx.fillRect(X(left), Y(top), S(width - 0.18), S(0.05));
    light.fillStyle = 'rgba(255,229,0,0.18)';
    light.fillRect(X(left), Y(top), S(width - 0.18), S(0.3));
    // Glass reflections.
    ctx.fillStyle = 'rgba(255,255,255,0.03)';
    ctx.beginPath();
    ctx.moveTo(X(left + 0.3), Y(top));
    ctx.lineTo(X(left + 0.9), Y(top));
    ctx.lineTo(X(left + 2.2), Y(bottom));
    ctx.lineTo(X(left + 1.6), Y(bottom));
    ctx.closePath();
    ctx.fill();
  }
  // The posts between cases.
  ctx.fillStyle = '#0a0f22';
  for (let cx = -width * 9.5; cx <= width * 9.5; cx += width) ctx.fillRect(X(cx - 0.09), Y(top + 0.1), S(0.18), Y(bottom) - Y(top + 0.1));
  ctx.fillStyle = '#060a1a';
  ctx.fillRect(0, Y(16), W, Y(top + 0.1) - Y(16));
  skirting(ctx, light);
  return [base, glow];
}

/** Quizball's own night blue: deep navy, wide diagonal bands of brand blue, a yellow line along the skirting. */
function quizball(): [HTMLCanvasElement, HTMLCanvasElement] {
  const [base, ctx] = canvas();
  vertical(ctx, 0, 16, [[0, '#040a26'], [0.45, '#0a1a5c'], [1, '#0e237a']]);
  ctx.save();
  // The bands lean like the app's own backgrounds.
  const bands: [number, number, number][] = [[-26, 5.5, 0.14], [-17, 3.2, 0.22], [-9, 6.5, 0.12], [-1.5, 2.6, 0.2], [6, 7.5, 0.13], [15, 3.4, 0.22], [23, 6, 0.14]];
  for (const [x, width, alpha] of bands) {
    ctx.fillStyle = `rgba(22,69,255,${alpha})`;
    ctx.beginPath();
    ctx.moveTo(X(x), Y(16));
    ctx.lineTo(X(x + width), Y(16));
    ctx.lineTo(X(x + width - 9), Y(0));
    ctx.lineTo(X(x - 9), Y(0));
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  // A faint dot grid, so the wall reads as a surface and not a void.
  ctx.fillStyle = 'rgba(143,166,255,0.08)';
  for (let y = 1.6; y < 16; y += 0.5) for (let x = -30 + ((y * 2) % 2) * 0.25; x < 30; x += 0.5) ctx.fillRect(X(x), Y(y), 3, 3);
  // Skirting: a darker band with a yellow line on top.
  ctx.fillStyle = '#030716';
  ctx.fillRect(0, Y(1.2), W, Y(0) - Y(1.2));
  ctx.fillStyle = '#FFE500';
  ctx.fillRect(0, Y(1.24), W, S(0.05));
  const [glow, light] = canvas();
  // A blue halo where the board hangs (a wide screen's and a phone's), and the yellow line's soft glow.
  glowAt(light, 0, 4.8, 7, '70,110,255', 0.3, 0.55);
  const line = light.createLinearGradient(0, Y(1.7), 0, Y(1.0));
  line.addColorStop(0, 'rgba(255,229,0,0)');
  line.addColorStop(0.6, 'rgba(255,229,0,0.12)');
  line.addColorStop(1, 'rgba(255,229,0,0)');
  light.fillStyle = line;
  light.fillRect(0, Y(1.7), W, S(0.7));
  return [base, glow];
}

/** The navy every Quizball wall starts from, with the dark skirting and its yellow line. */
function navy(ctx: Ctx) {
  vertical(ctx, 0, 16, [[0, '#040a26'], [0.45, '#0a1a5c'], [1, '#0e237a']]);
}

function skirting(ctx: Ctx, light: Ctx) {
  ctx.fillStyle = '#030716';
  ctx.fillRect(0, Y(1.2), W, Y(0) - Y(1.2));
  ctx.fillStyle = '#FFE500';
  ctx.fillRect(0, Y(1.24), W, S(0.05));
  const line = light.createLinearGradient(0, Y(1.7), 0, Y(1.0));
  line.addColorStop(0, 'rgba(255,229,0,0)');
  line.addColorStop(0.6, 'rgba(255,229,0,0.12)');
  line.addColorStop(1, 'rgba(255,229,0,0)');
  light.fillStyle = line;
  light.fillRect(0, Y(1.7), W, S(0.7));
}

/** A pitch painted on the wall, seen side on: the board hangs in the centre circle, the boxes reach in from the sides. */
function pitch(): [HTMLCanvasElement, HTMLCanvasElement] {
  const [base, ctx] = canvas();
  navy(ctx);
  // Mown stripes.
  for (let x = -30, i = 0; x < 30; x += 1.5, i++) {
    ctx.fillStyle = i % 2 ? 'rgba(22,69,255,0.13)' : 'rgba(4,10,38,0.18)';
    ctx.fillRect(X(x), Y(16), S(1.5), Y(1.2) - Y(16));
  }
  const [glow, light] = canvas();
  const lines = (c: Ctx, color: string, width: number) => {
    c.strokeStyle = color;
    c.lineWidth = S(width);
    c.beginPath();
    c.moveTo(X(0), Y(1.6));
    c.lineTo(X(0), Y(16));
    c.moveTo(X(3.6), Y(4.6));
    c.arc(X(0), Y(4.6), S(3.6), 0, Math.PI * 2);
    for (const side of [-1, 1]) {
      // Penalty box, six-yard box and the D, cut off by the wall's edge like a close-up of half the pitch.
      c.moveTo(X(side * 30), Y(1.9));
      c.lineTo(X(side * 8.6), Y(1.9));
      c.lineTo(X(side * 8.6), Y(7.6));
      c.lineTo(X(side * 30), Y(7.6));
      c.moveTo(X(side * 30), Y(3.3));
      c.lineTo(X(side * 12.4), Y(3.3));
      c.lineTo(X(side * 12.4), Y(6.2));
      c.lineTo(X(side * 30), Y(6.2));
      const spot = side * 10.6;
      const angle = Math.acos(2 / 3);
      c.moveTo(X(spot - side * 2), Y(4.75 + 2 * Math.sin(angle)));
      if (side < 0) c.arc(X(spot), Y(4.75), S(3), -angle, angle);
      else c.arc(X(spot), Y(4.75), S(3), Math.PI - angle, Math.PI + angle);
    }
    c.moveTo(X(-30), Y(1.6));
    c.lineTo(X(30), Y(1.6));
    c.stroke();
    c.fillStyle = color;
    for (const x of [-10.6, 10.6]) {
      c.beginPath();
      c.arc(X(x), Y(4.75), S(0.09), 0, Math.PI * 2);
      c.fill();
    }
  };
  lines(ctx, 'rgba(190,205,255,0.42)', 0.06);
  lines(light, 'rgba(120,150,255,0.10)', 0.16);
  glowAt(light, 0, 4.6, 6, '70,110,255', 0.22, 0.6);
  skirting(ctx, light);
  return [base, glow];
}

/** A game-show set: tall lit panels, light rings round the board, yellow strips. */
function studio(): [HTMLCanvasElement, HTMLCanvasElement] {
  const [base, ctx] = canvas();
  vertical(ctx, 0, 16, [[0, '#02061a'], [1, '#050d33']]);
  const [glow, light] = canvas();
  for (let x = -30.8; x < 30; x += 1.6) {
    const panel = ctx.createLinearGradient(0, Y(12), 0, Y(1.4));
    panel.addColorStop(0, '#0d2aa8');
    panel.addColorStop(0.55, '#0a1d78');
    panel.addColorStop(1, '#06103f');
    ctx.fillStyle = panel;
    ctx.fillRect(X(x + 0.08), Y(12), S(1.44), Y(1.4) - Y(12));
    // Each panel's lit edge.
    light.fillStyle = 'rgba(102,132,255,0.16)';
    light.fillRect(X(x + 0.08), Y(12), S(0.05), Y(1.4) - Y(12));
    light.fillRect(X(x + 1.47), Y(12), S(0.05), Y(1.4) - Y(12));
  }
  // Rings round the board: yellow inside, blue outside.
  const rings: [number, string, number][] = [
    [4.3, '255,229,0', 0.55],
    [5.2, '102,132,255', 0.5],
    [6.2, '102,132,255', 0.3],
  ];
  for (const [radius, color, alpha] of rings) {
    for (const [c, width, a] of [
      [ctx, 0.07, alpha],
      [light, 0.28, alpha * 0.35],
    ] as [Ctx, number, number][]) {
      c.strokeStyle = `rgba(${color},${a})`;
      c.lineWidth = S(width);
      c.beginPath();
      c.ellipse(X(0), Y(4.6), S(radius * 1.25), S(radius * 0.8), 0, 0, Math.PI * 2);
      c.stroke();
    }
  }
  for (const y of [8.2, 12.15]) {
    ctx.fillStyle = '#FFE500';
    ctx.fillRect(0, Y(y), W, S(0.06));
    light.fillStyle = 'rgba(255,229,0,0.14)';
    light.fillRect(0, Y(y + 0.25), W, S(0.56));
  }
  glowAt(light, 0, 4.6, 5, '70,110,255', 0.25, 0.6);
  skirting(ctx, light);
  return [base, glow];
}

type Doodle = (ctx: Ctx) => void;

/** Line drawings in a unit box (about ±0.4): ball, paddle, star, gavel, question mark. */
const DOODLES: Doodle[] = [
  (c) => {
    c.beginPath();
    c.arc(0, 0, S(0.36), 0, Math.PI * 2);
    c.moveTo(S(0.12), 0);
    for (let i = 1; i <= 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      c.lineTo(S(0.12) * Math.cos(a), S(0.12) * Math.sin(a));
    }
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      c.moveTo(S(0.12) * Math.cos(a), S(0.12) * Math.sin(a));
      c.lineTo(S(0.36) * Math.cos(a), S(0.36) * Math.sin(a));
    }
    c.stroke();
  },
  (c) => {
    c.beginPath();
    c.arc(0, -S(0.12), S(0.26), 0, Math.PI * 2);
    c.moveTo(0, S(0.14));
    c.lineTo(0, S(0.44));
    c.stroke();
  },
  (c) => {
    c.beginPath();
    for (let i = 0; i <= 10; i++) {
      const a = -Math.PI / 2 + (i / 10) * Math.PI * 2;
      const r = S(i % 2 ? 0.15 : 0.36);
      if (i) c.lineTo(r * Math.cos(a), r * Math.sin(a));
      else c.moveTo(r * Math.cos(a), r * Math.sin(a));
    }
    c.stroke();
  },
  (c) => {
    c.beginPath();
    c.rect(-S(0.3), -S(0.34), S(0.6), S(0.22));
    c.moveTo(0, -S(0.12));
    c.lineTo(0, S(0.4));
    c.stroke();
  },
  (c) => {
    c.beginPath();
    c.arc(0, -S(0.14), S(0.18), Math.PI * 1.1, Math.PI * 2.4);
    c.lineTo(0, S(0.16));
    c.stroke();
    c.beginPath();
    c.arc(0, S(0.34), S(0.03), 0, Math.PI * 2);
    c.fill();
  },
];

/** Quizball wallpaper: balls, paddles, stars, gavels and question marks drawn in thin blue lines. */
function doodles(): [HTMLCanvasElement, HTMLCanvasElement] {
  const [base, ctx] = canvas();
  navy(ctx);
  const next = rand(31);
  ctx.lineWidth = S(0.045);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let row = 0, y = 1.9; y < 16; y += 1.15, row++) {
    for (let x = -30 + (row % 2) * 0.65; x < 30; x += 1.3) {
      const doodle = DOODLES[Math.floor(next() * DOODLES.length)];
      const yellow = next() < 0.08;
      ctx.strokeStyle = yellow ? 'rgba(255,229,0,0.32)' : 'rgba(102,132,255,0.26)';
      ctx.fillStyle = ctx.strokeStyle;
      ctx.save();
      ctx.translate(X(x + (next() - 0.5) * 0.3), Y(y + (next() - 0.5) * 0.3));
      ctx.rotate((next() - 0.5) * 0.9);
      const size = 0.75 + next() * 0.35;
      ctx.scale(size, size);
      doodle(ctx);
      ctx.restore();
    }
  }
  const [glow, light] = canvas();
  glowAt(light, 0, 4.8, 7, '70,110,255', 0.3, 0.55);
  skirting(ctx, light);
  return [base, glow];
}

/** Out-of-focus stadium lights: soft discs of blue, a few yellow and white, as if the room looks out on a night match. */
function bokeh(): [HTMLCanvasElement, HTMLCanvasElement] {
  const [base, ctx] = canvas();
  vertical(ctx, 0, 16, [[0, '#030820'], [0.5, '#071444'], [1, '#0a1a5c']]);
  const [glow, light] = canvas();
  const next = rand(77);
  const disc = (c: Ctx, x: number, y: number, r: number, color: string, alpha: number) => {
    const gradient = c.createRadialGradient(X(x), Y(y), 0, X(x), Y(y), S(r));
    gradient.addColorStop(0, `rgba(${color},${alpha * 0.55})`);
    gradient.addColorStop(0.78, `rgba(${color},${alpha * 0.75})`);
    gradient.addColorStop(0.9, `rgba(${color},${alpha})`);
    gradient.addColorStop(1, `rgba(${color},0)`);
    c.fillStyle = gradient;
    c.beginPath();
    c.arc(X(x), Y(y), S(r), 0, Math.PI * 2);
    c.fill();
  };
  for (let i = 0; i < 260; i++) {
    const x = (next() - 0.5) * 60;
    // More lights higher up, where the stands and floodlights would be.
    const y = 1.6 + Math.sqrt(next()) * 14;
    const r = 0.25 + next() ** 2 * 1.3;
    const pick = next();
    const color = pick < 0.12 ? '255,229,0' : pick < 0.22 ? '220,228,255' : pick < 0.6 ? '70,110,255' : '22,69,255';
    disc(ctx, x, y, r, color, 0.1 + next() * 0.12);
    if (next() < 0.35) disc(light, x, y, r * 0.9, color, 0.05 + next() * 0.08);
  }
  glowAt(light, 0, 4.8, 7, '70,110,255', 0.22, 0.55);
  skirting(ctx, light);
  return [base, glow];
}

const cache = new Map<WallStyle, { base: THREE.CanvasTexture; glow: THREE.CanvasTexture }>();

/** One-colour walls (nothing painted): their colour with the house lights down, and up. */
export const PLAIN_WALLS: Partial<Record<WallStyle, readonly [string, string]>> = {
  plain: ['#0b1d19', '#1f4a3f'],
};

const DRAW: Record<Exclude<WallStyle, 'plain'>, () => [HTMLCanvasElement, HTMLCanvasElement]> = {
  quizball,
  pitch,
  studio,
  doodles,
  bokeh,
  trophies,
  wood,
  brown,
  panelled,
  curtain,
  lounge,
  gallery,
};

/** The wall's textures (made once per style); none for the plain wall. */
export function wallTextures(style: WallStyle): { base: THREE.CanvasTexture; glow: THREE.CanvasTexture } | null {
  if (style === 'plain' || typeof document === 'undefined') return null;
  const hit = cache.get(style);
  if (hit) return hit;
  const [base, glow] = DRAW[style]();
  const texture = (el: HTMLCanvasElement) => {
    const t = new THREE.CanvasTexture(el);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  };
  const made = { base: texture(base), glow: texture(glow) };
  cache.set(style, made);
  return made;
}

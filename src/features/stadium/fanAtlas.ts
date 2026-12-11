/**
 * The crowd's faces: a sheet of the app's own avatars (skin, jersey, hair — the same layers and placements as
 * AvatarPreview) drawn once into a canvas, one per cell, so 3,000 fans are one textured, instanced draw.
 */

import { HAIR_PARTS, JERSEY_PARTS, SKIN_PARTS, type AvatarPart } from '@/lib/avatars/parts';

/** Cells: the avatar's 495.25 × 543.03 canvas, with room above it for hair that sticks up. */
export const FAN_ATLAS = { cols: 8, rows: 6, cellW: 128, cellH: 160, headroom: 0.12 } as const;
export const FAN_VARIANTS = FAN_ATLAS.cols * FAN_ATLAS.rows;

const loadImage = (src: string) =>
  new Promise<HTMLImageElement | null>((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });

/** A deterministic shuffle pick (so the crowd is the same every load). */
const pick = <T,>(list: readonly T[], k: number) => list[(k * 2654435761) % list.length >>> 0];

export async function buildFanAtlas(): Promise<HTMLCanvasElement> {
  const { cols, rows, cellW, cellH, headroom } = FAN_ATLAS;
  const canvas = document.createElement('canvas');
  canvas.width = cols * cellW;
  canvas.height = rows * cellH;
  const ctx = canvas.getContext('2d')!;
  const jerseys = JERSEY_PARTS.filter((p) => !p.id.includes('wl_'));
  const hairs: (AvatarPart | null)[] = [...HAIR_PARTS, null];
  const cache = new Map<string, Promise<HTMLImageElement | null>>();
  const image = (src: string) => {
    if (!cache.has(src)) cache.set(src, loadImage(src));
    return cache.get(src)!;
  };
  const artW = cellW;
  const artH = (cellW * 543.03) / 495.25;
  const top = cellH * headroom;
  await Promise.all(
    Array.from({ length: cols * rows }, async (_, i) => {
      const skin = SKIN_PARTS[i % SKIN_PARTS.length];
      const jersey = pick(jerseys, i + 3);
      const hair = pick(hairs, i * 7 + 1);
      const [skinImg, jerseyImg, hairImg] = await Promise.all([image(skin.asset), image(jersey.asset), hair ? image(hair.asset) : Promise.resolve(null)]);
      const x0 = (i % cols) * cellW;
      const y0 = Math.floor(i / cols) * cellH + top;
      const layer = (img: HTMLImageElement | null, part: AvatarPart) => {
        if (!img) return;
        const w = (part.position.width / 100) * artW;
        const h = (w * img.naturalHeight) / img.naturalWidth;
        ctx.drawImage(img, x0 + (part.position.left / 100) * artW, y0 + (part.position.top / 100) * artH, w, h);
      };
      if (skinImg) ctx.drawImage(skinImg, x0, y0, artW, artH);
      layer(jerseyImg, jersey);
      if (hair) layer(hairImg, hair);
    }),
  );
  return canvas;
}

/* ── the match crowd: arm poses and team shirts ──────────────────────── */

/** The posed sheet: POSED_VARIANTS avatars × ARM_POSES poses (cell = pose * POSED_VARIANTS + variant). */
export const POSED_ATLAS = { cols: 16, rows: 10, cellW: 128, cellH: 160, headroom: 0.12 } as const;
export const POSED_VARIANTS = 32;
/** Shirt pixels keep alpha 255, everything else opaque drops to this (the shader recolours shirts; alpha-test is 0.5). */
export const NON_SHIRT_ALPHA = 204;

/** Arm drawings in the avatar art's box (0–1 across, 0–1 down): [shoulder, elbow, hand] for left and right. */
type Arm = [[number, number], [number, number], [number, number]];
const POSES: ([Arm, Arm] | null)[] = [
  null,
  // Arms up.
  [[[0.17, 0.58], [0.07, 0.3], [0.05, -0.04]], [[0.81, 0.58], [0.91, 0.3], [0.93, -0.04]]],
  // Hands on head.
  [[[0.17, 0.58], [0.04, 0.26], [0.3, 0.02]], [[0.81, 0.58], [0.94, 0.26], [0.66, 0.02]]],
  // Clapping overhead (hands together).
  [[[0.17, 0.58], [0.13, 0.24], [0.45, -0.06]], [[0.81, 0.58], [0.85, 0.24], [0.53, -0.06]]],
  // Whistling: a hand at the mouth, a fist up.
  [[[0.17, 0.58], [0.1, 0.72], [0.56, 0.32]], [[0.81, 0.58], [0.95, 0.36], [0.88, 0.02]]],
];

/** Skin colour of an avatar's art: the middle of the chest. */
function skinTone(img: HTMLImageElement): string {
  const c = document.createElement('canvas');
  c.width = 1;
  c.height = 1;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.drawImage(img, img.naturalWidth * 0.5, img.naturalHeight * 0.72, 2, 2, 0, 0, 1, 1);
  const [r, gg, b] = g.getImageData(0, 0, 1, 1).data;
  return `rgb(${r},${gg},${b})`;
}

/**
 * The match crowd's sheet: the same avatars, each in five arm poses (the art's own thumbs-up arms, then arms up, hands
 * on head, clapping, whistling — the drawn poses replace the art's arms), with the shirt marked in the alpha channel so
 * the stadium can dress each end in its team's colour.
 */
export async function buildPosedFanAtlas(): Promise<HTMLCanvasElement> {
  const { cols, rows, cellW, cellH, headroom } = POSED_ATLAS;
  const canvas = document.createElement('canvas');
  canvas.width = cols * cellW;
  canvas.height = rows * cellH;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  const mask = document.createElement('canvas');
  mask.width = canvas.width;
  mask.height = canvas.height;
  const mctx = mask.getContext('2d')!;
  const jerseys = JERSEY_PARTS.filter((p) => !p.id.includes('wl_'));
  const hairs: (AvatarPart | null)[] = [...HAIR_PARTS, null];
  const cache = new Map<string, Promise<HTMLImageElement | null>>();
  const image = (src: string) => {
    if (!cache.has(src)) cache.set(src, loadImage(src));
    return cache.get(src)!;
  };
  const artW = cellW;
  const artH = (cellW * 543.03) / 495.25;
  const top = cellH * headroom;
  // One cell's layers into a scratch canvas: `silhouette` draws every layer in one colour (the shirt mask's cut-outs).
  const scratch = document.createElement('canvas');
  scratch.width = cellW;
  scratch.height = cellH;
  const sctx = scratch.getContext('2d')!;
  const drawPart = (g: CanvasRenderingContext2D, img: HTMLImageElement, part: AvatarPart) => {
    const w = (part.position.width / 100) * artW;
    const h = (w * img.naturalHeight) / img.naturalWidth;
    g.drawImage(img, (part.position.left / 100) * artW, top + (part.position.top / 100) * artH, w, h);
  };
  const drawArms = (g: CanvasRenderingContext2D, pose: [Arm, Arm], colour: string) => {
    g.strokeStyle = colour;
    g.fillStyle = colour;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.lineWidth = artW * 0.085;
    for (const arm of pose) {
      g.beginPath();
      arm.forEach(([x, y], k) => (k ? g.lineTo(x * artW, top + y * artH) : g.moveTo(x * artW, top + y * artH)));
      g.stroke();
      const [hx, hy] = arm[2];
      g.beginPath();
      g.arc(hx * artW, top + hy * artH, artW * 0.062, 0, Math.PI * 2);
      g.fill();
    }
  };
  await Promise.all(
    Array.from({ length: POSED_VARIANTS }, async (_, v) => {
      const skin = SKIN_PARTS[v % SKIN_PARTS.length];
      const jersey = pick(jerseys, v + 3);
      const hair = pick(hairs, v * 7 + 1);
      const [skinImg, jerseyImg, hairImg] = await Promise.all([image(skin.asset), image(jersey.asset), hair ? image(hair.asset) : Promise.resolve(null)]);
      if (!skinImg) return;
      const tone = skinTone(skinImg);
      for (let pose = 0; pose < POSES.length; pose += 1) {
        const arms = POSES[pose];
        const cell = pose * POSED_VARIANTS + v;
        const x0 = (cell % cols) * cellW;
        const y0 = Math.floor(cell / cols) * cellH;
        // The avatar: skin (without its own arms when drawn ones replace them), shirt, hair, drawn arms.
        sctx.clearRect(0, 0, cellW, cellH);
        sctx.save();
        if (arms) {
          sctx.beginPath();
          sctx.rect(0.235 * artW, 0, (0.76 - 0.235) * artW, cellH);
          sctx.clip();
        }
        sctx.drawImage(skinImg, 0, top, artW, artH);
        sctx.restore();
        if (jerseyImg) drawPart(sctx, jerseyImg, jersey);
        if (hair && hairImg) drawPart(sctx, hairImg, hair);
        if (arms) drawArms(sctx, arms, tone);
        ctx.drawImage(scratch, x0, y0);
        // The shirt's mask: the shirt, less whatever is drawn over it (hair, arms).
        if (!jerseyImg) continue;
        sctx.clearRect(0, 0, cellW, cellH);
        drawPart(sctx, jerseyImg, jersey);
        sctx.globalCompositeOperation = 'source-in';
        sctx.fillStyle = '#fff';
        sctx.fillRect(0, 0, cellW, cellH);
        sctx.globalCompositeOperation = 'destination-out';
        if (hair && hairImg) drawPart(sctx, hairImg, hair);
        if (arms) drawArms(sctx, arms, '#000');
        sctx.globalCompositeOperation = 'source-over';
        mctx.drawImage(scratch, x0, y0);
      }
    }),
  );
  // Shirt → alpha 255, other opaque pixels → NON_SHIRT_ALPHA.
  const px = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const m = mctx.getImageData(0, 0, mask.width, mask.height).data;
  const d = px.data;
  for (let k = 3; k < d.length; k += 4) {
    if (d[k] > 128 && m[k] < 160) d[k] = NON_SHIRT_ALPHA;
  }
  ctx.putImageData(px, 0, 0);
  return canvas;
}

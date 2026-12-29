/**
 * The crowd's faces: a sheet of the app's own avatars, one per cell, so 3,000 fans are one textured, instanced draw.
 * The sheets are finished pictures (made by fanAtlas.draw at /dev/fan-sheet): a match fetches one small file, not every
 * shirt and haircut in the store.
 */

/** Cells: the avatar's 495.25 × 543.03 canvas, with room above it for hair that sticks up. */
export const FAN_ATLAS = { cols: 8, rows: 6, cellW: 96, cellH: 120, headroom: 0.12 } as const;
export const FAN_VARIANTS = FAN_ATLAS.cols * FAN_ATLAS.rows;

/** The posed sheet: POSED_VARIANTS avatars × ARM_POSES poses (cell = pose * POSED_VARIANTS + variant). */
export const POSED_ATLAS = { cols: 16, rows: 10, cellW: 80, cellH: 100, headroom: 0.12 } as const;
export const POSED_VARIANTS = 32;
/** Shirt pixels keep alpha 255, everything else opaque drops to this (the shader recolours shirts; alpha-test is 0.5). */
export const NON_SHIRT_ALPHA = 204;
/** Height in a fan's picture where a cap begins. */
export const CAP_FROM = '0.66';

/** Changed art needs a new file name (these are cached for good). */
const SHEETS = { plain: '/assets/stadium/fans-1.webp', posed: '/assets/stadium/fans-posed-1.webp' } as const;
export type FanSheet = HTMLImageElement | HTMLCanvasElement;

async function load(kind: keyof typeof SHEETS): Promise<FanSheet> {
  const img = new Image();
  img.decoding = 'async';
  img.src = SHEETS[kind];
  try {
    await img.decode();
    return img;
  } catch {
    const { drawFanAtlas, drawPosedFanAtlas } = await import('./fanAtlas.draw');
    return kind === 'posed' ? drawPosedFanAtlas() : drawFanAtlas();
  }
}

/** Fetched once per visit: whoever asks first waits, and the match finds its fans ready. */
const asked: Partial<Record<keyof typeof SHEETS, Promise<FanSheet>>> = {};
const sheetOf = (kind: keyof typeof SHEETS): Promise<FanSheet> => (asked[kind] ??= load(kind).catch((error: unknown) => {
  // Neither the picture nor the drawing came: the next stadium asks again.
  delete asked[kind];
  throw error;
}));
export const buildFanAtlas = () => sheetOf('plain');
export const buildPosedFanAtlas = () => sheetOf('posed');

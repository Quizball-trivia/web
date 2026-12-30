import type { Auction2PackDraft, Auction2Seat } from './types';

/** Pure helpers for the pack draft (components/Auction2PackDraft): who blocked what, and where the packs hang. */

export function blockedBy(draft: Auction2PackDraft, seats: readonly Auction2Seat[], slug: string): Auction2Seat | null {
  const ban = draft.bans.find((entry) => entry.slug === slug);
  return ban ? seats.find((seat) => seat.seatId === ban.seatId) ?? null : null;
}

/** A wrapper is 5 by 7. */
const TALL = 7 / 5;
const PACK_MAX = 210;
/** The part of the free height the managers keep, and the least and the most of it in pixels. */
const MANAGERS = { share: 0.36, least: 120, most: 280 };

export interface DraftGrid {
  width: number;
  /** What the packs take of the free height; the managers stand in the rest. */
  height: number;
  /** One pack's width. */
  pack: number;
  /** Each pack's top left corner. */
  spots: { x: number; y: number }[];
}

/** Where `count` packs hang in `width` by `free`: one row where that makes them larger, else two, the longer row on top. */
export function draftGrid(width: number, free: number, count: number, withManagers: boolean): DraftGrid {
  const managers = withManagers ? Math.min(MANAGERS.most, Math.max(MANAGERS.least, free * MANAGERS.share)) : 0;
  const height = Math.max(0, free - managers);
  const side = 14;
  const lay = (columns: number) => {
    const rows = Math.ceil(count / columns);
    const gap = width < 640 ? 10 : 20;
    const pack = Math.max(0, Math.floor(Math.min(
      PACK_MAX,
      (width - side * 2 - gap * (columns - 1)) / columns,
      // Room over each row for the snow on its seals.
      (height - 10 * rows - gap * (rows - 1)) / rows / TALL,
    )));
    return { columns, rows, gap, pack };
  };
  const one = lay(count);
  const two = lay(Math.ceil(count / 2));
  const { columns, rows, gap, pack } = two.pack > one.pack ? two : one;
  const rowHeight = pack * TALL;
  const top = (height - rowHeight * rows - gap * (rows - 1)) / 2;
  const spots = Array.from({ length: count }, (_, index) => {
    const row = Math.floor(index / columns);
    const inRow = Math.min(columns, count - row * columns);
    const across = inRow * pack + (inRow - 1) * gap;
    return { x: (width - across) / 2 + (index % columns) * (pack + gap), y: top + row * (rowHeight + gap) };
  });
  return { width, height, pack, spots };
}

type Box = Pick<DOMRect, 'left' | 'right' | 'top' | 'bottom'>;
export interface Screen { width: number; height: number }
/**
 * A player as he stands on the screen: under his name `plate` on the pitch (Kick Off), as the figure beside the board
 * (`stage`: the box is what is free over his head, from its top to the head itself), or as the small `figure` by the score.
 */
export interface Speaker { box: Box; from: 'plate' | 'stage' | 'figure'; /** The small figure has the score right beside it (Kick Off): where that whole header ends. */ clearFrom?: number; /** Text over the pitch (how the round ended, who shoots) that the button must not cover. */ titles?: readonly Box[] }
export type Tail = 'up' | 'down' | 'left' | 'right';
/** Down to a mouth beside the bubble: on its left, or on its right. */
export type Mouth = 'mouth' | 'mouth-right';

const EDGE = 8;
const TAIL = 15;
/** Under this the score and the clock stand. */
const HEADER = 78;

const within = (low: number, value: number, high: number) => Math.round(Math.max(low, Math.min(value, high)));
const middle = ({ box }: Speaker) => (box.left + box.right) / 2;

/** How large the words are drawn. */
export const speechSize = ({ width, height }: Screen) => (width < 640 || height < 480 ? 104 : 148);

/**
 * Where a bubble of this size stands: its tail always ends at the speaker's own head, and all of it is on the screen.
 * On the pitch it takes the place of the name plate, right over the head; by the score it hangs under the figure.
 * With the other player close by, each keeps to his own side.
 */
export function speechPlace(speaker: Speaker, other: Speaker | null, size: { width: number; height: number }, screen: Screen): { left: number; top: number; tail: 'up' | 'down'; tailAt: number } {
  const at = middle(speaker);
  let low = EDGE, high = screen.width - EDGE;
  if (other) {
    const between = (at + middle(other)) / 2;
    if (middle(other) > at) high = Math.max(low + size.width, between - 2); else low = Math.min(high - size.width, between + 2);
  }
  const left = within(low, at - size.width / 2, high - size.width);
  const down = speaker.from !== 'figure';
  const top = down ? speaker.box.bottom + (speaker.from === 'plate' ? 2 : 0) - TAIL - size.height : speaker.box.bottom + TAIL;
  return { left, top: within(EDGE, top, screen.height - EDGE - size.height), tail: down ? 'down' : 'up', tailAt: within(20, at - left, size.width - 20) };
}

/** The widest the button gets with its words on it. */
export const WORDS_WIDTH = 138;

/**
 * Where the button stands, its tail on its player: over him, or at the mouth of the small figure by the score. With no room
 * over him on the pitch (the camera is high): beside his name plate, or under it. Never on the score, or on the ways out in the corners.
 */
export function buttonPlace(mine: Speaker, other: Speaker | null, size: { width: number; height: number }, screen: Screen): { left: number; top: number; tail: Tail | Mouth } {
  const { box, from } = mine;
  const gap = 10;
  // Right over him; on the pitch only where that is clear of the score.
  const over = Math.round(box.top - size.height - 12);
  const middleLeft = (edge: number) => within(edge, (box.left + box.right - size.width) / 2, screen.width - edge - size.width);
  const covers = (left: number, top: number) => mine.titles?.find((title) => left < title.right + 4 && left + size.width > title.left - 4 && top < title.bottom + 4 && top + size.height > title.top - 4);
  if (from === 'stage' || (from === 'plate' && over >= HEADER && !covers(middleLeft(EDGE / 2), over))) return { left: middleLeft(EDGE / 2), top: Math.max(EDGE, over), tail: 'down' };
  // On his inner side, away from the corners (the figure is drawn a few pixels inside its box).
  if (from === 'figure') {
    if (mine.clearFrom !== undefined) return { left: within(EDGE, (box.left + box.right - size.width) / 2, screen.width - EDGE - size.width), top: Math.round(mine.clearFrom + TAIL), tail: 'up' };
    const inner = (box.left + box.right) / 2 < screen.width / 2;
    return { left: Math.round(inner ? box.right - 6 : box.left + 6 - size.width), top: Math.round(Math.max(2, box.top - 4)), tail: inner ? 'mouth' : 'mouth-right' };
  }
  const top = within(EDGE, (box.top + box.bottom - size.height) / 2, screen.height - EDGE - size.height);
  const free = (left: number) => top >= HEADER - 8 && !covers(left, top) && left >= EDGE && left + size.width <= screen.width - EDGE
    && !(other && left < other.box.right + 4 && left + size.width > other.box.left - 4 && top < other.box.bottom && top + size.height > other.box.top);
  // Close to the edge it moves up to the plate.
  const beside = Math.max(EDGE, box.left - size.width - gap);
  if (beside + size.width <= box.left - 2 && free(beside)) return { left: Math.round(beside), top, tail: 'right' };
  if (free(box.right + gap)) return { left: Math.round(box.right + gap), top, tail: 'left' };
  const left = middleLeft(EDGE), lowest = screen.height - EDGE - size.height;
  let under = within(HEADER, box.bottom + gap + 4, lowest);
  // Down past each text in the way: a warning may stand right over the result.
  for (let title = covers(left, under); title && under < lowest; title = covers(left, under)) under = within(under + 1, Math.ceil(title.bottom) + 4, lowest);
  return { left, top: under, tail: 'up' };
}

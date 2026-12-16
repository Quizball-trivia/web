'use client';

import { useLayoutEffect, useRef, type ReactNode } from 'react';
import type { Locale } from '@/lib/i18n/locale';
import type { FootballGridState } from '@/lib/realtime/socket.types';
import type { GroundUpright } from '@/features/stage/MatchStage';
import type { CriterionHeader as Header } from './FootballGridFlowScreen';

export function gridUprights(board: FootballGridState['board'], round: string | number, locale: Locale, CriterionHeader: typeof Header): GroundUpright[] {
  return [
    ...board.columns.map((c, i) => ({ key: `col-${round}-${locale}-${c.id}`, anchor: `[data-grid-anchor="board"] > :nth-child(${i + 2})`, node: <UprightHeader axis="column"><CriterionHeader criterion={c} axis="column" locale={locale} /></UprightHeader> })),
    ...board.rows.map((c, i) => ({ key: `row-${round}-${locale}-${c.id}`, anchor: `[data-grid-anchor="board"] > :nth-child(${5 + i * 4})`, node: <UprightHeader axis="row"><CriterionHeader criterion={c} axis="row" locale={locale} /></UprightHeader> })),
  ];
}

/**
 * The board as it lies on the grass: a dark felt with a white frame behind the real board, and its empty squares
 * drawn solid (the live board's faint empty squares are made for its dark page, not for grass).
 */
export function GroundFelt({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-[26px] p-2" style={{ background: 'rgba(7,18,43,0.74)', boxShadow: '0 0 0 3px rgba(255,255,255,0.6), 0 10px 30px rgba(0,0,0,0.35)' }} data-ttt-felt>
      <style>{GROUND_CELLS_CSS}</style>
      {children}
    </div>
  );
}
/** A real header card, stood upright over the pitch: bigger, bolder words, two lines at most. */
function UprightHeader({ axis, children }: { axis: 'column' | 'row'; children: ReactNode }) {
  // The clue must be read whole before a square is picked: its words shrink (never cut, never split) until they fit
  // the card, which the stage resizes with the pitch (phone sizes, long Georgian clues, "Played with" + a full name).
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const box = ref.current;
    if (!box) return;
    const fit = () => {
      const words = box.querySelector<HTMLElement>('button > span:last-child');
      const title = words?.lastElementChild as HTMLElement | null;
      const picture = box.querySelector<HTMLElement>('button > span:nth-of-type(2)');
      if (!words || !title) return;
      const eyebrow = title.previousElementSibling as HTMLElement | null;
      const whole = (el: HTMLElement) => el.scrollWidth <= el.clientWidth + 2 && el.scrollHeight <= el.clientHeight + 1;
      const sizeTo = (low: number) => {
        for (let px = FIT_MAX_PX; px >= low; px -= 0.5) {
          title.style.setProperty('font-size', `${px}px`, 'important');
          eyebrow?.style.setProperty('font-size', `${Math.min(9.5, px)}px`, 'important');
          if (whole(title) && (!eyebrow || whole(eyebrow)) && words.scrollHeight <= words.clientHeight + 1) return true;
        }
        return false;
      };
      picture?.style.removeProperty('display');
      title.style.removeProperty('overflow-wrap');
      // The crest or photo stays (owner QA: a clue is read by its picture too): the words shrink first. Only words that
      // still run out of height drop it; a word too wide for the card breaks instead (below), the picture can't help.
      if (sizeTo(FIT_MIN_PX)) return;
      if (picture && words.scrollHeight > words.clientHeight + 1) {
        picture.style.setProperty('display', 'none', 'important');
        if (sizeTo(FIT_MIN_PX)) return;
      }
      // A single word wider than the card (a long Georgian word): it may break rather than be cut.
      title.style.setProperty('overflow-wrap', 'anywhere', 'important');
      sizeTo(FIT_MIN_PX);
    };
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(box);
    return () => watch.disconnect();
  }, [axis]);
  return (
    // A row header keeps within its row's height on the pitch (--upright-h, set by the stage), or the three overlap.
    <div ref={ref} className="drop-shadow-[0_6px_14px_rgba(0,0,0,0.45)]" style={{
      height: axis === 'row' ? 'min(88px, var(--upright-h, 88px))' : 88,
      // Align tall column clues with the bottom of their projected slot, clear of the first playable row.
      transform: axis === 'column' ? 'translateY(min(0px, calc((var(--upright-h, 88px) - 88px) / 2)))' : undefined,
    }} data-ttt-upright>
      {children}
    </div>
  );
}

/** The upright clue's words: from this size down to the smallest that still reads (px). */
const FIT_MAX_PX = 12.5;
const FIT_MIN_PX = 7.5;

const GROUND_CELLS_CSS = [
  '[data-stage-ground] [data-ttt-felt] [data-grid-anchor="board"] > button:not([data-grid-anchor]) { visibility: hidden; }',
  // The upright header card: a smaller crest, the words big, bold and whole (never split inside a word), two lines.
  '[data-ttt-upright] button { padding: 6px 4px !important; gap: 3px !important; }',
  '[data-ttt-upright] button > span:nth-of-type(2) { height: 26px !important; }',
  // A teammate's or manager's photo stays a whole circle (a 26 px high crest box cut it to a strip of eyes).
  '[data-ttt-upright] button > span:nth-of-type(2).rounded-full { width: 36px !important; height: 36px !important; }',
  // Up to three lines: a teammate clue ("Played with" + a full name) must be read whole before picking a square.
  '[data-ttt-upright] button > span:last-child > span:last-child { font-size: 11.5px !important; line-height: 1.1; -webkit-line-clamp: 4; overflow-wrap: normal !important; word-break: normal; }',
  '[data-ttt-upright] button > span:last-child > span:first-child:not(:last-child) { font-size: 9.5px !important; -webkit-line-clamp: 2; overflow-wrap: normal !important; word-break: normal; }',
  // Short or narrow uprights (a phone): a smaller picture and words, so a name like "Portugal" stays whole.
  '[data-ttt-upright] { container-type: size; }',
  '@container (max-height: 78px) { [data-ttt-upright] button { padding: 3px 3px !important; gap: 1px !important; } [data-ttt-upright] button > span:nth-of-type(2) { height: 18px !important; } [data-ttt-upright] button > span:nth-of-type(2).rounded-full { width: 20px !important; height: 20px !important; } [data-ttt-upright] button > span:last-child > span:last-child { font-size: 10px !important; line-height: 1.05; } }',
  '@container (max-width: 86px) { [data-ttt-upright] button > span:last-child > span:last-child { font-size: 10px !important; } }',
  // Georgian clues run longer: a fourth line, a touch smaller.
  '[data-ttt-upright] button > span:last-child:lang(ka) > span:last-child { -webkit-line-clamp: 4; font-size: 9.5px !important; line-height: 1.05; }',
  // A claimed square's name under its face: a touch bigger on the pitch, where the board lies back.
  '[data-stage-ground] [data-ttt-felt] [data-grid-anchor^="cell-"] .line-clamp-3 { font-size: 11px; }',
  '[data-ttt-felt] [data-grid-anchor^="cell-"] { opacity: 1 !important; }',
  '[data-ttt-felt] [data-grid-anchor^="cell-"]:not([class*="border-brand"]):not(:hover):not(:focus-visible) { border-color: rgba(255,255,255,0.55); background-color: rgba(255,255,255,0.07); }',
  '[data-ttt-felt] [data-grid-anchor^="cell-"] > span { color: rgba(255,255,255,0.35); }',
].join('\n');

'use client';

/**
 * The DOM half of a board on the pitch (no three.js): the layer laid over the stage (the real board element, its pins,
 * the seats' figures), the cue the game talks to (the stage's crowd and tifos, plus the rig's figures), and small
 * helpers. The scene half is boardScene.tsx, loaded lazily inside the stage's canvas.
 */

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import type { StageCue } from '@/features/stage/stageCue';
import type { StageSeat } from '@/features/stage/MatchStage';
import { tifoGrid, tifoSignature } from '@/features/locker-games/items';
import { standTeams } from '@/features/zone-match/zoneMatch.crowd';
import { MATCHDAY_MIX } from '@/features/zone-match/zoneMatch.tifos';
import { KICK_LAND_MS } from '@/features/stage/stageTiming';
import type { Rig, RigSeat } from './rig';

const FigureLayer = dynamic(() => import('./boardScene').then((m) => m.FigureLayer), { ssr: false });

export function useRigState(rig: Rig) {
  const subscribe = useCallback((fn: () => void) => rig.subscribe(fn), [rig]);
  const mounted = useSyncExternalStore(subscribe, () => rig.mounted, () => false);
  const live = useSyncExternalStore(subscribe, () => rig.live, () => false);
  return { mounted, live };
}

export function usePrefersReduced(): boolean {
  const subscribe = useCallback((on: () => void) => {
    const m = window.matchMedia('(prefers-reduced-motion: reduce)');
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, []);
  const media = useSyncExternalStore(subscribe, () => window.matchMedia('(prefers-reduced-motion: reduce)').matches, () => false);
  const forced = useMemo(() => typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('reduced') === '1', []);
  return media || forced;
}

/** `?demo=1|win|lose`: the autopilot plays your side too (screenshots, frame-rate runs). */
export function useDemoParam(): false | 'auto' | 'win' | 'lose' {
  return useMemo(() => {
    if (typeof window === 'undefined') return false;
    const v = new URLSearchParams(window.location.search).get('demo');
    return v === 'win' || v === 'lose' ? v : v ? 'auto' : false;
  }, []);
}

/** The stage's root element (the layer is portalled there, over the canvas, under the HUD and the body). */
export function useStageRoot(): [(el: HTMLElement | null) => void, HTMLElement | null] {
  const [root, setRoot] = useState<HTMLElement | null>(null);
  const ref = useCallback((el: HTMLElement | null) => setRoot(el ? (el.closest('[data-match-stage]') as HTMLElement | null) : null), []);
  return [ref, root];
}

/**
 * The seats as the board shows them: you in your half's colour, the others in theirs (as the stands and the HUD
 * swell). `tones` overrides the colours (a game with its own seat colours).
 */
export function useRigSeats(rig: Rig, seats: StageSeat[], n: number, tones?: string[]): RigSeat[] {
  const key = JSON.stringify(seats.slice(0, n).map((s) => [s.name, s.look, s.items.ball, s.items.celebration, s.items.tifo]));
  const out = useMemo(() => {
    const t = standTeams({ avatarCustomization: seats[0]?.look ?? null }, { avatarCustomization: seats[1]?.look ?? seats[0]?.look ?? null });
    return seats.slice(0, n).map((s, i) => ({
      name: s.name,
      look: s.look,
      ball: s.items.ball,
      celebration: s.items.celebration,
      tifo: s.items.tifo === MATCHDAY_MIX ? 'roaring-lion' : s.items.tifo,
      color: tones?.[i] ?? (i === 0 ? t.colors.you[0] : t.colors.them[0]),
    }));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- keyed on the seats' content
  }, [key, n, tones?.join()]);
  rig.setSeats(out);
  return out;
}

/**
 * The game's cue: everything the stage does for the crowd and the tifos goes through, and the figures' part goes to
 * the rig. Turns are kept here (the stage would ring its own figures, which a board game hides). `dispose` clears the
 * crowd's delayed reactions.
 */
export function boardCue(cue: StageCue, rig: Rig): StageCue & { dispose: () => void } {
  const timers = new Set<number>();
  const later = (ms: number, run: () => void) => {
    const id = window.setTimeout(() => {
      timers.delete(id);
      run();
    }, ms);
    timers.add(id);
  };
  return {
    onShoot: cue.onShoot,
    onIntro() {
      cue.onIntro();
      rig.push({ kind: 'intro' });
    },
    onTurn(seat) {
      rig.setTurn(seat);
    },
    onCorrect(seat) {
      cue.onCorrect(seat);
      rig.push({ kind: 'hop', seat });
    },
    onMiss(seat) {
      cue.onMiss(seat);
      rig.push({ kind: 'groan', seat });
    },
    onScore(seat) {
      cue.onCorrect(seat);
      rig.push({ kind: 'hop', seat });
    },
    onKick(seat, target, opts) {
      rig.push({ kind: 'kick', seat, screen: target, finisher: !!opts?.finisher, at: performance.now() });
      // The scorer's half goes up as the ball lands (the line's own roar is the win's).
      if (!opts?.finisher) later(KICK_LAND_MS, () => cue.onCorrect(seat));
    },
    onWin(seat) {
      rig.setTurn(null);
      cue.onWin(seat);
      rig.push(seat === null ? { kind: 'draw' } : { kind: 'celebrate', seat });
    },
    onCelebrate(seat) {
      cue.onCelebrate(seat);
      rig.push({ kind: 'celebrate', seat });
    },
    onLineup: (seat) => cue.onLineup(seat),
    onReset() {
      rig.setTurn(null);
      cue.onReset();
      rig.push({ kind: 'reset' });
    },
    setProp: (seat, prop) => cue.setProp(seat, prop),
    setBoard: (text) => cue.setBoard(text),
    get events() {
      return cue.events;
    },
    get active() {
      return cue.active;
    },
    get props() {
      return cue.props;
    },
    get board() {
      return cue.board;
    },
    subscribe: (fn) => cue.subscribe(fn),
    dispose: () => {
      timers.forEach((id) => window.clearTimeout(id));
      timers.clear();
    },
  };
}

/** A seat's tifo as a small picture (its mosaic or motif, in its colours), for printing on the board. */
export function useTifoImage(tifo: string | null, color: string): string | null {
  return useMemo(() => {
    if (!tifo || typeof document === 'undefined') return null;
    const sig = tifoSignature(tifo, [color, '#ffffff']);
    const grid = tifoGrid(sig, 22, 14);
    const canvas = document.createElement('canvas');
    canvas.width = 22 * 4;
    canvas.height = 14 * 4;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    grid.forEach((row, y) =>
      row.forEach((v, x) => {
        ctx.fillStyle = sig.palette[v] ?? sig.palette[0] ?? color;
        ctx.fillRect(x * 4, y * 4, 4, 4);
      }),
    );
    return canvas.toDataURL();
  }, [tifo, color]);
}

// The stage draws a figure per seat at its own spots; a board game's figures are the rig's, on the board.
export const HIDE_STAGE_FIGURES = '[data-match-stage] .isolate[data-stage-tier] > .font-poppins { display: none !important; }';

/**
 * Over the stage, under the HUD and the body: the real board element (mapped onto the pitch by the scene; hidden
 * until then), the pins (each registers itself with pinRef), and the seats' figures.
 */
export function BoardLayer({ rig, root, width, board, pins, plates = true, style }: { rig: Rig; root: HTMLElement; width: number; board: ReactNode; pins?: ReactNode; plates?: boolean; style?: CSSProperties }) {
  const observer = useRef<ResizeObserver | null>(null);
  const boardRef = useCallback(
    (el: HTMLDivElement | null) => {
      observer.current?.disconnect();
      rig.attachBoard(el);
      if (!el) return;
      const read = () => rig.setSize(el.offsetWidth, el.offsetHeight);
      read();
      observer.current = new ResizeObserver(read);
      observer.current.observe(el);
    },
    [rig],
  );
  useEffect(() => () => observer.current?.disconnect(), []);
  return createPortal(
    <div className="pointer-events-none absolute inset-0 z-[5] overflow-hidden font-poppins" style={style} data-boards-layer>
      <div ref={boardRef} className="absolute left-0 top-0 opacity-0" style={{ width, transformOrigin: '0 0', pointerEvents: 'none' }} data-stage-ground>
        {board}
      </div>
      {pins}
      <FigureLayer rig={rig} seats={rig.seats} plates={plates} />
    </div>,
    root,
  );
}

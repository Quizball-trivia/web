'use client';

/**
 * Dev prototype (/dev/ttt-3d): Tic-Tac-Toe on the 3D match stage (docs/season3/GAMES-IN-3D.md). A playable local mock —
 * you against a mock rival on invented categories — with the 2D board underneath (instant, and the '2d' tier), the
 * lazy 3D stage over it once it has painted, the crisp 2D HUD on top, and a panel to swap your items and the quality
 * tier live.
 */

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { Gauge, Shirt } from 'lucide-react';
import { useLocker } from '@/features/play-redesign/helplines/locker';
import { standTeams } from '@/features/zone-match/zoneMatch.crowd';
import { celebrationOf } from '@/features/locker-games/items';
import { MATCHDAY_MIX } from '@/features/zone-match/zoneMatch.tifos';
import type { BallStyle } from '@/features/zone-match/zoneMatch.ballSkin';
import { createFpsMeter, useStageTier, type StageTierChoice } from '@/features/stage/stageQuality';
import { useCanvasDpr } from '@/features/stadium/canvasFrameBudget';
import { TTT_LOOKS, TTT_RIVAL } from './ttt3d.fixtures';
import { boardOf, type Seat } from './ttt3d.game';
import { useTttGame, type TttDemo } from './useTttGame';
import { Ttt3DBoard2D } from './Ttt3DBoard2D';
import { BottomBar, NoteToast, TopBar } from './Ttt3DHud';
import { QualityReadout, Ttt3DLockerPanel, type TttItems } from './Ttt3DLockerPanel';
import type { SceneInsets, TttSceneInput } from './Ttt3DScene';

const Ttt3DScene = dynamic(() => import('./Ttt3DScene'), { ssr: false, loading: () => null });

const NAMES: Record<Seat, string> = { you: 'You', rival: TTT_RIVAL.name };
const PANEL_W = 320;

function useMedia(query: string): boolean {
  const subscribe = useCallback(
    (on: () => void) => {
      const m = window.matchMedia(query);
      m.addEventListener('change', on);
      return () => m.removeEventListener('change', on);
    },
    [query],
  );
  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches, () => false);
}

function useHeight(): [number, (el: HTMLDivElement | null) => void] {
  const [h, setH] = useState(0);
  const observer = useRef<ResizeObserver | null>(null);
  const attach = useCallback((el: HTMLDivElement | null) => {
    observer.current?.disconnect();
    if (!el) return;
    setH(el.getBoundingClientRect().height);
    observer.current = new ResizeObserver(() => setH(el.getBoundingClientRect().height));
    observer.current.observe(el);
  }, []);
  return [h, attach];
}

export interface Ttt3DLabProps {
  /** URL presets (screenshots, frame-rate runs). */
  tier?: StageTierChoice;
  demo?: TttDemo;
  reduced?: boolean;
  items?: Partial<TttItems>;
  panel?: boolean;
}

export function Ttt3DLab({ tier: tierPreset = 'auto', demo = false, reduced: reducedPreset = false, items: itemPreset, panel: panelPreset = false }: Ttt3DLabProps) {
  const locker = useLocker();
  const [items, setItems] = useState<TttItems>(() => ({
    celebration: itemPreset?.celebration ?? locker.celebration,
    ball: (itemPreset?.ball ?? locker.ball) as BallStyle,
    // Matchday Mix is a random pick per match: show a real tifo.
    tifo: itemPreset?.tifo ?? (locker.tifo === MATCHDAY_MIX ? 'roaring-lion' : locker.tifo),
    look: itemPreset?.look ?? 'green',
  }));
  const [choice, setChoice] = useState<StageTierChoice>(tierPreset);
  const { tier, onSlow, stepped } = useStageTier(choice);
  const [failed, setFailed] = useState(false);
  const shownTier = failed ? '2d' : tier;
  const [paintedTier, setPaintedTier] = useState<string | null>(null);
  const painted = paintedTier === shownTier;
  const [meter] = useState(createFpsMeter);
  const dprSetting = useCanvasDpr();
  const [dpr, setDpr] = useState(1);
  useEffect(() => {
    const device = window.devicePixelRatio || 1;
    const cap = shownTier === 'high' ? (Array.isArray(dprSetting) ? dprSetting[1] : dprSetting) : 1;
    setDpr(Math.min(device, cap));
  }, [shownTier, dprSetting]);
  const prefersReduced = useMedia('(prefers-reduced-motion: reduce)');
  const reduced = reducedPreset || prefersReduced;
  const phone = useMedia('(max-width: 640px)');
  const [panelOpen, setPanelOpen] = useState(panelPreset);

  const { state, act, live } = useTttGame(demo);
  const board = boardOf(state);
  const [picked, setPicked] = useState<{ cell: number; turn: number } | null>(null);
  // A picked square stays picked only during the turn it was picked in, while it is still yours to answer.
  const pickable = live && state.turn === 'you' && !demo;
  const shownSelected = pickable && picked && picked.turn === state.turnNumber && !state.cells[picked.cell] ? picked.cell : null;
  const turnNumber = state.turnNumber;
  const setSelected = useCallback((cell: number | null) => setPicked(cell === null ? null : { cell, turn: turnNumber }), [turnNumber]);

  const look = useMemo(() => TTT_LOOKS.find((l) => l.id === items.look)?.look ?? TTT_LOOKS[0].look, [items.look]);
  const looks = useMemo(() => ({ you: look, rival: TTT_RIVAL.look }), [look]);
  const teams = useMemo(() => ({ ...standTeams({ avatarCustomization: look }, { avatarCustomization: TTT_RIVAL.look }), yourEnd: -1 as const }), [look]);
  const colors = useMemo(() => ({ you: teams.colors.you[0], rival: teams.colors.them[0] }), [teams]);

  // The result waits for the celebration (it would cover the winner otherwise).
  const [showResult, setShowResult] = useState(false);
  useEffect(() => {
    setShowResult(false);
    if (state.status !== 'won' && state.status !== 'drawn') return;
    const celebration = state.winner ? celebrationOf(state.winner === 'you' ? items.celebration : TTT_RIVAL.celebration).length : 0;
    const wait = reduced ? 600 : state.status === 'won' ? 3200 + celebration * 1000 : 2600;
    const id = window.setTimeout(() => setShowResult(true), wait);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per result, with the items it ended with
  }, [state.status, state.series.game]);

  const [topH, topRef] = useHeight();
  const [bottomH, bottomRef] = useHeight();
  const insets = useMemo<SceneInsets>(
    () => ({ top: topH + 34, bottom: bottomH + 8, left: 0, right: panelOpen && !phone ? PANEL_W : 0 }),
    [topH, bottomH, panelOpen, phone],
  );

  const sceneInput: TttSceneInput = {
    cells: state.cells,
    line: state.line && state.winner ? { cells: state.line, by: state.winner } : null,
    events: state.events,
    status: state.status,
    active: live ? state.turn : null,
    picking: pickable,
    selected: shownSelected,
    items: {
      you: { celebration: items.celebration, tifo: items.tifo, ball: items.ball },
      rival: { celebration: TTT_RIVAL.celebration, tifo: TTT_RIVAL.tifo, ball: TTT_RIVAL.ball },
    },
    colors,
    insets,
    reduced,
  };
  const [input] = useState(() => ({ current: sceneInput }));
  useLayoutEffect(() => {
    input.current = sceneInput;
  });

  const onCell = useCallback((cell: number) => setSelected(cell), [setSelected]);
  const onPainted = useCallback(() => setPaintedTier(shownTier), [shownTier]);
  const onFailure = useCallback(() => setFailed(true), []);
  const balls = useMemo(() => ({ you: items.ball, rival: TTT_RIVAL.ball as BallStyle }), [items.ball]);

  return (
    <div className="relative h-dvh w-full overflow-hidden bg-surface-page font-poppins" data-ttt3d-status={state.status} data-ttt3d-painted={painted ? 'yes' : 'no'}>
      {/* The 2D board: instant, and the fallback. Under the 3D stage until that has painted its first frame. */}
      {(shownTier === '2d' || !painted) && (
        <Ttt3DBoard2D board={board} cells={state.cells} line={state.line} selected={shownSelected} picking={pickable} colors={colors} balls={balls} onCell={onCell} insets={insets} />
      )}
      {shownTier && shownTier !== '2d' && (
        <div className="absolute inset-0" style={{ opacity: painted ? 1 : 0, transition: 'opacity 0.35s' }} aria-hidden={!painted || undefined}>
          <Ttt3DScene
            key={shownTier}
            input={input}
            board={board}
            names={NAMES}
            looks={looks}
            colors={colors}
            teams={teams}
            tier={shownTier}
            meter={meter}
            onSlow={choice === 'auto' ? onSlow : noop}
            onPainted={onPainted}
            onFailure={onFailure}
            onCell={onCell}
          />
        </div>
      )}
      <TopBar state={state} names={NAMES} looks={looks} colors={colors} barRef={topRef} />
      <NoteToast note={state.note} top={topH + 34} />
      <div className="absolute z-20 flex gap-2" style={{ top: topH + 4, right: (panelOpen && !phone ? PANEL_W : 0) + 12 }}>
        <span className="hidden items-center gap-1 rounded-full bg-surface-page/75 px-2.5 py-1 text-[10px] font-bold text-white/85 backdrop-blur sm:flex">
          <Gauge className="size-3" />
          <QualityReadout tier={shownTier} choice={choice} meter={shownTier && shownTier !== '2d' ? meter : null} stepped={stepped} dpr={dpr} />
        </span>
        <button type="button" onClick={() => setPanelOpen((o) => !o)} className="flex items-center gap-1 rounded-full bg-brand-blue px-3 py-1 text-[11px] font-extrabold uppercase text-white shadow-lg" aria-expanded={panelOpen}>
          <Shirt className="size-3.5" /> Locker · {(shownTier ?? '…').toUpperCase()}
        </button>
      </div>
      <BottomBar
        state={state}
        live={live && !demo}
        selected={shownSelected}
        board={board}
        showResult={showResult}
        onSubmit={(name) => {
          if (shownSelected === null) return;
          act({ type: 'answer', cell: shownSelected, name });
          setSelected(null);
        }}
        onCancel={() => setSelected(null)}
        onSkip={() => {
          setSelected(null);
          act({ type: 'skip' });
        }}
        onDraw={() => act({ type: 'requestDraw' })}
        onNext={() => act({ type: 'next' })}
        barRef={bottomRef}
      />
      {panelOpen && (
        <Ttt3DLockerPanel
          items={items}
          onItems={setItems}
          choice={choice}
          onChoice={(c) => {
            setFailed(false);
            // A fresh canvas: the 2D board stays up until it has painted again.
            setPaintedTier(null);
            setChoice(c);
          }}
          tier={shownTier}
          meter={shownTier && shownTier !== '2d' ? meter : null}
          stepped={stepped}
          dpr={dpr}
          onPlayCelebration={() => act({ type: 'preview', what: 'celebrate', by: 'you' })}
          onReplayEntrance={() => act({ type: 'preview', what: 'intro' })}
          onClose={() => setPanelOpen(false)}
          phone={phone}
        />
      )}
    </div>
  );
}

const noop = () => {};

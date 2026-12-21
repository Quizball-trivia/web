'use client';

/**
 * Dev gallery (/dev/stage-games): every game on the one match stage (features/stage). Pick a game: its real 2D screen
 * (or a marked mock) plays in front, the stage behind plays its moments with your items and the rivals'. One stage
 * instance for the whole page; switching games resets it. `?game=<id>` opens one directly.
 */

import { useCallback, useMemo, useRef, useState, type ReactNode } from 'react';
import { Info, Shirt, X } from 'lucide-react';
import { useLocale } from '@/contexts/LocaleContext';
import { useMyLoadout } from '@/features/stage/myLoadout';
import type { StageShot } from '@/features/stage/stageExtras';
import { MyItemsPanel } from './MyItemsPanel';
import type { BallStyle } from '@/features/zone-match/zoneMatch.ballSkin';
import { MatchStage, StageReadout, StageSeatBar, type StageSeat } from '@/features/stage/MatchStage';
import { useStageCue } from '@/features/stage/stageCue';
import { createFpsMeter, type StageTier, type StageTierChoice } from '@/features/stage/stageTier';
import { cn } from '@/lib/utils';
import type { AvatarCustomization } from '@/types/game';
import { RIVAL_SEATS, YOU_PRESET } from './fixtures';
import { STAGE_GAMES, stageGame } from './registry';

export interface StageGamesGalleryProps {
  game: string | null;
  tier?: StageTierChoice;
  /** Your items, overriding the locker (screenshots). */
  items?: { celebration?: string; ball?: BallStyle; tifo?: string };
}

const MAX_SEATS = 6;

export function StageGamesGallery({ game: initial, tier = 'auto', items }: StageGamesGalleryProps) {
  const { locale } = useLocale();
  const mine = useMyLoadout(YOU_PRESET.look);
  const [scene, setScene] = useState<ReactNode>(null);
  const shot = useRef<StageShot | null>(null);
  const [itemsOpen, setItemsOpen] = useState(false);
  const [gameId, setGameId] = useState(() => stageGame(initial).id);
  const entry = stageGame(gameId);
  const cue = useStageCue();
  const [meter] = useState(createFpsMeter);
  const [shownTier, setShownTier] = useState<StageTier | null>(null);
  const [notes, setNotes] = useState(false);
  const [names, setNames] = useState<{ name: string; look?: AvatarCustomization }[]>([]);

  const you = useMemo<StageSeat>(
    () => ({
      name: 'You',
      look: mine.look,
      items: {
        celebration: items?.celebration ?? mine.celebration,
        ball: items?.ball ?? mine.ball,
        tifo: items?.tifo ?? mine.tifo,
        cardAnimation: YOU_PRESET.cardAnimation,
        frame: YOU_PRESET.frame ? { kind: 'store', id: YOU_PRESET.frame } : null,
        title: YOU_PRESET.title ? { kind: 'prestige', text: YOU_PRESET.title } : null,
      },
    }),
    [items?.celebration, items?.ball, items?.tifo, mine.look, mine.celebration, mine.ball, mine.tifo],
  );
  const seats = useMemo(
    () => [you, ...RIVAL_SEATS].slice(0, entry.seats).map((s, i) => (names[i] ? { ...s, name: names[i].name, look: names[i].look ?? s.look } : s)),
    [you, entry.seats, names],
  );
  const colors = useMemo(() => seats.map((_, i) => (i === 0 ? '#58CC02' : '#FF4B4B')), [seats]);
  const setSeats = useCallback((next: { name: string; look?: AvatarCustomization }[]) => setNames(next), []);

  const pick = (id: string) => {
    cue.onReset();
    cue.setBoard(null);
    for (let i = 0; i < MAX_SEATS; i += 1) cue.setProp(i, null);
    setNames([]);
    setScene(null);
    shot.current = null;
    setGameId(id);
    const url = new URL(window.location.href);
    url.searchParams.set('game', id);
    window.history.replaceState(null, '', url);
  };

  const header = (
    <div className="mx-auto w-full max-w-5xl">
      <div className="flex items-center gap-2 px-3 pt-2">
        <select
          value={gameId}
          onChange={(e) => pick(e.target.value)}
          className="h-9 min-w-0 flex-1 rounded-xl border border-white/15 bg-surface-page px-2 text-sm font-bold text-white sm:max-w-xs"
          aria-label="Game"
          data-stage-game-select
        >
          {[false, true].map((v3) => (
            <optgroup key={String(v3)} label={v3 ? '3D variants (played in the stadium)' : '2D game, stadium behind'}>
              {STAGE_GAMES.filter((g) => !!g.variant3d === v3).map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                  {g.source === 'mock' ? ' (mock)' : ''}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
        <span className={cn('shrink-0 rounded-full px-2 py-0.5 text-[10px] font-black uppercase', entry.source === 'real' ? 'bg-brand-green text-white' : 'bg-brand-orange text-black')} data-stage-source={entry.source}>
          {entry.variant3d ? 'In 3D' : entry.source === 'real' ? 'Real 2D' : 'Mock'}
        </span>
        <span className="hidden shrink-0 rounded-full bg-black/40 px-2 py-0.5 text-[10px] font-bold text-white/75 sm:inline">
          <StageReadout tier={shownTier} meter={shownTier && shownTier !== '2d' ? meter : null} />
        </span>
        <button type="button" onClick={() => setItemsOpen((n) => !n)} className="grid size-9 shrink-0 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20" aria-label="My items" aria-expanded={itemsOpen} data-my-items>
          <Shirt className="size-4" />
        </button>
        <button type="button" onClick={() => setNotes((n) => !n)} className="grid size-9 shrink-0 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20" aria-label="What the stage does" aria-expanded={notes}>
          <Info className="size-4" />
        </button>
      </div>
      <StageSeatBar seats={seats} colors={colors} animate={shownTier !== 'low' && shownTier !== '2d'} />
    </div>
  );

  const overlay = itemsOpen ? <MyItemsPanel loadout={mine} onClose={() => setItemsOpen(false)} /> : notes && (
    <aside className="absolute inset-x-3 bottom-3 z-40 max-h-[60dvh] overflow-y-auto rounded-2xl border border-white/10 bg-surface-page/95 p-4 text-white shadow-[0_0_40px_rgba(0,0,0,0.5)] sm:left-auto sm:w-[360px]" data-stage-notes>
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-black uppercase">{entry.name}: the stage</h2>
        <button type="button" onClick={() => setNotes(false)} className="grid size-8 place-items-center rounded-full bg-white/10" aria-label="Close">
          <X className="size-4" />
        </button>
      </div>
      <p className="mt-1 text-[11px] font-semibold text-white/55">{entry.source === 'real' ? 'The game’s own 2D screens and engine, invented content.' : 'A faithful stand-in: the real screen needs its room or socket.'}</p>
      <ul className="mt-3 flex list-disc flex-col gap-1.5 pl-4 text-xs leading-snug text-white/85">
        {entry.stage.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
      <h3 className="mt-4 text-[11px] font-extrabold uppercase text-white/55">Play a moment</h3>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {[
          ['Walk-on', () => cue.onIntro()],
          ['Your turn', () => cue.onTurn(0)],
          ['Correct', () => cue.onCorrect(0)],
          ['Miss', () => cue.onMiss(0)],
          ['Score', () => cue.onScore(0)],
          ['Lineup', () => cue.onLineup(0)],
          ['You win', () => cue.onWin(0)],
          ['Rival wins', () => cue.onWin(Math.min(1, seats.length - 1))],
          ['Reset', () => cue.onReset()],
        ].map(([label, run]) => (
          <button key={label as string} type="button" onClick={run as () => void} className="rounded-full bg-white/10 px-3 py-1 text-[11px] font-bold hover:bg-white/20">
            {label as string}
          </button>
        ))}
      </div>
    </aside>
  );

  return (
    <div data-stage-game={entry.id}>
      <MatchStage seats={seats} cue={cue} tier={tier} column={entry.column ?? 448} band={entry.band ?? 128} clearBody={entry.clearBody} meter={meter} onTier={setShownTier} header={header} overlay={overlay} theme={mine.theme} scene={scene} shot={shot}>
        <entry.Body key={entry.id} cue={cue} locale={locale} seats={seats} setSeats={setSeats} setScene={setScene} shot={shot} />
      </MatchStage>
    </div>
  );
}

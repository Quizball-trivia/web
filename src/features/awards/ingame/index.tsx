'use client';

/**
 * /dev/awards?tab=ingame — how the season honours look to OTHER players: in Quiz Match, Tic Tac Toe, Darts 501,
 * Tenable, the search and leaderboard, the Party Quiz lobby, next season's Shmanini album, the Hall of Fame and the
 * Beat the Champion daily. Each scene is a phone-sized copy of the real screen, with or without the honours.
 */

import { useState, useSyncExternalStore, type ComponentType } from 'react';
import { MotionConfig } from 'motion/react';
import { cn } from '@/lib/utils';
import { AlbumScene } from './scenes/AlbumScene';
import { ChampionScene } from './scenes/ChampionScene';
import { DartsScene } from './scenes/DartsScene';
import { HallOfFameScene } from './scenes/HallOfFameScene';
import { ListsScene } from './scenes/ListsScene';
import { LobbyScene } from './scenes/LobbyScene';
import { QuizMatchScene } from './scenes/QuizMatchScene';
import { TenableScene } from './scenes/TenableScene';
import { TttScene } from './scenes/TttScene';
import { Compare, Scene, type Mode } from './shared';

const SCENES: { title: string; sub: string; items: string[]; Body: ComponentType<{ on: boolean }> }[] = [
  {
    title: 'Quiz Match · kick-off',
    sub: 'Your rival is last season’s Golden Ball: the one showdown screen every game uses, with each side’s stadium, ball, card, title and award.',
    items: ['The shared showdown template (every game)', 'Their figure holds the Golden Ball trophy', 'Engraved Golden Ball frame + title', 'Golden Ball S3 award chip'],
    Body: QuizMatchScene,
  },
  {
    title: 'Tic Tac Toe · a GOAT across the board',
    sub: 'The board’s lines turn gold when the GOAT plays; the squares keep both seats’ colours.',
    items: ['Golden Grid lines (between squares only)', 'GOAT stamp on their seat card'],
    Body: TttScene,
  },
  {
    title: 'Darts 501 · the GOAT takes the leg',
    sub: 'Their throws land as golden darts; the leg-end card stays in their seat colour and carries the stamp.',
    items: ['Golden Darts and flights', 'GOAT stamp on the leg-end card', 'Last season’s Season Cup holder, holding the cup'],
    Body: DartsScene,
  },
  {
    title: 'Tenable · the Golden Board',
    sub: 'With a GOAT at the table the tower is set in their gold. Slots keep the finders’ colours.',
    items: ['Golden Board around the tower', 'GOAT stamp on their seat'],
    Body: TenableScene,
  },
  {
    title: 'Search card and leaderboard rows',
    sub: 'Small marks after the name: the three highest, then “+N” (the rest are on the profile). Results show their real trophy, small; during-season awards their own mark. Computer seats never have any.',
    items: ['Golden Ball', 'Season Cup', 'GOAT ×3', '+N'],
    Body: ListsScene,
  },
  {
    title: 'Party Quiz lobby',
    sub: 'A friend who played every day of the season, and made the Team of the Season.',
    items: ['Ever-present armband on the arm', 'Team of the Season frame'],
    Body: LobbyScene,
  },
  {
    title: 'Next season’s album · Legends of Season 3',
    sub: 'Season 4’s Shmanini album opens with last season’s winners drawn as stickers. Everyone collects them.',
    items: ['A sticker per winner: avatar, nickname, award, season'],
    Body: AlbumScene,
  },
  {
    title: 'Hall of Fame',
    sub: 'Results only, one page per season, kept for ever: the Ball podium, 10 Season Cups, the positional awards, the special cups, the Team of the Season, and the era.',
    items: ['Ball podium', 'Season Cups ×10', 'Boots · Glove · Playmaker · The Wall', 'Challenger Cup · Nations Globe · Breakthrough', 'Team of the Season', 'Ball of the Era · S3–S6'],
    Body: HallOfFameScene,
  },
  {
    title: 'Daily · Beat the Champion',
    sub: 'A computer boss in last season’s Golden Ball’s look, clearly labelled. The honour is credited, never worn by the bot.',
    items: ['Boss label', 'Golden Ball credit line'],
    Body: ChampionScene,
  },
];

const MODES: { id: Mode; label: string }[] = [
  { id: 'with', label: 'With honours' },
  { id: 'without', label: 'Without' },
  { id: 'both', label: 'Side by side' },
];

const NO_SUBSCRIBE = () => () => {};

export function InGameTab() {
  const [mode, setMode] = useState<Mode>('with');
  // Client only: the figures' generated ids and the local loadout differ between the server render and the browser.
  const mounted = useSyncExternalStore(NO_SUBSCRIBE, () => true, () => false);
  if (!mounted) return null;
  return (
    <MotionConfig reducedMotion="user">
      <div className="px-3 pb-16 sm:px-6" data-awards-ingame={mode}>
        <div data-awards-toolbar className="sticky top-[45px] z-40 -mx-3 border-b border-white/10 bg-surface-page px-3 py-2 sm:-mx-6 sm:px-6">
          <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-2">
            <p className="mr-auto text-xs font-semibold text-white/60">What other players see</p>
            <div className="flex rounded-full bg-white/10 p-0.5" role="radiogroup" aria-label="Show honours">
              {MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  role="radio"
                  aria-checked={mode === m.id}
                  onClick={() => setMode(m.id)}
                  className={cn('rounded-full px-3 py-1 text-[11px] font-extrabold uppercase', mode === m.id ? (m.id === 'with' ? 'bg-[#D4AF37] text-[#14213D]' : 'bg-white text-surface-page') : 'text-white/70 hover:text-white')}
                  data-honours-mode={m.id}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>
        </div>
        <p className="mx-auto mt-4 max-w-5xl text-sm text-white/65">
          Invented players and clubs. Honours are earned only, members only, and bots never hold one. The honour always sits behind the game&rsquo;s own seat colours and never on an answer.
        </p>
        {SCENES.map((s, i) => (
          <Scene key={s.title} n={i + 1} title={s.title} sub={s.sub} items={s.items.map((on) => ({ on }))}>
            <Compare mode={mode} render={(on) => <s.Body on={on} />} />
          </Scene>
        ))}
      </div>
    </MotionConfig>
  );
}

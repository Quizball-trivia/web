'use client';

/**
 * Showdown v2: the one VS intro before any match against another player (`gameMode` names the game). Five designs,
 * each with a wide and a phone layout. The art shows the cosmetics (figure in its stance, kit, ball, stadium, frame);
 * the text is short: name and flag, club, the rank in this game ("GOAT · 3,780 RP"),
 * title, special award, three badges, form, ping and the game mode. All in by about 3.5 s.
 *
 *   a  Stadium panorama: each half its stadium drawn wide, the frame as the half's thick border, a lower third.
 *   b  TV line-up: one wide stadium, the stands in each side's colours, figures across the centre circle.
 *   c  Tunnel walk-out: out of the tunnel toward the camera, frames hung as banners, info boards.
 *   d  Framed cards: one framed card per player, the scene inside the frame's opening.
 *   e  Face-off poster: two big figures in their stances, each before their own stadium, split on a diagonal.
 *   f  Face-off in Kick Off's 3D stadium: big text on top (country, club, rank, achievements), the players below.
 *
 * `variant` 'auto' picks the layout from the showdown's own measured width (not the window's). The app's background
 * is behind every design. `onComplete` fires after 5 s.
 */

import { useEffect, useRef, type ComponentProps, type ReactNode } from 'react';
import type { ShowdownScreen } from '@/components/ShowdownScreen';
import { useLocale } from '@/contexts/LocaleContext';
import { useUserPreferences } from '@/lib/preferences/userPreferences';
import { useRealtimeConnectionHealth } from '@/lib/realtime/connection-health';
import { cn } from '@/lib/utils';
import { DesignA } from './designA';
import { DesignB } from './designB';
import { DesignC } from './designC';
import { DesignD } from './designD';
import { DesignE } from './designE';
import { DesignF } from './designF';
import type { ShowdownLoadout } from './loadout';
import { AppBackground, UnitCtx, layoutFor, unitFor, useBoxSize, useSide, type Design, type DesignProps, type Layout, type MobilePanel, type PlayerInfo } from './parts';

type V1Props = ComponentProps<typeof ShowdownScreen>;

const DESIGN_VIEWS = { a: DesignA, b: DesignB, c: DesignC, e: DesignE, f: DesignF } satisfies Record<Exclude<Design, 'd'>, (p: DesignProps) => ReactNode>;

export interface ShowdownV2Props extends Omit<V1Props, 'renderCharacter'> {
  playerLoadout?: ShowdownLoadout;
  opponentLoadout?: ShowdownLoadout;
  /** What is about to be played: "Quiz Match · Ranked", "Darts 501", "Tic Tac Toe". */
  gameMode?: string;
  /** Which design (default d, the framed cards). */
  design?: Design;
  /** Phones: where the info panel sits (default strip). */
  mobilePanel?: MobilePanel;
  /** Design a: what the match is worth, by the VS. */
  stakes?: ReactNode;
  /** A game without ranks: no tier, Elo or placement on either side, and no "Ranked"/"Friendly" in the game line. */
  rankless?: boolean;
}

export function ShowdownV2({
  playerUsername, playerAvatar, opponentUsername, opponentAvatar, matchType, onComplete, playerInfo, opponentInfo,
  playerLoadout = {}, opponentLoadout = {}, gameMode, wrapperClassName = 'h-dvh', variant = 'auto', design = 'd', mobilePanel = 'strip', stakes, rankless = false,
}: ShowdownV2Props) {
  const { t } = useLocale();
  const { pingIndicatorEnabled } = useUserPreferences();
  const health = useRealtimeConnectionHealth();
  const [ref, box] = useBoxSize<HTMLDivElement>();
  // One timer per showdown, also under a parent that redraws all the time.
  const complete = useRef(onComplete);
  useEffect(() => { complete.current = onComplete; }, [onComplete]);
  useEffect(() => {
    const timer = setTimeout(() => complete.current(), 5000);
    return () => clearTimeout(timer);
  }, []);

  const layout: Layout | null = variant === 'auto' ? (box ? layoutFor(box.w, box.h) : null) : variant;
  const playerPing = playerInfo?.pingMs ?? health.rttMs;
  const noRank = rankless ? { tier: undefined, rankPoints: undefined, placement: undefined } : {};
  const youInfo: PlayerInfo = { ...playerInfo, ...noRank, username: playerUsername, avatar: playerAvatar, pingMs: playerPing };
  const themInfo: PlayerInfo = { ...opponentInfo, ...noRank, username: opponentUsername, avatar: opponentAvatar, pingMs: opponentInfo?.pingMs ?? null };
  const you = useSide(youInfo, playerLoadout, 'you', pingIndicatorEnabled, gameMode);
  const them = useSide(themInfo, opponentLoadout, 'opponent', pingIndicatorEnabled, gameMode);
  const ranked = matchType === 'ranked';
  const pingLabel = t('showdown.pingLabel');
  // The phone layout in a wide box keeps a phone's width, centred.
  const w = box ? (layout === 'vertical' ? Math.min(box.w, 520) : box.w) : 0;
  const u = box && layout ? unitFor(layout, w, box.h) : 1;
  const Other = design === 'd' ? null : DESIGN_VIEWS[design];

  return (
    <div ref={ref} className={cn('relative overflow-hidden bg-surface-page font-poppins', wrapperClassName)} data-showdown-v2={layout ?? 'measuring'} data-design={design}>
      <AppBackground />
      {box && layout && (
        <UnitCtx.Provider value={u}>
          {/* The scene is drawn left to right in every language; text inside keeps its own direction. */}
          <div dir="ltr" className={cn('relative h-full', layout === 'vertical' ? 'mx-auto w-full max-w-[520px]' : 'w-full')}>
            {design === 'f' ? <DesignF you={you} them={them} layout={layout} gameMode={gameMode} ranked={ranked && !rankless} plain={rankless} stakes={rankless ? undefined : stakes} pingLabel={pingLabel} w={w} h={box.h} mobilePanel={mobilePanel} />
              : Other ? <Other you={you} them={them} layout={layout} gameMode={gameMode} ranked={ranked} pingLabel={pingLabel} w={w} h={box.h} mobilePanel={mobilePanel} stakes={stakes} />
              : <DesignD youSide={you} themSide={them} you={youInfo} them={themInfo} playerLoadout={playerLoadout} opponentLoadout={opponentLoadout} layout={layout} gameMode={gameMode} ranked={ranked} showPing={pingIndicatorEnabled} pingLabel={pingLabel} w={w} h={box.h} />}
          </div>
        </UnitCtx.Provider>
      )}
    </div>
  );
}

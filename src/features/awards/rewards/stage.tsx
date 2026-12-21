'use client';

/**
 * A showdown-style still for the rewards tab (a dev composition, not the real ShowdownV2): your half of the VS intro
 * (stadium, lower stand, figure on its ball, the info panel with your card, name, marks and title) with any of the v3
 * rewards applied. Drawn at 640 × 480 and scaled to fit.
 */

import { FrameWindowFigure } from '@/features/flair/FrameWindowFigure';
import { StadiumArt } from '@/features/stadiums/art/StadiumArt';
import type { GoatGame } from '../catalog';
import { PageCrestFor, useCompletedPage } from '../ceremony/album';
import type { You } from '../ceremony/figure';
import { FramedYou, choiceById, refOf } from '../moments/frames';
import { Scaled } from '../moments/scaled';
import { GAME_COLOR } from '../profile/data';
import { KitCheck, RewardFigure, type Ball } from '../art/rewards/figure';
import { FinishedGroundArt } from '../art/rewards/ground';
import { BadgeEndQuilt, GoldenMark, LastSpaceFrame, NoZeroZero, RollCallLabel } from '../art/rewards/marks';

export interface StageOpts {
  ground?: 'floodlit' | 'finished';
  quilt?: boolean;
  ball?: Ball;
  threeEnds?: boolean;
  allTen?: boolean;
  tape?: boolean;
  frame?: 'tier' | 'last-space';
  sticker?: boolean;
  /** Golden marks beside your name. */
  marks?: GoatGame[];
  rollCall?: boolean;
  drawer?: boolean;
  crest?: boolean;
}

/** Your 3 GOAT games in the demo (the Treble's scarf). */
export const DEMO_TREBLE = ['darts-501', 'tenable', 'quiz-match'] as const satisfies readonly [GoatGame, GoatGame, GoatGame];
const TREBLE_COLORS = [GAME_COLOR[DEMO_TREBLE[0]], GAME_COLOR[DEMO_TREBLE[1]], GAME_COLOR[DEMO_TREBLE[2]]] as const;
const TIER = choiceById('tier:Legend')!;
const CARD_W = 104;

function Card({ o, you }: { o: StageOpts; you: You }) {
  const page = useCompletedPage();
  return (
    <div className="absolute" style={{ left: 330, top: 64, width: CARD_W, height: (CARD_W * 320) / 200 }} data-stage-card>
      {o.frame === 'last-space' ? (
        <>
          <LastSpaceFrame />
          <FrameWindowFigure frame={refOf(TIER, you.nick)} customization={you.look} cardWidth={CARD_W} />
        </>
      ) : (
        <FramedYou c={TIER} look={you.look} nick={you.nick} width={CARD_W} />
      )}
      {o.crest && (
        <div className="absolute -right-6 -top-4 w-[44px] rotate-[10deg]" data-stage-crest>
          <PageCrestFor page={page} className="w-full" />
        </div>
      )}
    </div>
  );
}

export function RewardStage({ o, you }: { o: StageOpts; you: You }) {
  return (
    <div className="relative h-[480px] w-[640px] overflow-hidden bg-[#15264C] font-poppins text-white" data-reward-stage>
      {o.ground === 'finished' ? <FinishedGroundArt /> : <StadiumArt id="floodlit" night animate={false} />}
      {o.quilt && (
        <div className="absolute" style={{ left: 60, top: 366, width: 520 }}>
          <BadgeEndQuilt className="w-full" />
        </div>
      )}
      <div className="absolute inset-x-0 bottom-0 h-[38px] bg-[#2F8A45]" />
      <div className="absolute" style={{ left: 54, top: 92, width: 216 }}>
        <RewardFigure look={you.look} threeEnds={o.threeEnds ? { games: DEMO_TREBLE, colors: TREBLE_COLORS } : undefined} allTen={o.allTen} tape={o.tape} ball={o.ball ?? 'plain'} className="w-full" />
      </div>
      <Card o={o} you={you} />
      {o.drawer ? (
        <div className="absolute" style={{ left: 446, top: 64, width: 180 }}>
          <KitCheck name={you.nick} animate className="!w-full" />
        </div>
      ) : (
        <div className="absolute" style={{ left: 446, top: 70, width: 184 }} data-stage-info>
          <div className="flex items-center gap-1.5">
            <p className="min-w-0 truncate text-[24px] font-extrabold uppercase leading-none">{you.nick}</p>
            {o.marks?.map((g) => <GoldenMark key={g} game={g} className="!size-7 shrink-0" />)}
          </div>
          {o.rollCall ? <RollCallLabel text="Name on the Shirt" className="mt-2 text-[11px]" /> : <p className="mt-2 text-[11px] font-bold uppercase tracking-[0.12em] text-white/60">Legend · 2840 RP</p>}
        </div>
      )}
      {o.sticker && (
        <div className="absolute" style={{ left: 470, top: 176, width: 130 }}>
          <NoZeroZero look={you.look} name={you.nick} className="!w-full" />
        </div>
      )}
    </div>
  );
}

/** The stage scaled to the width it gets. */
export function RewardStageFit({ o, you, maxH = 480 }: { o: StageOpts; you: You; maxH?: number }) {
  return (
    <Scaled w={640} h={480} maxH={maxH} className="rounded-[14px]">
      <RewardStage o={o} you={you} />
    </Scaled>
  );
}

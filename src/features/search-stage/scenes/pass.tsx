'use client';

import { useRef } from 'react';
import type { SceneProps, SearchScene } from '../SearchStage';
import { useSceneLoop } from '../stageApi';

/** Toward the opponent's spot, for pointing at him once he shows. */
const RIVAL_SPOT = { x: 1.05, y: 0.75 };

/**
 * The fallback: hide and seek with nobody leaving their spot. The opponent blinks out; you look round and phone him,
 * and his ringtone brings him back. Every other round you catch him (he facepalms); in between he reappears waving
 * and you facepalm.
 */
function PassProp({ api, running }: SceneProps) {
  const round = useRef(0);

  useSceneLoop(api, running, async (a) => {
    const caught = round.current % 2 === 1;
    a.show('rival', false);
    await a.wait(450);
    a.emote('me', '?', 1300);
    await a.act('me', 'look', { ms: 1600 });

    a.ball('me', 'hidden');
    const call = a.act('me', 'phone', { ms: 1700 });
    a.emote('me', '…', 800);
    await a.wait(650);
    a.emote('rival', '♪', 1100);
    await a.wait(300);
    a.show('rival', true);
    await call;
    a.ball('me', 'feet');

    if (caught) {
      a.emote('me', '!', 800);
      await a.act('me', 'point', { at: RIVAL_SPOT, ms: 650 });
      a.emote('rival', '!!', 1000);
      void a.act('rival', 'facepalm', { ms: 1200 });
      a.emote('me', '★', 1100);
      a.cheer('me', 1200);
      await a.wait(1300);
    } else {
      void a.act('rival', 'wave', { ms: 1300 });
      await a.wait(400);
      a.emote('me', '?!', 1000);
      await a.act('me', 'facepalm', { ms: 1100 });
    }
    await a.wait(300);
    round.current += 1;
  });
  return <div className="aspect-[4/3] w-full" />;
}

export const passScene: SearchScene = { Prop: PassProp };

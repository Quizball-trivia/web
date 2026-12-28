'use client';

import { useEffect, useEffectEvent, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AvatarPreview } from '@/components/AvatarPreview';
import { usePrefersReducedMotion } from '@/features/card-animations/CardFigure';
import { EmoteBubble } from '@/features/emotes/EmoteBubble';
import { EMOTE_SETS, isEmoteFace, type Emote, type EmoteSetId } from '@/features/emotes/emotes';
import { useSceneKit } from '@/features/zone-match/dark-arts/host/useSceneKit';
import { useWebGL } from '@/features/zone-match/zoneMatch3d.webgl';
import type { AvatarCustomization } from '@/types/game';
import { cn } from '@/lib/utils';
import { clipOf, timingOf, type ToxicArt } from './catalog';
import { ToxicClip } from './ToxicClip';

export type ToxicShow = { kind: 'art'; id: ToxicArt } | { kind: 'emotes'; id: EmoteSetId };

const COLORS: { you: [string, string]; them: [string, string] } = { you: ['#1CB0F6', '#FFFFFF'], them: ['#FF4B4B', '#FFFFFF'] };
/** Who it is done to: the red side, as in the recorded clips. */
const RIVAL: AvatarCustomization = { skin: 'skin_male_black', jersey: 'jersey_red', hair: 'hair_curly_crop' };
/** A pause on the last picture before it plays again (s). */
const HOLD = 0.7;

/**
 * What the buyer gets, done by the buyer's own player: the game's real 3D scene (the recorded clip where there is no
 * WebGL, and until the scene is ready), or a set's emotes one after another. Plays over and over; `onDone` instead when
 * given: once each, then the caller shows the next. Fills its box.
 */
export function ToxicStage({ show, customization, onDone, className }: { show: ToxicShow; customization: AvatarCustomization; onDone?: () => void; className?: string }) {
  return (
    <div className={cn('relative size-full overflow-hidden bg-black', className)} data-toxic-stage={show.id}>
      {/* The scene stays mounted under the emotes: a canvas is not made again for every item looked at. */}
      <ArtStage id={show.kind === 'art' ? show.id : null} customization={customization} onDone={onDone} />
      {show.kind === 'emotes' && <EmoteStage key={show.id} id={show.id} customization={customization} onDone={onDone} />}
    </div>
  );
}

function ArtStage({ id, customization, onDone }: { id: ToxicArt | null; customization: AvatarCustomization; onDone?: () => void }) {
  const webgl = useWebGL();
  const reduce = usePrefersReducedMotion();
  const kit = useSceneKit(webgl === true && !reduce && id !== null);
  const [ready, setReady] = useState(false);
  const [round, setRound] = useState(0);
  const [up, setUp] = useState(false);
  const live = kit !== null && ready;
  const over = useEffectEvent(() => { if (onDone) onDone(); else setRound((n) => n + 1); });
  const start = useEffectEvent((art: ToxicArt) => {
    if (!kit) return;
    const { length, rate } = timingOf(art);
    kit.host.play({
      key: `store:${art}:${round}`, art, dir: 1, rate, at: kit.host.clock(), length: length + HOLD + 1, score: [1, 0],
      scorer: { name: '', look: customization, color: COLORS.you[0] }, victim: { name: '', look: RIVAL, color: COLORS.them[0] },
    });
    setUp(true);
  });
  useEffect(() => {
    if (!id) return;
    if (live) start(id);
    // Without the scene its clip plays, and the row moves on just the same.
    else if (webgl === true && !reduce) return;
    const timer = window.setTimeout(() => over(), (timingOf(id).length + HOLD) * 1000);
    return () => window.clearTimeout(timer);
  }, [id, live, round, webgl, reduce]);
  useEffect(() => { if (id === null) kit?.host.stop(); }, [id, kit]);
  return (
    <>
      {id && !(live && up) && <ToxicClip id={id} className="absolute inset-0" />}
      {kit && <div className={cn('absolute inset-0', !(live && up) && 'opacity-0')} data-toxic-scene={live && up ? 'on' : 'waiting'}><kit.SceneTheatre host={kit.host} colors={COLORS} zoom={1.18} onReady={() => setReady(true)} /></div>}
    </>
  );
}

function EmoteStage({ id, customization, onDone }: { id: EmoteSetId; customization: AvatarCustomization; onDone?: () => void }) {
  const kinds: readonly Emote[] = EMOTE_SETS[id];
  const reduce = usePrefersReducedMotion();
  const [at, setAt] = useState(0);
  const over = useEffectEvent(() => { if (at + 1 >= Math.min(kinds.length, 6) && onDone) onDone(); else setAt((n) => (n + 1) % kinds.length); });
  useEffect(() => {
    const timer = window.setTimeout(() => over(), reduce ? 2_600 : 1_700);
    return () => window.clearTimeout(timer);
  }, [at, reduce]);
  const kind = kinds[at]!;
  return (
    <div className="absolute inset-0 [container-type:size]" data-emote-stage={kind}>
      {/* eslint-disable-next-line @next/next/no-img-element -- a still of the game, as the ground the two stand on. */}
      <img src={clipOf('kickme').still} alt="" className="absolute inset-0 size-full scale-150 object-cover opacity-40 blur-md" draggable={false} />
      <span className="absolute bottom-[-22%] left-[3%] w-[62cqmin]"><AvatarPreview customization={customization} width="100%" /></span>
      <span className="absolute inset-x-0 top-[9%] flex justify-center">
        <AnimatePresence mode="wait">
          <motion.span key={kind} className="block" style={{ transformOrigin: '20% 100%' }} initial={reduce ? false : { scale: 0.2, x: -50, y: 50, rotate: -10 }} animate={{ scale: 1, x: 0, y: 0, rotate: 0 }} exit={{ opacity: 0, y: -16, transition: { duration: 0.12 } }} transition={{ type: 'spring', stiffness: 380, damping: 17 }}>
            <EmoteBubble kind={kind} size={isEmoteFace(kind) ? 200 : 185} />
          </motion.span>
        </AnimatePresence>
      </span>
    </div>
  );
}

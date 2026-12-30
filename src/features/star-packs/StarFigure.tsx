"use client";

import { useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";

import { AvatarPreview } from "@/components/AvatarPreview";
import { kitOf, usePrefersReducedMotion } from "@/features/card-animations/CardFigure";
import { celebrationOf } from "@/features/locker-games/items";
import { StadiumPhoto } from "@/features/stadiums/StadiumPhoto";
import { AvatarFullBody, applyFullBodyPose, type FullBodyEls } from "@/features/zone-match/AvatarFullBody";
import { FULL_GROUND, FULL_H, FULL_W } from "@/features/zone-match/zoneMatch.fullBody";
import { ballImage } from "@/features/zone-match/zoneMatch.ballSkin";
import { cn } from "@/lib/utils";
import type { AvatarCustomization } from "@/types/game";
import { starItemId, type StarPack } from "./catalog";
import { starLook } from "./look";

type Skin = AvatarCustomization["skin"];
interface Show { pack: StarPack; shirt: number; /** The viewer's own. */ skin?: Skin }

/** Between two rounds of the celebration (s). */
const PAUSE = 0.6;
/** Where a celebration's still picture is taken, as a share of its length: its middle, or the moment that says it best. */
const STILL: Partial<Record<string, number>> = { backflip: 0.36, siu: 0.55, samba: 0.35, fistpump: 0.38, wave: 0.49, keeper: 0.41, aeroplane: 0.4 };

/** The star in the pack's look doing its celebration: over and over while `playing`, else its best moment. */
export function StarCelebration({ pack, shirt, skin, playing = false, className }: Show & { playing?: boolean; className?: string }) {
  const calm = usePrefersReducedMotion();
  const live = playing && !calm;
  const move = useMemo(() => celebrationOf(starItemId(pack)), [pack]);
  const look = useMemo(() => starLook(pack, shirt, skin), [pack, shirt, skin]);
  const kit = useMemo(() => kitOf(look), [look]);
  const [els, setEls] = useState<FullBodyEls | null>(null);
  const onEls = useCallback((next: FullBodyEls) => setEls(next), []);
  const figure = useRef<HTMLDivElement>(null);
  const shade = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    if (!els) return;
    // One that runs in from the side fades between rounds; one on the spot goes round without a break.
    const runsIn = move.frame(0).shift !== 0;
    const show = (t: number) => {
      const f = move.frame(Math.min(t, move.length));
      applyFullBodyPose(els, f.body);
      const seen = live && runsIn ? Math.min(1, t / 0.18, Math.max(0, (move.length + PAUSE - t) / 0.18)) : 1;
      if (figure.current) {
        figure.current.style.transform = `translate(${f.shift.toFixed(1)}%, ${(-f.lift).toFixed(1)}%) rotate(${f.tilt.toFixed(1)}deg) rotateY(${f.spin.toFixed(0)}deg)`;
        figure.current.style.opacity = seen.toFixed(2);
      }
      if (shade.current) shade.current.style.opacity = (seen * (1 - Math.min(0.6, Math.max(0, f.lift) / 60))).toFixed(2);
    };
    if (!live) {
      show(move.length * (STILL[pack.move] ?? 0.5));
      return;
    }
    let raf = 0;
    const start = performance.now();
    const tick = () => {
      raf = requestAnimationFrame(tick);
      show(((performance.now() - start) / 1000) % (move.length + PAUSE));
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, [els, move, live, pack.move]);

  return (
    <div className={className} style={{ aspectRatio: `${FULL_W} / ${FULL_H}` }} data-star-celebration={pack.id}>
      <span ref={shade} className="absolute left-[20%] h-[4%] w-[60%] rounded-[50%] bg-black/40" style={{ top: `${FULL_GROUND * 100 - 2}%` }} aria-hidden />
      <div ref={figure} className="absolute inset-0" style={{ transformOrigin: `50% ${(FULL_GROUND * 100).toFixed(1)}%` }}>
        <AvatarFullBody customization={look} kit={kit} onEls={onEls} movingArms="auto" style={{ height: "100%" }} />
      </div>
    </div>
  );
}

/** The pack's whole picture, filling its (relative) box: the star on the pitch of their night with their ball. `live`: celebrating. */
export function StarScene({ pack, shirt, skin, live = false, wide = false }: Show & { live?: boolean; wide?: boolean }) {
  return (
    <span className="absolute inset-0 block overflow-hidden [container-type:size]" aria-hidden>
      <StadiumPhoto id={starItemId(pack)} size={wide ? "wide" : "card"} className="object-[50%_62%]" />
      <span className="absolute inset-0 bg-linear-to-b from-black/10 via-transparent to-black/25" />
      <span className="absolute bottom-[3%] left-1/2 block h-[min(80cqh,112cqw)] -translate-x-1/2" style={{ aspectRatio: `${FULL_W} / ${FULL_H}` }}>
        {live
          ? <StarCelebration key={pack.id} pack={pack} shirt={shirt} skin={skin} playing className="absolute inset-0" />
          : <StarStanding pack={pack} shirt={shirt} skin={skin} className="absolute bottom-0 left-1/2 -translate-x-1/2" />}
        {/* eslint-disable-next-line @next/next/no-img-element -- a small static picture. */}
        <img src={ballImage(starItemId(pack))} alt="" draggable={false} className="absolute -bottom-[0.5%] left-[88%] w-[21%]" />
      </span>
    </span>
  );
}

/** The star standing in the pack's look. */
export function StarStanding({ pack, shirt, skin, className }: Show & { className?: string }) {
  const look = useMemo(() => starLook(pack, shirt, skin), [pack, shirt, skin]);
  return <span className={cn("block w-[82%]", className)}><AvatarPreview customization={look} width="100%" fullBody /></span>;
}

/** A small card's backdrop: the pack's two colours, cut on the slant. */
export function StarBackdrop({ pack, number }: { pack: StarPack; number?: number }) {
  const [a, b] = pack.colors.map((hex) => `color-mix(in srgb, ${hex} 78%, #0b1b3f)`);
  return (
    <span className="absolute inset-0 overflow-hidden" style={{ background: `linear-gradient(155deg, ${a} 0 54%, ${b} 54%)` }} aria-hidden>
      {number !== undefined && <span className="absolute inset-x-0 top-[-6%] text-center font-poppins text-[110px] font-extrabold leading-none tracking-tighter text-white/15">{number}</span>}
    </span>
  );
}

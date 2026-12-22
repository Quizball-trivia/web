"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { AvatarPreview } from "@/components/AvatarPreview";
import { FIGURE_ASPECT } from "@/components/AvatarFigure";
import { BALL_SHADE, CardRig, headTopOf, useOnScreen, usePrefersReducedMotion, type CardRigApi } from "@/features/card-animations/CardFigure";
import { BALL_R, type P } from "@/features/card-animations/moves";
import { RIG_BOTTOM, RIG_LEFT, RIG_WIDTH } from "@/features/card-animations/rigBox";
import { onFigureFrame } from "@/features/card-animations/ticker";
import { FULL_H, FULL_W } from "@/features/zone-match/zoneMatch.fullBody";
import type { AvatarCustomization } from "@/types/game";
import { AT_EASE, SHOWS, TAKE, mixBody, showAt, type ShowBall, type ShowFrame } from "./juggle";

/** The ball's way home when the pointer leaves (s). */
const HOME = 0.42;

/**
 * The bundle card's player. `on`: takes the ball off the pack ([data-pack-ball] in the same [data-store-bundle]) and
 * juggles it until told to stop or scrolled away, then puts it back. The card carries data-ball-out while the ball is
 * away. `able`: false (sold, not for sale) drops everything at once, as reduced motion does.
 */
export function Juggler({ customization, ball, on, able = true, show = 0, width }: { customization: AvatarCustomization; ball: string | null; on: boolean; able?: boolean; show?: number; width: string }) {
  const reduce = usePrefersReducedMotion();
  const [box, setBox] = useState<HTMLElement | null>(null);
  const onScreen = useOnScreen(box);
  const may = able && !reduce && ball !== null;
  const want = may && on && onScreen;
  const [playing, setPlaying] = useState(false);
  if (want && !playing) setPlaying(true);
  if (!may && playing) setPlaying(false);
  const [rig, setRig] = useState<CardRigApi | null>(null);
  const onRig = useCallback((api: CardRigApi | null) => setRig(api), []);
  const headTop = useMemo(() => headTopOf(customization), [customization]);
  const wanted = useRef(want);
  const stage = useRef<HTMLSpanElement>(null);
  const orb = useRef<HTMLSpanElement>(null);

  useEffect(() => { wanted.current = want; }, [want]);

  useEffect(() => {
    const box = stage.current;
    const el = orb.current;
    const card = box?.closest<HTMLElement>("[data-store-bundle]");
    const source = [...(card?.querySelectorAll<HTMLElement>("[data-pack-ball]") ?? [])].at(-1);
    if (!rig || !box || !el || !card || !source) return;

    /** The pack's ball now, in the figure's units (the pack tilts under the pointer). */
    const onPack = (): { at: P; scale: number } => {
      const s = box.getBoundingClientRect();
      const b = source.getBoundingClientRect();
      const unit = s.width / FULL_W;
      return { at: [(b.left + b.width / 2 - s.left) / unit, (b.top + b.height / 2 - s.top) / unit], scale: (source.offsetWidth / box.offsetWidth) * (FULL_W / (2 * BALL_R)) };
    };
    let pack = onPack();
    let t = 0;
    let last = -1;
    let turned = 0;
    let previous: ShowFrame | null = null;
    let leaving: { at: number; taken: boolean; body: ShowFrame["body"]; ball: ShowBall } | null = null;

    const draw = (frame: ShowFrame["body"], b: ShowBall, away: boolean) => {
      rig.apply({ ...frame, ball: { x: 0, y: 0, rot: 0, behind: false, opacity: 0 } });
      card.toggleAttribute("data-ball-out", away);
      el.style.visibility = away ? "visible" : "hidden";
      el.style.zIndex = b.behind ? "0" : "2";
      el.style.transform = `translate(${((b.x / BALL_R - 1) * 50).toFixed(1)}%, ${((b.y / BALL_R - 1) * 50).toFixed(1)}%) scale(${b.scale.toFixed(3)}) rotate(${turned.toFixed(0)}deg)`;
    };
    const stop = onFigureFrame((ms) => {
      const dt = last < 0 ? 0 : Math.min(0.05, (ms - last) / 1000);
      last = ms;
      const taken = t >= TAKE;
      t += dt;
      if (!wanted.current && !leaving && previous) leaving = { at: t, taken, body: previous.body, ball: previous.ball };
      if (leaving) {
        const u = Math.min(1, (t - leaving.at) / HOME);
        const k = u * u * (3 - 2 * u);
        const home = onPack();
        const { ball: from } = leaving;
        const away = u < 1 && leaving.taken;
        turned -= dt * 300;
        draw(mixBody(leaving.body, AT_EASE, k), { ...from, behind: false, scale: from.scale + (home.scale - from.scale) * k, x: from.x + (home.at[0] - from.x) * k, y: from.y + (home.at[1] - from.y) * k - 160 * Math.sin(Math.PI * u) }, away);
        if (u < 1) return;
        leaving = null;
        previous = null;
        t = 0;
        turned = 0;
        if (!wanted.current) setPlaying(false);
        return;
      }
      if (t < TAKE) pack = onPack();
      const frame = showAt(t, SHOWS[show % SHOWS.length]!, pack, headTop);
      turned += frame.ball.rot - (previous?.leg === frame.leg ? previous.ball.rot : 0);
      previous = frame;
      draw(frame.body, frame.ball, t >= TAKE);
    });
    return () => {
      stop();
      card.removeAttribute("data-ball-out");
    };
  }, [rig, headTop, show]);

  return (
    <span ref={setBox} className="relative block" style={{ width, aspectRatio: FIGURE_ASPECT }} data-juggling={playing || undefined}>
      {/* Both stand alike: the still one stays until the moving one is posed. */}
      <span className="absolute inset-0 block" style={{ visibility: playing && rig ? "hidden" : undefined }}><AvatarPreview customization={customization} fullBody width="100%" /></span>
      {playing && (
        <span className="absolute inset-0 isolate block">
          <span className="absolute inset-0 z-[1] block"><CardRig customization={customization} withBall={false} onRig={onRig} /></span>
          <span ref={stage} className="pointer-events-none absolute" style={{ width: `${RIG_WIDTH * 100}%`, left: `${RIG_LEFT * 100}%`, bottom: `${RIG_BOTTOM * 100}%`, aspectRatio: `${FULL_W} / ${FULL_H}`, zIndex: "auto" }}>
            <span ref={orb} className="absolute left-0 top-0 block aspect-square" style={{ width: `${((2 * BALL_R) / FULL_W) * 100}%`, visibility: "hidden" }}>
              <span className="absolute inset-0 rounded-full" style={BALL_SHADE} />
              {/* eslint-disable-next-line @next/next/no-img-element -- the pack's own ball picture, already loaded. */}
              {ball && <img src={ball} alt="" draggable={false} className="relative size-full" />}
            </span>
          </span>
        </span>
      )}
    </span>
  );
}

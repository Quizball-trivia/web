"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";

import { BALL_ART_FILL, BALL_SHADE, BALL_SRC, usePrefersReducedMotion, type CardRigApi } from "@/features/card-animations/CardFigure";
import { onFigureFrame } from "@/features/card-animations/ticker";
import { HOME_FACING, planPodiumPlay, podiumIdle, type Facings, type PodiumFrame, type PodiumLayout, type PodiumSequence, type Rank } from "../podiumPlay";

/** Standing about between two plays (s). */
const IDLE_GAP_S: [number, number] = [1.2, 3.2];
/** The very first play waits a little less. */
const FIRST_PLAY_S: [number, number] = [1.2, 2.4];
/** The idle pose's frame interval (ms). */
const IDLE_FRAME_MS = 48;
/** The figures' rigs carry no ball of their own: this frame keeps theirs off. */
const NO_BALL = { x: -999, y: -999, rot: 0, behind: false, opacity: 0 };

const between = ([min, max]: [number, number]) => min + Math.random() * (max - min);

function measure(layer: HTMLElement, ranks: Rank[], headTop: Partial<Record<Rank, number>>): PodiumLayout | null {
  const scene = layer.parentElement;
  if (!scene) return null;
  const origin = layer.getBoundingClientRect();
  const out: PodiumLayout = { figures: {}, blocks: {}, headTop };
  for (const rank of ranks) {
    const figure = scene.querySelector<HTMLElement>(`[data-podium-figure="${rank}"] [data-podium-body]`)?.getBoundingClientRect();
    const block = scene.querySelector<HTMLElement>(`[data-podium-block="${rank}"]`)?.getBoundingClientRect();
    if (!figure?.width || !block?.width) continue;
    out.figures[rank] = { left: figure.left - origin.left, top: figure.top - origin.top, w: figure.width, h: figure.height };
    out.blocks[rank] = { left: block.left - origin.left, right: block.right - origin.left, top: block.top - origin.top };
  }
  return out.figures[1] ? out : null;
}

/** Where playback is (kept across pauses: off screen, hidden tab). */
interface Playback {
  clock: number;
  seq: PodiumSequence | null;
  start: number;
  nextAt: number;
  facing: Facings;
  rot: number;
  /** The layout the current play was planned for. */
  layout: PodiumLayout | null;
}

/**
 * Season 3 podium play: the top three on the full-body rig (each on its own block, wearing its own look), #1 juggling
 * and passing to #2 or #3, who controls it, does a trick and plays it back (podiumPlay). This layer drives the three
 * rigs and draws the one ball. Still with reduced motion; paused while the podium is off screen or the tab hidden.
 */
export function PodiumRally({ ranks, rigs, headTop }: { ranks: Rank[]; rigs: Partial<Record<Rank, CardRigApi>>; headTop: Partial<Record<Rank, number>> }) {
  const layerRef = useRef<HTMLDivElement | null>(null);
  const ballRef = useRef<HTMLDivElement | null>(null);
  const spinRef = useRef<HTMLDivElement | null>(null);
  const ballSize = useRef(-1);
  const reduce = usePrefersReducedMotion();
  const [active, setActive] = useState(false);
  const [layout, setLayout] = useState<PodiumLayout | null>(null);
  const playback = useRef<Playback>({ clock: 0, seq: null, start: 0, nextAt: between(FIRST_PLAY_S), facing: { ...HOME_FACING }, rot: 0, layout: null });
  const rankKey = ranks.join(",");
  const headKey = ranks.map((rank) => headTop[rank] ?? "").join(",");
  const ready = ranks.every((rank) => rigs[rank]);
  // Read at each frame: a figure that remounts (another player on that step) hands over a new rig.
  const rigsRef = useRef(rigs);
  rigsRef.current = rigs;

  // Measured again (and the play started over) when the podium changes size, e.g. crossing the phone/desktop breakpoint.
  useEffect(() => {
    const layer = layerRef.current;
    const scene = layer?.parentElement;
    if (!layer || !scene) return;
    const update = () => setLayout(measure(layer, ranks, headTop));
    update();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(update);
    observer.observe(scene);
    return () => observer.disconnect();
    // `ranks` and `headTop` are read through their keys.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rankKey, headKey]);

  // Only play while the podium is on screen and the tab is visible.
  useEffect(() => {
    const layer = layerRef.current;
    if (!layer || typeof IntersectionObserver === "undefined") return;
    let onScreen = false;
    const update = () => setActive(onScreen && document.visibilityState === "visible");
    const observer = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      update();
    }, { threshold: 0.1 });
    observer.observe(layer.parentElement ?? layer);
    document.addEventListener("visibilitychange", update);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  useEffect(() => {
    const layer = layerRef.current;
    if (!layer || !layout || !ready) return;
    const scene = layer.parentElement;
    const turns: Partial<Record<Rank, HTMLElement | null>> = {};
    const turnOf = (rank: Rank) => {
      // Still that step's figure? (Players swapping steps keep their elements, which carry the new rank.)
      const kept = turns[rank];
      if (!kept?.isConnected || kept.closest<HTMLElement>("[data-podium-figure]")?.dataset.podiumFigure !== String(rank)) {
        turns[rank] = scene?.querySelector<HTMLElement>(`[data-podium-figure="${rank}"] [data-podium-turn]`);
      }
      return turns[rank];
    };
    const apply = (frame: PodiumFrame) => {
      for (const rank of ranks) {
        const figure = frame.figures[rank];
        if (!figure) continue;
        rigsRef.current[rank]?.apply({ ...figure.body, ball: NO_BALL });
        const turn = turnOf(rank);
        if (turn) turn.style.transform = Math.abs(figure.c - 1) < 1e-4 ? "" : `scaleX(${figure.c.toFixed(3)})`;
      }
      const ball = frame.ball;
      if (ballRef.current && ball) {
        const el = ballRef.current;
        // The size is the layout's (set once): rewriting it every frame would re-run layout.
        if (ball.d !== ballSize.current) {
          ballSize.current = ball.d;
          el.style.width = `${ball.d}px`;
          el.style.height = `${ball.d}px`;
        }
        el.style.transform = `translate3d(${(ball.x - ball.d / 2).toFixed(2)}px, ${(ball.y - ball.d / 2).toFixed(2)}px, 0)`;
        el.style.visibility = "";
        layer.style.zIndex = ball.behind ? "5" : "";
      }
      if (spinRef.current && ball) spinRef.current.style.transform = `rotate(${ball.rot.toFixed(0)}deg) scale(${BALL_ART_FILL})`;
    };

    const pb = playback.current;
    // A new layout drops a play planned for the old one (its passes are in the old pixels).
    if (pb.layout !== layout) {
      pb.seq = null;
      pb.layout = layout;
    }
    if (reduce) {
      pb.seq = null;
      apply(podiumIdle(layout, HOME_FACING, 0));
      return;
    }
    // Paused (off screen, hidden tab) where it was.
    apply(pb.seq ? pb.seq.frame(Math.min(pb.seq.duration, pb.clock - pb.start)) : podiumIdle(layout, pb.facing, pb.clock, pb.rot));
    if (!active) return;

    let idleDue = -1;
    let lastMs = performance.now();
    // On the figures' shared frame loop: their adaptive ~30 fps on a slow device, one loop for every figure on the page.
    return onFigureFrame((ms) => {
      // A long frame (a background tab coming back) never fast-forwards a play.
      pb.clock += Math.min(0.1, Math.max(0, ms - lastMs) / 1000);
      lastMs = ms;
      if (!pb.seq && pb.clock >= pb.nextAt) {
        pb.seq = planPodiumPlay(layout, pb.facing, pb.clock, Math.random, pb.rot);
        pb.start = pb.clock;
        if (!pb.seq) pb.nextAt = Number.POSITIVE_INFINITY;
      }
      if (pb.seq) {
        const t = pb.clock - pb.start;
        if (t < pb.seq.duration) {
          apply(pb.seq.frame(t));
          idleDue = ms + IDLE_FRAME_MS;
          return;
        }
        pb.facing = pb.seq.facing;
        pb.rot = pb.seq.endRot;
        pb.seq = null;
        pb.nextAt = pb.clock + between(IDLE_GAP_S);
      }
      // The idle is slow: ~20 fps is plenty (on a deadline, so the shared loop's ~30 fps mode keeps the same 20).
      if (ms < idleDue) return;
      idleDue = Math.max(idleDue, ms - IDLE_FRAME_MS) + IDLE_FRAME_MS;
      apply(podiumIdle(layout, pb.facing, pb.clock, pb.rot));
    });
    // `ranks` and `rigs` are read through rankKey / ready (the rig APIs are stable once set).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, reduce, layout, ready, rankKey]);

  return (
    <div ref={layerRef} aria-hidden className="pointer-events-none absolute inset-0 z-20" data-podium-rally>
      <div ref={ballRef} className="absolute left-0 top-0" style={{ visibility: "hidden" }} data-podium-ball>
        <div className="absolute inset-0 rounded-full" style={BALL_SHADE} />
        <div ref={spinRef} className="relative size-full" style={{ transform: `scale(${BALL_ART_FILL})` }}>
          <Image src={BALL_SRC} alt="" width={36} height={36} className="size-full" />
        </div>
      </div>
    </div>
  );
}

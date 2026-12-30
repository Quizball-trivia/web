"use client";

/**
 * The live stage preview: the game's own 3D stadium (the same component the matches render), with the creative on its
 * LED boards or spelled by the crowd. Loaded on demand (three.js is heavy), never during the page's first paint.
 */
import { Suspense, lazy, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { Stadium3D } from "@/features/stadium/Stadium3D";
import { StadiumPitch } from "@/features/stadium/StadiumLab";
import { SCENES as CROWD_SCENES, type CrowdScene } from "@/features/stadium/crowd/scenes";
import { TIME_LIGHT } from "@/features/stadium/timeOfDay";
import { detailForTier } from "@/features/stadiums/themes";
import { useInitialTier } from "@/features/stage/stageQuality";
import type { CreativeDraft } from "../api/adsTypes";
import { OptionalPart } from "./OptionalPart";
import { STILL_AT, playAt } from "./stagePlay";

const StagePlayers = lazy(() => import("./StagePlayers"));

export type LiveView = "touchline" | "match" | "goal" | "corner" | "above" | "phone" | "tifo";

type Shot = {
  /** Where the camera looks. */
  target: [number, number, number];
  /** Angle round the pitch (0: from the near touchline), height angle, distance. */
  az: number; el: number; dist: number; fov: number;
  /** How far the camera drifts by itself: round the pitch (radians) and along the touchline (units). */
  sway: number; slide: number;
};

const SHOTS: Record<LiveView, Shot> = {
  // Low and close, following the ball: the boards run behind the play.
  touchline: { target: [1.6, 2.15, -13], az: 0.3, el: 0.035, dist: 15.5, fov: 34, sway: 0.04, slide: 0 },
  match: { target: [0, 2, -9], az: 0, el: 0.18, dist: 37, fov: 38, sway: 0.1, slide: 0 },
  goal: { target: [24, 1.6, -3], az: -Math.PI / 2 + 0.8, el: 0.1, dist: 19, fov: 38, sway: 0.1, slide: 0 },
  corner: { target: [14, 1.4, -12], az: -0.75, el: 0.1, dist: 26, fov: 36, sway: 0.1, slide: 0 },
  above: { target: [0, 0, -2], az: 0.45, el: 0.72, dist: 74, fov: 38, sway: 0.2, slide: 0 },
  // A phone held upright: close to the far boards, so the name still reads on a narrow picture.
  phone: { target: [0, 3.2, -15], az: 0.3, el: 0.12, dist: 17, fov: 58, sway: 0.06, slide: 6 },
  tifo: { target: [0, 7.4, -22], az: 0, el: 0.1, dist: 56, fov: 24, sway: 0.03, slide: 0 },
};

/** Eases to the picked shot, drifts slowly, and lets the visitor drag to look round. */
function Rig({ view, still }: { view: LiveView; still: boolean }) {
  const gl = useThree((three) => three.gl);
  const state = useRef({ az: SHOTS[view].az, el: SHOTS[view].el, dist: SHOTS[view].dist, fov: SHOTS[view].fov, target: [...SHOTS[view].target] as [number, number, number], dragAz: 0, dragEl: 0, first: true });
  const view0 = useRef(view);
  useEffect(() => {
    if (view0.current === view) return;
    view0.current = view;
    state.current.dragAz = 0;
    state.current.dragEl = 0;
  }, [view]);
  useEffect(() => {
    const el = gl.domElement;
    let drag: { x: number; y: number } | null = null;
    const down = (e: PointerEvent) => {
      // Touch scrolls the page; a mouse or pen drags the camera.
      if (e.pointerType === "touch") return;
      drag = { x: e.clientX, y: e.clientY };
      el.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      if (!drag) return;
      const s = state.current;
      s.dragAz = Math.max(-1.2, Math.min(1.2, s.dragAz - (e.clientX - drag.x) * 0.005));
      s.dragEl = Math.max(-0.2, Math.min(0.6, s.dragEl + (e.clientY - drag.y) * 0.003));
      drag = { x: e.clientX, y: e.clientY };
    };
    const up = () => { drag = null; };
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    return () => {
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
    };
  }, [gl]);
  useFrame(({ clock, camera }, delta) => {
    const shot = SHOTS[view];
    const s = state.current;
    const t = still ? 0 : clock.elapsedTime;
    const k = s.first ? 1 : 1 - Math.exp(-3.2 * Math.min(delta, 0.1));
    s.first = false;
    const cam = camera as THREE.PerspectiveCamera;
    // A tall screen sees less across: step back so the boards still run the width of the picture.
    const fit = view === "phone" ? 1 : Math.max(1, 1.25 / cam.aspect);
    const az = shot.az + Math.sin(t * 0.13) * shot.sway + s.dragAz;
    const el = Math.max(0.03, shot.el + s.dragEl);
    const slide = view === "touchline" ? playAt(still ? STILL_AT : t).x * 0.85 : Math.sin(t * 0.09) * shot.slide;
    s.az += (az - s.az) * k;
    s.el += (el - s.el) * k;
    s.dist += (shot.dist * (view === "touchline" ? 1 : fit) - s.dist) * k;
    s.fov += (shot.fov * (view === "touchline" && fit > 1 ? 1.35 : 1) - s.fov) * k;
    s.target[0] += (shot.target[0] + slide - s.target[0]) * k;
    s.target[1] += (shot.target[1] - s.target[1]) * k;
    s.target[2] += (shot.target[2] - s.target[2]) * k;
    cam.position.set(
      s.target[0] + s.dist * Math.cos(s.el) * Math.sin(s.az),
      s.target[1] + s.dist * Math.sin(s.el),
      s.target[2] + s.dist * Math.cos(s.el) * Math.cos(s.az),
    );
    if (Math.abs(cam.fov - s.fov) > 0.01) {
      cam.fov = s.fov;
      cam.updateProjectionMatrix();
    }
    cam.lookAt(s.target[0], s.target[1], s.target[2]);
  });
  return null;
}

const IDLE = CROWD_SCENES.find((scene) => scene.id === "idle") ?? CROWD_SCENES[0]!;
const WALL = CROWD_SCENES.find((scene) => scene.id === "sponsor-wall") ?? IDLE;
const clockNow = () => performance.now() / 1000;

export type StageLiveProps = {
  creative: CreativeDraft;
  view: LiveView;
  /** Keep the picture still (visitors who ask for less motion). */
  still?: boolean;
  /** Called once the first frame is on screen. */
  onReady?: () => void;
  /** Called when the browser cannot draw 3D. */
  onFail?: () => void;
};

export default function StageLive({ creative, view, still = false, onReady, onFail }: StageLiveProps) {
  const host = useRef<HTMLDivElement | null>(null);
  const [inView, setInView] = useState(true);
  useEffect(() => {
    const node = host.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => setInView(!!entry?.isIntersecting), { rootMargin: "120px" });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  const light = TIME_LIGHT.night;
  // What a player's device would get: weaker phones draw a simpler bowl.
  const detail = detailForTier(useInitialTier());
  const tifo = view === "tifo";
  const name = (creative.text || "YOUR BRAND").toUpperCase().slice(0, 15);
  const scene: CrowdScene = useMemo(() => (tifo ? { ...WALL, palette: [creative.bg, creative.fg] } : IDLE), [tifo, creative.bg, creative.fg]);
  const preview = useMemo(
    () => ({ text: creative.text || "YOUR BRAND", line: creative.line, bg: creative.bg, fg: creative.fg, imageUrl: creative.imageUrl ?? null }),
    [creative.text, creative.line, creative.bg, creative.fg, creative.imageUrl],
  );
  return (
    <div ref={host} className="stage-live">
      <Canvas
        shadows={false}
        dpr={[1, 1.75]}
        frameloop={inView ? "always" : "never"}
        camera={{ position: [0, 12, 42], fov: 38, near: 0.1, far: 400 }}
        gl={{ antialias: true, powerPreference: "high-performance" }}
        onCreated={() => onReady?.()}
        fallback={null}
        onError={() => onFail?.()}
      >
        <color attach="background" args={[light.background]} />
        <hemisphereLight args={["#cfe3ff", "#1b2a1b", light.hemi]} />
        <directionalLight position={[20, 40, 25]} intensity={light.sun} color={light.sunColor} />
        <directionalLight position={[-25, 30, -20]} intensity={light.fill} />
        <StadiumPitch />
        <Stadium3D scene={scene} text={tifo ? name : ""} replay={tifo ? name.length : 0} clock={clockNow} exterior time="night" detail={detail} sponsorPreview={preview} />
        {/* The footballers are a second download: the stadium does not wait for them and stands without them if they do not arrive; weaker phones do without. */}
        {detail === "full" && !tifo ? <OptionalPart><Suspense fallback={null}><StagePlayers still={still} /></Suspense></OptionalPart> : null}
        <Rig view={view} still={still} />
      </Canvas>
    </div>
  );
}

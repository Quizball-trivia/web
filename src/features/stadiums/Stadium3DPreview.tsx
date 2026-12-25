"use client";

/**
 * The real Quiz Match stadium (Stadium3D) wearing a ground's theme: one canvas, drawn only while it is on screen. The
 * camera circles slowly outside (the whole bowl), or sits at the touchline, where the near stand drops out as in the
 * match.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Stadium3D } from "@/features/stadium/Stadium3D";
import { StadiumPitch } from "@/features/stadium/StadiumLab";
import { SCENES } from "@/features/stadium/crowd/scenes";
import type { ThemeDetail } from "@/features/stadium/theme";
import { TIME_LIGHT, type TimeOfDay } from "@/features/stadium/timeOfDay";
import type { StadiumId } from "./art/scenes";
import { THEMES } from "./themes";

export type PreviewView = "outside" | "match";

const IDLE = SCENES.find((s) => s.id === "idle") ?? SCENES[0];

function Rig({ view, animate }: { view: PreviewView; animate: boolean }) {
  const angle = useRef(0.5);
  useFrame(({ camera }, delta) => {
    if (view === "match") {
      camera.position.set(0, 6, 30);
      camera.lookAt(0, 3, -8);
      return;
    }
    if (animate) angle.current += Math.min(delta, 0.1) * 0.12;
    const a = angle.current;
    camera.position.set(Math.sin(a) * 140, 62, Math.cos(a) * 140);
    camera.lookAt(0, 6, 0);
  });
  return null;
}

export function Stadium3DPreview({ id, time, detail, view, animate }: { id: StadiumId; time: TimeOfDay; detail: ThemeDetail; view: PreviewView; animate: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const [onScreen, setOnScreen] = useState(false);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setOnScreen(e.isIntersecting), { rootMargin: "120px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const clock = useCallback(() => performance.now() / 1000, []);
  const light = TIME_LIGHT[time];
  return (
    <div ref={box} className="relative aspect-[4/3] w-full overflow-hidden rounded-[18px] bg-surface-page-alt sm:aspect-[16/9]" data-stadium-3d={id}>
      {onScreen && (
        <Canvas camera={{ position: [0, 60, 140], fov: 40, near: 0.5, far: 420 }} dpr={[1, 1.5]} gl={{ antialias: true }}>
          <color attach="background" args={[light.background]} />
          <hemisphereLight args={["#cfe3ff", "#1b2a1b", light.hemi]} />
          <directionalLight position={[20, 40, 25]} intensity={light.sun} color={light.sunColor} />
          <directionalLight position={[-25, 30, -20]} intensity={light.fill} />
          <StadiumPitch />
          <Stadium3D scene={IDLE} clock={clock} theme={THEMES[id]} detail={detail} exterior time={time} hideNear={view === "match"} sponsors={false} />
          <Rig view={view} animate={animate} />
        </Canvas>
      )}
    </div>
  );
}

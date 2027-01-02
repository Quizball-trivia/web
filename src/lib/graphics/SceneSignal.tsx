"use client";

import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { sceneGone, sceneLost, scenePainted } from "./graphicsView";

/** Inside a game's Canvas: tells graphicsView when the scene has drawn and when the browser takes the graphics card away. */
export function SceneSignal({ quality }: { quality?: string }) {
  const gl = useThree((s) => s.gl);
  const invalidate = useThree((s) => s.invalidate);
  const said = useRef(false);
  const here = useRef(false);
  useFrame(() => {
    if (said.current) return;
    said.current = true;
    // After this frame is on screen.
    requestAnimationFrame(() => {
      if (!here.current) return;
      if (gl.getContext().isContextLost()) said.current = false;
      else scenePainted(gl.domElement, quality);
    });
  });
  useEffect(() => {
    const canvas = gl.domElement;
    here.current = true;
    // A canvas that has left the page is closed on purpose.
    const lost = () => { if (canvas.isConnected) sceneLost(canvas); };
    // Back once it has drawn again.
    const restored = () => { said.current = false; invalidate(); };
    canvas.addEventListener("webglcontextlost", lost);
    canvas.addEventListener("webglcontextrestored", restored);
    return () => {
      here.current = false;
      canvas.removeEventListener("webglcontextlost", lost);
      canvas.removeEventListener("webglcontextrestored", restored);
      sceneGone(canvas);
    };
  }, [gl, invalidate]);
  return null;
}

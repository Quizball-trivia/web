'use client';

/* eslint-disable react-hooks/immutability -- scene objects and the pins' scratch point are written every frame, outside React */

/** Writes the set's pinned DOM pieces every frame, after the camera has moved (runs inside the stage's canvas). */

import { useFrame } from '@react-three/fiber';
import { pxPerUnitAt, toScreen } from '../StageFigures';
import type { AnchorPoint, StageSetLink } from './stageSet';

const point: AnchorPoint = { x: 0, y: 0, z: 0, s: 1, yaw: 0, roll: 0, o: 1 };

export function SetAnchors({ link }: { link: StageSetLink }) {
  useFrame(({ camera, size }) => {
    const now = performance.now() / 1000;
    for (const a of link.anchors) {
      point.s = 1;
      point.yaw = 0;
      point.roll = 0;
      point.o = 1;
      const on = a.at(now, point) && point.o > 0.01;
      const at = on ? toScreen(camera, size, point.x, point.y, point.z) : null;
      const style = a.el.style;
      if (!at) {
        if (style.visibility !== 'hidden') style.visibility = 'hidden';
        continue;
      }
      const w = a.el.offsetWidth || 1;
      const scale = (a.width * point.s * pxPerUnitAt(camera, size, point.x, point.y, point.z)) / w;
      const transform = `translate3d(${at.x.toFixed(1)}px, ${at.y.toFixed(1)}px, 0) translate(-50%, -50%) perspective(900px) rotateY(${point.yaw.toFixed(3)}rad) rotate(${point.roll.toFixed(3)}rad) scale(${scale.toFixed(3)})`;
      if (style.transform !== transform) style.transform = transform;
      const opacity = point.o.toFixed(2);
      if (style.opacity !== opacity) style.opacity = opacity;
      if (style.visibility !== 'visible') style.visibility = 'visible';
    }
  });
  return null;
}

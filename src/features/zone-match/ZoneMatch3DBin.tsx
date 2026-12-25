'use client';

/**
 * Bin Day's wheelie bin in the Kick Off scene: a tapered plastic body with an open mouth, a hinged lid, a handle and two
 * wheels, and the rubbish it throws up. Where it is and how it tips comes from zoneMatch3d.bin every frame.
 */

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { BIN, type BinFrame } from './zoneMatch3d.bin';

const GREEN = '#2F9E58';
const GREEN_DARK = '#1F7A41';
const RUBBER = '#1A1C20';
/** Wall thickness, and the bin's belly starts this far off the grass. */
const WALL = 0.07;
const FLOOR = 0.14;

/** The body: four tapered walls with an inside, a rim and a floor (no top). */
function shellGeometry(): THREE.BufferGeometry {
  const ring = (w: number, d: number, y: number): THREE.Vector3[] => [
    new THREE.Vector3(-w / 2, y, d / 2),
    new THREE.Vector3(w / 2, y, d / 2),
    new THREE.Vector3(w / 2, y, -d / 2),
    new THREE.Vector3(-w / 2, y, -d / 2),
  ];
  const out0 = ring(BIN.footW, BIN.footD, FLOOR);
  const out1 = ring(BIN.topW, BIN.topD, BIN.h);
  const in0 = ring(BIN.footW - 2 * WALL, BIN.footD - 2 * WALL, FLOOR + WALL);
  const in1 = ring(BIN.topW - 2 * WALL, BIN.topD - 2 * WALL, BIN.h);
  const positions: number[] = [];
  const quad = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3) => {
    for (const v of [a, b, c, a, c, d]) positions.push(v.x, v.y, v.z);
  };
  for (let i = 0; i < 4; i += 1) {
    const j = (i + 1) % 4;
    quad(out0[i], out0[j], out1[j], out1[i]);
    quad(in0[j], in0[i], in1[i], in1[j]);
  }
  quad(out0[3], out0[2], out0[1], out0[0]);
  quad(in0[0], in0[1], in0[2], in0[3]);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  return geometry;
}

/* ── the rubbish ─────────────────────────────────────────────────────── */

const GRAVITY = 11;
const JUNK_COLORS = ['#F4F1E8', '#E9E3D2', '#D8362F', '#FFD62E', '#F4F1E8', '#8A5A2B', '#3E8FD0', '#E9E3D2'];
/** Each piece: which burst throws it (0 he lands, 1 he comes up), its direction, its speed, its size and shape. */
const JUNK = Array.from({ length: 18 }, (_, i) => {
  const r = (n: number) => {
    const v = Math.sin((i + 1) * 12.9898 + n * 78.233) * 43758.5453;
    return v - Math.floor(v);
  };
  const angle = (i / 18) * Math.PI * 2 + r(1);
  return { burst: i % 3 === 2 ? 1 : 0, vx: Math.cos(angle) * (0.9 + 1.5 * r(2)), vz: Math.sin(angle) * (0.7 + r(3)), vy: 3.6 + 2.6 * r(4), size: 0.09 + 0.07 * r(5), spin: 5 + 9 * r(6), kind: i % 3, color: JUNK_COLORS[i % JUNK_COLORS.length] };
});

export function WheelieBin({ frame }: { frame: () => BinFrame | null }) {
  const root = useRef<THREE.Group>(null);
  const tip = useRef<THREE.Group>(null);
  const lid = useRef<THREE.Group>(null);
  const wheels = useRef<THREE.Group>(null);
  const shadow = useRef<THREE.Mesh>(null);
  const junk = useRef<(THREE.Mesh | null)[]>([]);
  const shell = useMemo(() => shellGeometry(), []);
  useEffect(() => () => shell.dispose(), [shell]);

  useFrame(() => {
    const group = root.current;
    if (!group || !tip.current || !lid.current || !wheels.current) return;
    const f = frame();
    group.visible = f !== null;
    if (!f) return;
    // Its own frame rolls towards +x: turned right round for a goal at the other end.
    group.position.set(f.x, 0, f.z);
    group.rotation.y = f.dir > 0 ? 0 : Math.PI;
    const pivot = f.tilt > 0 ? BIN.footW / 2 : -BIN.footW / 2;
    // As binPoint: turned about the front edge or the wheels.
    tip.current.position.set(pivot, 0, 0);
    tip.current.rotation.z = -f.tilt;
    tip.current.children[0].position.x = -pivot;
    tip.current.scale.y = f.squash;
    lid.current.rotation.z = f.lid;
    wheels.current.children.forEach((w) => { w.rotation.z = -f.roll; });
    if (shadow.current) shadow.current.scale.set(1 + 0.25 * Math.abs(f.tilt), 1, 1);
    junk.current.forEach((mesh, i) => {
      if (!mesh) return;
      const p = JUNK[i];
      const age = f.burst[p.burst];
      mesh.visible = age > 0 && age < 1.3;
      if (!mesh.visible) return;
      const y = BIN.h + p.vy * age - (GRAVITY / 2) * age * age;
      // Thrown from where the bin stood then: it has hardly moved by the time they are down.
      mesh.position.set(p.vx * age, Math.max(p.size * 0.6, y), p.vz * age);
      if (y > p.size * 0.6) mesh.rotation.set(age * p.spin, age * p.spin * 0.7, i);
    });
  }, -0.5);

  return (
    <group ref={root} visible={false}>
      <mesh ref={shadow} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.014, 0]}>
        <circleGeometry args={[0.95, 32]} />
        <meshBasicMaterial color="#020805" transparent opacity={0.32} depthWrite={false} />
      </mesh>
      <group ref={tip}>
        <group>
          <mesh geometry={shell} castShadow receiveShadow>
            <meshStandardMaterial color={GREEN} roughness={0.55} metalness={0} side={THREE.DoubleSide} flatShading />
          </mesh>
          {/* The rim, thick like a moulded lip. */}
          {([1, -1] as const).map((s) => (
            <mesh key={`z${s}`} position={[0, BIN.h - 0.05, (s * BIN.topD) / 2]} castShadow>
              <boxGeometry args={[BIN.topW + 0.14, 0.13, 0.1]} />
              <meshStandardMaterial color={GREEN_DARK} roughness={0.5} />
            </mesh>
          ))}
          {([1, -1] as const).map((s) => (
            <mesh key={`x${s}`} position={[(s * BIN.topW) / 2, BIN.h - 0.05, 0]} castShadow>
              <boxGeometry args={[0.1, 0.13, BIN.topD + 0.1]} />
              <meshStandardMaterial color={GREEN_DARK} roughness={0.5} />
            </mesh>
          ))}
          {/* Ribs down the near and far walls (they lean with the taper). */}
          {([1, -1] as const).flatMap((s) =>
            [-0.42, 0.42].map((x) => (
              <mesh key={`${s}${x}`} position={[x, 0.98, s * (BIN.footD / 4 + BIN.topD / 4 + 0.012)]} rotation={[s * Math.atan2((BIN.topD - BIN.footD) / 2, BIN.h - FLOOR), 0, 0]}>
                <boxGeometry args={[0.09, 1.5, 0.05]} />
                <meshStandardMaterial color={GREEN_DARK} roughness={0.55} />
              </mesh>
            )),
          )}
          {/* The handle along the back, on two brackets. */}
          <mesh position={[BIN.handleX, BIN.handleY, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.055, 0.055, BIN.topD * 0.8, 14]} />
            <meshStandardMaterial color={RUBBER} roughness={0.6} />
          </mesh>
          {([1, -1] as const).map((s) => (
            <mesh key={`h${s}`} position={[(BIN.handleX - BIN.topW / 2) / 2, BIN.handleY, s * BIN.topD * 0.36]}>
              <boxGeometry args={[0.22, 0.09, 0.09]} />
              <meshStandardMaterial color={GREEN_DARK} roughness={0.55} />
            </mesh>
          ))}
          {/* The lid, hinged at the handle: a shallow dome with a lip. */}
          <group ref={lid} position={[-BIN.topW / 2 - 0.03, BIN.h + 0.02, 0]}>
            <mesh position={[BIN.topW / 2, 0.04, 0]} castShadow>
              <boxGeometry args={[BIN.topW + 0.12, 0.08, BIN.topD + 0.12]} />
              <meshStandardMaterial color={GREEN_DARK} roughness={0.5} />
            </mesh>
            <mesh position={[BIN.topW / 2, 0.11, 0]} castShadow>
              <boxGeometry args={[BIN.topW - 0.2, 0.08, BIN.topD - 0.2]} />
              <meshStandardMaterial color={GREEN} roughness={0.5} />
            </mesh>
          </group>
          <group ref={wheels}>
            {([1, -1] as const).map((s) => (
              <group key={s} position={[-BIN.footW / 2 + 0.05, BIN.wheelR, s * (BIN.footD / 2 + 0.04)]}>
                <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
                  <cylinderGeometry args={[BIN.wheelR, BIN.wheelR, 0.13, 24]} />
                  <meshStandardMaterial color={RUBBER} roughness={0.8} />
                </mesh>
                <mesh rotation={[Math.PI / 2, 0, 0]}>
                  <cylinderGeometry args={[BIN.wheelR * 0.5, BIN.wheelR * 0.5, 0.15, 6]} />
                  <meshStandardMaterial color="#C9D1DA" roughness={0.5} />
                </mesh>
              </group>
            ))}
          </group>
        </group>
      </group>
      {JUNK.map((p, i) => (
        <mesh key={i} ref={(m) => { junk.current[i] = m; }} visible={false} castShadow>
          {p.kind === 0 ? <icosahedronGeometry args={[p.size, 0]} /> : p.kind === 1 ? <cylinderGeometry args={[p.size * 0.6, p.size * 0.6, p.size * 2, 12]} /> : <boxGeometry args={[p.size * 1.8, p.size * 0.3, p.size * 1.3]} />}
          <meshStandardMaterial color={p.color} roughness={0.7} flatShading />
        </mesh>
      ))}
    </group>
  );
}

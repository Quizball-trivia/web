'use client';

/**
 * A ground's roof, outer skin and signature pieces (shellGeometry.ts), drawn as three meshes built once per theme, plus
 * halos on the floodlight masts at night. No per-frame work; the cutaway (a camera orbiting outside) reuses the
 * terraces' shader test so the shell on the camera's side drops out with the stand.
 */

import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import type { TerraceProfile } from './stadium3d.layout';
import { glowTexture } from './StadiumExterior';
import { buildShell, facadeTexture } from './shellGeometry';
import type { StadiumTheme, ThemeDetail } from './theme';

type CutUniform = { value: THREE.Vector3 };

/** Discard fragments on the camera's side (same test as the terraces' cutaway). */
function withCut<T extends THREE.Material>(material: T, cut: CutUniform | null): T {
  if (!cut) return material;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uCut = cut;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vWorldXZ;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWorldXZ = (modelMatrix * vec4(transformed, 1.0)).xz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vWorldXZ;\nuniform vec3 uCut;')
      .replace('void main() {', 'void main() {\n  if (dot(normalize(vWorldXZ), uCut.xy) > uCut.z) discard;');
  };
  return material;
}

export function ThemeShell({ theme, detail, rows, profile, night, hideNear, cut }: {
  theme: StadiumTheme;
  detail: ThemeDetail;
  rows: number;
  profile: TerraceProfile;
  night: boolean;
  hideNear: boolean;
  cut: CutUniform | null;
}) {
  const parts = useMemo(() => buildShell({ theme, detail, rows, profile, night, hideNear }), [theme, detail, rows, profile, night, hideNear]);
  const facadeMap = useMemo(() => facadeTexture(theme, night), [theme, night]);
  const materials = useMemo(
    () => ({
      solid: withCut(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, flatShading: true, side: THREE.DoubleSide }), cut),
      glow: withCut(new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, side: THREE.DoubleSide }), cut),
      facade: withCut(new THREE.MeshBasicMaterial({ map: facadeMap, toneMapped: false, side: THREE.DoubleSide }), cut),
    }),
    [facadeMap, cut],
  );
  const halo = useMemo(() => (night && parts.lamps.length ? glowTexture() : null), [night, parts.lamps.length]);
  const halos = useMemo(() => {
    if (!halo) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(parts.lamps.flat(), 3));
    return g;
  }, [halo, parts.lamps]);
  useEffect(
    () => () => {
      parts.solid?.dispose();
      parts.glow?.dispose();
      parts.facade?.dispose();
    },
    [parts],
  );
  useEffect(() => () => Object.values(materials).forEach((m) => m.dispose()), [materials]);
  useEffect(() => () => facadeMap.dispose(), [facadeMap]);
  useEffect(() => () => {
    halo?.dispose();
    halos?.dispose();
  }, [halo, halos]);
  return (
    <group>
      {parts.solid && <mesh geometry={parts.solid} material={materials.solid} />}
      {parts.glow && <mesh geometry={parts.glow} material={materials.glow} />}
      {parts.facade && <mesh geometry={parts.facade} material={materials.facade} />}
      {halos && (
        <points geometry={halos}>
          <pointsMaterial map={halo} color="#fff2cc" size={14} transparent opacity={0.9} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
        </points>
      )}
    </group>
  );
}

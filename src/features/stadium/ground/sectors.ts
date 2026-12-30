/** Splits a ground into the parts a camera sees or doesn't, so the ones behind it cost nothing, and packs them small. */

import * as THREE from 'three';
import { CORE_X, CORE_Z, type Part } from './shape';

/** Past this share towards +z a seat belongs to the near stand, which drops out for the match's low cameras. */
export const NEAR_NZ = 0.45;
export type Sector = 'far' | 'farLeft' | 'farRight' | 'left' | 'right' | 'near';
export const SECTORS: Sector[] = ['far', 'farLeft', 'farRight', 'left', 'right', 'near'];

export const sectorOfSeat = (part: Part, nz: number): Sector => (nz > NEAR_NZ || part === 'near' ? 'near' : part === 'nearLeft' ? 'left' : part === 'nearRight' ? 'right' : part);

function sectorAt(x: number, z: number): Sector {
  if (z < 0 && Math.abs(x) <= CORE_X) return 'far';
  if (z < -CORE_Z) return x < 0 ? 'farLeft' : 'farRight';
  return x < 0 ? 'left' : 'right';
}

export interface Piece { sector: Sector; position: Float32Array; normal: Int8Array; color: Uint16Array; sphere: THREE.Sphere }

/** One mesh's triangles, sorted by sector; a triangle that reaches into the near side goes there whole (it is cut in
 * the shader). Kept as plain arrays: two canvases can draw them. */
export function piecesOf(g: THREE.BufferGeometry): Piece[] {
  const pos = g.getAttribute('position').array;
  const nor = g.getAttribute('normal').array;
  const col = g.getAttribute('color').array;
  const triangles = pos.length / 9;
  const lists = Object.fromEntries(SECTORS.map((s) => [s, [] as number[]])) as Record<Sector, number[]>;
  for (let t = 0; t < triangles; t += 1) {
    const k = t * 9;
    let near = false;
    for (const c of [k, k + 3, k + 6]) if (pos[c + 2] > NEAR_NZ * Math.hypot(pos[c], pos[c + 2])) near = true;
    lists[near ? 'near' : sectorAt((pos[k] + pos[k + 3] + pos[k + 6]) / 3, (pos[k + 2] + pos[k + 5] + pos[k + 8]) / 3)].push(t);
  }
  return SECTORS.filter((s) => lists[s].length).map((sector) => {
    const list = lists[sector];
    const position = new Float32Array(list.length * 9);
    const normal = new Int8Array(list.length * 12);
    const color = new Uint16Array(list.length * 12).fill(65535);
    list.forEach((t, i) => {
      for (let c = 0; c < 9; c += 1) position[i * 9 + c] = pos[t * 9 + c];
      for (let v = 0; v < 3; v += 1) for (let c = 0; c < 3; c += 1) {
        normal[i * 12 + v * 4 + c] = Math.round(nor[t * 9 + v * 3 + c] * 127);
        color[i * 12 + v * 4 + c] = Math.round(Math.min(1, col[t * 9 + v * 3 + c]) * 65535);
      }
    });
    const box = new THREE.Box3().setFromArray(position);
    return { sector, position, normal, color, sphere: box.getBoundingSphere(new THREE.Sphere()) };
  });
}

export function geometryOf(p: Piece): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(p.position, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(p.normal, 4, true));
  g.setAttribute('color', new THREE.BufferAttribute(p.color, 4, true));
  g.boundingSphere = p.sphere.clone();
  return g;
}

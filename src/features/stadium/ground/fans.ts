/** Who sits where in a real-looking ground: the match's reacting fans (crowd/seats) on its rows, everyone else in the
 * seats left over, and what each of them wears. */

import * as THREE from 'three';
import { STANDS, type Crowd } from '../crowd/seats';
import { CAP_FROM, NON_SHIRT_ALPHA, POSED_ATLAS, POSED_VARIANTS } from '../fanAtlas';
import { TERRACE, TRACK_W, placeFans, trackEdge, type FanPlaces } from '../stadium3d.layout';
import { artAt } from './art';
import { shadeAt, BALCONY } from './build';
import { benchSpots, makesWay } from './pitchside';
import { SECTORS, sectorOfSeat, type Sector } from './sectors';
import type { Ground } from './grounds';
import { CORE_X, CORE_Z, CORNERS, SIDES, edgesOf, isAisle, noise, bendOf, blocksOf, fillOf, partAt, rowsOf, seatsOf, topOf, type Corner, type Part, type Row, type Seat } from './shape';

const STEP = TERRACE.row / TERRACE.gain;
const SPACING = 0.78;
const START: Record<Corner, number> = { farLeft: Math.PI, farRight: -Math.PI / 2, nearRight: 0, nearLeft: Math.PI / 2 };
const shapeOf = (g: Ground, part: Part) => (part in g.sides ? g.sides[part as keyof Ground['sides']] : g.corners[part as Corner]);
/** Past the end of a row that is cut to a hill. */
const offHill = (g: Ground, part: Part, row: Row, along: number) => Math.abs(along * 2 - 1) > fillOf(row, g.crest?.[part as 'far']);
const spanOf = (g: Ground, part: Part): [number, number] => g.span?.[part as 'far'] ?? [0, 1];

export interface Spot { part: Part; along: number; row: Row; rows: number; /** Before the stands are bent to an oval. */ x: number; z: number }
/** In a way out among the seats, or right in front of it. */
const inDoor = (g: Ground, part: Part, row: Row, along: number) => part.length <= 5 && !!g.doors?.some((d) => {
  if (d.tier !== row.tier || row.inTier < d.row - 1 || row.inTier > d.row + 2 || (d.on && !d.on.includes(part))) return false;
  const n = blocksOf(part);
  return Math.abs(((along * n) % 1) - 0.5) * ((part === 'far' || part === 'near' ? 2 * CORE_X : 2 * CORE_Z) / n) < 1.15;
});
/** Where each card of a tifo is held up (feet of the holder), which way it faces, and its size against a card in the plain bowl; `w` 0: nowhere. */
export interface TifoCards { x: Float32Array; y: Float32Array; z: Float32Array; yaw: Float32Array; w: Float32Array; h: Float32Array }
export type GroundPlaces = FanPlaces & { gone: Uint8Array; spots: (Spot | null)[]; tifo: TifoCards };

const MOSAIC_STAND = STANDS.indexOf('south');
/** A tifo goes up whole, whoever has a seat: over the aisles and empty seats, and drawn in where the far stand has fewer
 * rows, or is shorter, than the plain bowl's. */
function tifoCards(crowd: Crowd, g: Ground, base: FanPlaces, rows: Map<Part, Row[]>): TifoCards {
  const n = crowd.count;
  const cards: TifoCards = { x: new Float32Array(n), y: new Float32Array(n), z: new Float32Array(n), yaw: new Float32Array(n), w: new Float32Array(n), h: new Float32Array(n) };
  const bend = bendOf(g.oval);
  const mine = Array.from({ length: n }, (_, i) => i).filter((i) => crowd.stand[i] === MOSAIC_STAND);
  const deep = Math.max(...mine.map((i) => Math.round(base.depth[i] / STEP))) + 1;
  const half = Math.max(...mine.map((i) => Math.abs(trackEdge(base.x[i], base.z[i]).ex)));
  const span = spanOf(g, 'far');
  const short = span[0] > 0 || span[1] < 1 || !rows.get('farLeft')!.length || !rows.get('farRight')!.length;
  for (const i of mine) {
    const e = trackEdge(base.x[i], base.z[i]);
    const part = short ? 'far' : partAt(base.nx[i], base.nz[i]);
    const list = rows.get(part)!;
    if (!list.length) continue;
    const across = short ? span[0] + (span[1] - span[0]) * (0.5 + e.ex / (2 * half)) : 0;
    const [px, pz] = short ? [(across * 2 - 1) * CORE_X, -CORE_Z] : [e.ex - base.nx[i] * TRACK_W.r, e.ez - base.nz[i] * TRACK_W.r];
    const [nx, nz] = short ? [0, -1] : [base.nx[i], base.nz[i]];
    const fit = Math.min(1, list.length / deep);
    const at = Math.min(list.length - 1, Math.round(base.depth[i] / STEP) * (fit < 1 ? (list.length - 1) / (deep - 1) : 1));
    const [low, high] = [list[Math.floor(at)], list[Math.ceil(at)]];
    const out = low.out + (high.out - low.out) * (at % 1);
    const [x, z] = [px + nx * out, pz + nz * out];
    // The way out stays open under it.
    if (makesWay(g, part, x, z, low)) continue;
    [cards.x[i], cards.z[i]] = bend(x, z);
    cards.y[i] = low.y + (high.y - low.y) * (at % 1);
    cards.yaw[i] = Math.atan2(-nx, -nz);
    cards.w[i] = short ? ((span[1] - span[0]) * CORE_X) / half : 1;
    cards.h[i] = fit;
  }
  return cards;
}

function alongAt(part: Part, x: number, z: number, nx: number, nz: number): number {
  if (part === 'far') return (x + CORE_X) / (2 * CORE_X);
  if (part === 'near') return (CORE_X - x) / (2 * CORE_X);
  if (part === 'left') return (CORE_Z - z) / (2 * CORE_Z);
  if (part === 'right') return (z + CORE_Z) / (2 * CORE_Z);
  const a = Math.atan2(nz, nx) - START[part as Corner];
  return (((a % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) / (Math.PI / 2);
}

/** The match's own fans (they hold the tifos and scarves) on this ground's first rows. */
export function placeOnGround(crowd: Crowd, g: Ground): GroundPlaces {
  const base = placeFans(crowd);
  const bend = bendOf(g.oval);
  const gone = new Uint8Array(crowd.count);
  const spots: (Spot | null)[] = Array(crowd.count).fill(null);
  const rows = new Map<Part, Row[]>([...SIDES, ...CORNERS].map((p) => [p, rowsOf(shapeOf(g, p))]));
  const tifo = tifoCards(crowd, g, base, rows);
  for (let i = 0; i < crowd.count; i += 1) {
    const [nx, nz] = [base.nx[i], base.nz[i]];
    const part = partAt(nx, nz);
    const list = rows.get(part)!;
    const row = list[Math.round(base.depth[i] / STEP)];
    // Back to the straight edge (or the corner's centre) this fan looks out from.
    const e = trackEdge(base.x[i], base.z[i]);
    const [px, pz] = [e.ex - nx * TRACK_W.r, e.ez - nz * TRACK_W.r];
    const along = alongAt(part, px, pz, nx, nz);
    const [from, to] = spanOf(g, part);
    const share = (along - from) / (to - from);
    // Seats the crowd keeps empty at rest are filled by the rest of the ground.
    if (!row || crowd.aisle[i] || along < from || along > to || isAisle({ part, along: share }) || offHill(g, part, row, share) || inDoor(g, part, row, share) || makesWay(g, part, px + nx * row.out, pz + nz * row.out, row) || (g.full !== undefined && noise(i + 31) > g.full)) {
      gone[i] = 1;
      continue;
    }
    const [x, z] = [px + nx * row.out, pz + nz * row.out];
    [base.x[i], base.z[i]] = bend(x, z);
    base.y[i] = row.y;
    spots[i] = { part, along: share, row, rows: list.length, x, z };
  }
  return { ...base, gone, spots, tifo };
}

/** The visitors sit together: a corner at the other end, or the end of the far stand. */
export function awayBlock(g: Ground, yourEnd: 1 | -1): (s: Spot) => boolean {
  const end = yourEnd === 1 ? 'Left' : 'Right';
  const other = yourEnd === 1 ? 'Right' : 'Left';
  const corner = ([`far${end}`, `far${other}`] as Corner[]).find((c) => g.corners[c].length && !g.wild?.includes(c));
  if (corner) return (s) => s.part === corner;
  return (s) => s.part === 'far' && (yourEnd === 1 ? s.along < 0.16 : s.along > 0.84);
}

/** Whether this seat is part of a word or badge the stands spell out. */
export const inArt = (g: Ground, s: Spot, i: number) => artAt(g.art, s, i)?.read ?? false;

const pick = (list: string[], k: number) => list[Math.floor(noise(k) * list.length)];
export function shirtOf(g: Ground, s: Spot, i: number, away: string[] | null): string {
  if (away) return pick(away, i + 7);
  const art = artAt(g.art, s, i);
  if (art) return art.color;
  if (g.tierShirts?.[s.row.tier]) return pick(g.tierShirts[s.row.tier], i + 7);
  const own = g.shirtsAt?.[s.part];
  if (own) return pick(own, i + 7);
  if (g.wild?.includes(s.part) && !g.blocks) return noise(i + 3) < 0.86 ? g.shirts[0] : pick(g.shirts, i + 7);
  if (g.blocks && noise(i + 13) < 0.84) {
    // Blocks as wide in the corners as along the sides.
    const n = s.part === 'left' || s.part === 'right' ? Math.round(g.blocks.count * 0.62) : s.part.length > 5 ? Math.round(g.blocks.count * 0.5) : g.blocks.count;
    return g.blocks.colors[Math.min(n - 1, Math.floor(s.along * n)) % g.blocks.colors.length];
  }
  if (g.rowsOfColor) return g.rowsOfColor[Math.min(g.rowsOfColor.length - 1, Math.floor(((s.row.row + noise(i + 5) * 5) / (s.rows + 4)) * g.rowsOfColor.length))];
  return pick(g.shirts, i + 7);
}

/** Every seat the match's fans leave free. */
export function restOfSeats(g: Ground, places: GroundPlaces): Seat[] {
  const cell = 0.9;
  const taken = new Set<string>();
  const key = (row: number, x: number, z: number) => `${row}:${Math.round(x / cell)}:${Math.round(z / cell)}`;
  places.spots.forEach((s) => s && taken.add(key(s.row.row, s.x, s.z)));
  const near = (s: Seat) => {
    for (const dx of [-0.45, 0, 0.45]) for (const dz of [-0.45, 0, 0.45]) if (taken.has(key(s.row.row, s.x + dx, s.z + dz))) return true;
    return false;
  };
  const seats: Seat[] = [];
  let i = 0;
  for (const part of [...SIDES, ...CORNERS]) {
    const shape = shapeOf(g, part);
    if (!shape.length) continue;
    const span = spanOf(g, part);
    for (const s of seatsOf(edgesOf(part, 1, span), shape, part, SPACING)) {
      i += 1;
      if (isAisle(s) || offHill(g, part, s.row, s.along) || inDoor(g, part, s.row, s.along) || makesWay(g, part, s.x, s.z, s.row) || near(s) || (g.full !== undefined && noise(i) > g.full) || noise(i + 77) > 0.975) continue;
      seats.push(s);
    }
  }
  for (const b of benchSpots(g)) seats.push({ x: b.x, y: b.y, z: b.z, yaw: Math.atan2(-b.nx, -b.nz), nz: b.nz, row: { out: 0, y: b.y, tier: 0, row: 0, inTier: 0, tierRows: 99, under: 0 }, rows: 1, along: 0.5, part: g.side.benches!.side });
  if (g.extras.includes('balconies')) {
    const top = topOf(g.sides.far);
    for (let f = 0; f < BALCONY.floors; f += 1) for (let k = 0; k < 40; k += 1) if ((k * 5 + f) % 4) {
      const row: Row = { ...top, y: top.y + 1.6 + f * BALCONY.floor + 0.45, inTier: 0, tierRows: 99, row: 0 };
      seats.push({ x: (spanOf(g, 'far')[0] * 2 - 1) * CORE_X + 0.8 + k * (((spanOf(g, 'far')[1] - spanOf(g, 'far')[0]) * CORE_X * 2 - 1.6) / 39), z: -CORE_Z - top.out - 1.2, y: row.y, yaw: 0, nz: -1, row, rows: 5, along: k / 40, part: 'far' });
    }
  }
  if (g.oval) {
    const bend = bendOf(g.oval);
    for (const s of seats) [s.x, s.z] = bend(s.x, s.z);
  }
  return seats;
}

export type CrowdUniforms = Record<'uTime' | 'uDim' | 'uShake' | 'uCards' | 'uWide' | 'uFull', { value: number }> & { /** Yours and theirs: 0 calm to 1 wild. */ uParty: { value: THREE.Vector2 } };
export const crowdUniforms = (): CrowdUniforms => ({ uTime: { value: 0 }, uDim: { value: 1 }, uShake: { value: 0 }, uCards: { value: 0 }, uWide: { value: 1 }, uFull: { value: 1 }, uParty: { value: new THREE.Vector2() } });

/** Moves every fan in the shader, so ten thousand of them cost one draw and no script. */
export function crowdMaterial(live: CrowdUniforms): THREE.MeshBasicMaterial {
  const m = new THREE.MeshBasicMaterial({ alphaTest: 0.5, side: THREE.DoubleSide, toneMapped: false });
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, live);
    const { cols, rows } = POSED_ATLAS;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        attribute vec4 aSeat; attribute vec4 aFan; attribute vec4 aShirt;
        uniform float uTime; uniform vec2 uParty; uniform float uShake; uniform float uCards; uniform float uWide; uniform float uFull;
        varying vec3 vShirt; varying float vCap; varying float vShade; varying vec2 vCell; varying float vCard; varying float vFar;`)
      .replace('#include <uv_vertex>', `#include <uv_vertex>
        #ifdef USE_MAP
          float mark = aFan.y; float flags = floor(aFan.z * 255.0 + 0.5);
          float word = step(1.5, flags); float wild = flags - 2.0 * word;
          float party = mix(uParty.x, uParty.y, aShirt.a);
          vShirt = mix(pow(aShirt.rgb * 0.9478673 + 0.0521327, vec3(2.4)), aShirt.rgb * 0.0773994, vec3(lessThanEqual(aShirt.rgb, vec3(0.04045)))); vShade = aFan.w;
          vCell = uv;
          // Those who spell the word all wear its colour, and hold up cards when it is time.
          vCap = word > 0.5 || fract(mark * 7.3) < 0.5 ? 1.0 : 0.0;
          vCard = word > 0.5 ? step(mark * 0.8 + 0.1, max(party, uCards)) : 0.0;
          float hot = step(mark * 0.7 + 0.1, party);
          float beat = step(0.5, fract(uTime * 0.7 + mark * 9.0));
          float pose = hot > 0.5 ? mix(1.0, 3.0, beat * step(0.55, mark)) : (mark < 0.12 || wild > 0.5 && beat > 0.5 ? 3.0 : 0.0);
          float cell = pose * ${POSED_VARIANTS}.0 + floor(aFan.x * 255.0 + 0.5);
          vMapUv = vec2((mod(cell, ${cols}.0) + uv.x) / ${cols}.0, 1.0 - (floor(cell / ${cols}.0) + 1.0 - uv.y) / ${rows}.0);
        #endif`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        float speed = mix(5.0 + mark * 3.0, 9.0, wild);
        float phase = mix(mark * 40.0, mark * 1.2, wild);
        transformed.y += abs(sin(uTime * speed + phase)) * (0.03 + wild * 0.14 + party * 0.5);
        transformed.y += sin(uTime * 26.0) * uShake;
        transformed.x *= uWide;
        // Not here yet: the seat stays empty.
        transformed *= step(fract(mark * 5.7 + aSeat.x * 3.1), uFull);
        float turnS = sin(aSeat.w); float turnC = cos(aSeat.w);
        transformed = vec3(transformed.x * turnC, transformed.y, -transformed.x * turnS) + aSeat.xyz;`)
      .replace('#include <project_vertex>', '#include <project_vertex>\nvFar = max(smoothstep(14.0, 44.0, -mvPosition.z), step(1.5, floor(aFan.z * 255.0 + 0.5)));');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vShirt; varying float vCap; varying float vShade; varying vec2 vCell; varying float vCard; varying float vFar; uniform float uDim;')
      .replace('#include <alphatest_fragment>', `
        bool card = vCard > 0.5 && vCell.x > 0.06 && vCell.x < 0.94 && vCell.y > 0.12 && vCell.y < 0.8;
        if (card) diffuseColor = vec4(vShirt * (0.92 + 0.1 * vCell.y), 1.0);
        #include <alphatest_fragment>
        if (card) {
        } else if (diffuseColor.a > ${((NON_SHIRT_ALPHA + 24) / 255).toFixed(3)}) {
          float l = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11));
          diffuseColor.rgb = vShirt * (0.72 + 0.4 * smoothstep(0.0, 0.7, l));
        } else {
          // Half of them wear a cap in their colour, so the crowd reads from afar.
          diffuseColor.rgb = mix(diffuseColor.rgb, vShirt * 0.94, vCap * step(${CAP_FROM}, vCell.y));
          // Far away a face is a dot: the stand keeps the colour of its shirts, not of its skin.
          diffuseColor.rgb = mix(diffuseColor.rgb, vShirt * (0.5 + 0.35 * vCell.y), 0.78 * vFar);
        }
        diffuseColor.rgb *= uDim * vShade;
        diffuseColor.a = 1.0;`);
  };
  return m;
}

const FAN = { w: 0.88, h: 1.1 };
/** On a slow device this share of them comes, each a little broader. */
const KEPT = 0.6;
export const KEPT_WIDE = 1.2;
export interface CrowdPart { sector: Sector; geometry: THREE.InstancedBufferGeometry; all: number; kept: number }

/** One draw per sector, 24 bytes a fan. Front rows first, so the ones they hide are not painted. */
export function crowdParts(g: Ground, seats: Seat[], away: { is: (s: Spot) => boolean; colors: string[] } | null): CrowdPart[] {
  const plane = new THREE.PlaneGeometry(FAN.w, FAN.h).translate(0, FAN.h / 2 - 0.12, 0);
  const lists = Object.fromEntries(SECTORS.map((s) => [s, [[], []] as [number[], number[]]])) as Record<Sector, [number[], number[]]>;
  const word = new Uint8Array(seats.length);
  seats.forEach((s, i) => {
    word[i] = inArt(g, s, i) && !away?.is(s) ? 1 : 0;
    lists[sectorOfSeat(s.part, s.nz)][word[i] || noise(i + 401) < KEPT ? 0 : 1].push(i);
  });
  const c = new THREE.Color();
  const shades = new Map<string, number>();
  const hexOf = (color: string) => {
    let n = shades.get(color);
    if (n === undefined) shades.set(color, (n = c.set(color).getHex()));
    return n;
  };
  return SECTORS.filter((sector) => lists[sector][0].length).map((sector) => {
    const [kept, more] = lists[sector];
    const order = [...kept, ...more];
    const seat = new Float32Array(order.length * 4);
    const fan = new Uint8Array(order.length * 4);
    const shirt = new Uint8Array(order.length * 4);
    const box = new THREE.Box3();
    const at = new THREE.Vector3();
    order.forEach((i, k) => {
      const s = seats[i];
      const visitor = away?.is(s) ?? false;
      const shade = s.row.tierRows === 99 ? 1 : shadeAt(shapeOf(g, s.part), s.row.tier, s.row.inTier);
      seat.set([s.x, s.y, s.z, s.yaw], k * 4);
      fan.set([(i * 17 + 5) % POSED_VARIANTS, Math.floor(noise(i) * 255.99), (g.wild?.includes(s.part) && !visitor ? 1 : 0) + 2 * word[i], Math.round(shade * (0.9 + 0.1 * noise(i + 2)) * 255)], k * 4);
      const hex = hexOf(shirtOf(g, s, i, visitor ? away!.colors : null));
      shirt.set([hex >> 16, (hex >> 8) & 255, hex & 255, visitor ? 255 : 0], k * 4);
      box.expandByPoint(at.set(s.x, s.y, s.z));
    });
    const geometry = new THREE.InstancedBufferGeometry();
    geometry.index = plane.index;
    geometry.setAttribute('position', plane.getAttribute('position'));
    geometry.setAttribute('uv', plane.getAttribute('uv'));
    geometry.setAttribute('aSeat', new THREE.InstancedBufferAttribute(seat, 4));
    geometry.setAttribute('aFan', new THREE.InstancedBufferAttribute(fan, 4, true));
    geometry.setAttribute('aShirt', new THREE.InstancedBufferAttribute(shirt, 4, true));
    geometry.instanceCount = order.length;
    geometry.boundingSphere = box.expandByScalar(2).getBoundingSphere(new THREE.Sphere());
    return { sector, geometry, all: order.length, kept: kept.length };
  });
}

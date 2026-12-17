/**
 * Career Shot (prototype): Sky Shot played forward. Every 100 points carries the ball on to a bigger ground, from the
 * backyard to the World Cup final; a perfect run (700) ends in the final's net. The ground runs along -z: each venue is
 * centred on the road, its pitch's long axis along it, and the ball waits on its centre spot.
 */

export const MAX_SCORE = 700;
export const STEP = 100;

export type VenueId = "backyard" | "park" | "town" | "local" | "league" | "champions" | "final";

export interface Venue {
  id: VenueId;
  name: string;
  /** Half the pitch's length (along the road) and width. */
  hl: number;
  hw: number;
  /** How far the stands (or fences) reach past the pitch at each end. */
  depth: number;
  /** Centre spot, on the road (filled in below). */
  z: number;
}

const GAP = 12;
const SPECS: ReadonlyArray<Omit<Venue, "z">> = [
  { id: "backyard", name: "The backyard", hl: 6, hw: 4.5, depth: 2.5 },
  { id: "park", name: "Park pitch", hl: 16, hw: 10, depth: 4 },
  { id: "town", name: "Town ground", hl: 18, hw: 11.5, depth: 6 },
  { id: "local", name: "Local stadium", hl: 21, hw: 13.5, depth: 9 },
  { id: "league", name: "League stadium", hl: 25, hw: 16, depth: 15 },
  { id: "champions", name: "Champions night", hl: 27, hw: 17, depth: 19 },
  { id: "final", name: "World Cup final", hl: 29, hw: 18.5, depth: 22 },
];

export const VENUES: readonly Venue[] = (() => {
  const out: Venue[] = [];
  let z = 0;
  SPECS.forEach((spec, i) => {
    if (i > 0) { const prev = SPECS[i - 1]; z -= prev.hl + prev.depth + GAP + spec.hl + spec.depth; }
    out.push({ ...spec, z });
  });
  return out;
})();

const FINAL = VENUES[VENUES.length - 1];
/** Where a perfect run ends: just inside the final's far goal. */
export const GOAL_Z = FINAL.z - FINAL.hl - 0.8;

/**
 * Stretches of road a ball may stop on between two centre spots, nearest first: this pitch's far half, the street
 * between the grounds, the next pitch's near half. The stands are skipped, so a short kick never parks the ball in
 * the crowd.
 */
function landable(i: number): Array<[number, number]> {
  const a = VENUES[i];
  if (i === VENUES.length - 1) return [[a.z, GOAL_Z]];
  const b = VENUES[i + 1];
  return [[a.z, a.z - a.hl + 1], [a.z - a.hl - a.depth - 1, b.z + b.hl + b.depth + 1], [b.z + b.hl - 1, b.z]];
}

/** The road position (z) a run with this score has reached. */
export function zOfScore(score: number): number {
  const s = Math.max(0, Math.min(MAX_SCORE, score));
  const i = Math.min(VENUES.length - 1, Math.floor(s / STEP));
  const p = s / STEP - i;
  if (p <= 0) return VENUES[i].z;
  const spans = landable(i);
  const total = spans.reduce((sum, [from, to]) => sum + Math.abs(to - from), 0);
  let left = p * total;
  for (const [from, to] of spans) {
    const length = Math.abs(to - from);
    if (left <= length) return from + Math.sign(to - from) * left;
    left -= length;
  }
  return spans[spans.length - 1][1];
}

/** The ground a road position belongs to (the last one whose centre spot it has reached or passed the near end of). */
export function venueAt(z: number): number {
  let index = 0;
  VENUES.forEach((venue, i) => { if (z <= venue.z + venue.hl + venue.depth) index = i; });
  return index;
}

/** How long a kick of this length flies, and how high it goes: a long one clears the stands in its way. */
export const flightSeconds = (distance: number) => (distance < 0.5 ? 0.9 : 1.1 + Math.sqrt(distance) * 0.3);
export const arcHeight = (distance: number) => (distance < 0.5 ? 0.6 : Math.min(60, 1.2 + distance * 0.4));

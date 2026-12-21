/**
 * Career Shot (prototype): Sky Shot played forward as a footballer's career. Every 100 points carries the ball on to the
 * next chapter: street football, the academy's training ground, the reserves' bench, a first-team debut, the big move,
 * a Champions night and the World Cup final; only a perfect run (700) reaches the Golden Ball gala, where the ball
 * comes to rest in front of the stage. The road runs along -z: each venue is centred on it, its long axis along it, and
 * the ball waits on its centre spot.
 */

export const MAX_SCORE = 700;
export const STEP = 100;

export type VenueId = "streets" | "academy" | "bench" | "debut" | "bigmove" | "champions" | "final" | "gala";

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
  { id: "streets", name: "Street football", hl: 8, hw: 5, depth: 2.5 },
  { id: "academy", name: "Academy training ground", hl: 16, hw: 10, depth: 4 },
  { id: "bench", name: "On the bench", hl: 18, hw: 11.5, depth: 6 },
  { id: "debut", name: "First-team debut", hl: 21, hw: 13.5, depth: 9 },
  { id: "bigmove", name: "The big move", hl: 25, hw: 16, depth: 15 },
  { id: "champions", name: "Champions night", hl: 27, hw: 17, depth: 19 },
  { id: "final", name: "World Cup final", hl: 29, hw: 18.5, depth: 22 },
  { id: "gala", name: "Golden Ball gala", hl: 14, hw: 10, depth: 3 },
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

const GALA = VENUES[VENUES.length - 1];
/** Where a perfect run ends: on the gala's red carpet, in front of the stage. */
export const GOAL_Z = GALA.z - GALA.hl * 0.35;

/**
 * Stretches of road a ball may stop on between two centre spots, nearest first: this pitch's far half, the street
 * between the grounds, the next pitch's near half. The stands are skipped, so a short kick never parks the ball in
 * the crowd.
 */
function landable(i: number): Array<[number, number]> {
  const a = VENUES[i];
  if (i === VENUES.length - 1) return [[a.z, GOAL_Z]];
  const b = VENUES[i + 1];
  // From the final, anything short of perfect stops in the street outside the gala's doors.
  if (i === VENUES.length - 2) return [[a.z, a.z - a.hl + 1], [a.z - a.hl - a.depth - 1, b.z + b.hl + b.depth + 1]];
  return [[a.z, a.z - a.hl + 1], [a.z - a.hl - a.depth - 1, b.z + b.hl + b.depth + 1], [b.z + b.hl - 1, b.z]];
}

/** The road position (z) a run with this score has reached. */
export function zOfScore(score: number): number {
  const s = Math.max(0, Math.min(MAX_SCORE, score));
  // Only a perfect run gets into the gala.
  if (s >= MAX_SCORE) return GOAL_Z;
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

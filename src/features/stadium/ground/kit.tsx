'use client';

/** Everything a real-looking ground needs, in one file the browser fetches only for a player who has one (load.ts). */

import { useFrame } from '@react-three/fiber';
import type { RefObject } from 'react';
import type { DirectorInput } from '@/features/zone-match/zoneMatch3d.director';
import type { SceneClock } from '@/features/zone-match/zoneMatch3d.clock';
import { awayBlock, placeOnGround, shirtOf } from './fans';
import { GroundGrass } from './Grass';
import { GroundBackdrop } from './GroundBackdrop';
import { GROUNDS, type Ground } from './grounds';
import { GroundShell } from './GroundShell';
import { GroundTour } from './GroundTour';
import { LabPitch } from './LabPitch';
import { GROUND_LIGHT } from './light';
import { useMatchMarks } from './marks';
import { gapOf } from './pitchside';
import { screenSpot } from './build';

/** How worn the pitch is before a match adds its own marks. */
const WEAR = 0.35;

/** A ground's own grass in the match: its mowing, worn by the match (and the ones before it). */
function MatchGrass({ ground, input, clock }: { ground: Ground; input: RefObject<DirectorInput>; clock: SceneClock }) {
  const { marks, watch } = useMatchMarks(ground.id);
  useFrame(() => watch(input.current, clock.now()));
  return <GroundGrass ground={ground} wear={WEAR} marks={marks} y={-0.02} tone={0.62} />;
}

/** A ground's own pitch for the games that aren't played on it (Tic Tac Toe's wall, Sky Shot): grass, lines, goals. */
function Field({ ground, wear = WEAR, tone = 0.62 }: { ground: Ground; wear?: number; tone?: number }) {
  return (
    <>
      <GroundGrass ground={ground} wear={wear} tone={tone} />
      <LabPitch />
    </>
  );
}

export interface GroundKit { ground: Ground; light: (typeof GROUND_LIGHT)['day']; Shell: typeof GroundShell; Backdrop: typeof GroundBackdrop; Tour: typeof GroundTour; MatchGrass: typeof MatchGrass; Field: typeof Field; placeOnGround: typeof placeOnGround; awayBlock: typeof awayBlock; shirtOf: typeof shirtOf; /** Where the boards let the players through. */ gap: ReturnType<typeof gapOf>; /** Room for a big screen over the far stand: height of its top edge, and z. */ screen: ReturnType<typeof screenSpot> }
const kitFrom = (ground: Ground): GroundKit => ({ ground, light: GROUND_LIGHT[ground.time], Shell: GroundShell, Backdrop: GroundBackdrop, Tour: GroundTour, MatchGrass, Field, placeOnGround, awayBlock, shirtOf, gap: gapOf(ground), screen: screenSpot(ground) });

const kits = new Map<string, GroundKit>();
/** The same kit for the same ground, every time. */
export function kitOf(id: string): GroundKit | null {
  const ground = GROUNDS[id];
  if (!ground) return null;
  if (!kits.has(id)) kits.set(id, kitFrom(ground));
  return kits.get(id)!;
}

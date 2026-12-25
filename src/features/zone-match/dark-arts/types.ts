import type { ZoneSide } from '../zoneMatch.rules';

/** What a player can have put on him (DarkArtWear), 0–1: how far on it is (it pops in). */
export type WearKind = 'peel' | 'nose' | 'wig' | 'bowtie' | 'bonnet' | 'dummy' | 'sign' | 'towel' | 'nightcap' | 'box' | 'glasses' | 'tears' | 'fedora'
  | 'pockets' | 'lmark' | 'dunce' | 'net' | 'cashface' | 'paint';
export type Wear = Partial<Record<WearKind, number>>;

/** The drawn props (DarkArtSprites). */
export type SpriteKind =
  | 'tissue' | 'box' | 'puddle' | 'phone' | 'photo' | 'flash' | 'heart' | 'redcard' | 'shower' | 'rain' | 'zed' | 'rose'
  | 'chalk' | 'chalkstick' | 'tape' | 'marker1' | 'marker2' | 'marker3' | 'camera' | 'nose' | 'wig' | 'dummy'
  | 'remote' | 'popcorn' | 'kernel' | 'star' | 'towel' | 'sign' | 'glasses'
  | 'cash' | 'stack' | 'moth' | 'coin' | 'gavel' | 'dizzy' | 'bench' | 'clock' | 'ring' | 'trophy' | 'stamp' | 'clap' | 'dunce'
  | 'net' | 'rope' | 'spray' | 'mist' | 'paint' | 'mat' | 'dirt' | 'pen' | 'signball' | 'foam' | 'foamone';

/** A drawn prop in the world: its middle, its width there, its turn (radians, clockwise on screen). */
export interface Sprite {
  key: string;
  kind: SpriteKind;
  /** The scorer. */
  side: ZoneSide;
  /** `k`: how much of it has been drawn or unrolled; `flip`: the scene is played the other way round. */
  place: { x: number; y: number; z: number; w: number; rot: number; sx: number; sy: number; o: number; k: number; flip: boolean } | null;
}

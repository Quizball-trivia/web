/**
 * The search screen's warm-up rally: while the search runs, your card and the mystery player's knock a ball back and
 * forth with street tricks, one play after another (each a showdown duet: zoneMatch.duets). The ball always leaves
 * from the card that got it last, and neither player leaves his card.
 */

import type { DuelSide } from '@/features/numeric-question/numericDuel';
import { DUETS, duetLength, type Duet, type DuetActor, type DuetAnchor } from '../zoneMatch.duets';
import { CHEST_CONTROL_CATCH, DUET_MOVE_S, KEEPY_VOLLEY_CONTACT, RAINBOW_HANDOFF } from '../zoneMatch.duetMoves';
import { CARD_REACTION_S, FIRST_TOUCH_CATCH } from '../ZoneMatchFutReactions';

const O = (x: number, y: number): DuetAnchor => ({ on: 'owner', x, y });
const R = (x: number, y: number): DuetAnchor => ({ on: 'rival', x, y });

/** The ball's time in the air between the cards (s). */
const RAINBOW_FLIGHT = 0.7;
const VOLLEY_FLIGHT = 1.1;
/** The catcher's own ball shows a beat before the flight lands (a frame of overlap never shows, a gap does). */
const CATCH_OVERLAP = 0.05;
/** The flight takes the ball over a beat before the trick lets go of it, on the same spot. */
const HANDOVER_EARLY = 0.02;

const RAINBOW: Duet = {
  line: 'A rainbow flick over their head — they take it on the chest and put a boot on it.',
  owner: { move: 'rainbow-flick', at: 0 },
  rival: { move: 'chest-control', at: RAINBOW_HANDOFF.at + RAINBOW_FLIGHT - CHEST_CONTROL_CATCH.at - CATCH_OVERLAP },
  props: [{ kind: 'ball', solid: true, at: RAINBOW_HANDOFF.at - HANDOVER_EARLY, dur: RAINBOW_FLIGHT, from: O(...RAINBOW_HANDOFF.point), to: R(...CHEST_CONTROL_CATCH.point), arc: 140 }],
};

const KEEPY_UPS: Duet = {
  line: 'Keepy-ups, then a half-volley across — they kill it dead on the laces.',
  owner: { move: 'keepy-volley', at: 0 },
  rival: { card: 'first-touch', at: KEEPY_VOLLEY_CONTACT.at + VOLLEY_FLIGHT - FIRST_TOUCH_CATCH.at, ballFrom: FIRST_TOUCH_CATCH.at },
  props: [{ kind: 'ball', solid: true, at: KEEPY_VOLLEY_CONTACT.at - HANDOVER_EARLY, dur: VOLLEY_FLIGHT, from: O(...KEEPY_VOLLEY_CONTACT.ball), to: R(...FIRST_TOUCH_CATCH.point), arc: 760 }],
};

export interface RallyPlay {
  duet: Duet;
  /** Who plays the trick (the other side receives). */
  owner: DuelSide;
}

/** The loop, in order: each play starts where the last one left the ball. */
export const RALLY: RallyPlay[] = [
  // You: rainbow flick over → they chest it down.
  { duet: RAINBOW, owner: 'player' },
  // They hoof it back up → you kill it dead.
  { duet: DUETS['first-touch'], owner: 'player' },
  // You: keepy-ups and a half-volley → they kill it dead.
  { duet: KEEPY_UPS, owner: 'player' },
  // They knock two balls over → you juggle both.
  { duet: DUETS['second-ball'], owner: 'player' },
  // You: bicycle kick → they chest it down.
  { duet: DUETS['bicycle-kick'], owner: 'player' },
  // They: rainbow flick back → you chest it down.
  { duet: RAINBOW, owner: 'opponent' },
];

const actorLength = (a: DuetActor) => ('card' in a ? CARD_REACTION_S[a.card] : DUET_MOVE_S[a.move]);

/** How long a play runs (s), everything landed. */
export const rallyPlayLength = (play: RallyPlay) => duetLength(play.duet, actorLength);

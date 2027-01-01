import type { EmotePlace } from '@/features/emotes/places';
import type { EmoteSpot } from '@/features/emotes/MatchEmotes';
import type { MatchState, ShootoutState } from './zoneMatch.machine';
import type { ZoneSide as DuelSide } from './zoneMatch.rules';

/** Where a Kickoff match is, for this player's emotes: his goal stays a goal until the next question opens. */
export function emotePlaceOf(s: Pick<MatchState, 'stage' | 'battleStep' | 'outcome' | 'lastOutcome' | 'score'>): EmotePlace {
  if (s.stage === 'fulltime') return s.score.player > s.score.opponent ? 'won' : 'lost';
  if (s.stage !== 'play' && s.stage !== 'shootout') return 'kickoffStart';
  const settled = s.battleStep === 'outcome' ? s.outcome : s.stage === 'play' && (s.battleStep === 'category' || s.battleStep === 'categoryShown') ? s.lastOutcome : null;
  if (settled?.kind === 'goal' && settled.scorer === 'player') return 'kickoffGoal';
  return s.stage === 'shootout' ? 'kickoffPenalties' : 'kickoffQuestion';
}

/** The scene's side that attacks the shootout's goal: whoever shoots stands there. */
const slotFor = (goal: 'left' | 'right'): DuelSide => (goal === 'right' ? 'player' : 'opponent');
/** So the two of you change sides with every kick: true while you are on the right. */
export function shootoutMirrored({ shootout, possession }: { shootout: Pick<ShootoutState, 'step' | 'opener' | 'goal'> | null; possession: { attacker: DuelSide } }): boolean {
  return !!shootout && (shootout.step === 'intro' ? shootout.opener : possession.attacker) !== slotFor(shootout.goal);
}

/**
 * Where the emote button stands, the same in every step of a match (it used to follow its player, and had to be caught).
 * Phone upright: on the grass at the right edge, by the thumb, just over the question card. The card keeps the
 * players' band free (PHONE_PLAYER_BAND), so it never reaches up to 238px; on a long phone the button goes lower, and
 * the card keeps under it (phoneCardMax). Else the bottom left corner: the cards are on the right or in the middle.
 */
export const emoteSpot = (upright: boolean, sideways: boolean): EmoteSpot => (upright
  ? { className: 'right-2 top-[max(calc(env(safe-area-inset-top,0px)+182px),calc(100dvh-540px))]', words: false }
  : { className: 'bottom-[calc(env(safe-area-inset-bottom,0px)+20px)] left-[calc(env(safe-area-inset-left,0px)+12px)]', words: !sideways });

/** From the top of the button to the foot of the screen, on a long phone. */
const FROM_FOOT = 540;
/** The button with its tail, and a little air. */
const BUTTON_H = 58;
/** From this width up the button is beside the card (600px, in the middle), not over it. */
const BESIDE_CARD = 720;
/** The tallest question card that keeps under the button on a phone; `margin` is what is under and around the card. */
export const phoneCardMax = (width: number, margin: number): number => (width >= BESIDE_CARD ? Infinity : FROM_FOOT - BUTTON_H - margin);

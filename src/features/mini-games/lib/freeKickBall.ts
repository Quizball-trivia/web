import type { BallStyle } from '@/features/zone-match/zoneMatch.ballSkin';

/**
 * The ball a free kick is taken with: the design the player equipped (the same one Kickoff plays with), or null for
 * the game's own tournament ball when they have not picked one (the classic default).
 */
export const freeKickBallSkin = (equipped: BallStyle): BallStyle | null => (equipped === 'classic' ? null : equipped);

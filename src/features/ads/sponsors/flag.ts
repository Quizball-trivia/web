import { partnerFromHost } from '@/features/partner/partnerHosts';

/** The switch alone: NEXT_PUBLIC_ADS_ENABLED is exactly "1". The same on the server and in the browser. */
export const adsFlagOn = (): boolean => process.env.NEXT_PUBLIC_ADS_ENABLED === '1';

/**
 * QuizBall Ads (sponsor serving and counting) is off everywhere unless the switch is on, and always off on a partner's
 * host (their players see QuizBall inside the partner's own site: no sponsors, no sponsor cards, no ads calls).
 */
export function adsEnabled(): boolean {
  if (!adsFlagOn()) return false;
  return typeof window === 'undefined' || partnerFromHost(window.location.hostname) === null;
}

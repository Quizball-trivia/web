import type { HelplineId } from '@/features/play-redesign/helplines/helplineDefs';
import type { CardId } from './zoneMatch.cards';

/*
 * Season 3 prototype: the helplines a player takes into a queued match (picked before the search, from the bag in
 * this browser). The match engine still knows only three of them; the other five need the backend step.
 */

const PICKS_KEY = 'zone-helpline-picks';
const USED_KEY = 'zone-helpline-used';

export const CARD_FOR_HELPLINE: Partial<Record<HelplineId, CardId>> = { fifty: 'fifty-fifty', swap: 'substitution', fog: 'fog' };

/** The playstyle reaction each helpline borrows for the player card (search screen): the move fits the helpline. */
export const REACTION_FOR_HELPLINE: Record<HelplineId, CardId> = {
  fifty: 'fifty-fifty',
  fans: 'home-advantage',
  freeze: 'var-review',
  second: 'second-ball',
  swap: 'substitution',
  noise: 'floodlight-failure',
  shuffle: 'dummy-run',
  fog: 'fog',
};

export const helplineForCard = (card: CardId): HelplineId | undefined =>
  (Object.keys(CARD_FOR_HELPLINE) as HelplineId[]).find((id) => CARD_FOR_HELPLINE[id] === card);

export const cardsForPicks = (picks: readonly HelplineId[]): CardId[] =>
  picks.map((id) => CARD_FOR_HELPLINE[id]).filter((card): card is CardId => !!card);

export function savePicks(picks: readonly HelplineId[]) {
  try {
    sessionStorage.setItem(PICKS_KEY, JSON.stringify(picks));
  } catch { /* storage unavailable: the match then offers every helpline, as before */ }
}

export function readPicks(): HelplineId[] | null {
  try {
    const raw = sessionStorage.getItem(PICKS_KEY);
    return raw ? (JSON.parse(raw) as HelplineId[]) : null;
  } catch {
    return null;
  }
}

/** True the first time a helpline is seen spent in this match, so a reload doesn't take it from the bag twice. */
export function markUsedOnce(matchId: string, card: CardId): boolean {
  try {
    const key = `${USED_KEY}:${matchId}`;
    const used: string[] = JSON.parse(sessionStorage.getItem(key) ?? '[]');
    if (used.includes(card)) return false;
    sessionStorage.setItem(key, JSON.stringify([...used, card]));
    return true;
  } catch {
    return false;
  }
}

import { randomBotAvatar } from '@/features/auction/data/botAvatars';
import { normalizeGridAnswerText } from '@/lib/football-grid/typeahead';
import type { StageTierChoice } from '@/features/stage/stageTier';

export interface DemoProps {
  /** Your side plays itself too. */
  auto: boolean;
  tier: StageTierChoice;
  locale: string;
}

export const DEMO_NAMES = ['You', 'Rival'];
export const demoLooks = () => [randomBotAvatar('five-you'), randomBotAvatar('five-rival')];
/** A typed name against the real one: the full name, or the surname alone. */
export const sameName = (typed: string, name: string) => {
  const a = normalizeGridAnswerText(typed);
  const b = normalizeGridAnswerText(name);
  return a.length > 2 && (a === b || a === b.split(' ').slice(-1)[0]);
};
export const inMs = (ms: number) => new Date(Date.now() + ms).toISOString();

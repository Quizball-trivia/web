import { fuzzyMatchesAnswer, levenshtein, normalizeAnswer } from '@/lib/answerMatching';

/**
 * Fuzzy player-name matching for the mini-games: the app's shared
 * `fuzzyMatchesAnswer`, which also reads:
 *   - Georgian → Latin transliteration (so "მესი" matches "Messi")
 *   - Turkish dotless-i folding (ı → i)
 * Accepted-answer lists in the mock data also carry common transliterations, so
 * between the two a typo-tolerant, script-tolerant match is easy to hit.
 */

const GEORGIAN_TO_LATIN: Record<string, string> = {
  ა: 'a', ბ: 'b', გ: 'g', დ: 'd', ე: 'e', ვ: 'v', ზ: 'z', თ: 't', ი: 'i',
  კ: 'k', ლ: 'l', მ: 'm', ნ: 'n', ო: 'o', პ: 'p', ჟ: 'zh', რ: 'r', ს: 's',
  ტ: 't', უ: 'u', ფ: 'p', ქ: 'k', ღ: 'gh', ყ: 'q', შ: 'sh', ჩ: 'ch', ც: 'ts',
  ძ: 'dz', წ: 'ts', ჭ: 'ch', ხ: 'kh', ჯ: 'j', ჰ: 'h',
};

function transliterate(value: string): string {
  let out = '';
  for (const ch of value) out += GEORGIAN_TO_LATIN[ch] ?? ch;
  // Turkish dotless / dotted i that NFKD won't fold to a plain "i".
  return out.replace(/ı/g, 'i').replace(/İ/g, 'i');
}

export function normalizeName(value: string): string {
  return normalizeAnswer(transliterate(value));
}

export interface NameMatch {
  ok: boolean;
  /** Edits to the closest accepted name (0 = exact); Infinity when no match. */
  distance: number;
}

/** Match `input` against a player's accepted answers, tolerant of typos, accents,
 *  and Georgian / Turkish transliteration. */
export function matchesName(input: string, accepted: string[]): NameMatch {
  if (!fuzzyMatchesAnswer(input, accepted, normalizeName)) return { ok: false, distance: Infinity };
  const typed = normalizeName(input);
  return { ok: true, distance: Math.min(...accepted.map((answer) => levenshtein(typed, normalizeName(answer)))) };
}

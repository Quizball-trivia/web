/**
 * Right or wrong the moment you tap, before the server has replied (its snapshot then says the same, and alone scores).
 * The question brings a check, not the answer. `answerTag` is the same function as the server's zone-match.answer-check.ts.
 */
export interface AnswerCheck { key: number; salt: string; tag: number }

/** One number for a question's salt and an option: the server sends the right option's, the screen compares the tapped one's. */
export function answerTag(salt: string, index: number): number {
  let h = 2166136261;
  for (const ch of `${salt}|${index}`) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  return (h ^ (h >>> 13)) >>> 0;
}

export const instantResult = (check: AnswerCheck | undefined, key: number, index: number): 'correct' | 'wrong' | undefined =>
  check?.key !== key ? undefined : answerTag(check.salt, index) === check.tag ? 'correct' : 'wrong';

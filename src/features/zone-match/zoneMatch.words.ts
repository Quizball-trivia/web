/** Words that must fit small tiles. */

const LONG_WORD = 8;
/**
 * Georgian, Russian and Greek names run long, and browsers know no syllables for them: a tile broke "ნიდერლანდები" at
 * whatever letter reached its edge. So a long word gets invisible places to break, each before a consonant that starts a
 * syllable, never leaving fewer than three letters on a side.
 */
const SCRIPT = /[\u0370-\u03ff\u0400-\u04ff\u10a0-\u10ff]/;
const VOWEL = /[აეიოუаеёиоуыэюяαεηιουωάέήίόύώ]/i;

/** Belong to the letter before them, or are no letter. */
const NEVER_FIRST = /[ьъй\-–'’.]/i;

/** Too long for a small pill: Georgian, Russian and Greek letters are wide, so sooner in those. */
export const isLongWord = (word: string, room = 9) => word.length > (SCRIPT.test(word) ? Math.round(room * 0.6) : room);

export function withBreaks(name: string): string {
  if (!SCRIPT.test(name)) return name;
  return name.split(' ').map((word) => {
    if (word.length < LONG_WORD) return word;
    let out = '';
    for (let i = 0; i < word.length; i += 1) {
      const starts = i >= 3 && word.length - i >= 3 && !VOWEL.test(word[i]) && !NEVER_FIRST.test(word[i]) && VOWEL.test(word[i + 1] ?? '');
      out += starts ? `\u00ad${word[i]}` : word[i];
    }
    return out;
  }).join(' ');
}

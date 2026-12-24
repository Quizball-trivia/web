import { latinDigits } from "./i18n/digits";

const MIN_PREFIX_LENGTH = 3;

type AcceptedAnswerMatchKind = "exact" | "wholeWord" | "alias" | "typo";

interface AcceptedAnswerMatch {
  kind: AcceptedAnswerMatchKind;
  distance: number;
}

export interface CountdownAnswerGroupMatchable {
  display: string;
  acceptedAnswers: string[];
}

export interface RankedCountdownMatch {
  display: string;
  score: number;
}

/** Letters no mark can be taken off, as players type them. Greek final sigma is σ (lower-casing Σ gives either). */
const FOLDED_LETTERS: Record<string, string> = {
  ø: "o", æ: "ae", œ: "oe", ß: "ss", đ: "d", ð: "d", ł: "l", ı: "i", þ: "th", ħ: "h", ŀ: "l", ŧ: "t", ĳ: "ij", ς: "σ",
};

export function normalizeAnswer(value: string): string {
  return latinDigits(value)
    .normalize("NFKD")
    // Drop harakat, tatweel and decomposed hamza before punctuation becomes a word boundary.
    .replace(/[\u0300-\u036f\u0640\u064b-\u065f\u0670]/g, "")
    .replace(/ى/g, "ي")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase()
    .replace(/[øæœßđðłıþħŀŧĳς]/g, (letter) => FOLDED_LETTERS[letter] ?? letter);
}

export function levenshtein(left: string, right: string): number {
  const matrix: number[][] = [];

  for (let row = 0; row <= right.length; row += 1) {
    matrix[row] = [row];
  }
  for (let column = 0; column <= left.length; column += 1) {
    matrix[0][column] = column;
  }

  for (let row = 1; row <= right.length; row += 1) {
    for (let column = 1; column <= left.length; column += 1) {
      matrix[row][column] = right[row - 1] === left[column - 1]
        ? matrix[row - 1][column - 1]
        : Math.min(
            matrix[row - 1][column - 1] + 1,
            matrix[row][column - 1] + 1,
            matrix[row - 1][column] + 1
          );
    }
  }

  return matrix[right.length][left.length];
}

function containsWholeWord(haystack: string, needle: string): boolean {
  if (haystack === needle) return true;
  if (haystack.startsWith(`${needle} `)) return true;
  if (haystack.endsWith(` ${needle}`)) return true;
  return haystack.includes(` ${needle} `);
}

function answerTokens(value: string): string[] {
  return value.split(" ").filter(Boolean);
}

function tokensMatchByAlias(inputToken: string, acceptedToken: string): boolean {
  if (inputToken === acceptedToken) return true;

  const aliases = new Map([
    ["man", "manchester"],
    ["utd", "united"],
  ]);

  return aliases.get(inputToken) === acceptedToken
    || aliases.get(acceptedToken) === inputToken;
}

function hasTokenAliasMatch(normalizedInput: string, normalizedAccepted: string): boolean {
  const inputTokens = answerTokens(normalizedInput);
  const acceptedTokens = answerTokens(normalizedAccepted);
  if (inputTokens.length < 2 || inputTokens.length !== acceptedTokens.length) return false;

  return inputTokens.every((token, index) => tokensMatchByAlias(token, acceptedTokens[index]));
}

function maxTypoDistance(target: string): number {
  if (target.length < 5) return 0;
  return target.length > 6 ? 2 : 1;
}

function matchRank(kind: AcceptedAnswerMatchKind): number {
  if (kind === "exact") return 3;
  if (kind === "wholeWord" || kind === "alias") return 2;
  return 1;
}

function betterAcceptedMatch(
  current: AcceptedAnswerMatch | null,
  next: AcceptedAnswerMatch
): AcceptedAnswerMatch {
  if (!current) return next;
  const currentRank = matchRank(current.kind);
  const nextRank = matchRank(next.kind);
  if (currentRank !== nextRank) return nextRank > currentRank ? next : current;
  return next.distance < current.distance ? next : current;
}

function matchNormalizedAcceptedAnswer(
  normalizedInput: string,
  normalizedAccepted: string
): AcceptedAnswerMatch | null {
  if (!normalizedAccepted) return null;
  if (normalizedInput === normalizedAccepted) return { kind: "exact", distance: 0 };
  if (containsWholeWord(normalizedAccepted, normalizedInput)) {
    return { kind: "wholeWord", distance: 0 };
  }
  if (hasTokenAliasMatch(normalizedInput, normalizedAccepted)) {
    return { kind: "alias", distance: 0 };
  }

  if (normalizedInput.length < 4) return null;

  const typoTargets = [normalizedAccepted, ...answerTokens(normalizedAccepted)];
  let bestTypo: AcceptedAnswerMatch | null = null;

  for (const target of typoTargets) {
    const allowedDistance = maxTypoDistance(target);
    if (allowedDistance <= 0) continue;

    const distance = levenshtein(normalizedInput, target);
    if (distance <= allowedDistance) {
      bestTypo = betterAcceptedMatch(bestTypo, { kind: "typo", distance });
    }
  }

  return bestTypo;
}

function matchAcceptedAnswers(input: string, acceptedAnswers: string[]): AcceptedAnswerMatch | null {
  const normalizedInput = normalizeAnswer(input);
  if (!normalizedInput) return null;

  return acceptedAnswers.reduce<AcceptedAnswerMatch | null>((best, acceptedAnswer) => {
    const match = matchNormalizedAcceptedAnswer(normalizedInput, normalizeAnswer(acceptedAnswer));
    return match ? betterAcceptedMatch(best, match) : best;
  }, null);
}

/** Name words that name nobody on their own, in the compared form. */
const PARTICLES = new Set([
  'de', 'di', 'da', 'do', 'dos', 'das', 'del', 'della', 'du', 'la', 'le', 'el', 'al', 'los', 'van', 'von', 'der', 'den', 'dem', 'ter', 'ten', 'bin', 'ben', 'mac', 'mc', 'st',
  'დე', 'დი', 'და', 'დოს', 'დას', 'დელ', 'დიუ', 'ლა', 'ლე', 'ელ', 'ალ', 'ვან', 'ფონ', 'დერ', 'დენ', 'დემ', 'ტერ', 'ტენ', 'ბინ', 'ბენ', 'მაკ',
  'де', 'да', 'ди', 'дос', 'дас', 'дель', 'ла', 'ле', 'эль', 'аль', 'ван', 'фон', 'дер', 'ден', 'тер', 'бин', 'бен', 'мак',
  'ντε', 'ντα', 'ντι', 'ντοσ', 'ντελ', 'λα', 'λε', 'ελ', 'αλ', 'βαν', 'φον', 'ντερ', 'ντεν', 'μπιν', 'μπεν', 'μακ', 'دي', 'دا', 'دو', 'فان', 'فون', 'بن', 'ال',
]);
const SUFFIXES = new Set(['jr', 'junior', 'უმცროსი', 'ჟუნიორი', 'жуниор', 'джуниор', 'τζουνιορ', 'جونيور']);

/** Letters changed, added or left out; two neighbours swapped count once. */
function editDistance(a: string, b: string): number {
  let before: number[] = [];
  let previous = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    const row = [i];
    for (let j = 1; j <= b.length; j += 1) {
      row[j] = Math.min(previous[j] + 1, row[j - 1] + 1, previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j], before[j - 2] + 1);
    }
    before = previous;
    previous = row;
  }
  return previous[b.length];
}

const joined = (text: string) => text.replace(/ /g, '');
const count = (map: Map<string, number>, word: string) => map.set(word, (map.get(word) ?? 0) + 1);

/**
 * How an answer may be named: its whole names, and every ending of one that starts at a surname or before it ("de
 * Quell", "Quell"). Lists hold a name both ways round ("Quell Taro de"), so a word is a surname when it ends whole
 * names at least as often as it opens them; `first` are the others that open or stand inside one.
 */
function namesOf(accepted: readonly string[]): { whole: Set<string>; endings: Set<string>; first: Set<string> } {
  const whole = new Set(accepted.filter(Boolean));
  // Up to the surname: without "Junior", the "de" of a turned name, or the last letter of "Quel'l".
  const names = [...whole].filter((name) => name.includes(' ')).map((name) => {
    const words = answerTokens(name);
    let end = words.length;
    while (end > 1 && (SUFFIXES.has(words[end - 1]) || PARTICLES.has(words[end - 1]) || words[end - 1].length === 1)) end -= 1;
    return { words, end };
  });
  const opens = new Map<string, number>();
  const ends = new Map<string, number>();
  for (const { words, end } of names) {
    if (end > 1) count(opens, words[0]);
    count(ends, words[end - 1]);
  }
  const isSurname = (word: string) => ends.has(word) && ends.get(word)! >= (opens.get(word) ?? 0);
  const endings = new Set<string>();
  const first = new Set<string>();
  for (const { words, end } of names) {
    for (const word of words.slice(0, end)) if (!PARTICLES.has(word) && !isSurname(word)) first.add(word);
    if (!isSurname(words[end - 1])) continue;
    for (let from = Math.min(1, end - 1); from < end; from += 1) endings.add(words.slice(from, end).join(' ')).add(words.slice(from).join(' '));
  }
  return { whole, endings, first };
}

/**
 * The free-text check of Who Am I, Career Path, Football Logic, Missing XI and Card Detective, the server's rules
 * (`verified/answer-matching.ts`) without the ones that need every footballer's name: a first name counts only when
 * the content lists it, and a slip that is another footballer's name is not noticed. The server's verdict is the real one.
 */
export function fuzzyMatchesAnswer(
  input: string,
  acceptedAnswers: string[],
  normalize: (value: string) => string = normalizeAnswer
): boolean {
  const said = normalize(input);
  if (!said) return false;
  const { whole, endings, first } = namesOf(acceptedAnswers.map(normalize));
  if (first.has(said)) return whole.has(said);
  const forms = [...whole, ...endings].map(joined);
  if (!PARTICLES.has(said) || whole.has(said)) {
    if (forms.includes(joined(said))) return true;
    if ([...whole].some((name) => hasTokenAliasMatch(said, name))) return true;
    if (
      answerTokens(said).filter((word) => !PARTICLES.has(word)).length > 1 &&
      [...whole].some((name) => containsWholeWord(name, said))
    ) {
      return true;
    }
  }
  const typed = joined(said);
  if (typed.length < 4) return false;
  const listedFirst = [...first].filter((word) => whole.has(word));
  return [...forms, ...listedFirst].some((form) => editDistance(typed, form) <= maxTypoDistance(form));
}

function hasPrefixMatch(acceptedAnswers: string[], normalizedInput: string): boolean {
  return acceptedAnswers.some((acceptedAnswer) => {
    const normalizedAccepted = normalizeAnswer(acceptedAnswer);
    if (!normalizedAccepted) return false;
    return normalizedAccepted.startsWith(normalizedInput)
      || answerTokens(normalizedAccepted).some((token) => token.startsWith(normalizedInput));
  });
}

export function countdownMatch(
  input: string,
  answerGroups: CountdownAnswerGroupMatchable[],
  foundAnswers: string[]
): string | null {
  const normalizedInput = normalizeAnswer(input);
  if (!normalizedInput) return null;

  const foundSet = new Set(foundAnswers);
  const candidates = answerGroups
    .map((group) => ({
      group,
      match: matchAcceptedAnswers(input, group.acceptedAnswers),
    }))
    .filter((entry): entry is { group: CountdownAnswerGroupMatchable; match: AcceptedAnswerMatch } => entry.match !== null);

  for (const kind of ["exact", "wholeWord", "alias", "typo"] satisfies AcceptedAnswerMatchKind[]) {
    const matchesForKind = candidates.filter((candidate) => candidate.match.kind === kind);
    if (matchesForKind.length === 0) continue;

    const uniqueDisplays = new Set(matchesForKind.map((candidate) => candidate.group.display));
    if (uniqueDisplays.size !== 1) return null;

    const matchedDisplay = matchesForKind[0].group.display;
    if (!foundSet.has(matchedDisplay)) return matchedDisplay;
  }

  if (normalizedInput.length < MIN_PREFIX_LENGTH) return null;

  const prefixCandidates = answerGroups.filter((group) => hasPrefixMatch(group.acceptedAnswers, normalizedInput));
  if (prefixCandidates.length !== 1) return null;

  const matchedDisplay = prefixCandidates[0].display;
  return foundSet.has(matchedDisplay) ? null : matchedDisplay;
}

export function rankCountdownMatches(
  input: string,
  answerGroups: CountdownAnswerGroupMatchable[],
  foundAnswers: string[]
): RankedCountdownMatch[] {
  const normalizedInput = normalizeAnswer(input);
  if (!normalizedInput) return [];

  const foundSet = new Set(foundAnswers);

  return answerGroups
    .filter((group) => !foundSet.has(group.display))
    .map((group) => {
      const answerMatch = matchAcceptedAnswers(input, group.acceptedAnswers);
      const prefixMatch = hasPrefixMatch(group.acceptedAnswers, normalizedInput);
      const score = answerMatch
        ? matchRank(answerMatch.kind) * 100 - answerMatch.distance
        : prefixMatch
          ? 90
          : 0;

      return {
        display: group.display,
        score,
      };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score || a.display.localeCompare(b.display))
    .slice(0, 3);
}

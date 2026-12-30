/** Dev: the scripted opponents of /dev/five. Small stand-ins for the servers' rules, good enough to see every moment: the live games' times and lives, but fewer rounds. */

import type { BuscaminasRankedCommand, BuscaminasRankedView } from '@/features/buscaminas/BuscaminasRanked';
import type { CareerDuelCommand, CareerDuelView } from '@/features/claim-duel/careerDuel.view';
import type { CountdownDuelCommand, CountdownDuelView } from '@/features/claim-duel/countdownDuel.view';
import type { DatoFalsoServerView } from '@/features/dato-falso/datoFalso.server';
import type { DfCommand } from '@/features/dato-falso/datoFalso.view';
import type { MinutoRankedCommand, MinutoRankedView } from '@/features/minuto/MinutoRanked';
import type { NameChainCommand, NameChainView } from '@/features/name-chain/nameChain.view';
import { emptySlots, type TenableCommand, type TenableView } from '@/features/tenable/tenable.view';
import { scoreRound, standings, type AproximadoQuestion } from '@/features/aproximado/aproximado.rules';
import type { AproximadoRoomView } from '@/features/aproximado/aproximado.views';
import { normalizeGridAnswerText } from '@/lib/football-grid/typeahead';
import { demoLooks, inMs, sameName } from './demo';
import { demoStandings, type RivalGame } from './RivalDemo';

const past = (deadline: string | null) => deadline !== null && Date.parse(deadline) <= Date.now();
const other = (seat: number) => (seat === 0 ? 1 : 0);

/* ── Name Chain ── */
const CHAIN_NAMES = ['Andrés Iniesta', 'Arjen Robben', 'Neymar', 'Ronaldo', 'Oliver Kahn', 'Nani', 'Iker Casillas', 'Sergio Ramos', 'Samuel Eto’o', 'Ousmane Dembélé', 'Eden Hazard', 'Didier Drogba', 'Alan Shearer', 'Ryan Giggs', 'Sadio Mané', 'Edinson Cavani', 'Iago Aspas', 'Son Heung-min', 'Gerard Piqué', 'Emile Heskey', 'Yaya Touré', 'Eric Cantona', 'Antoine Griezmann', 'Luka Modrić', 'Clarence Seedorf', 'Francesco Totti', 'Ivan Rakitić', 'Thierry Henry', 'Yohan Cabaye', 'Karim Benzema', 'Zinedine Zidane', 'Lionel Messi'];
const TURN_MS = 10_000;
const short = (name: string) => (name.includes(' ') ? name.split(' ').slice(-1)[0] : name);
const lastLetter = (name: string) => normalizeGridAnswerText(name).replace(/[^a-z]/g, '').slice(-1).toUpperCase();
const starts = (name: string) => [...new Set([name, short(name)].map((n) => normalizeGridAnswerText(n)[0]?.toUpperCase() ?? ''))];
const chainStart = (round: number, score: number[]): NameChainView => ({
  phase: 'turn', round, maxRounds: 9, pointsToWin: 3, format: 'duel', turnMs: TURN_MS, letter: 'R', turn: round % 2, epoch: round * 100, attempt: 0, chain: [{ name: 'Alan Shearer', game: 'Shearer', by: null }],
  seats: score.map((s, seat) => ({ seat, status: 'in', alive: true, score: s, answers: 0 })), mySeat: 0, last: null, ended: null, roundWinner: null, could: [], final: false, standings: null, deadline: inMs(TURN_MS),
});
const chainAnswer = (v: NameChainView, seat: number, name: string): NameChainView => ({
  ...v, chain: [...v.chain, { name, game: short(name), by: seat }], letter: lastLetter(short(name)), turn: other(seat), epoch: v.epoch + 1, attempt: 0, deadline: inMs(TURN_MS),
  seats: v.seats.map((s) => (s.seat === seat ? { ...s, answers: s.answers + 1 } : s)), last: { epoch: v.epoch, attempt: v.attempt, seat, kind: 'ok', text: name, name, starts: starts(name) },
});
const chainBreak = (v: NameChainView, reason: 'time' | 'pass'): NameChainView => {
  const loser = v.turn!;
  const score = v.seats.map((s) => s.score + (s.seat === loser ? 0 : 1));
  const final = Math.max(...score) >= v.pointsToWin;
  return { ...v, phase: 'roundEnd', turn: null, ended: { seat: loser, reason }, roundWinner: other(loser), final, could: CHAIN_NAMES.filter((n) => starts(n).includes(v.letter)).slice(0, 4), seats: v.seats.map((s, i) => ({ ...s, alive: s.seat !== loser, score: score[i] })), deadline: inMs(5_000) };
};
const chainNext = (v: NameChainView) => CHAIN_NAMES.find((n) => starts(n).includes(v.letter) && !v.chain.some((c) => c.name === n));
export const chainGame: RivalGame<NameChainView, NameChainCommand> = {
  start: () => chainStart(0, [0, 0]),
  over: (v) => v.phase === 'over',
  tick: (v, age, auto) => {
    if (v.phase === 'roundEnd') return !past(v.deadline) ? v : v.final ? { ...v, phase: 'over', standings: demoStandings(v.seats.map((s) => s.score)), deadline: null } : chainStart(v.round + 1, v.seats.map((s) => s.score));
    if (past(v.deadline)) return chainBreak(v, 'time');
    // The rival runs dry at the sixth name of a round.
    if ((v.turn === 1 || auto) && age > 3_600) { const name = chainNext(v); return !name || (v.turn === 1 && v.chain.length > 5) ? (age > 6_000 ? chainBreak(v, 'pass') : v) : chainAnswer(v, v.turn!, name); }
    return v;
  },
  send: (v, c) => {
    if (v.phase !== 'turn' || v.turn !== 0) return v;
    if (c.type === 'pass') return chainBreak(v, 'pass');
    const known = CHAIN_NAMES.find((n) => sameName(c.text, n));
    const kind = !known ? 'unknown' as const : !starts(known).includes(v.letter) ? 'letter' as const : v.chain.some((l) => l.name === known) ? 'repeat' as const : null;
    return kind === null ? chainAnswer(v, 0, known!) : { ...v, attempt: v.attempt + 1, last: { epoch: v.epoch, attempt: v.attempt, seat: 0, kind, text: c.text, name: known ?? null, starts: known ? starts(known) : [] } };
  },
};

/* ── Odd One Out ── */
const ODD: Array<{ who: string; options: string[]; fake: number; explain: string }> = [
  { who: 'Zlatan Ibrahimović', options: ['Ajax', 'Juventus', 'Chelsea', 'Barcelona', 'AC Milan'], fake: 2, explain: 'Ibrahimović never played for Chelsea.' },
  { who: 'Samuel Eto’o', options: ['Barcelona', 'Inter', 'Chelsea', 'Everton', 'Arsenal'], fake: 4, explain: 'Eto’o never played for Arsenal.' },
  { who: 'Andrea Pirlo', options: ['Inter', 'Roma', 'AC Milan', 'Juventus', 'Brescia'], fake: 1, explain: 'Pirlo never played for Roma.' },
  { who: 'Robin van Persie', options: ['Feyenoord', 'Arsenal', 'Manchester United', 'Ajax', 'Fenerbahçe'], fake: 3, explain: 'Van Persie never played for Ajax.' },
];
const CREST: Record<string, string> = { Juventus: 'juventus-fc', Chelsea: 'chelsea-fc', Barcelona: 'fc-barcelona', 'AC Milan': 'ac-milan', Inter: 'inter-milan', Everton: 'everton-fc', Arsenal: 'arsenal-fc', Roma: 'as-roma', 'Manchester United': 'manchester-united', Fenerbahçe: 'fenerbahce' };
const CARD_MS = 20_000;
const FRESH = { cut: false, double: false };
const oddCard = (card: number, scores: number[], jokers = FRESH): DatoFalsoServerView => ({
  phase: 'card', card, totalCards: ODD.length, current: { id: `odd-${card}`, category: 'clubs', player: { name: ODD[card].who, portrait: null }, options: ODD[card].options.map((label) => ({ label, art: CREST[label] ? { kind: 'crest', src: `/clubs/${CREST[label]}.webp` } : { kind: 'text' } })) },
  seats: scores.map((score, seat) => ({ seat, status: 'in', answered: false, idle: false, score, jokers: seat === 0 ? jokers : FRESH })), mySeat: 0,
  mine: { pick: null, removed: [], doubled: false, jokers }, reveal: null, results: [], standings: null, deadline: inMs(CARD_MS),
});
const oddReveal = (v: DatoFalsoServerView): DatoFalsoServerView => {
  const { fake, explain } = ODD[v.card];
  // The rival is wrong on every other card.
  const picks = [v.mine.pick, v.card % 2 === 0 ? (fake + 1) % 5 : fake];
  const entries = picks.map((pick, seat) => { const right = pick === fake; const doubled = seat === 0 && v.mine.doubled; return { seat, pick, cut: false, doubled, right, points: right ? (doubled ? 2 : 1) : doubled ? -1 : 0 }; });
  return { ...v, phase: 'reveal', seats: v.seats.map((s, i) => ({ ...s, answered: true, score: s.score + entries[i].points })), reveal: { card: v.card, fake, entries, explain }, results: [...v.results, { card: v.card, fake, entries }], deadline: inMs(6_000) };
};
export const oddGame: RivalGame<DatoFalsoServerView, DfCommand> = {
  start: () => oddCard(0, [0, 0]),
  over: (v) => v.phase === 'over',
  tick: (v, age, auto) => {
    if (v.phase === 'reveal') return !past(v.deadline) ? v : v.card + 1 < ODD.length ? { ...oddCard(v.card + 1, v.seats.map((s) => s.score), v.mine.jokers), results: v.results } : { ...v, phase: 'over', standings: demoStandings(v.seats.map((s) => s.score)), deadline: null };
    if (v.mine.pick !== null ? age > 1_500 : past(v.deadline)) return oddReveal(v);
    if (auto && age > 4_500 && v.mine.pick === null) return oddGame.send(v, { type: 'pick', card: v.card, option: ODD[v.card].fake });
    return age > 5_000 && !v.seats[1].answered ? { ...v, seats: v.seats.map((s) => (s.seat === 1 ? { ...s, answered: true } : s)) } : v;
  },
  send: (v, c) => {
    if (v.phase !== 'card' || v.mine.pick !== null) return v;
    if (c.type === 'pick') return { ...v, mine: { ...v.mine, pick: c.option }, seats: v.seats.map((s) => (s.seat === 0 ? { ...s, answered: true } : s)) };
    const { fake } = ODD[v.card];
    return c.kind === 'cut' ? { ...v, mine: { ...v.mine, removed: [(fake + 2) % 5, (fake + 3) % 5], jokers: { ...v.mine.jokers, cut: true } } } : { ...v, mine: { ...v.mine, doubled: true, jokers: { ...v.mine.jokers, double: true } } };
  },
};

/* ── Tenable ── */
const TOP10 = ['Germany', 'Spain', 'France', 'Italy', 'Netherlands', 'Portugal', 'England', 'Czech Republic', 'Russia', 'Belgium'];
/** A country that is not on the list costs a life, a name nobody knows is free. The browser knows the countries. */
const isCountry = (text: string) => {
  const names = new Intl.DisplayNames(['en'], { type: 'region', fallback: 'none' });
  const letters = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];
  const typed = normalizeGridAnswerText(text);
  return typed !== '' && letters.some((x) => letters.some((y) => normalizeGridAnswerText(names.of(x + y) ?? '') === typed));
};
const TEN_MS = 20_000;
const LIVES = 3;
const towerTurn = (v: TenableView, seat: number, rank: number | null, text: string): TenableView => {
  const right = rank !== null;
  const counted = v.seats.map((s) => (s.seat !== seat ? s : right ? { ...s, found: s.found + 1 } : { ...s, lives: s.lives - 1 }));
  const slots = right ? v.slots.map((s) => (s.rank === rank ? { ...s, name: TOP10[rank - 1], by: seat } : s)) : v.slots;
  const done = slots.every((s) => s.name) || counted.every((s) => s.lives <= 0);
  // As from the server: a list's points are in the score once it is over, and until then counted from the tower (liveScore).
  const seats = done ? counted.map((s) => ({ ...s, score: slots.reduce((sum, slot) => (slot.by === s.seat ? sum + slot.rank : sum), 0) })) : counted;
  const turn = seats[other(seat)].lives > 0 ? other(seat) : seat;
  return { ...v, seats, slots, turn: done ? null : turn, epoch: v.epoch + 1, attempt: 0, last: { epoch: v.epoch, attempt: v.attempt, seat, kind: right ? 'right' : 'wrong', text, rank }, phase: done ? 'over' : 'turn', standings: done ? demoStandings(seats.map((s) => s.score)) : null, deadline: done ? null : inMs(TEN_MS) };
};
const RIVAL_FINDS = [2, 7, null, 4, 9, 5, 3, null];
export const tenableGame: RivalGame<TenableView, TenableCommand> = {
  start: () => ({
    phase: 'turn', list: 0, lists: 1, format: 'duel', turnMs: TEN_MS, current: { title: 'European Championships: all-time table', note: null, asOf: '2026-10-15', kind: 'nation' }, slots: emptySlots(), turn: 0, epoch: 1, attempt: 0, maxLives: LIVES,
    seats: [0, 1].map((seat) => ({ seat, status: 'in' as const, lives: LIVES, score: 0, found: 0 })), mySeat: 0, last: null, listEnd: null, listPoints: null, final: true, standings: null, deadline: inMs(TEN_MS),
  }),
  over: (v) => v.phase === 'over',
  tick: (v, age, auto) => {
    if (v.phase !== 'turn') return v;
    if (past(v.deadline)) return towerTurn(v, v.turn!, null, '—');
    if (age < 4_500 || (v.turn === 0 && !auto)) return v;
    const free = v.slots.filter((s) => !s.name).map((s) => s.rank);
    const want = v.turn === 1 ? RIVAL_FINDS[Math.floor(v.epoch / 2) % RIVAL_FINDS.length] : free[0];
    const rank = want === null ? null : free.includes(want) ? want : free[0];
    return towerTurn(v, v.turn!, rank, rank === null ? 'Greece' : TOP10[rank - 1]);
  },
  send: (v, c) => {
    if (v.phase !== 'turn' || v.turn !== 0) return v;
    const rank = TOP10.findIndex((n) => normalizeGridAnswerText(n) === normalizeGridAnswerText(c.text)) + 1;
    if (rank && v.slots[rank - 1].name) return { ...v, attempt: v.attempt + 1, last: { epoch: v.epoch, attempt: v.attempt, seat: 0, kind: 'repeat', text: c.text, rank } };
    if (!rank && !isCountry(c.text)) return { ...v, attempt: v.attempt + 1, last: { epoch: v.epoch, attempt: v.attempt, seat: 0, kind: 'unknown', text: c.text, rank: null } };
    return towerTurn(v, 0, rank || null, c.text);
  },
};

/* ── Minesweeper ── */
const FITS = ['Pedro', 'Xavi', 'Iniesta', 'Busquets', 'Piqué', 'Villa', 'Puyol', 'Casillas'];
const MINES = ['Cristiano', 'Robben', 'Sneijder', 'Klose', 'Forlán', 'Rooney', 'Drogba', 'Eto’o'];
const DECK = FITS.flatMap((n, i) => [n, MINES[i]]);
const PICK_MS = 60_000;
const mineRound = (round: number, scores: [number, number], results: BuscaminasRankedView['results']): BuscaminasRankedView => ({
  phase: 'turn', round, totalRounds: 3, difficulty: 'easy', points: 1, prompt: 'Won the 2010 World Cup', opener: (round % 2) as 0 | 1, turn: (round % 2) as 0 | 1, pickIndex: 0, found: 0, needed: 8,
  cards: DECK.map((_, i) => DECK[(i * 7 + round * 3) % 16]).map((name) => ({ id: `${round}-${name}`, name, img: '/buscaminas/no-photo.webp', pick: null, fits: null })), results, scores, timeouts: [0, 0], seatStatus: ['in', 'in'], over: false, standings: null, deadline: inMs(PICK_MS),
});
const minePick = (v: BuscaminasRankedView, seat: 0 | 1, id: string, auto = false): BuscaminasRankedView => {
  const card = v.cards.find((c) => c.id === id);
  if (!card || card.pick || v.phase !== 'turn' || v.turn !== seat) return v;
  const safe = FITS.includes(card.name);
  const found = v.found + (safe ? 1 : 0);
  const done = !safe || found === v.needed;
  const cards = v.cards.map((c) => ({ ...c, pick: c.id === id ? { seat, auto } : c.pick, fits: done || c.id === id || c.pick ? FITS.includes(c.name) : null }));
  if (!done) return { ...v, cards, found, pickIndex: v.pickIndex + 1, turn: other(seat) as 0 | 1, deadline: inMs(PICK_MS) };
  const points: [number, number] = safe ? [1, 1] : seat === 0 ? [0, 1] : [1, 0];
  return { ...v, cards, found, phase: 'reveal', scores: [v.scores[0] + points[0], v.scores[1] + points[1]], results: [...v.results, { outcome: safe ? 'cleared' : 'mine', by: safe ? null : seat, points }], deadline: inMs(4_000) };
};
export const mineGame: RivalGame<BuscaminasRankedView, BuscaminasRankedCommand> = {
  start: () => mineRound(0, [0, 0], []),
  over: (v) => v.phase === 'over',
  tick: (v, age, auto) => {
    if (v.phase === 'reveal') return !past(v.deadline) ? v : v.round + 1 < v.totalRounds ? mineRound(v.round + 1, v.scores, v.results) : { ...v, phase: 'over', over: true, standings: demoStandings(v.scores), deadline: null };
    if (v.phase !== 'turn') return v;
    const open = v.cards.filter((c) => !c.pick);
    const due = v.turn === 1 || auto ? age > 2_600 : past(v.deadline);
    if (!due) return v;
    const bang = v.turn === 1 && v.pickIndex >= (v.round === 1 ? 2 : 4);
    return minePick(v, v.turn, open.find((c) => FITS.includes(c.name) !== bang)!.id, v.turn === 0);
  },
  send: (v, c) => minePick(v, 0, c.cardId),
};

/* ── What Minute ── */
const all = (s: string) => ({ es: s, en: s, ka: s, tr: s });
const GOALS: Array<{ goal: MinutoRankedView['goal']; minute: number; added: number; rival: number }> = [
  { minute: 90, added: 3, rival: 88, goal: { id: 'g1', tier: 'easy', comp: 'CL', year: 2014, date: '2014-05-24', stage: 'final', group: null, leg: null, home: { kind: 'club', crest: null, name: all('Real Madrid') }, away: { kind: 'club', crest: null, name: all('Atlético Madrid') }, score: [4, 1], aet: true, pens: null, side: 'home', scorer: { name: all('Sergio Ramos'), photo: null }, penalty: false, scoreAfter: [1, 1], image: null } },
  { minute: 45, added: 0, rival: 41, goal: { id: 'g2', tier: 'easy', comp: 'CL', year: 2002, date: '2002-05-15', stage: 'final', group: null, leg: null, home: { kind: 'club', crest: null, name: all('Leverkusen') }, away: { kind: 'club', crest: null, name: all('Real Madrid') }, score: [1, 2], aet: false, pens: null, side: 'away', scorer: { name: all('Zinedine Zidane'), photo: null }, penalty: false, scoreAfter: [1, 2], image: null } },
];
const MIN_MS = 30_000;
const minuteRound = (round: number, scores: [number, number], results: MinutoRankedView['results']): MinutoRankedView => ({
  phase: 'guess', round, totalRounds: GOALS.length, goal: GOALS[round].goal, me: { answered: false, guess: null }, rival: { answered: false }, answered: [false, false], settled: null, results, scores, idle: [0, 0], seatStatus: ['in', 'in'], over: false, standings: null, deadline: inMs(MIN_MS),
});
export const minuteGame: RivalGame<MinutoRankedView, MinutoRankedCommand> = {
  start: () => minuteRound(0, [0, 0], []),
  over: (v) => v.phase === 'over',
  tick: (v, age, auto) => {
    if (v.phase === 'reveal') return !past(v.deadline) ? v : v.round + 1 < v.totalRounds ? minuteRound(v.round + 1, v.scores, v.results) : { ...v, phase: 'over', over: true, standings: demoStandings(v.scores), deadline: null };
    if (v.phase !== 'guess') return v;
    const { minute, added, rival } = GOALS[v.round];
    if (auto && !v.me!.answered && age > 4_000) return minuteGame.send(v, { type: 'guess', round: v.round, minute: v.round === 0 ? 70 : minute });
    if (!(v.me!.answered ? age > 1_500 : past(v.deadline))) return v;
    const guesses: [number | null, number | null] = [v.me!.guess, rival];
    const off = guesses.map((g) => (g === null ? Infinity : Math.abs(g - minute - added)));
    const best = Math.min(...off);
    const points = off.map((o) => (o === best ? (o === 0 ? 3 : 1) : 0)) as [number, number];
    const settled = { guesses, answer: { base: minute, added }, points };
    return { ...v, phase: 'reveal', answered: [true, true], settled, results: [...v.results, settled], scores: [v.scores[0] + points[0], v.scores[1] + points[1]], deadline: inMs(6_000) };
  },
  send: (v, c) => (v.phase === 'guess' && !v.me?.answered ? { ...v, me: { answered: true, guess: c.minute }, answered: [true, v.answered[1]] } : v),
};

/* ── Closest Wins ── */
/** `rival` and `auto`: what the rival says, and what your side says when it plays itself. */
export type DemoNumber = AproximadoQuestion & { rival: number; auto: number };
const NUMBERS: DemoNumber[] = [
  { id: 'n1', kind: 'goals', prompt: 'How many goals did Lionel Messi score in 2012?', unit: 'goals', precision: 0, exactWithin: 0, value: 91, rival: 84, auto: 91 },
  { id: 'n2', kind: 'fee', prompt: 'What did PSG pay Barcelona for Neymar?', unit: '€M', precision: 0, exactWithin: 1, value: 222, rival: 198, auto: 120 },
  { id: 'n3', kind: 'apps', prompt: 'How many matches did Paolo Maldini play for AC Milan?', unit: 'matches', precision: 0, exactWithin: 0, value: 902, rival: 850, auto: 880 },
];
const looks = demoLooks();
const NUM_MS = 20_000;
export type ClosestDemoView = AproximadoRoomView & { deadline: string | null };
const numberRound = (numbers: readonly DemoNumber[], round: number, scores: number[], results: AproximadoRoomView['results']): ClosestDemoView => ({
  phase: 'guess', round, totalRounds: numbers.length, scoring: 'closest', question: numbers[round], seats: scores.map((score, seat) => ({ seat, name: seat === 0 ? 'You' : 'Rival', avatar: looks[seat], status: 'in', answered: false, idle: false, score })),
  mySeat: 0, myGuess: null, reveal: null, results, standings: null, deadline: inMs(NUM_MS),
});
type ClosestCommand = { type: 'guess'; value: number };
const guessNumber = (v: ClosestDemoView, c: ClosestCommand): ClosestDemoView => (v.phase === 'guess' && v.myGuess === null ? { ...v, myGuess: c.value, seats: v.seats.map((s) => (s.seat === 0 ? { ...s, answered: true } : s)) } : v);
export const closestGameOf = (numbers: readonly DemoNumber[]): RivalGame<ClosestDemoView, ClosestCommand> => ({
  start: () => numberRound(numbers, 0, [0, 0], []),
  over: (v) => v.phase === 'over',
  tick: (v, age, auto) => {
    if (v.phase === 'reveal') return !past(v.deadline) ? v : v.round + 1 < v.totalRounds ? numberRound(numbers, v.round + 1, v.seats.map((s) => s.score), v.results) : { ...v, phase: 'over', standings: standings(2, v.results), deadline: null };
    if (v.phase !== 'guess') return v;
    const q = numbers[v.round];
    if (auto && v.myGuess === null && age > 4_000) return guessNumber(v, { type: 'guess', value: q.auto });
    if (!(v.myGuess !== null ? age > 1_500 : past(v.deadline))) return v;
    const reveal = scoreRound([v.myGuess, q.rival], q.value, q.exactWithin, 'closest', q.precision);
    return { ...v, phase: 'reveal', reveal, results: [...v.results, reveal], seats: v.seats.map((s) => ({ ...s, answered: true, score: s.score + reveal.entries[s.seat].points })), deadline: inMs(8_000) };
  },
  send: guessNumber,
});
export const closestGame = closestGameOf(NUMBERS);

/* ── Countdown ── */
const LISTS: Array<{ prompt: string; names: string[] }> = [
  { prompt: 'Clubs that have won the Champions League since 2000', names: ['Real Madrid', 'Bayern Munich', 'AC Milan', 'Porto', 'Liverpool', 'Barcelona', 'Manchester United', 'Inter', 'Chelsea', 'Manchester City', 'Paris Saint-Germain'] },
  { prompt: 'Countries that have won the World Cup', names: ['Brazil', 'Germany', 'Italy', 'Argentina', 'France', 'Uruguay', 'England', 'Spain'] },
  { prompt: 'Ballon d’Or winners since 2000', names: ['Luís Figo', 'Michael Owen', 'Ronaldo', 'Pavel Nedvěd', 'Andriy Shevchenko', 'Ronaldinho', 'Fabio Cannavaro', 'Kaká', 'Cristiano Ronaldo', 'Lionel Messi', 'Luka Modrić', 'Karim Benzema', 'Rodri', 'Ousmane Dembélé'] },
];
const LIST_MS = 45_000;
const listStart = (list: number, scores: number[], results: number[][]): CountdownDuelView => ({
  phase: 'list', list, totalLists: LISTS.length, listMs: LIST_MS, current: { id: `list-${list}`, prompt: LISTS[list].prompt, answers: LISTS[list].names.length }, claims: [], missed: null,
  seats: scores.map((score, seat) => ({ seat, status: 'in', score, here: 0 })), mySeat: 0, results, standings: null, deadline: inMs(LIST_MS),
});
const listClaim = (v: CountdownDuelView, seat: number, name: string): CountdownDuelView => ({
  ...v, claims: [...v.claims, { seat, name }], seats: v.seats.map((s) => (s.seat === seat ? { ...s, score: s.score + 1, here: s.here + 1 } : s)),
});
const listLeft = (v: CountdownDuelView) => LISTS[v.list].names.filter((n) => !v.claims.some((c) => c.name === n));
export const countdownGame: RivalGame<CountdownDuelView, CountdownDuelCommand> = {
  start: () => listStart(0, [0, 0], []),
  over: (v) => v.phase === 'over',
  tick: (v, age, auto) => {
    if (v.phase === 'over') return v;
    if (v.phase === 'reveal') return !past(v.deadline) ? v : v.list + 1 < LISTS.length ? listStart(v.list + 1, v.seats.map((s) => s.score), v.results) : { ...v, phase: 'over', standings: demoStandings(v.seats.map((s) => s.score)), deadline: null };
    const left = listLeft(v);
    if (past(v.deadline) || left.length === 0) return { ...v, phase: 'reveal', missed: left, results: [...v.results, v.seats.map((s) => s.here)], deadline: inMs(7_000) };
    // The rival knows four of each list; left to itself the demo types too.
    if (auto && age > 1_700) return listClaim(v, v.claims.length % 3 === 2 ? 1 : 0, left[0]);
    return !auto && age > 5_000 && v.seats[1].here < 4 ? listClaim(v, 1, left[left.length - 1]) : v;
  },
  send: (v, c) => { const name = v.phase === 'list' ? listLeft(v).find((n) => sameName(c.text, n)) : undefined; return name ? listClaim(v, 0, name) : v; },
};

/* ── Career Path ── */
const CAREERS: Array<{ name: string; clubs: string[] }> = [
  { name: 'Zlatan Ibrahimović', clubs: ['Malmö', 'Ajax', 'Juventus', 'Inter', 'Barcelona', 'AC Milan', 'Paris Saint-Germain', 'Manchester United', 'LA Galaxy'] },
  { name: 'Luis Suárez', clubs: ['Nacional', 'Groningen', 'Ajax', 'Liverpool', 'Barcelona', 'Atlético Madrid'] },
  { name: 'Andrea Pirlo', clubs: ['Brescia', 'Inter', 'AC Milan', 'Juventus', 'New York City'] },
  { name: 'Samuel Eto’o', clubs: ['Real Madrid', 'Mallorca', 'Barcelona', 'Inter', 'Anzhi', 'Chelsea', 'Everton'] },
];
const CAREER_MS = 25_000;
const careerStart = (career: number, scores: number[], results: CareerDuelView['results']): CareerDuelView => ({
  phase: 'career', career, totalCareers: CAREERS.length, careerMs: CAREER_MS, maxTries: 3, current: { id: `career-${career}`, clubs: CAREERS[career].clubs.map((label) => ({ label, matchName: label })) },
  seats: scores.map((score, seat) => ({ seat, status: 'in', score, tries: 0, passed: false, out: false })), mySeat: 0, reveal: null, results, standings: null, deadline: inMs(CAREER_MS),
});
const careerClose = (v: CareerDuelView, winner: number | null): CareerDuelView => {
  const reveal = { career: v.career, name: CAREERS[v.career].name, winner };
  return { ...v, phase: 'reveal', reveal, results: [...v.results, reveal], seats: v.seats.map((s) => (s.seat === winner ? { ...s, score: s.score + 1 } : s)), deadline: inMs(5_000) };
};
const careerMiss = (v: CareerDuelView, seat: number): CareerDuelView => ({ ...v, seats: v.seats.map((s) => (s.seat === seat ? { ...s, tries: s.tries + 1, out: s.tries + 1 >= v.maxTries } : s)) });
export const careerGame: RivalGame<CareerDuelView, CareerDuelCommand> = {
  start: () => careerStart(0, [0, 0], []),
  over: (v) => v.phase === 'over',
  tick: (v, age, auto) => {
    if (v.phase === 'over') return v;
    if (v.phase === 'reveal') return !past(v.deadline) ? v : v.career + 1 < CAREERS.length ? careerStart(v.career + 1, v.seats.map((s) => s.score), v.results) : { ...v, phase: 'over', reveal: null, standings: demoStandings(v.seats.map((s) => s.score)), deadline: null };
    if (past(v.deadline) || v.seats.every((s) => s.out)) return careerClose(v, null);
    // The rival tries once and misses, then finds the second career.
    if (age > 4_000 && v.seats[1].tries === 0) return careerMiss(v, 1);
    if (age > (auto ? 3_000 : 9_000) && v.career === 1) return careerClose(v, 1);
    return auto && age > 3_000 && !v.seats[0].out ? careerClose(v, 0) : v;
  },
  send: (v, c) => {
    if (v.phase !== 'career' || v.seats[0].out) return v;
    if (c.type === 'pass') return { ...v, seats: v.seats.map((s) => (s.seat === 0 ? { ...s, passed: true, out: true } : s)) };
    return sameName(c.text, CAREERS[v.career].name) ? careerClose(v, 0) : careerMiss(v, 0);
  },
};

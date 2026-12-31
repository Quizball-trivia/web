/**
 * What a duel's result means: one short line under its title (who has the ball now and which way it went), with ✓ / ✗
 * over each player and an arrow along the pitch. Everything is read off the settled duel (outcome, outcomeFrom,
 * outcomeNote, the answers, the result cards); no rule is re-derived here. A result a playstyle changed (matches from
 * before they were removed) says how, cause then effect.
 */

import type { CardId, OutcomeNote } from './zoneMatch.cards';
import { GLOVES_SAVE_NOTE, type MatchState } from './zoneMatch.machine';
import { counted, fill, zoneMatchCopy, type ZoneMatchCopy } from './zoneMatch.copy';
import { MATCH_ROUNDS, mirrorZone, otherZoneSide, pitchColumn, type AttackZone, type BattleOutcome, type Possession, type ZoneSide } from './zoneMatch.rules';

export type Mark = 'right' | 'wrong' | null;

export interface OutcomeReason {
  /** e.g. "They move closer to your goal"; empty for a goal (the screen says who scored). */
  line: string;
  /** Who answered right / wrong (null: no question was played, e.g. a Goalkeeper Gloves save). */
  marks: Record<ZoneSide, Mark>;
  /** Pitch columns (0 your side … 2 their side; −1 / 3 = inside your / their goal): where it was won → where it ends. */
  fromColumn: number;
  toColumn: number;
  /** The side the move favours (its colour on the pitch). */
  side: ZoneSide;
  /** forward: the ball travels; spot: the turn changes on the spot; held: no ground; goal: into the net; over: no attack is left. */
  kind: 'forward' | 'spot' | 'held' | 'goal' | 'over';
  /** Zones travelled (forward and goal moves). */
  zones: number;
}

const ZONE_STEP: Record<AttackZone, number> = { own: 0, centre: 1, opponent: 2 };

/** How many zones a change of possession carried the ball forward (0: the turn changed on the spot). */
export function stealStep(from: Possession, outcome: BattleOutcome): number {
  if (outcome.kind !== 'turnover') return 0;
  return ZONE_STEP[outcome.next.zone] - ZONE_STEP[mirrorZone(from.zone)];
}

/** The reason for the settled duel on screen, or null outside a result. */
export function outcomeReason(state: Pick<MatchState, 'battleStep' | 'outcome' | 'outcomeFrom' | 'outcomeNote' | 'mcq' | 'numeric' | 'cardEvents' | 'duelNo'> & Partial<Pick<MatchState, 'stage' | 'round'>>, locale = 'en'): OutcomeReason | null {
  const outcome = state.outcome;
  const from = state.outcomeFrom;
  if (state.battleStep !== 'outcome' || !outcome || !from) return null;
  return describeOutcome(from, outcome, {
    note: state.outcomeNote,
    answers: state.mcq ? { player: state.mcq.answers.player, opponent: state.mcq.answers.opponent, correct: state.mcq.question.correctIndex } : null,
    tiebreak: Boolean(state.numeric?.result),
    last: outcome.roundOver && (state.stage === 'shootout' || (state.stage === 'play' && state.round === MATCH_ROUNDS - 1)),
    results: state.cardEvents.filter((event) => event.duelNo === state.duelNo && event.phase === 'result').map((event) => ({ card: event.card, side: event.side })),
  }, locale);
}

export interface ReasonInput {
  note: OutcomeNote | null;
  /** The duel's answers (null: no question was played). */
  answers: { player: number | null; opponent: number | null; correct: number } | null;
  /** The number tiebreak decided it. */
  tiebreak: boolean;
  /** The last attack of the match (or a penalty): a lost ball goes to nobody. */
  last?: boolean;
  /** The cards that moved this result (the result card's chips). */
  results: { card: CardId; side: ZoneSide }[];
}

/** Who has the ball now and which way it went, in one short line. */
function plainLine(outcome: BattleOutcome, c: ZoneMatchCopy, { gainer, forward }: { gainer: ZoneSide; forward: boolean }): string {
  const p = c.reason.plain;
  const mine = gainer === 'player';
  switch (outcome.kind) {
    case 'goal':
      // The title and who scored say it.
      return '';
    case 'advance':
      return mine ? p.closerYou : p.closerThem;
    case 'turnover':
      // (That it changed hands is the title.)
      return forward ? (mine ? p.closerYou : p.closerThem) : mine ? p.takeYou : p.takeThem;
    default:
      return mine ? p.nextYou : p.nextThem;
  }
}

export function describeOutcome(from: Possession, outcome: BattleOutcome, input: ReasonInput, locale = 'en'): OutcomeReason {
  const c = zoneMatchCopy(locale);
  const r = c.reason;
  const zonesWord = (n: number) => counted(locale, r.zones, n);
  const attacker = from.attacker;
  const defender = otherZoneSide(attacker);
  const gloves = input.note === GLOVES_SAVE_NOTE;
  const marks: Record<ZoneSide, Mark> =
    gloves || !input.answers
      ? { player: null, opponent: null }
      : {
          player: input.answers.player === input.answers.correct ? 'right' : 'wrong',
          opponent: input.answers.opponent === input.answers.correct ? 'right' : 'wrong',
        };
  const has = (card: CardId, side: ZoneSide) => input.results.some((r) => r.card === card && r.side === side);

  // Who gained: the scorer, the side that keeps going, or the side that takes over.
  const gainer: ZoneSide = outcome.kind === 'goal' ? outcome.scorer : outcome.kind === 'advance' || outcome.kind === 'held' ? attacker : outcome.next.attacker;

  // The cause.
  let cause: string;
  if (gloves) cause = c.cards['goalkeeper-gloves'].name;
  else if (input.note === 'golden-boot') cause = r.goldenBoot;
  else if (input.note === 'first-touch') cause = r.firstTouch;
  else if (input.note === 'long-ball-lands') cause = r.longBallLands;
  else if (input.note === 'long-ball-cut') cause = r.longBallCut;
  else if (input.note === 'offside-trap') cause = r.offside;
  else if (input.tiebreak) cause = gainer === 'player' ? r.tiebreakYours : r.tiebreakTheirs;
  else if (marks.player && marks.opponent) cause = r.answers[`${marks.player}-${marks.opponent}`];
  else cause = r.duelWon;

  // The effect, and how far.
  const fromColumn: number = pitchColumn(from);
  let toColumn: number = fromColumn;
  let kind: OutcomeReason['kind'];
  let effect: string;
  let zones = 0;
  switch (outcome.kind) {
    case 'goal':
      kind = 'goal';
      toColumn = outcome.scorer === 'player' ? 3 : -1;
      zones = Math.abs(toColumn - fromColumn);
      effect = outcome.stolen ? r.stealNearGoal : from.zone === 'opponent' ? r.goal : fill(r.straightIn, { zones: zonesWord(zones) });
      break;
    case 'advance':
      kind = 'forward';
      toColumn = pitchColumn(outcome.next);
      zones = Math.abs(toColumn - fromColumn);
      effect = zonesWord(zones);
      break;
    case 'held':
      kind = 'held';
      effect = r.busHeld;
      break;
    case 'turnover': {
      const step = stealStep(from, outcome);
      toColumn = pitchColumn(outcome.next);
      zones = Math.abs(toColumn - fromColumn);
      kind = zones > 0 ? 'forward' : 'spot';
      // A save can still carry the ball forward (the keeper's side breaking with Counter-Attack or Tiki-Taka): the line
      // follows the move worked out above, never an assumed "same spot".
      effect = gloves
        ? zones > 0 ? fill(r.savedZones, { zones: zonesWord(zones) }) : r.savedSpot
        : step > 0 && marks[defender] === 'right' && marks[attacker] === 'wrong' ? fill(r.cleanSteal, { zones: zonesWord(zones) }) : zones > 0 ? fill(r.ballWon, { zones: zonesWord(zones) }) : r.turnOverSpot;
      break;
    }
    case 'bothWrong':
      toColumn = pitchColumn(outcome.next);
      zones = Math.abs(toColumn - fromColumn);
      kind = zones > 0 ? 'forward' : 'spot';
      effect = zones > 0 ? fill(r.turnOverZones, { zones: zonesWord(zones) }) : r.turnOverSpot;
      break;
  }

  // Nobody attacks again: only who was right, never where the ball goes next.
  if (input.last && (outcome.kind === 'turnover' || outcome.kind === 'bothWrong')) {
    return { line: cause, marks, fromColumn, toColumn: fromColumn, side: gainer, kind: 'over', zones: 0 };
  }

  // The cards that added a zone.
  const extras: string[] = [];
  if (outcome.kind !== 'held') {
    for (const card of ['captains-armband', 'tiki-taka', 'counter-attack'] as const) {
      if (has(card, gainer)) extras.push(fill(r.extra, { card: c.cards[card].name }));
    }
  }
  // Both missed: the result card's title says that already, so the line only adds what it means.
  const lead = outcome.kind === 'bothWrong' ? `${effect.charAt(0).toLocaleUpperCase(locale)}${effect.slice(1)}` : fill(r.line, { cause, effect });
  const byCard = input.results.length > 0 || (input.note !== null && input.note !== 'out-of-numerics') || outcome.kind === 'held';
  const line = byCard ? (extras.length ? fill(r.withExtras, { line: lead, extras: extras.join(', ') }) : lead) : plainLine(outcome, c, { gainer, forward: toColumn !== fromColumn });
  return { line, marks, fromColumn, toColumn, side: gainer, kind, zones };
}

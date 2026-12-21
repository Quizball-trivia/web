import type { Mcq } from './zoneMatch.machine';

/**
 * Whether this seat may still send `index` for the open question. Nothing goes out once its answer is locked (or shown
 * as on its way): the server would only refuse it. Second Ball's retry is the one second answer, never on the option it
 * already missed with; an option its 50/50 removed never locks.
 */
export function canAnswer(mcq: Pick<Mcq, 'answers' | 'firstMiss' | 'hidden'>, index: number): boolean {
  return mcq.answers.player === null && mcq.firstMiss.player !== index && !mcq.hidden.player.includes(index);
}

/**
 * Every option each side tapped, for the answers' reveal (real option indexes). A side's final answer is in `answers`;
 * a Second Ball's first miss is only in `firstMiss`, so without this a click would go unshown: the side that missed
 * and never answered again is named on its miss (`mine` / `theirs`), and a miss followed by another answer is kept
 * beside it (`myMiss` / `theirMiss`). Before the reveal nothing of the other side's is known, and your own miss is
 * drawn by the open question itself.
 */
export function revealedPicks(
  mcq: { answers: Record<'player' | 'opponent', number | null>; firstMiss: Record<'player' | 'opponent', number | null> },
  revealed: boolean,
): { mine: number | null; theirs: number | null; myMiss: number | null; theirMiss: number | null } {
  const second = (side: 'player' | 'opponent') => {
    const answer = mcq.answers[side];
    const miss = mcq.firstMiss[side];
    return revealed && answer !== null && miss !== null && miss !== answer ? miss : null;
  };
  return {
    mine: mcq.answers.player ?? (revealed ? mcq.firstMiss.player : null),
    theirs: revealed ? mcq.answers.opponent ?? mcq.firstMiss.opponent : null,
    myMiss: second('player'),
    theirMiss: second('opponent'),
  };
}

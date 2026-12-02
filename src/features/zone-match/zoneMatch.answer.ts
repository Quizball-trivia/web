import type { Mcq } from './zoneMatch.machine';

/**
 * Whether this seat may still send `index` for the open question. Nothing goes out once its answer is locked (or shown
 * as on its way): the server would only refuse it. Second Ball's retry is the one second answer, never on the option it
 * already missed with; an option its 50/50 removed never locks.
 */
export function canAnswer(mcq: Pick<Mcq, 'answers' | 'firstMiss' | 'hidden'>, index: number): boolean {
  return mcq.answers.player === null && mcq.firstMiss.player !== index && !mcq.hidden.player.includes(index);
}

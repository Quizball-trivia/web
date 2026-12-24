/**
 * A player's Season 2 personality (from how they played) and the emblem of a game: small, so the profile can name a
 * personality without loading the recap's screens.
 */
import type { SeasonText } from './copy';
import type { S2Wrapped } from './pack';

const GAME_EMBLEM: Record<string, string> = {
  'Kick Off': 'quiz-match', 'Tic Tac Toe': 'tic-tac-toe', Auction: 'auction', Tenable: 'tenable', 'Football Draft': 'football-draft',
  'Played for Both': 'played-for-both', Minesweeper: 'minesweeper', 'What Minute?': 'what-minute', 'Darts 501': 'darts-501', 'Name Chain': 'name-chain',
  'Closest Wins': 'closest-wins', 'Who Am I?': 'clues', Codenames: 'codenames', 'Dato falso': 'dato-falso', Connections: 'connections', Horserace: 'horserace',
  Último: 'ultimo', 'Guess the Goal': 'guess-the-goal',
};
const KEY_EMBLEM: Record<string, string> = {
  quiz_match: 'quiz-match', tic_tac_toe: 'tic-tac-toe', auction: 'auction', tenable: 'tenable', draft: 'football-draft', shared_player: 'played-for-both',
  buscaminas: 'minesweeper', minuto: 'what-minute', darts501: 'darts-501', name_chain: 'name-chain', aproximado: 'closest-wins', pistas: 'clues',
  codenames: 'codenames', dato_falso: 'dato-falso', conexiones: 'connections', football_race: 'horserace', ultimo: 'ultimo', guess_the_goal: 'guess-the-goal',
};
export const emblemOf = (game: string) => KEY_EMBLEM[game] ?? GAME_EMBLEM[game] ?? 'daily-classics';

/** The player's personality for the season, from how they played (its words: copy personas). */
export type PersonaId = keyof SeasonText['c']['personas'];
export function personaOf(w: S2Wrapped): { id: PersonaId; emblem: string; color: string; params: Record<string, string | number> } {
  const share = w.top[0] ? w.top[0].plays / Math.max(1, w.plays) : 0;
  const winRate = w.qm?.matches ? (w.qm.wins ?? 0) / w.qm.matches : 0;
  if (w.days.length >= 120) return { id: 'everPresent', emblem: 'calendar', color: '#0E9A97', params: {} };
  if ((w.qm?.matches ?? 0) >= 300 && winRate >= 0.8) return { id: 'finisher', emblem: 'lightning', color: '#E0457B', params: {} };
  if (w.favHour != null && w.favHour >= 0 && w.favHour <= 5) return { id: 'nightOwl', emblem: 'moon', color: '#273A8C', params: {} };
  if (w.favHour != null && w.favHour >= 6 && w.favHour <= 9) return { id: 'earlyBird', emblem: 'sunrise', color: '#F07B2E', params: {} };
  if (w.games >= 25) return { id: 'explorer', emblem: 'compass', color: '#1F9D55', params: { n: w.games } };
  if (share >= 0.6 && w.top[0]) return { id: 'specialist', emblem: emblemOf(w.top[0].key ?? w.top[0].game), color: '#7A4CD9', params: { game: w.top[0].key ?? w.top[0].game } };
  if (w.streak.len >= 30) return { id: 'grinder', emblem: 'star', color: '#D93A3A', params: { n: w.streak.len } };
  return { id: 'regular', emblem: 'star', color: '#1645FF', params: {} };
}
/** The persona's name and line in the player's language. */
export function personaText(T: SeasonText, p: ReturnType<typeof personaOf>): { name: string; line: string } {
  const words = T.c.personas[p.id];
  const params = { ...p.params, ...(typeof p.params.game === 'string' ? { game: T.game(p.params.game) } : {}), ...(typeof p.params.n === 'number' ? { n: T.num(p.params.n) } : {}) };
  return { name: words.name, line: T.f(words.line, params) };
}


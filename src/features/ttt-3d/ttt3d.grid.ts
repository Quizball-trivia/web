/**
 * The mock match as the real Tic Tac Toe screen sees it: TttState → FootballGridState (the server's shape), so the
 * game's own HUD, board and answer sheet (football-grid) render it unchanged. Invented content only (ttt3d.fixtures).
 */

import type { FootballGridCriterionView, FootballGridSeriesInfo, FootballGridState, OpponentInfo } from '@/lib/realtime/socket.types';
import type { GridTypeaheadPreparedPlayer } from '@/lib/football-grid/typeahead';
import { normalizeGridAnswerText } from '@/lib/football-grid/typeahead';
import { TTT_RIVAL, findFootballer, tttContent, type TttCategory } from './ttt3d.fixtures';
import { boardOf, deadBoard, turnDeadline, SERIES_GAMES, TURN_MS, type Seat, type TttState } from './ttt3d.game';

export const SELF_ID = 'ttt-you';
export const RIVAL_ID = 'ttt-rival';
export const userOf = (seat: Seat) => (seat === 'you' ? SELF_ID : RIVAL_ID);

function criterion(c: TttCategory): FootballGridCriterionView {
  if (c.real) return { ...c.real, id: c.id };
  // Honours read as the game's trophy/award family; no asset key, so the board draws its own fallback art.
  return { id: c.id, key: c.id, family: c.kind === 'club' ? 'club' : 'trophy_award', labelEn: c.label, labelKa: c.label, assetKey: null, difficulty: 'normal' };
}

const footballerId = (name: string) => `inv-${normalizeGridAnswerText(name).replace(/ /g, '-')}`;

export function gridState(s: TttState, now: number): FootballGridState {
  const board = boardOf(s);
  const live = s.status === 'play' && now >= s.lockedUntil;
  const actionable = live && !s.draw.pending;
  const phase: FootballGridState['phase'] = s.status === 'intro' ? 'countdown' : s.status === 'play' ? 'turn' : 'terminal';
  return {
    matchId: `ttt-staged-${s.series.game}`,
    status: phase === 'terminal' ? 'completed' : phase === 'countdown' ? 'countdown' : 'active',
    phase,
    board: {
      boardId: `ttt-board-${s.boardNo}`,
      boardVersion: 1,
      checksum: 'invented',
      columns: board.cols.map(criterion) as FootballGridState['board']['columns'],
      rows: board.rows.map(criterion) as FootballGridState['board']['rows'],
    },
    players: [
      { userId: SELF_ID, seat: 1, isBot: false, handoffAcknowledged: true, ready: true, noActionTimeouts: 0, pauseBudgetRemainingMs: 30_000, drawOfferLockedUntilTurn: s.draw.cooldownUntilTurn },
      { userId: RIVAL_ID, seat: 2, isBot: true, handoffAcknowledged: true, ready: true, noActionTimeouts: 0, pauseBudgetRemainingMs: 30_000 },
    ],
    openerUserId: userOf(s.opener),
    // "Your turn" only when you can act: while a claim plays out (its ball in the air) or the rival weighs your draw
    // offer, the move shows as the rival's, so the HUD, the squares and Skip never offer what does nothing.
    currentPlayerUserId: s.status !== 'play' ? null : actionable ? userOf(s.turn) : RIVAL_ID,
    winnerUserId: s.winner ? userOf(s.winner) : null,
    turnNumber: s.turnNumber,
    stateVersion: s.nextId,
    claims: s.cells.flatMap((c, cellIndex) => (c ? [{ cellIndex, footballPlayerId: findFootballer(c.name)?.id ?? footballerId(c.name), displayName: c.name, imageUrl: findFootballer(c.name)?.image ?? null, claimantUserId: userOf(c.by), turnNumber: 0 }] : [])),
    phaseDeadlineAt: null,
    turnDeadlineAt: null,
    turnRemainingMs: live ? Math.min(TURN_MS, Math.max(0, turnDeadline(s) - now)) : TURN_MS,
    pausedAt: null,
    reconnectDeadlineAt: null,
    completionReason: s.status === 'won' ? 'line' : s.status === 'drawn' ? (s.cells.every(Boolean) ? 'board_full' : deadBoard(s.cells) ? 'board_dead' : 'draw_agreed') : null,
    drawOffer: s.draw.pending ? { byUserId: userOf(s.draw.pending), turnNumber: s.turnNumber, offeredAt: new Date(0).toISOString() } : null,
    settings: { turnMs: TURN_MS, answerMode: 'type', boardDifficulty: null },
  };
}

export function gridSeries(s: TttState): FootballGridSeriesInfo {
  return {
    seriesId: 'ttt-staged',
    format: SERIES_GAMES === 3 ? 'bo3' : 'single',
    gameIndex: s.series.game,
    targetWins: 2,
    wins: { [SELF_ID]: s.series.you, [RIVAL_ID]: s.series.rival },
    draws: s.series.draws,
    winnerUserId: s.series.over ? (s.series.you > s.series.rival ? SELF_ID : s.series.rival > s.series.you ? RIVAL_ID : null) : null,
    finished: s.series.over,
  };
}

export const RIVAL_INFO: OpponentInfo = { id: RIVAL_ID, username: TTT_RIVAL.name, avatarUrl: null, avatarCustomization: TTT_RIVAL.look };

/** The answer sheet's suggestions: every footballer in play (the list never narrows to the right answers). */
export const rosterOf = (): GridTypeaheadPreparedPlayer[] => tttContent.footballers.map((f) => ({
  id: f.id ?? footballerId(f.name),
  nameEn: f.name,
  nameKa: null,
  wordsEn: normalizeGridAnswerText(f.name).split(' ').filter(Boolean),
  wordsKa: [],
  wordsRu: [],
  wordsEl: [],
}));

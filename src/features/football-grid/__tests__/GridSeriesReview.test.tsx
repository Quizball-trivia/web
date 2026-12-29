import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { FootballGridState } from '@/lib/realtime/socket.types';

vi.mock('@/contexts/LocaleContext', () => ({ useLocale: () => ({ locale: 'en', t: (key: string) => key }) }));
vi.mock('../components/FootballGridPortrait', () => ({ FootballGridPortrait: () => null }));

const post = vi.hoisted(() => vi.fn(async () => null));
vi.mock('@/lib/repositories/dailyGameApi', () => ({ createDailyGameCall: () => (_path: string, _method: string, body: unknown) => (post as (body: unknown) => Promise<null>)(body) }));

const { GridSeriesReview } = await import('../GridSeriesReview');

const criterion = (id: string) => ({ id, key: id, family: 'club' as const, labelEn: id, labelKa: id, assetKey: null, difficulty: 'normal' as const });
const board = (matchId: string, winnerUserId: string | null, claimed: string): FootballGridState => ({
  matchId, winnerUserId,
  board: { boardId: matchId, boardVersion: 1, checksum: 'x', rows: ['Row A', 'Row B', 'Row C'].map(criterion), columns: ['Col 1', 'Col 2', 'Col 3'].map(criterion) },
  claims: [{ cellIndex: 0, claimantUserId: 'me', footballPlayerId: 'f1', displayName: claimed, imageUrl: null }],
}) as unknown as FootballGridState;

const first = board('m1', 'me', 'Aldo Primo');
const last = board('m2', null, 'Bruno Secondo');
const props = { last, boards: [first, last], answers: {}, selfUserId: 'me', onRequestReview: vi.fn(), onRequestAnswers: vi.fn() };

beforeEach(() => vi.clearAllMocks());
afterEach(() => vi.useRealTimers());

it('asks for the whole match and shows every board in it', () => {
  render(<GridSeriesReview {...props} />);
  expect(props.onRequestReview).toHaveBeenCalledWith('m2');
  expect(screen.getByText('This board was drawn')).toBeInTheDocument();
  expect(screen.getByText('Bruno Secondo')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Board 1' }));
  expect(screen.getByText('You won this board')).toBeInTheDocument();
  expect(screen.getByText('Aldo Primo')).toBeInTheDocument();
});

it('shows the last board alone until the others arrive', () => {
  render(<GridSeriesReview {...props} boards={null} />);
  expect(screen.getByText('Bruno Secondo')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Board 1' })).toBeNull();
});

it("a tapped square lists its accepted answers, asked for that square's own board", () => {
  const { rerender } = render(<GridSeriesReview {...props} />);
  fireEvent.click(screen.getByRole('button', { name: 'Board 1' }));
  fireEvent.click(screen.getByRole('button', { name: 'Row B × Col 3' }));
  expect(props.onRequestAnswers).toHaveBeenCalledWith('m1', 5);
  const players = Array.from({ length: 14 }, (_, n) => ({ playerId: `p${n}`, name: `Invented ${n}`, nameKa: null, nameRu: null, nameEl: null, imageUrl: null }));
  rerender(<GridSeriesReview {...props} answers={{ 'm1:5': { matchId: 'm1', cellIndex: 5, total: 20, players } }} />);
  expect(screen.getByText('Accepted answers: 20')).toBeInTheDocument();
  expect(screen.queryByText('Invented 13')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Show all answers' }));
  expect(screen.getByText('Invented 13')).toBeInTheDocument();
  expect(screen.getByText('and 6 more')).toBeInTheDocument();
});

it('takes a report about a square of the board on screen', async () => {
  render(<GridSeriesReview {...props} />);
  fireEvent.click(screen.getByRole('button', { name: 'Board 1' }));
  fireEvent.click(screen.getByRole('button', { name: 'Report a mistake' }));
  const sheet = within(screen.getByRole('dialog'));
  // A refused name has its own button during the match, so it is not asked for here.
  expect(sheet.queryByRole('button', { name: 'My answer was right' })).toBeNull();
  fireEvent.click(sheet.getByRole('button', { name: 'Row B × Col 3' }));
  fireEvent.click(sheet.getByRole('button', { name: 'The question is wrong' }));
  expect(post).toHaveBeenCalledExactlyOnceWith({ game: 'football-grid', place: 'match', context: 'm1', round: 5, kind: 'question_wrong', locale: 'en' });
  expect(await sheet.findByRole('status')).toBeInTheDocument();
});

it('an unanswered request offers another try', () => {
  vi.useFakeTimers();
  render(<GridSeriesReview {...props} />);
  fireEvent.click(screen.getByRole('button', { name: 'Row A × Col 2' }));
  act(() => { vi.advanceTimersByTime(6_100); });
  fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
  expect(props.onRequestAnswers).toHaveBeenCalledTimes(2);
});

it('says a called-off board was called off, not drawn', () => {
  const off = { ...board('m3', null, 'Carlo Terzo'), status: 'cancelled', completionReason: 'administrative_cancel' } as FootballGridState;
  render(<GridSeriesReview {...props} last={off} boards={[off]} />);
  expect(screen.getByText('This board was called off')).toBeInTheDocument();
  expect(screen.queryByText('This board was drawn')).toBeNull();
});

it('asks for the board list again when no reply came, a few times at most', () => {
  vi.useFakeTimers();
  render(<GridSeriesReview {...props} boards={null} />);
  act(() => { vi.advanceTimersByTime(6_100); });
  expect(props.onRequestReview).toHaveBeenCalledTimes(2);
  for (let i = 0; i < 6; i += 1) act(() => { vi.advanceTimersByTime(6_100); });
  expect(props.onRequestReview).toHaveBeenCalledTimes(4);
});

it('tells how many answers were left out even when the short list shows whole', () => {
  render(<GridSeriesReview {...props} />);
  fireEvent.click(screen.getByRole('button', { name: 'Board 1' }));
  fireEvent.click(screen.getByRole('button', { name: 'Row B × Col 3' }));
  const players = Array.from({ length: 5 }, (_, n) => ({ playerId: `q${n}`, name: `Made Up ${n}`, nameKa: null, nameRu: null, nameEl: null, imageUrl: null }));
  render(<GridSeriesReview {...props} answers={{ 'm1:5': { matchId: 'm1', cellIndex: 5, total: 9, players } }} />);
  fireEvent.click(screen.getAllByRole('button', { name: 'Board 1' }).at(-1)!);
  fireEvent.click(screen.getAllByRole('button', { name: 'Row B × Col 3' }).at(-1)!);
  expect(screen.getByText('and 4 more')).toBeInTheDocument();
});

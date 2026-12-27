'use client';

import { useEffect, useState } from 'react';
import { useLocale } from '@/contexts/LocaleContext';
import { ReportFlag } from '@/features/report';
import { localizedPlayerName } from '@/lib/football-grid/playerName';
import type { FootballGridAnswersPayload, FootballGridState } from '@/lib/realtime/socket.types';
import { cn } from '@/lib/utils';
import { FootballGridPortrait } from './components/FootballGridPortrait';
import { criterionLabel } from './criterionLabel';
import { fillReview, GRID_REVIEW_COPY } from './gridReview.copy';

/** The server answers within a second; after this long without a reply the list offers another try. */
const REPLY_TIMEOUT_MS = 6_000;
/** Ways a board stops without anyone winning or drawing it. */
const CALLED_OFF = new Set(['administrative_cancel', 'loading_no_show', 'simultaneous_disconnect']);
/** Asks for the board list again this many times when no reply comes (a reply lost to a dropped connection). */
const REVIEW_RETRIES = 3;

export const gridAnswersKey = (matchId: string, cellIndex: number) => `${matchId}:${cellIndex}`;

/**
 * Every board of the match that just ended, one at a time: who claimed which square, and for any square the
 * footballers that were accepted. Boards and answers are asked from the server, which only sends finished ones.
 */
export function GridSeriesReview({ last, boards, answers, selfUserId, onRequestReview, onRequestAnswers }: {
  last: FootballGridState;
  /** All finished boards of the series in order, once the server sent them; the last one shows meanwhile. */
  boards: FootballGridState[] | null;
  answers: Record<string, FootballGridAnswersPayload>;
  selfUserId: string;
  onRequestReview: (matchId: string) => void;
  onRequestAnswers: (matchId: string, cellIndex: number) => void;
}) {
  const { locale } = useLocale();
  const copy = GRID_REVIEW_COPY[locale];
  const [picked, setPicked] = useState<number | null>(null);
  const [cell, setCell] = useState<number | null>(null);
  const lastId = last.matchId;
  useEffect(() => { onRequestReview(lastId); }, [lastId, onRequestReview]);
  // A lost reply would leave only the last board: ask again a few times while the list has not come.
  const waiting = !boards?.length;
  const [asked, setAsked] = useState(0);
  useEffect(() => {
    if (!waiting || asked >= REVIEW_RETRIES) return;
    const timer = window.setTimeout(() => { setAsked((n) => n + 1); onRequestReview(lastId); }, REPLY_TIMEOUT_MS);
    return () => window.clearTimeout(timer);
  }, [waiting, asked, lastId, onRequestReview]);

  const shown = boards?.length ? boards : [last];
  const index = picked === null ? shown.length - 1 : Math.min(picked, shown.length - 1);
  const board = shown[index];
  const squares = board.board.rows.flatMap((row, r) => board.board.columns.map((column, c) => ({ round: r * 3 + c, label: `${criterionLabel(row, locale)} × ${criterionLabel(column, locale)}` })));
  const claims = new Map(board.claims.map((claim) => [claim.cellIndex, claim]));
  const calledOff = !board.winnerUserId && (board.status === 'cancelled' || CALLED_OFF.has(board.completionReason ?? ''));
  const outcome = calledOff ? copy.boardCancelled : !board.winnerUserId ? copy.boardDrawn : board.winnerUserId === selfUserId ? copy.boardWon : copy.boardLost;

  return (
    <section className="mt-7 text-left" aria-label={copy.title}>
      <h2 className="px-1 font-poppins text-sm font-black uppercase tracking-wide text-white/75">{copy.title}</h2>
      <p className="mt-1 px-1 text-xs font-semibold text-white/60">{copy.body}</p>
      {shown.length > 1 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {shown.map((entry, at) => (
            <button key={entry.matchId} type="button" aria-pressed={at === index} onClick={() => { setPicked(at); setCell(null); }}
              className={cn('rounded-full px-3.5 py-2 font-poppins text-xs font-bold', at === index ? 'bg-brand-yellow text-black' : 'bg-white/10 text-white/75')}>
              {fillReview(copy.board, at + 1)}
            </button>
          ))}
        </div>
      )}
      <p className={cn('mt-3 px-1 text-sm font-bold', calledOff ? 'text-white/70' : !board.winnerUserId ? 'text-brand-yellow' : board.winnerUserId === selfUserId ? 'text-brand-green' : 'text-brand-red-soft')}>{outcome}</p>
      <div dir="ltr" className="mt-2 grid grid-cols-4 gap-1.5 rounded-[22px] bg-black/25 p-2">
        <span />
        {board.board.columns.map((column) => <Clue key={column.id} label={criterionLabel(column, locale)} />)}
        {board.board.rows.flatMap((row, r) => [
          <Clue key={row.id} label={criterionLabel(row, locale)} />,
          ...board.board.columns.map((column, c) => {
            const cellIndex = r * 3 + c;
            const claim = claims.get(cellIndex);
            const mine = claim?.claimantUserId === selfUserId;
            return (
              <button key={cellIndex} type="button" aria-expanded={cell === cellIndex} onClick={() => setCell(cell === cellIndex ? null : cellIndex)}
                aria-label={`${criterionLabel(row, locale)} × ${criterionLabel(column, locale)}`}
                className={cn('flex min-h-[76px] min-w-0 flex-col items-center justify-center gap-1 rounded-2xl border-2 p-1',
                  claim ? (mine ? 'border-brand-cyan bg-brand-cyan/20' : 'border-brand-red-soft bg-brand-red-soft/15') : 'border-white/10 bg-white/5',
                  cell === cellIndex && 'ring-2 ring-brand-yellow')}>
                {claim ? (
                  <>
                    <FootballGridPortrait source={claim.imageUrl} playerId={claim.footballPlayerId} className="size-9" />
                    <span className="line-clamp-2 w-full break-words text-center text-[10px] font-bold leading-tight text-white">{claim.displayName}</span>
                  </>
                ) : <span aria-hidden="true" className="text-xl font-bold text-white/40">+</span>}
              </button>
            );
          }),
        ])}
      </div>
      {cell !== null && (
        <CellAnswers key={gridAnswersKey(board.matchId, cell)} answers={answers[gridAnswersKey(board.matchId, cell)]}
          title={`${criterionLabel(board.board.rows[Math.floor(cell / 3)], locale)} × ${criterionLabel(board.board.columns[cell % 3], locale)}`}
          ask={() => onRequestAnswers(board.matchId, cell)} />
      )}
      <div className="flex justify-center pt-3">
        <ReportFlag key={board.matchId} target={{ game: 'football-grid', place: 'match', context: board.matchId }} locale={locale} items={squares} />
      </div>
    </section>
  );
}

function Clue({ label }: { label: string }) {
  return <span className="grid min-w-0 place-items-center rounded-2xl bg-white/10 p-1 text-center text-[10px] font-bold leading-tight text-white [overflow-wrap:anywhere]"><span className="line-clamp-4">{label}</span></span>;
}

function CellAnswers({ answers, title, ask }: { answers: FootballGridAnswersPayload | undefined; title: string; ask: () => void }) {
  const { locale } = useLocale();
  const copy = GRID_REVIEW_COPY[locale];
  const [attempt, setAttempt] = useState(0);
  const [timedOut, setTimedOut] = useState(false);
  const [all, setAll] = useState(false);
  const ready = Boolean(answers?.players);
  useEffect(() => {
    if (ready) return;
    ask();
    const timer = window.setTimeout(() => setTimedOut(true), REPLY_TIMEOUT_MS);
    return () => window.clearTimeout(timer);
    // `ask` is rebuilt each render; one request per open cell and per retry is the point.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt, ready]);

  const failed = !ready && (timedOut || answers?.players === null);
  const players = answers?.players ?? [];
  const visible = all ? players : players.slice(0, 12);
  return (
    <div className="mt-3 rounded-[22px] border border-white/10 bg-black/25 p-3">
      <h3 className="text-sm font-bold text-white">{title}</h3>
      {!ready && !failed && <p role="status" className="mt-2 text-sm text-white/70">{copy.loading}</p>}
      {failed && (
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <p role="alert" className="text-sm text-white/80">{copy.failed}</p>
          <button type="button" onClick={() => { setTimedOut(false); setAttempt(attempt + 1); }} className="rounded-full bg-white/15 px-4 py-2 text-sm font-bold text-white">{copy.retry}</button>
        </div>
      )}
      {answers && ready && (
        <>
          <p className="mt-1 text-xs font-semibold text-white/70">{fillReview(copy.allAnswers, answers.total)}</p>
          <ul className={cn('mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3', all && 'max-h-80 overflow-y-auto')}>
            {visible.map((player) => (
              <li key={player.playerId} className="flex min-w-0 items-center gap-2 rounded-2xl bg-white/5 p-1.5">
                <FootballGridPortrait source={player.imageUrl} playerId={player.playerId} className="size-9 shrink-0" />
                <span className="min-w-0 text-xs font-bold leading-tight text-white [overflow-wrap:anywhere]">{localizedPlayerName(locale, player.name, player)}</span>
              </li>
            ))}
          </ul>
          {!all && players.length > visible.length && (
            <button type="button" onClick={() => setAll(true)} className="mt-3 w-full rounded-2xl bg-white/10 px-4 py-3 text-sm font-bold text-white">{copy.showAll}</button>
          )}
          {(all || players.length <= visible.length) && answers.total > players.length && <p className="mt-2 text-center text-xs font-semibold text-white/70">{fillReview(copy.moreAnswers, answers.total - players.length)}</p>}
        </>
      )}
    </div>
  );
}

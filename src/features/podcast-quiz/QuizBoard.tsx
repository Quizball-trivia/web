'use client';

import type { PodcastQuizBoard, PodcastQuizBoardRow } from '@/lib/api/endpoints';
import { cn } from '@/lib/utils';
import { quizTime } from './quizFormat';

const MEDAL = ['🥇', '🥈', '🥉'] as const;

function Row({ row, total }: { row: PodcastQuizBoardRow; total: number }) {
  return (
    <li className={cn('flex items-center gap-3 rounded-lg px-3 py-2.5', row.is_you ? 'bg-brand-green/25 ring-1 ring-brand-green' : 'odd:bg-line/30')}>
      <span className="w-8 shrink-0 text-center font-poppins text-sm tabular-nums text-white/70">{row.rank <= 3 ? MEDAL[row.rank - 1] : row.rank}</span>
      <span className={cn('min-w-0 flex-1 truncate font-poppins text-sm text-white', (row.rank <= 3 || row.is_you) && 'font-bold')}>
        {row.nickname ?? '—'}
        {row.is_you && <span className="ml-1.5 text-xs font-semibold text-brand-green-light">(შენ)</span>}
      </span>
      <span className="shrink-0 font-poppins text-sm font-bold tabular-nums text-white">{row.correct}/{total}</span>
      <span className="w-12 shrink-0 text-right font-poppins text-xs tabular-nums text-white/70">{quizTime(row.time_ms)}</span>
    </li>
  );
}

/** Most right answers first, then the quickest. Your own row is always in view once you have finished. */
export function QuizBoard({ board, total, failed, onRetry }: { board: PodcastQuizBoard | undefined; total: number; failed: boolean; onRetry: () => void }) {
  const meOutside = board?.me && !board.rows.some((r) => r.is_you) ? board.me : null;
  return (
    <section className="rounded-2xl bg-surface-page-alt/90 p-3 ring-1 ring-line backdrop-blur-md">
      <div className="mb-2 flex items-baseline justify-between gap-3 px-1">
        <h2 className="font-poppins text-base font-bold text-white">ლიდერბორდი</h2>
        {board && <span className="font-poppins text-xs text-white/70">{board.players} მოთამაშე</span>}
      </div>
      {failed && !board ? (
        <div className="py-6 text-center">
          <p className="font-poppins text-sm text-white/70">ლიდერბორდი ვერ ჩაიტვირთა.</p>
          <button type="button" onClick={onRetry} className="mt-3 min-h-11 rounded-full bg-line/50 px-5 font-poppins text-sm font-semibold text-white hover:bg-line/80">თავიდან ცდა</button>
        </div>
      ) : !board ? (
        <div className="space-y-1.5" aria-busy="true">
          {Array.from({ length: 5 }, (_, i) => <div key={i} className="h-10 animate-pulse rounded-lg bg-line/30" />)}
        </div>
      ) : board.rows.length === 0 ? (
        <p className="px-1 py-4 font-poppins text-sm text-white/70">ჯერ არავის დაუმთავრებია. იყავი პირველი!</p>
      ) : (
        <>
          <ol className="max-h-[46dvh] overflow-y-auto">{board.rows.map((r) => <Row key={`${r.rank}-${r.nickname}`} row={r} total={total} />)}</ol>
          {meOutside && <ol className="mt-2 border-t border-line pt-2"><Row row={meOutside} total={total} /></ol>}
        </>
      )}
    </section>
  );
}

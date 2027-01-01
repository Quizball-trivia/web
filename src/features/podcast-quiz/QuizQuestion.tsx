'use client';

/**
 * One question with its answer buttons or box. While the clip tells the answer only your own answer stays up; then the
 * same view comes back for the verdict, with the right answer in green.
 */

import { useEffect, useRef, useState } from 'react';
import { Check, X } from 'lucide-react';
import type { PodcastQuizAnswer, PodcastQuizQuestion, PodcastQuizResult } from '@/lib/api/endpoints';
import { ChoiceButton } from '@/features/live-show/views/QuestionViews';
import { PutInOrderBoard } from '@/features/weekend-league/gauntlet/PutInOrderBoard';
import { cn } from '@/lib/utils';
import { typedNumber } from './quizFormat';

/** An answer still on the screen this close to the end goes in as it is. */
const CLOSING_MS = 700;

interface Props {
  q: PodcastQuizQuestion;
  leftMs: number;
  /** Your answer is on its way, or settled. */
  sent: PodcastQuizAnswer | undefined;
  /** Null until the verdict may show. */
  result: PodcastQuizResult | null;
  /** The clip is on: it says what was right, this view does not. */
  watching: boolean;
  onAnswer: (answer: PodcastQuizAnswer) => void;
}

const TRUE = 'მართალია';
const FALSE = 'ტყუილია';

function yourAnswer(q: PodcastQuizQuestion, sent: PodcastQuizAnswer | undefined): string | null {
  if (sent == null) return 'დრო ამოიწურა';
  if (typeof sent === 'boolean') return `შენი პასუხი: ${sent ? TRUE : FALSE}`;
  if (Array.isArray(sent)) return null;
  const text = q.kind === 'choice' ? q.options?.[Number(sent)] : q.unit ? `${sent} ${q.unit}` : String(sent);
  return `შენი პასუხი: ${text}`;
}

function Taps({ q, sent, result, onAnswer }: Props) {
  const values: Array<{ value: number | boolean; label: string }> = q.kind === 'true_false'
    ? [{ value: true, label: TRUE }, { value: false, label: FALSE }]
    : (q.options ?? []).map((label, value) => ({ value, label }));
  return (
    <div className={q.kind === 'true_false' ? 'grid grid-cols-2 gap-3' : 'flex flex-col gap-2.5'}>
      {values.map(({ value, label }) => {
        const picked = sent === value;
        const state = result
          ? value === result.solution.right ? 'correct' : picked ? 'wrong' : 'dim'
          : sent === undefined ? 'idle' : picked ? 'picked' : 'dim';
        return (
          <ChoiceButton
            key={String(value)}
            option={{ id: String(value), label: { en: label, ka: label } }}
            locale="ka"
            state={state}
            share={null}
            disabled={sent !== undefined}
            onPick={() => onAnswer(value)}
          />
        );
      })}
    </div>
  );
}

function Typed({ q, leftMs, sent, result, onAnswer }: Props) {
  const number = q.kind === 'number';
  const [text, setText] = useState('');
  const box = useRef<HTMLInputElement>(null);
  const value = number ? typedNumber(text) : text.trim() || null;
  const open = sent === undefined;
  // A keyboard on the desk types at once; a phone would push the question away with its own.
  useEffect(() => { if (window.matchMedia('(pointer: fine)').matches) box.current?.focus({ preventScroll: true }); }, []);
  const closing = open && value !== null && leftMs <= CLOSING_MS;
  useEffect(() => { if (closing) onAnswer(value); }, [closing, value, onAnswer]);
  return (
    <form className="flex flex-col gap-2.5" onSubmit={(e) => { e.preventDefault(); if (open && value !== null) onAnswer(value); }}>
      {q.clues && (
        <ol className="flex flex-col gap-1.5">
          {q.clues.map((clue, i) => (
            <li key={clue} className="flex gap-3 rounded-xl bg-line/30 px-4 py-2.5 font-poppins text-sm font-semibold leading-snug text-white">
              <span className="text-brand-yellow">{i + 1}</span>{clue}
            </li>
          ))}
        </ol>
      )}
      <div className="relative">
        <input
          ref={box}
          value={text}
          onChange={(e) => setText(e.target.value)}
          readOnly={!open}
          inputMode={number ? 'numeric' : 'text'}
          maxLength={number ? 14 : 120}
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="send"
          aria-label="შენი პასუხი"
          placeholder={number ? 'ჩაწერე რიცხვი' : 'ჩაწერე პასუხი'}
          className={cn(
            'h-14 w-full rounded-2xl border-2 bg-line/30 px-4 font-poppins text-lg font-bold text-white outline-none placeholder:text-white/50',
            result ? (result.correct ? 'border-brand-green bg-brand-green/25' : 'border-brand-red bg-brand-red/15') : 'border-line focus:border-white',
            q.unit && 'pr-28',
          )}
        />
        {q.unit && <span className="pointer-events-none absolute inset-y-0 right-4 flex items-center font-poppins text-base font-semibold text-white/70">{q.unit}</span>}
      </div>
      {!result && (
        <button type="submit" disabled={!open || value === null} className="h-14 rounded-2xl bg-brand-yellow font-poppins text-base font-bold text-play-ink transition-colors hover:bg-brand-yellow-deep disabled:opacity-45">
          პასუხი
        </button>
      )}
    </form>
  );
}

function Order({ q, leftMs, sent, result, onAnswer }: Props) {
  const lines = q.options ?? [];
  if (result?.solution.order) {
    const mine = Array.isArray(result.answer) ? result.answer : null;
    return (
      <ol className="flex flex-col gap-2">
        {result.solution.order.map((shown, place) => {
          const ok = mine?.[place] === shown;
          return (
            <li key={shown} className={cn('flex items-center gap-3 rounded-xl border-2 px-3 py-2.5 font-poppins text-sm font-bold text-white', ok ? 'border-brand-green bg-brand-green/25' : 'border-line bg-line/30')}>
              <span className="w-6 shrink-0 text-center text-lg text-brand-yellow">{place + 1}</span>
              <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{lines[shown]}</span>
              {ok
                ? <Check className="size-5 shrink-0 text-brand-green" aria-label="სწორად დადე" />
                : mine && <span className="flex shrink-0 items-center gap-1 text-xs text-white/70"><X className="size-4 text-brand-red" aria-hidden />შენთან {mine.indexOf(shown) + 1}</span>}
            </li>
          );
        })}
      </ol>
    );
  }
  return (
    <PutInOrderBoard
      items={lines.map((label, i) => ({ id: String(i), label }))}
      locked={sent !== undefined}
      windowClosing={leftMs <= CLOSING_MS}
      correctOrder={null}
      onSubmit={(ids) => onAnswer(ids.map(Number))}
    />
  );
}

export function QuizQuestion(props: Props) {
  const { q, watching } = props;
  const mine = watching ? yourAnswer(q, props.sent) : null;
  return (
    <div className="flex flex-col gap-3 sm:gap-4">
      <h2 className="rounded-2xl bg-line/30 px-4 py-3.5 text-center font-poppins text-base font-bold sm:px-5 sm:py-5 sm:text-xl leading-snug text-white [overflow-wrap:anywhere]">{q.prompt}</h2>
      {mine && <p className="text-center font-poppins text-base font-bold text-white [overflow-wrap:anywhere]">{mine}</p>}
      {/* Kept mounted: what was typed is still there when the verdict comes. */}
      <div className={watching ? 'hidden' : undefined}>
        {q.kind === 'order' ? <Order {...props} /> : q.kind === 'typed' || q.kind === 'number' ? <Typed {...props} /> : <Taps {...props} />}
      </div>
    </div>
  );
}

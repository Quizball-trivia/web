'use client';

/** The verdict, stamped on the video the moment the hosts have given the answer. The box under the video says it in words. */

import type { CSSProperties, ReactNode } from 'react';
import { Check, Clock, X } from 'lucide-react';
import type { PodcastQuizResult } from '@/lib/api/endpoints';
import { orshabatobaDisplay } from '@/features/orshabatoba/fonts';
import { cn } from '@/lib/utils';
import styles from './verdictStamp.module.css';

export type Verdict = 'right' | 'wrong' | 'late';
export const VERDICT_TEXT: Record<Verdict, string> = { right: 'სწორია!', wrong: 'არასწორია', late: 'დრო ამოიწურა' };
export const verdictFor = (r: PodcastQuizResult): Verdict => (r.correct ? 'right' : r.timed_out ? 'late' : 'wrong');

const ICON = { right: Check, wrong: X, late: Clock };
const CONFETTI = ['bg-brand-green', 'bg-brand-yellow', 'bg-white'];
const PIECES = 28;

/** Thrown out from the stamp all the way round, in three rings, so no two fly alike. */
const piece = (i: number): CSSProperties => {
  const angle = (i / PIECES) * 2 * Math.PI;
  const reach = 30 + (i % 3) * 14;
  return { '--x': `${Math.cos(angle) * reach}cqw`, '--y': `${Math.sin(angle) * reach * 0.6}cqw`, '--r': `${(i % 2 ? 1 : -1) * (220 + i * 20)}deg`, '--late': `${(i % 4) * 30}ms` } as CSSProperties;
};

export function VerdictStamp({ verdict, children }: { verdict: Verdict; children?: ReactNode }) {
  const right = verdict === 'right';
  const Icon = ICON[verdict];
  return (
    <div data-verdict={verdict} className={cn(styles.stage, 'absolute inset-0 overflow-hidden bg-black/75')}>
      <div aria-hidden className={cn(styles.flash, 'absolute inset-0', right ? 'bg-brand-green' : 'bg-brand-red')} />
      <div aria-hidden className={cn('absolute inset-0 flex items-center justify-center pb-[8cqw]', !right && styles.shake)}>
        <div className={cn(styles.ring, 'absolute size-[30cqw] rounded-full border-4', right ? 'border-brand-green' : 'border-brand-red')} />
        {right && Array.from({ length: PIECES }, (_, i) => <span key={i} style={piece(i)} className={cn(styles.piece, 'absolute h-[2.6cqw] w-[1.4cqw]', CONFETTI[i % 3])} />)}
        <div className={cn(styles.stamp, 'flex items-center gap-[2.5cqw] rounded-[3cqw] border-[0.9cqw] px-[4.5cqw] py-[2.5cqw] text-white', right ? 'border-white bg-brand-green' : 'border-white bg-brand-red')}>
          <Icon className="size-[9cqw] shrink-0" strokeWidth={3.5} />
          <span className={cn(orshabatobaDisplay.className, 'whitespace-nowrap leading-tight', verdict === 'late' ? 'text-[6.5cqw]' : 'text-[9cqw]')}>{VERDICT_TEXT[verdict]}</span>
        </div>
      </div>
      <div className={cn(styles.after, 'absolute inset-x-0 bottom-3 flex justify-center')}>{children}</div>
    </div>
  );
}

'use client';

/** Dev: the Quiz Match storyboard (every screen and event in order, from fixtures). Guarded by NODE_ENV; browser-only. */

import dynamic from 'next/dynamic';

const QuizMatchStoryboard = dynamic(() => import('@/features/zone-match/storyboard/QuizMatchStoryboard').then((m) => m.QuizMatchStoryboard), { ssr: false });

export default function DevQuizMatchPage() {
  if (process.env.NODE_ENV !== 'development') {
    return <div className="flex min-h-dvh items-center justify-center bg-surface-page font-poppins text-white">Dev only</div>;
  }
  return <QuizMatchStoryboard />;
}

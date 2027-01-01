'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { Brain } from 'lucide-react';
import { ApiError } from '@/lib/api/api';
import { getPodcastQuiz } from '@/lib/api/endpoints';
import { queryKeys } from '@/lib/queries/queryKeys';
import { useAuthStore } from '@/stores/auth.store';
import { cn } from '@/lib/utils';

/** The quiz that is on: the server answers 404 while it is not loaded or closed, and then nothing links to it. */
export const PODCAST_QUIZ_SLUG = 'orshabatoba';
export const PODCAST_QUIZ_PATH = '/orshabatoba/quiz';

/** The way into the podcast quiz, with where you stand in it. Renders nothing while there is no quiz. */
export function PodcastQuizLink({ className }: { className?: string }) {
  const userId = useAuthStore((s) => s.user?.id ?? null);
  const { data: quiz, error } = useQuery({
    queryKey: queryKeys.podcastQuiz.overview(PODCAST_QUIZ_SLUG, userId), queryFn: () => getPodcastQuiz(PODCAST_QUIZ_SLUG), staleTime: 60_000, retry: false,
    // It opens and closes while the page stays up.
    refetchInterval: 120_000, refetchOnWindowFocus: true,
  });
  if (!quiz || (error instanceof ApiError && error.status === 404)) return null;
  const { you } = quiz;
  return (
    <Link
      href={PODCAST_QUIZ_PATH}
      className={cn('flex w-full items-center gap-3 rounded-xl bg-black/35 px-4 py-3 text-left ring-1 ring-line transition-colors hover:bg-black/50', className)}
    >
      <Brain className="size-7 shrink-0 text-brand-yellow" aria-hidden />
      <span className="min-w-0 flex-1">
        <span className="block font-poppins text-base font-bold leading-snug text-white">{quiz.title}</span>
        <span className="block font-poppins text-sm font-semibold text-white/70">
          {you?.done ? `შენი შედეგი: ${you.correct} / ${quiz.total}`
            : you && you.answered > 0 ? `გააგრძელე: ${you.answered} / ${quiz.total}`
              : `${quiz.total} კითხვა · ერთი ცდა`}
        </span>
      </span>
    </Link>
  );
}

'use client';

import { useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/stores/auth.store';
import { useAuthPromptStore } from '@/stores/authPrompt.store';
import { rememberPostAuthRedirect } from '@/lib/auth/postAuthRedirect';
import { useOrshabatobaAudience } from '@/features/live-event/useOrshabatobaAudience';
import { PODCAST_QUIZ_PATH, PODCAST_QUIZ_SLUG } from '@/features/podcast-quiz/PodcastQuizLink';
import { PodcastQuizScreen, quizApi } from '@/features/podcast-quiz/PodcastQuizScreen';

/** The ორშაბათობა quiz: played alone, once, in the podcast's studio. */
export default function OrshabatobaQuizPage() {
  const router = useRouter();
  const audience = useOrshabatobaAudience();
  const status = useAuthStore((s) => s.status);
  const userId = useAuthStore((s) => s.user?.id ?? null);
  const openAuthPrompt = useAuthPromptStore((s) => s.open);
  const api = useMemo(() => quizApi(PODCAST_QUIZ_SLUG, userId), [userId]);
  // For the people the podcast is for, like the live show; anyone else has nothing to see here.
  useEffect(() => { if (audience === false) router.replace('/events'); }, [audience, router]);
  if (audience !== true || status === 'loading') return <div className="min-h-dvh bg-surface-page-alt" />;
  return (
    <PodcastQuizScreen
      // Another account is another attempt.
      key={userId ?? 'guest'}
      slug={PODCAST_QUIZ_SLUG}
      api={api}
      userId={userId}
      signedOut={status !== 'authenticated'}
      onSignIn={() => { rememberPostAuthRedirect(PODCAST_QUIZ_PATH); openAuthPrompt(); }}
      onExit={() => router.push('/events')}
    />
  );
}

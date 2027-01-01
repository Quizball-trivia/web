'use client';

/**
 * /dev/orshabatoba-quiz: the podcast quiz played against a stand-in server in this tab (nothing is saved).
 * It plays public/__local/podcast-quiz.json when that git-ignored file exists; questions never enter this public repo.
 * ?q=<n> starts at a question, ?s=done opens the final screen, ?s=guest the signed-out one.
 */

import { useEffect, useState } from 'react';
import type { PodcastQuizAnswer, PodcastQuizClip, PodcastQuizOverview, PodcastQuizResult } from '@/lib/api/endpoints';
import { PodcastQuizScreen, type QuizApi } from '@/features/podcast-quiz/PodcastQuizScreen';

type Q = {
  kind: 'choice' | 'true_false' | 'typed' | 'number' | 'order'; prompt: string; answer: string; episode: number; clip?: PodcastQuizClip;
  options?: string[]; right?: number | boolean; within?: number; unit?: string; accepted?: string[]; clues?: string[];
};
type Quiz = { title: string; questions: Q[] };

const SECONDS = 30;
// Invented universe only.
const SAMPLE: Quiz = {
  title: 'სანიმუშო ქვიზი',
  questions: [
    { kind: 'choice', prompt: 'რომელმა კლუბმა მოიგო ჩრდილოეთის ლიგა ზედიზედ სამჯერ?', options: ['ატლეტიკო ავრორა', 'რეალ ბრიზა', 'დეპორტივო ნუბე', 'პუერტო აზული'], right: 1, answer: 'რეალ ბრიზა', episode: 1 },
    { kind: 'true_false', prompt: 'ტომას ვარელო რეალ ბრიზაში თამაშობდა.', right: false, answer: 'ტყუილია: ის ავრორაში თამაშობდა', episode: 2 },
    { kind: 'typed', prompt: 'რომელ ქალაქშია პუერტო აზულის სტადიონი?', accepted: ['აზული', 'azuli'], answer: 'აზული', episode: 3 },
    { kind: 'number', prompt: 'რამდენი გოლი გაიტანა ვარელომ პირველ სეზონში?', right: 17, within: 1, unit: 'გოლი', answer: '17 გოლი', episode: 4 },
    { kind: 'order', prompt: 'დაალაგე კლუბები დაარსების წლით, ძველიდან ახლისკენ.', options: ['ავრორა', 'ბრიზა', 'ნუბე', 'აზული'], answer: 'ავრორა, ბრიზა, ნუბე, აზული', episode: 5 },
  ],
};

const plain = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
/** Places on screen → places in the right order: the lines moved on by two. */
const mixed = (q: Q) => (q.options ?? []).map((_, i, all) => (i + 2) % all.length);

function judge(q: Q, a: PodcastQuizAnswer): boolean {
  if (q.kind === 'typed') return typeof a === 'string' && (q.accepted ?? []).some((x) => plain(x) === plain(a));
  if (q.kind === 'number') return typeof a === 'number' && Math.abs(a - Number(q.right)) <= (q.within ?? 0);
  if (q.kind === 'order') return Array.isArray(a) && a.every((shown, place) => mixed(q)[shown] === place);
  return a === q.right;
}

function standIn(quiz: Quiz, from: number): QuizApi {
  let answers = Array.from({ length: from }, (_, i) => ({ ok: i % 3 !== 1, ms: 9_000 }));
  let openedAt = 0;
  const total = quiz.questions.length;
  const you = (): NonNullable<PodcastQuizOverview['you']> => ({
    answered: answers.length, correct: answers.filter((a) => a.ok).length, time_ms: answers.reduce((n, a) => n + a.ms, 0),
    done: answers.length === total, results: answers.map((a) => a.ok), rank: answers.length === total ? 4 : null,
  });
  return {
    overview: async () => ({ slug: 'dev', title: quiz.title, total, seconds: SECONDS, players: 12, you: answers.length ? you() : null }),
    question: async (index) => {
      const q = quiz.questions[index]!;
      openedAt = Date.now();
      return {
        index, total, kind: q.kind, prompt: q.prompt, clues: q.clues ?? null, unit: q.unit ?? null, left_ms: SECONDS * 1000,
        options: q.kind === 'order' ? mixed(q).map((i) => q.options![i]!) : q.options ?? null,
      };
    },
    answer: async (index, answer): Promise<PodcastQuizResult> => {
      const q = quiz.questions[index]!;
      if (index === answers.length) answers = [...answers, { ok: judge(q, answer), ms: Date.now() - openedAt }];
      return {
        index, correct: answers[index]!.ok, timed_out: answer === null, answer, right_share: index % 2 ? null : 0.18, you: you(),
        solution: { text: q.answer, right: q.right ?? null, order: q.kind === 'order' ? mixed(q).map((_, place) => mixed(q).indexOf(place)) : null, episode: q.episode, clip: q.clip ?? null },
      };
    },
    board: async () => {
      const row = (rank: number, nickname: string, correct: number, time_ms: number, is_you = false) => ({ rank, nickname, avatar_url: null, correct, time_ms, is_you });
      const rows = ['gio_10', 'nino', 'luka.k', 'sandro', 'tatia', 'beqa'].map((n, i) => row(i + 1, n, Math.max(0, total - 1 - i), 240_000 + i * 31_000));
      const mine = you();
      if (mine.done) rows.splice(3, 1, row(4, 'შენ', mine.correct, mine.time_ms, true));
      return { players: 12, rows, me: mine.done ? rows[3]! : null };
    },
  };
}

export default function OrshabatobaQuizDemo() {
  const [demo, setDemo] = useState<{ api: QuizApi; guest: boolean } | null>(null);
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    void fetch('/__local/podcast-quiz.json').then((r) => (r.ok ? (r.json() as Promise<Quiz>) : SAMPLE)).catch(() => SAMPLE).then((quiz) => {
      const s = params.get('s');
      const from = s === 'done' ? quiz.questions.length : Math.min(quiz.questions.length - 1, Math.max(0, Number(params.get('q') ?? 1) - 1));
      setDemo({ api: standIn(quiz, from), guest: s === 'guest' });
    });
  }, []);
  if (!demo) return null;
  return <PodcastQuizScreen slug="dev" api={demo.api} userId="dev" signedOut={demo.guest} onSignIn={() => {}} onExit={() => window.location.reload()} />;
}

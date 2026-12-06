import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { CareerPathGame } from '../CareerPathGame';
import { FootballLogicGame } from '../FootballLogicGame';
import { HighLowGame } from '../HighLowGame';
import type { CareerPathSession, FootballLogicSession, HighLowSession } from '@/lib/domain/dailyChallenge';

describe('daily challenge gameplay modes', () => {
  it('renders career path club sequence and resolves accepted answers', () => {
    // Invented clubs and player only (the repository is public).
    const session: CareerPathSession = {
      challengeType: 'careerPath',
      title: 'Career Path',
      description: 'Guess the player',
      questionCount: 1,
      secondsPerQuestion: 30,
      questions: [
        {
          id: 'career-1',
          category: 'Careers',
          difficulty: 'easy',
          prompt: 'Who followed this path?',
          clubs: ['Atlético Aurora', 'Real Brisa', 'Deportivo Nube'],
          clubMatchNames: [],
          displayAnswer: 'Tomás Varelo',
          acceptedAnswers: ['Tomás Varelo', 'Varelo'],
        },
      ],
    };

    render(<CareerPathGame session={session} onBack={vi.fn()} onComplete={vi.fn()} />);

    fireEvent.change(screen.getByPlaceholderText('Type the player name'), {
      target: { value: 'Varelo' },
    });
    fireEvent.click(screen.getByRole('button', { name: /^submit$/i }));

    expect(screen.getByText('Atlético Aurora')).toBeInTheDocument();
    // A correct submit fires the fly-in result splash ("Correct!").
    expect(screen.getByText('Correct!')).toBeInTheDocument();
  });

  it('renders high low matchups and resolves a correct chain', () => {
    const session: HighLowSession = {
      challengeType: 'highLow',
      title: 'High Low',
      description: 'Pick higher values',
      roundCount: 1,
      secondsPerRound: 30,
      rounds: [
        {
          id: 'high-low-1',
          category: 'Premier League',
          difficulty: 'medium',
          prompt: 'Who has more Premier League goals?',
          statLabel: 'All-time Premier League goals',
          matchups: [
            {
              id: 'owen-v-rvp',
              leftName: 'Michael Owen',
              leftValue: 150,
              rightName: 'Robin van Persie',
              rightValue: 144,
            },
          ],
        },
      ],
    };

    render(<HighLowGame session={session} onBack={vi.fn()} onComplete={vi.fn()} />);

    fireEvent.click(screen.getByRole('button', { name: /pick\s*michael owen/i }));

    expect(screen.getByText('All-time Premier League goals')).toBeInTheDocument();
    // Clearing the chain fires the correct fly-in splash ("Correct!").
    expect(screen.getByText('Correct!')).toBeInTheDocument();
  });

  it('renders football logic images and resolves accepted answers', () => {
    const session: FootballLogicSession = {
      challengeType: 'footballLogic',
      title: 'Football Logic',
      description: 'Decode visual clues',
      questionCount: 1,
      secondsPerQuestion: 30,
      questions: [
        {
          id: 'logic-1',
          category: 'Logic',
          difficulty: 'hard',
          prompt: 'Decode the player',
          imageAUrl: 'https://cdn.example.com/stopwatch.png',
          imageBUrl: 'https://cdn.example.com/five.png',
          displayAnswer: 'Robert Lewandowski',
          acceptedAnswers: ['Robert Lewandowski', 'Lewandowski'],
          explanation: 'Five goals in nine minutes.',
        },
      ],
    };

    render(<FootballLogicGame session={session} onBack={vi.fn()} onComplete={vi.fn()} />);

    fireEvent.change(screen.getByPlaceholderText('Type your answer'), {
      target: { value: 'Lewandowski' },
    });
    fireEvent.click(screen.getByRole('button', { name: /^submit$/i }));

    expect(screen.getByAltText('Football logic clue A')).toHaveAttribute('src', session.questions[0].imageAUrl);
    expect(screen.getByText('Correct.')).toBeInTheDocument();
  });
});

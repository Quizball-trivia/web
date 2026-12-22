import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { QuizBoardQuestionCard } from '../quizBoardUi';
import { CluesList } from '../../../auction/components/bidding/parts/CluesList';
import { MoneyDropBoard } from '../../../weekend-league/gauntlet/MoneyDropBoard';

vi.mock('../../lib/i18n', () => ({ useMiniT: () => (key: string) => key }));
vi.mock('@/contexts/LocaleContext', () => ({ useLocale: () => ({ t: (key: string) => key, locale: 'ar' }) }));
vi.mock('@/lib/sounds/gameSounds', async (importOriginal) => ({ ...(await importOriginal<object>()), playSfx: vi.fn() }));
vi.mock('@/components/ui/slider', () => ({ Slider: () => null }));

const prompt = 'ما المنتخب الذي فاز ببطولة كأس العالم لكرة القدم للمرة الأولى في تاريخه؟';
const labels = [
  'Fußballweltmeisterschaftsqualifikationsspiel',
  'منتخب المملكة العربية السعودية لكرة القدم',
  'Εθνική ομάδα ποδοσφαίρου της Ελλάδας',
  'Tim nasional sepak bola Indonesia',
];

function expectWrapping(text: string) {
  const { classList } = screen.getByText(text);
  expect(classList.contains('[overflow-wrap:anywhere]')).toBe(true);
  expect(classList.contains('truncate')).toBe(false);
}

describe('long localized questions and answers', () => {
  it.each(['default', 'partner'] as const)('keeps wrapped %s quiz choices selectable', (variant) => {
    const answer = vi.fn();
    render(
      <div dir="rtl">
        <QuizBoardQuestionCard value={200} steal={false} prompt={prompt} options={labels}
          selected={null} correctIndex={null} onAnswer={answer} variant={variant} />
      </div>,
    );
    expectWrapping(prompt);
    labels.forEach(expectWrapping);
    fireEvent.click(screen.getByText(labels[1]));
    expect(answer).toHaveBeenCalledWith(1);
  });

  it.each([null, '0'])('wraps Money Drop labels with correctId %s', (correctId) => {
    render(
      <MoneyDropBoard options={labels.map((label, index) => ({ id: String(index), label }))}
        budget={1000} locked={false} correctId={correctId} onSubmit={vi.fn()} />,
    );
    labels.forEach(expectWrapping);
  });

  it.each(['panel', 'card'] as const)('wraps only revealed auction clues on the %s', (variant) => {
    render(<CluesList clues={[prompt, labels[0]]} visibleClues={1} variant={variant} />);
    expectWrapping(prompt);
    expect(screen.queryByText(labels[0])).toBeNull();
  });
});

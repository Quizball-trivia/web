import { describe, expect, it } from 'vitest';
import { cardBlocker, cardPhase, fansPoll, IDLE, type MatchState, type Mcq } from '../zoneMatch.machine';
import { completeDeck, ITEM_HELPLINE_CARD, legalDeck, PLAYSTYLES } from '../zoneMatch.cards';
import { HIDDEN_ANSWER, inDisplayOrder, seatView } from '../zoneMatch.view';

// Invented question: the engine works on option indexes only.
const mcq = (over: Partial<Mcq> = {}): Mcq => ({
  key: 1, question: { id: 'q1', prompt: 'Invented?', options: ['w', 'x', 'y', 'z'], correctIndex: 2, categoryId: 'c' } as Mcq['question'],
  categoryName: 'C', offCategory: false, answers: { player: null, opponent: null }, answeredAt: { player: null, opponent: null },
  firstMiss: { player: null, opponent: null }, startedAt: 0, deadline: 12_000, hidden: { player: [], opponent: [] }, hiddenAt: { player: null, opponent: null }, ...over,
});
const state = (m: Mcq, over: Partial<MatchState> = {}): MatchState => ({ ...IDLE, stage: 'play', battleStep: 'mcq', items: true, mcq: m, ...over });

describe('Season 3 helplines (engine v5)', () => {
  it('maps the store ids to cards, and keeps the items out of playstyle decks', () => {
    expect(ITEM_HELPLINE_CARD).toMatchObject({ fans: 'ask-the-fans', freeze: 'freeze-frame', second: 'second-ball', noise: 'crowd-noise', shuffle: 'shuffle-press' });
    expect(PLAYSTYLES.some((c) => c.item)).toBe(false);
    expect(legalDeck(['ask-the-fans', 'crowd-noise'])).toEqual([]);
    for (let i = 0; i < 50; i += 1) expect(completeDeck([]).some((id) => id === 'ask-the-fans' || id === 'shuffle-press')).toBe(false);
  });

  it('Second Ball is live only in an items match; Crowd Noise is refused once they answered', () => {
    expect(cardPhase({ items: true }, 'second-ball')).toBe('live');
    expect(cardPhase({}, 'second-ball')).toBe('blind');
    const s = state(mcq({ answers: { player: null, opponent: 1 } }), { deck: { player: ['crowd-noise'], opponent: [] }, cardWindow: true, duelNo: 1 });
    expect(cardBlocker(s, 'player', 'crowd-noise', 'live')).toBe('they-answered');
  });

  it('the fan poll is the asker’s alone', () => {
    const full = state(mcq({ fans: { player: [10, 20, 60, 10], opponent: null } }));
    expect(seatView(full, 'player').state.mcq!.fans).toEqual({ player: [10, 20, 60, 10], opponent: null });
    expect(seatView(full, 'opponent').state.mcq!.fans).toEqual({ player: null, opponent: null });
  });

  it('a Shuffle Press order maps every option index of the seat’s view, the right answer still hidden before the reveal', () => {
    const order = [2, 0, 3, 1];
    const full = state(mcq({ order: { player: null, opponent: order }, answers: { player: 2, opponent: 0 }, hidden: { player: [], opponent: [1, 3] } }));
    const theirs = seatView(full, 'opponent').state.mcq!;
    expect(theirs.question.options).toEqual(['y', 'w', 'z', 'x']);
    expect(theirs.question.correctIndex).toBe(HIDDEN_ANSWER);
    expect(theirs.answers.player).toBe(1);
    expect(theirs.hidden.player).toEqual([3, 2]);
    expect(theirs.order).toEqual({ player: order, opponent: null });
    expect(seatView(full, 'player').state.mcq!.question.options).toEqual(['w', 'x', 'y', 'z']);
    const revealed = inDisplayOrder(mcq({ answers: { player: 2, opponent: 0 } }), order);
    expect(revealed.question.correctIndex).toBe(0);
    expect(revealed.answers).toEqual({ player: 0, opponent: 1 });
  });

  it('the fans poll is never certain', () => {
    for (let i = 0; i < 500; i += 1) {
      const poll = fansPoll(i % 4, 4);
      expect(poll.reduce((a, b) => a + b, 0)).toBe(100);
      expect(Math.max(...poll)).toBeLessThan(100);
    }
  });
});

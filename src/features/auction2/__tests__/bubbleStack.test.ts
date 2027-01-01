import { describe, expect, it } from 'vitest';
import { placeSaid, type Said, type SaidBox } from '../bubbleStack';

// Managers `apart` px from each other; a line is 136 px wide.
const line = (seat: number, height = 52, apart = 78): SaidBox => ({ left: 8 + seat * apart, right: 144 + seat * apart, top: 440 - height, bottom: 440, tail: 16 });
const talk = (seats: number[], apart?: number) => {
  let said: Said[] = [];
  for (const seat of seats) {
    const boxes = [line(seat, 52, apart)];
    const { lift, gone } = placeSaid(boxes, said);
    said = [...said.filter((entry) => !gone.includes(entry.key)), { key: String(seat), lift, boxes }];
  }
  return said.map((entry) => [Number(entry.key), entry.lift]);
};

describe('placeSaid', () => {
  it('leaves a line over his own head when nobody beside him is talking', () => {
    expect(talk([0])).toEqual([[0, 0]]);
    expect(talk([2, 0])).toEqual([[2, 0], [0, 0]]);
  });

  it('puts a neighbour\'s line one step up, clear of the one already there', () => {
    expect(talk([0, 1])).toEqual([[0, 0], [1, 68]]);
  });

  it('keeps all four of a ranked table readable', () => {
    expect(talk([0, 1, 2, 3])).toEqual([[0, 0], [1, 68], [2, 0], [3, 68]]);
  });

  it('never goes a second step up: the oldest in the way leaves', () => {
    expect(talk([0, 1, 2], 50)).toEqual([[1, 68], [2, 0]]);
    expect(talk([1, 0, 2, 3, 4], 30).every(([, lift]) => lift <= 68)).toBe(true);
  });

  it('goes above the note that comes with a line', () => {
    const note: SaidBox = { left: 8, right: 218, top: 353, bottom: 384 };
    expect(placeSaid([line(1)], [{ key: 'mine', lift: 0, boxes: [line(0), note] }])).toEqual({ lift: 103, gone: [] });
  });

  it('does not let a taller line run into the tail hanging over it', () => {
    const tail: SaidBox = { left: 68, right: 84, top: 440, bottom: 456 };
    const raised: Said = { key: 'up', lift: 68, boxes: [line(0, 52), tail] };
    expect(placeSaid([line(0, 52)], [raised])).toEqual({ lift: 0, gone: [] });
    expect(placeSaid([line(0, 60)], [raised])).toEqual({ lift: 0, gone: ['up'] });
    expect(placeSaid([line(1, 60)], [raised])).toEqual({ lift: 0, gone: [] });
  });

  it('stays on the screen', () => {
    const low: SaidBox = { left: 0, right: 136, top: 20, bottom: 72 };
    expect(placeSaid([low], [{ key: 'a', lift: 0, boxes: [low] }])).toEqual({ lift: 0, gone: ['a'] });
  });
});

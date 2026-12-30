import { expect, it } from 'vitest';
import { buttonPlace, speechPlace, type Speaker } from '../speech';

const plate = (left: number, top: number, width = 130): Speaker => ({ from: 'plate', box: { left, top, right: left + width, bottom: top + 30 } });
const figure = (left: number, top = 20): Speaker => ({ from: 'figure', box: { left, top, right: left + 30, bottom: top + 50 } });
const phone = { width: 390, height: 664 };
const said = { width: 140, height: 66 };
const button = { width: 52, height: 44 };
const head = ({ box }: Speaker) => (box.left + box.right) / 2;

it.each([
  ['Kick Off, camera high', plate(68, 88), plate(184, 122), phone],
  ['Kick Off held sideways', plate(40, 100, 120), plate(148, 130, 118), { width: 740, height: 360 }],
  ['Kick Off, sides changed', plate(230, 290), plate(40, 290), phone],
  ['Tic Tac Toe', figure(70), figure(290), phone],
  ['a small phone', figure(55), figure(235), { width: 320, height: 568 }],
])('the tail ends at the head of who speaks, and nobody speaks over the other: %s', (_, me, rival, screen) => {
  const mine = speechPlace(me, rival, said, screen), theirs = speechPlace(rival, me, said, screen);
  for (const [who, at] of [[me, mine], [rival, theirs]] as const) {
    expect(at.left).toBeGreaterThanOrEqual(8);
    expect(at.left + said.width).toBeLessThanOrEqual(screen.width - 8);
    expect(at.top).toBeGreaterThanOrEqual(8);
    expect(Math.abs(at.left + at.tailAt - head(who))).toBeLessThan(26);
    expect(at.tail).toBe(who.from === 'plate' ? 'down' : 'up');
  }
  expect(mine.left + said.width <= theirs.left || theirs.left + said.width <= mine.left).toBe(true);
});

it('beside the board: over the head of the figure, the words at his head', () => {
  const stand = (left: number, top: number): Speaker => ({ from: 'stage', box: { left, right: left + 42, top, bottom: top } });
  expect(buttonPlace(stand(22, 425), stand(334, 421), button, phone)).toEqual({ left: 17, top: 369, tail: 'down' });
  expect(speechPlace(stand(22, 425), stand(334, 421), { width: 129, height: 60 }, phone)).toEqual({ left: 8, top: 350, tail: 'down', tailAt: 35 });
  expect(speechPlace(stand(334, 421), stand(22, 425), { width: 129, height: 60 }, phone)).toEqual({ left: 253, top: 346, tail: 'down', tailAt: 102 });
});

it('the button stands by its player and never on the score or in a corner', () => {
  expect(buttonPlace(plate(80, 177), plate(230, 177), button, phone)).toEqual({ left: 119, top: 121, tail: 'down' });
  // The camera is high, no room over him: beside his plate.
  expect(buttonPlace(plate(80, 110), plate(230, 110), button, phone)).toEqual({ left: 18, top: 103, tail: 'right' });
  // Too high beside him: under his plate, below the score.
  expect(buttonPlace(plate(80, 50), plate(230, 50), button, phone)).toEqual({ left: 119, top: 94, tail: 'up' });
  // By the score: at the mouth of the small figure.
  expect(buttonPlace(figure(75), figure(290), button, phone)).toEqual({ left: 99, top: 16, tail: 'mouth' });
  expect(buttonPlace(figure(290), figure(75), button, phone)).toEqual({ left: 244, top: 16, tail: 'mouth-right' });
  // Kick Off has the score beside that figure, and the playstyles or the penalties under it: below that header.
  expect(buttonPlace({ ...figure(65), clearFrom: 96 }, figure(290), button, phone)).toEqual({ left: 54, top: 111, tail: 'up' });
});

it('the button never stands on the title of a round that is over', () => {
  const title = { left: 60, right: 330, top: 88, bottom: 154 };
  const by = (left: number, top: number): Speaker => ({ ...plate(left, top), titles: [title] });
  for (const me of [by(80, 194), by(80, 160), by(4, 160), by(230, 120), by(80, 230), by(80, 100)]) {
    const at = buttonPlace(me, plate(230, 260), button, phone);
    expect(at.top >= 154 || at.left + button.width <= 60 || at.left >= 330).toBe(true);
    expect(at.left).toBeGreaterThanOrEqual(4);
    expect(at.left + button.width).toBeLessThanOrEqual(386);
  }
  // Room between the title and him: right over him, as always.
  expect(buttonPlace(by(80, 230), plate(230, 230), button, phone)).toEqual({ left: 119, top: 174, tail: 'down' });
});

it('a title that the button does not touch moves nothing (the penalties, the result under his plate)', () => {
  const result = { left: 60, right: 330, top: 186, bottom: 250 };
  for (const top of [148, 152, 156, 160]) {
    const me = plate(130, top), at = buttonPlace(me, null, button, phone);
    expect(at.tail).toBe('down');
    expect(buttonPlace({ ...me, titles: [result] }, null, button, phone)).toEqual(at);
  }
});

it('two texts under each other: below both, and always on the screen', () => {
  const small = { width: 320, height: 568 };
  const me = { ...plate(30, 154, 160), box: { left: 30, right: 190, top: 154, bottom: 186 } };
  const warning = { left: 20, right: 300, top: 130, bottom: 206 }, result = { left: 20, right: 300, top: 212, bottom: 274.4 };
  for (const titles of [[warning, result], [result, warning]]) expect(buttonPlace({ ...me, titles }, null, button, small)).toEqual({ left: 84, top: 279, tail: 'up' });
  expect(buttonPlace({ ...me, titles: [warning, result] }, null, button, { width: 320, height: 300 }).top).toBe(248);
});

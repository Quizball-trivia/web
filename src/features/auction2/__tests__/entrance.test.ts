import { expect, it } from 'vitest';
import { ENTRANCE_SECONDS, entranceAt, entranceFinish, entranceJuggle, paddleTrick, restArms } from '../components/searchFx';
import { ARMS_BID } from '../components/AuctionRoom';
import { showdownSchedule } from '../components/Auction2Search';

const seats = [0, 1, 2, 3];

it('gives each seat different touches and paddle work, then settles all four', () => {
  const draw = (time: number, i: number) => paddleTrick(time, i, ARMS_BID.R);
  expect(new Set(seats.map((i) => draw(.55, i).right.upper)).size).toBe(4);
  expect(draw(1.1, 2).right.shape).toBe('open');
  expect(draw(1.1, 2).lift).toBeCloseTo(170);
  expect(new Set(seats.map((i) => entranceJuggle(.67, i).ball.y)).size).toBe(4);
  for (const i of seats) {
    expect(entranceJuggle(1.6, i).ball).toEqual(entranceJuggle(10, i).ball);
    expect(draw(0, i).opacity).toBe(0);
    expect(draw(1.6, i)).toEqual(draw(10, i));
  }
});

it('walks in with the ball, ends in his own pose, then goes back to rest', () => {
  for (const i of seats) {
    const at = (t: number) => entranceAt(t, i, 0, restArms(false));
    expect(at(0)).toMatchObject({ walking: true, left: 1, paddle: { opacity: 0 } });
    expect(at(3)!.arms.R.upper).toBeCloseTo(entranceFinish(i).R.upper);
    expect(at(3)).toMatchObject({ walking: false, left: 0, paddle: { opacity: 1 } });
    expect(at(ENTRANCE_SECONDS)).toBeNull();
  }
});

it('has the camera close, with time to read the cards, inside the server\'s 6 seconds', () => {
  // The usual ranked table: one manager already seated, three walking in 300 ms apart, 1.5 s each.
  const lastOfThree = 2 * 300 + 1500;
  const { gatherAt, zoomAt, doneAt } = showdownSchedule(lastOfThree);
  expect(gatherAt).toBeLessThan(zoomAt);
  // The camera takes 1.5 s to move in.
  expect(6_000 - (zoomAt + 1500)).toBeGreaterThanOrEqual(1_500);
  // A table that plays the reveal by itself (the dev preview) ends it inside the same six seconds.
  expect(doneAt).toBeLessThanOrEqual(6_000);
});

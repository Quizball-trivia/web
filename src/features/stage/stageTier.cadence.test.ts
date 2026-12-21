import { describe, expect, it } from 'vitest';
import { slowFrameMs } from './stageTier';

describe('slowFrameMs', () => {
  it('expects 60 fps of an ordinary page, even one busy loading', () => {
    expect(slowFrameMs(Array(30).fill(16.7))).toBe(24);
    expect(slowFrameMs([...Array(18).fill(45), ...Array(12).fill(16.7)])).toBe(24);
  });
  it('accepts a steady 30 fps where the browser caps the page, and still catches a slower one', () => {
    const limit = slowFrameMs(Array(30).fill(33.4));
    expect(limit).toBeGreaterThan(40);
    expect(limit).toBeLessThan(60);
  });
  it('makes no exception on too little evidence, or on a page that is simply crawling', () => {
    expect(slowFrameMs([33, 33])).toBe(24);
    expect(slowFrameMs(Array(30).fill(80))).toBe(24);
  });
});

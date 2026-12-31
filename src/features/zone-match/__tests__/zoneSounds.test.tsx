import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { playSfx } = vi.hoisted(() => ({ playSfx: vi.fn() }));
vi.mock('@/lib/sounds/gameSounds', () => ({ playSfx, preloadSfx: vi.fn() }));
vi.mock('@/lib/sounds/stadiumCrowd', () => ({ setStadiumCrowd: vi.fn() }));
const view = vi.hoisted(() => ({ webgl: false }));
vi.mock('../zoneMatch3d.webgl', () => ({ useWebGL: () => view.webgl }));

import { IDLE, type MatchState } from '../zoneMatch.machine';
import { crowdLevel, cueSound, useZoneSounds } from '../useZoneSounds';

const playing: MatchState = { ...IDLE, stage: 'play', duelNo: 3, battleStep: 'mcqReveal' };
/** What the server sends each time: the same goal in new objects. */
const goal = (scorer: 'player' | 'opponent'): MatchState => ({
  ...playing, battleStep: 'outcome', outcome: { kind: 'goal', scorer } as MatchState['outcome'], outcomeFrom: { ...IDLE.possession, zone: 'opponent' },
});

describe('the sounds of a match', () => {
  beforeEach(() => { vi.useFakeTimers(); playSfx.mockClear(); });
  afterEach(() => vi.useRealTimers());

  it('on the 2D pitch: the ball and the net, once each, however often the same goal arrives', () => {
    const { rerender } = renderHook(({ state }) => useZoneSounds(state, { opponentAnswered: false, opponentGuessed: false }), { initialProps: { state: playing } });
    rerender({ state: goal('player') });
    act(() => { vi.advanceTimersByTime(300); });
    rerender({ state: goal('player') });
    act(() => { vi.advanceTimersByTime(2_000); });
    expect(playSfx.mock.calls.map(([name]) => name)).toEqual(['kick', 'kickoffGoal']);
  });

  it('still sounds when the 3D view gives up during the result; a shot nobody had right goes wide', () => {
    view.webgl = true;
    const missed: MatchState = { ...goal('player'), outcome: { kind: 'bothWrong' } as MatchState['outcome'] };
    const { rerender } = renderHook(({ state }) => useZoneSounds(state, { opponentAnswered: false, opponentGuessed: false }), { initialProps: { state: playing } });
    rerender({ state: missed });
    act(() => { vi.advanceTimersByTime(300); });
    expect(playSfx).not.toHaveBeenCalled();
    view.webgl = false;
    rerender({ state: missed });
    act(() => { vi.advanceTimersByTime(2_000); });
    expect(playSfx.mock.calls.map(([name]) => name)).toEqual(['kick', 'kickoffMiss']);
  });

  it('does not repeat what the 3D view had already sounded when it gave up', () => {
    view.webgl = true;
    const { rerender, result } = renderHook(({ state }) => useZoneSounds(state, { opponentAnswered: false, opponentGuessed: false }), { initialProps: { state: playing } });
    rerender({ state: goal('player') });
    act(() => { result.current.onCue('kick'); });
    view.webgl = false;
    rerender({ state: goal('player') });
    act(() => { vi.advanceTimersByTime(2_000); });
    expect(playSfx.mock.calls.map(([name]) => name)).toEqual(['kick', 'kickoffGoal']);
  });

  it('a goal against you sounds different, and the crowd is loudest near a goal', () => {
    expect(cueSound('goal', goal('opponent').outcome)).toBe('kickoffConceded');
    expect(cueSound('goal', goal('player').outcome)).toBe('kickoffGoal');
    const at = (zone: 'own' | 'centre' | 'opponent') => crowdLevel({ ...playing, possession: { ...IDLE.possession, zone } as MatchState['possession'] })!;
    expect(at('opponent')).toBeGreaterThan(at('centre'));
    expect(crowdLevel(IDLE)).toBeNull();
  });
});

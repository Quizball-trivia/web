import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { MatchStage, footStandsBeside, groundTarget, setFootMax, setFootReserve, type StageSeat } from '../MatchStage';
import { createStageCue } from '../stageCue';

const SEATS: StageSeat[] = [
  { name: 'You', look: { skin: 'skin_male_white', jersey: 'jersey_green', hair: 'hair_boy_basic' }, items: { celebration: 'classic', ball: 'classic', tifo: null, title: { kind: 'prestige', text: 'Hat-Trick Hero' } } },
  { name: 'Rival Inventado', look: { skin: 'skin_male_dark', jersey: 'jersey_red', hair: 'hair_short_twists' }, items: { celebration: 'samba', ball: 'classic', tifo: 'torch-wave' } },
];

beforeEach(() => {
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: false, media: query, addEventListener: () => undefined, removeEventListener: () => undefined }));
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      disconnect() {}
    },
  );
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('MatchStage', () => {
  it('renders the game’s header and body at once on the flat tier, with the ground board flat in the body', () => {
    const cue = createStageCue();
    render(
      <MatchStage seats={SEATS} cue={cue} tier="2d" header={<p>HUD</p>} ground={{ board: <div>Board</div>, width: 340 }}>
        <p>Body</p>
      </MatchStage>,
    );
    expect(screen.getByText('HUD')).toBeTruthy();
    expect(screen.getByText('Body')).toBeTruthy();
    expect(screen.getByText('Board')).toBeTruthy();
    expect(document.querySelector('[data-match-stage]')?.getAttribute('data-stage-tier')).toBe('2d');
    // No canvas on the flat tier.
    expect(document.querySelector('canvas')).toBeNull();
  });

  it('a kick target is a cell’s drawn centre in the stage’s box, and only on a ground board', () => {
    const stage = document.createElement('div');
    stage.setAttribute('data-match-stage', 'ground');
    const ground = document.createElement('div');
    ground.setAttribute('data-stage-ground', '');
    const cell = document.createElement('button');
    ground.appendChild(cell);
    stage.appendChild(ground);
    document.body.appendChild(stage);
    stage.getBoundingClientRect = () => ({ left: 10, top: 20, width: 390, height: 844, right: 400, bottom: 864, x: 10, y: 20, toJSON: () => ({}) });
    cell.getBoundingClientRect = () => ({ left: 110, top: 220, width: 80, height: 60, right: 190, bottom: 280, x: 110, y: 220, toJSON: () => ({}) });
    expect(groundTarget(cell)).toEqual({ x: 140, y: 230 });
    ground.removeAttribute('data-stage-ground');
    expect(groundTarget(cell)).toBeNull();
    stage.remove();
  });
});

describe('the docked foot under a set', () => {
  it('keeps the whole foot clear of the set (Tic Tac Toe at 1440×900: the hint bar covered the bottom row)', () => {
    const max = setFootMax(900, 164);
    expect(max).toBe(405);
    expect(setFootReserve(100, 126.4, max)).toBe(127);
    expect(setFootReserve(100, 0, max)).toBe(100);
  });
  it('caps the foot by what the header leaves, so the set always has room (rules open at 320×568)', () => {
    const max = setFootMax(568, 180);
    expect(max).toBe(238);
    expect(setFootReserve(138, 429, max)).toBe(238);
    expect(568 - 180 - max).toBeGreaterThanOrEqual(150);
  });
  it('stands the foot beside the set on a phone on its side only', () => {
    expect(footStandsBeside(667, 375)).toBe(true);
    expect(footStandsBeside(932, 430)).toBe(true);
    expect(footStandsBeside(390, 844)).toBe(false);
    expect(footStandsBeside(320, 568)).toBe(false);
    expect(footStandsBeside(1440, 900)).toBe(false);
  });
});

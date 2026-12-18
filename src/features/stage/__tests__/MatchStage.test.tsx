import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { MatchStage, groundTarget, type StageSeat } from '../MatchStage';
import { ShowPlates } from '../set/ShowPlates';
import { SHOW_LAYOUT } from '../set/show';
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
  it('keeps both scores out of the projected names while typing and restores the pins afterwards', () => {
    const plates = [{ value: '501', share: 0, dots: { total: 2, filled: 1 } }, { value: '23', share: 0.5, done: true }];
    const scores = (height: number, bottom: number) => (
      <ShowPlates plates={plates} layout={SHOW_LAYOUT}
        stage={{ width: 393, height, top: 0, left: 0, right: 0, bottom, clear: 0 }} />
    );
    const { container, rerender } = render(scores(412, 336));
    for (const [i, plate] of plates.entries()) {
      const corner = container.querySelector(`[data-corner-score="${i}"]`);
      expect(corner?.textContent).toBe(plate.value);
      expect(corner?.classList.contains(i === 0 ? 'left-2' : 'right-2')).toBe(true);
    }
    expect(container.querySelector('[data-corner-score="1"] svg')).toBeTruthy();
    rerender(scores(500, 385));
    expect(container.querySelectorAll('[data-corner-score]')).toHaveLength(2);
    rerender(scores(760, 441));
    expect(container.querySelectorAll('[data-corner-score]')).toHaveLength(0);
    expect(container.querySelectorAll('[data-show-plate]')).toHaveLength(2);
  });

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

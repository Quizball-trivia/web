import { fireEvent, render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { FootballGridCriterionView } from '@/lib/realtime/socket.types';
import { CriterionAsset } from '../CriterionAsset';
import reviewedArt from '@/data/football-grid/criterion-art-overrides.json';

function criterion(overrides: Partial<FootballGridCriterionView> = {}): FootballGridCriterionView {
  return {
    id: 'barcelona',
    key: 'barcelona',
    family: 'club',
    labelEn: 'Barcelona',
    labelKa: 'ბარსელონა',
    assetKey: 'barcelona',
    difficulty: 'normal',
    ...overrides,
  };
}

describe('CriterionAsset', () => {
  it('does not confuse Nacional with Atlético Nacional', () => {
    const { container, rerender } = render(<CriterionAsset criterion={criterion({
      id: 'club-nacional', key: 'club-nacional', labelEn: 'Nacional', assetKey: null,
    })} />);
    const nacional = container.querySelector('img')?.getAttribute('src');
    expect(nacional).toBe(reviewedArt['club-nacional']);
    rerender(<CriterionAsset criterion={criterion({
      id: 'club-atletico-nacional', key: 'club-atletico-nacional', labelEn: 'Atlético Nacional', assetKey: null,
    })} />);
    expect(container.querySelector('img')?.getAttribute('src')).toBe(reviewedArt['club-atletico-nacional' as keyof typeof reviewedArt]);
    expect(container.querySelector('img')?.getAttribute('src')).not.toBe(nacional);
  });
  it('uses a packaged real logo first and never falls back to a letter shield', () => {
    const { container } = render(<CriterionAsset criterion={criterion({
      id: 'league-id', key: 'league:la-liga', family: 'league', labelEn: 'La Liga', labelKa: 'ლა ლიგა',
      assetKey: '/assets/football-grid/leagues/la-liga-fallback.svg',
    })} />);
    expect(container.querySelector('image')?.getAttribute('href')).toBe('/assets/football-grid/leagues/s/la-liga.webp');
    fireEvent.error(container.querySelector('image')!);
    expect(container.querySelector('img')?.getAttribute('src')).toContain('/imgs/league-logos/la-liga.webp');
    fireEvent.error(container.querySelector('img')!);
    expect(container.querySelector('img')).toBeNull();
    expect(container.querySelector('[data-quizball-art]')).toBeTruthy();
  });
});

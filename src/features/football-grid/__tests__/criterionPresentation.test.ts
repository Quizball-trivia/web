import { describe, expect, it } from 'vitest';
import type { FootballGridCriterionView } from '@/lib/realtime/socket.types';
import { criterionPresentation } from '../criterionPresentation';

const clue = (overrides: Partial<FootballGridCriterionView>): FootballGridCriterionView => ({
  id: 'test', key: 'test', family: 'wildcard', labelEn: '', labelKa: '', difficulty: 'normal', assetKey: null, ...overrides,
});

describe('compact board clues', () => {
  it('gives long surnames room without a stranded initial', () => {
    expect(criterionPresentation(clue({ family: 'teammate', labelEn: 'Club teammate of Bastian Schweinsteiger' }), 'en'))
      .toEqual({ title: 'Schweinsteiger', eyebrow: 'Club teammate' });
  });
  it('abbreviates the Georgian given name while preserving the compound surname and club condition', () => {
    expect(criterionPresentation(clue({ family: 'teammate', labelKa: 'ერთ კლუბში ითამაშა ალესანდრო დელ პიერო-სთან' }), 'ka'))
      .toEqual({ title: 'ა. დელ პიერო', eyebrow: 'თანაგუნდელი კლუბში' });
  });
  it('leaves unfamiliar clues intact rather than guessing their meaning', () => {
    expect(criterionPresentation(clue({ labelEn: 'An unfamiliar rule' }), 'en')).toEqual({ title: 'An unfamiliar rule' });
  });
});

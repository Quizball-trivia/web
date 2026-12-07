import { describe, expect, it } from 'vitest';

import { criterionLabel } from '../criterionLabel';

describe('criterionLabel', () => {
  it('falls back to English when a locale label is missing', () => {
    expect(criterionLabel({ labelEn: 'Brazil', labelKa: '' }, 'tr')).toBe('Brazil');
    expect(criterionLabel({ labelEn: 'Brazil', labelKa: '' }, 'ka')).toBe('Brazil');
    expect(criterionLabel({ labelEn: 'Brazil', labelKa: 'ბრაზილია', labelEs: null }, 'es')).toBe('Brazil');
  });
});

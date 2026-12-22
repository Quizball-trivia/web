import { render } from '@testing-library/react';
import { expect, it } from 'vitest';
import { loadStadium } from './designF';

it('keeps the sky behind the players when the 3D stadium cannot be fetched', async () => {
  const Backdrop = await loadStadium(() => Promise.reject(new Error('ChunkLoadError')));
  const { container } = render(<Backdrop phone />);
  expect(container.querySelector('[aria-hidden]')?.getAttribute('style')).toContain('linear-gradient');
});

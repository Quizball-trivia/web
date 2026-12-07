import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CountryFlag } from '../CountryFlag';

describe('local country flag artwork', () => {
  it.each([['Argentina', 'ar']])('uses a local asset for %s', (code, flag) => {
    const { container } = render(<CountryFlag code={code} />);
    expect(container.firstChild).toHaveStyle({ backgroundImage: `url("/assets/football-grid/flags/${flag}.svg")` });
    expect(container.firstChild).toHaveAttribute('aria-hidden', 'true');
  });

  it.each(['../secret'])('omits invalid country input %s', (code) => {
    const { container } = render(<CountryFlag code={code} />);
    expect(container).toBeEmptyDOMElement();
  });
});

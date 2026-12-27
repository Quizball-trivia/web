import { afterEach, describe, expect, it, vi } from 'vitest';
import { clubLogoUrl } from '../clubs';
import { footballGridClubLogoUrl } from '../football-grid/assets';

describe('a crest replaced under its old name', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('has a new address on every page, and other crests keep theirs', () => {
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://storage.example');
    expect(clubLogoUrl('atalanta-bc.webp')).toMatch(/\/club-logos\/atalanta-bc\.webp\?v=/);
    expect(footballGridClubLogoUrl('atalanta-bc.webp')).toMatch(/\/club-logos\/atalanta-bc\.webp\?v=/);
    expect(clubLogoUrl('chelsea.webp')).toMatch(/\/club-logos\/chelsea\.webp$/);
    expect(footballGridClubLogoUrl('chelsea.webp')).toMatch(/\/club-logos\/chelsea\.webp$/);
  });

  it('is a file of the app, without the mark, in the phone app', () => {
    vi.stubEnv('NEXT_PUBLIC_NATIVE_APP', '1');
    expect(clubLogoUrl('atalanta-bc.webp')).toBe('/clubs/atalanta-bc.webp');
  });
});

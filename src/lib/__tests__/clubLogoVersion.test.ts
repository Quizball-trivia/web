import { afterEach, describe, expect, it, vi } from 'vitest';
import { clubLogoUrl, resolveClubCrestByName } from '../clubs';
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

  it('has a new address too where the page serves the file itself', () => {
    expect(resolveClubCrestByName('Atalanta BC')?.logo).toMatch(/^\/clubs\/atalanta-bc\.webp\?v=/);
    expect(resolveClubCrestByName('Olympique Marseille')?.logo).toMatch(/^\/clubs\/olympique-marseille\.webp\?v=/);
    expect(resolveClubCrestByName('AS Roma')?.logo).toBe('/clubs/as-roma.webp');
  });

  it('is a file of the app, without the mark, in the phone app', () => {
    vi.stubEnv('NEXT_PUBLIC_NATIVE_APP', '1');
    expect(clubLogoUrl('atalanta-bc.webp')).toBe('/clubs/atalanta-bc.webp');
    expect(resolveClubCrestByName('Atalanta BC')?.logo).toBe('/clubs/atalanta-bc.webp');
  });
});

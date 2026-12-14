import { afterEach, describe, expect, it, vi } from 'vitest';

const session = vi.hoisted(() => vi.fn());
vi.mock('@/lib/auth/supabase', () => ({ getSupabaseSession: session }));
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.resetModules(); });

describe('Season 3 campaign isolation', () => {
  it('stays inactive by default outside staging', async () => {
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://other.example');
    vi.stubEnv('NEXT_PUBLIC_SEASON3_TRAILER', '');
    expect((await import('../trailer')).trailerAssets).toBeNull();
  });

  it('checks ownership, retries transient failures and caches the server decision', async () => {
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://nsdfiprfmhdqhbfxfwpv.supabase.co');
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', 'test');
    vi.stubEnv('NEXT_PUBLIC_SEASON3_TRAILER', '');
    const request = vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValue(Response.json(true));
    vi.stubGlobal('fetch', request);
    const { claimTrailer, trailerAssets } = await import('../trailer');
    expect(trailerAssets).toContain('/promos/season-3');
    session.mockResolvedValue({ user: { id: 'member' }, access_token: 'test' });
    expect(await claimTrailer('previous-user')).toBe(false);
    expect(request).not.toHaveBeenCalled();
    expect(await claimTrailer('member')).toBe(false);
    expect(await claimTrailer('member')).toBe(true);
    expect(await claimTrailer('member')).toBe(false);
    expect(request).toHaveBeenCalledTimes(2);
  });
});

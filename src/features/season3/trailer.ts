import { timeoutSignal } from '@/lib/timeoutSignal';
import { getSupabaseSession } from '@/lib/auth/supabase';

export const trailerEnds = Date.parse('2026-12-21T00:00:00+04:00');
const base = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim().replace(/\/$/, '');
// Opt in outside staging only after the approved assets and RPC exist in that project.
const enabled = process.env.NEXT_PUBLIC_SEASON3_TRAILER === 'on' ||
  (base === 'https://nsdfiprfmhdqhbfxfwpv.supabase.co' && process.env.NEXT_PUBLIC_SEASON3_TRAILER !== 'off');
export const trailerAssets = base && enabled
  ? base + '/storage/v1/object/public/promos/season-3' : null;

const seen = new Set<string>();

// The local hint saves repeat requests. The database decides across browsers and devices.
export async function claimTrailer(viewer: string): Promise<boolean> {
  const key = 'quizball.season3.trailer.' + viewer;
  if (seen.has(key)) return false;
  try { if (localStorage.getItem(key)) return false; } catch { /* private browsing */ }
  try {
    const apiKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
    const session = await getSupabaseSession();
    if (!apiKey || !base || !session?.access_token) return false;
    const response = await fetch(base + '/rest/v1/rpc/claim_season3_trailer', {
      method: 'POST',
      headers: { apikey: apiKey, Authorization: 'Bearer ' + session.access_token, 'Content-Type': 'application/json' },
      // The RPC checks the Quizball account against the session's linked identity.
      body: JSON.stringify({ player_id: viewer }),
      signal: timeoutSignal(3500),
    });
    if (!response.ok) return false;
    const claimed: unknown = await response.json();
    if (typeof claimed !== 'boolean') return false;
    seen.add(key);
    try { localStorage.setItem(key, '1'); } catch { /* in-memory fallback */ }
    return claimed;
  } catch {
    // The trailer must never block Play. Leave the replay button available.
    return false;
  }
}

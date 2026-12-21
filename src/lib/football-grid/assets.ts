const DEFAULT_SUPABASE_URL = 'https://nsdfiprfmhdqhbfxfwpv.supabase.co';
const FOOTBALL_GRID_CDN_RELEASE = 'v1';
const supabaseUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? DEFAULT_SUPABASE_URL).replace(/\/+$/, '');

export const FOOTBALL_GRID_CDN_BASE_URL = (
  process.env.NEXT_PUBLIC_FOOTBALL_GRID_CDN_BASE_URL
  ?? `${supabaseUrl}/storage/v1/object/public/imgs/football-grid/${FOOTBALL_GRID_CDN_RELEASE}`
).replace(/\/+$/, '');

function encodeAssetPath(value: string): string {
  return value.split('/').filter(Boolean).map(encodeURIComponent).join('/');
}

function isAllowedFirstPartyUrl(value: string): boolean {
  try {
    const candidate = new URL(value);
    const configuredBase = new URL(`${FOOTBALL_GRID_CDN_BASE_URL}/`);
    if (candidate.origin === configuredBase.origin && candidate.pathname.startsWith(configuredBase.pathname)) return true;

    const storageOrigin = new URL(`${supabaseUrl}/`);
    return candidate.origin === storageOrigin.origin
      && candidate.pathname.startsWith('/storage/v1/object/public/imgs/');
  } catch {
    return false;
  }
}

/**
 * A portrait path relative to the public `imgs` bucket: `players/<id>.webp`
 * resolves under the Grid CDN release, anything else under the storage root.
 */
export function footballGridStorageImageUrl(relativePath: string): string | null {
  const path = relativePath.replace(/^\/+/, '');
  if (!path) return null;
  const url = path.startsWith('players/')
    ? `${FOOTBALL_GRID_CDN_BASE_URL}/${encodeAssetPath(path)}`
    : `${supabaseUrl}/storage/v1/object/public/imgs/${encodeAssetPath(path)}`;
  return isAllowedFirstPartyUrl(url) ? url : null;
}

/**
 * Resolves a Grid asset to a first-party CDN URL. Third-party URLs and unknown
 * local paths intentionally return null so the UI uses its owned fallback.
 */
export function footballGridAssetUrl(value: string | null | undefined): string | null {
  const source = value?.trim();
  if (!source) return null;
  if (/^https:\/\//i.test(source)) {
    if (isAllowedFirstPartyUrl(source)) return source;
    // In-flight matches and reversible old releases retain their original
    // staging portrait keys. Those Grid assets were mirrored before cutover.
    // Resolve only this known legacy prefix against the configured CDN; never
    // permit arbitrary storage origins or unrelated staging bucket objects.
    try {
      const legacy = new URL(source);
      const prefix = `/storage/v1/object/public/imgs/football-grid/${FOOTBALL_GRID_CDN_RELEASE}/`;
      if (legacy.origin === DEFAULT_SUPABASE_URL && legacy.pathname.startsWith(prefix)) {
        const mapped = `${FOOTBALL_GRID_CDN_BASE_URL}/${legacy.pathname.slice(prefix.length)}`;
        return isAllowedFirstPartyUrl(mapped) ? mapped : null;
      }
    } catch { /* malformed URLs use the normal owned fallback */ }
    return null;
  }
  // These shared UI illustrations are bundled with the web release. Loading
  // them from the app avoids a separate CDN publish and works in isolated QA.
  if (source === '/assets/football-grid-card-icon.svg') return source;
  // Play-hub card icon shared with the mobile app's bundled artwork.
  if (source === '/assets/football-grid/card-icon.png') return source;
  if (source === '/assets/bg-pattern.webp') return source;
  // Avatar store assets are app-served everywhere else (store, profile, matches);
  // serving them the same way here means new catalog assets need no CDN publish.
  const avatarPrefix = '/assets/store/';
  if (source.startsWith(avatarPrefix)) {
    const relative = source.slice(avatarPrefix.length).split('?')[0];
    if (!relative || relative.split('/').some((segment) => segment === '' || segment === '.' || segment === '..')) return null;
    return source;
  }
  const prefix = '/assets/football-grid/';
  if (!source.startsWith(prefix)) return null;
  const relative = source.slice(prefix.length);
  if (!relative || relative.split('/').some((segment) => segment === '.' || segment === '..')) return null;
  // Use the assets packaged with the native client. Player photos outside
  // this set still come from the configured first-party storage bucket.
  if (process.env.NEXT_PUBLIC_NATIVE_APP === '1' && /^(flags|clubs|competitions|leagues|managers|reviewed-clubs|reviewed-players|wildcards)\/[\w.-]+$/i.test(relative)) {
    return prefix + encodeAssetPath(relative);
  }
  return `${FOOTBALL_GRID_CDN_BASE_URL}/${encodeAssetPath(relative)}`;
}

export function isFirstPartyFootballGridAsset(value: string | null | undefined): boolean {
  return footballGridAssetUrl(value) !== null;
}

/**
 * Real club logos live in the legacy first-party bucket (imgs/club-logos),
 * keyed by the master club registry's `logo` filename. The football-grid CDN's
 * clubs/<id>.svg files are generated monograms, not real crests.
 */
export function footballGridClubLogoUrl(logoFile: string | null | undefined): string | null {
  const file = logoFile?.trim();
  if (!file || file.includes('/') || file.includes('..')) return null;
  return `${supabaseUrl}/storage/v1/object/public/imgs/club-logos/${encodeURIComponent(file)}`;
}

/**
 * Real competition/league logos (owner decision 2026-09-03) live in mutable
 * sibling prefixes of imgs/club-logos, uploaded by
 * scripts/upload-grid-real-logos.mjs, so artwork swaps never need a grid CDN
 * release bump.
 */
export function footballGridRealLogoUrl(
  prefix: 'competition-logos' | 'league-logos',
  registryId: string | null | undefined,
): string | null {
  const id = registryId?.trim();
  if (!id || !/^[a-z0-9][a-z0-9-]*$/.test(id)) return null;
  return `${supabaseUrl}/storage/v1/object/public/imgs/${prefix}/${id}.webp`;
}

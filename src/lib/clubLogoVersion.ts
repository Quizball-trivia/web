/**
 * Crests replaced in storage or in public/clubs under the name they had. The image optimizer keeps a picture for a
 * year by its address, so a new picture needs a new address: change the mark when one of these is replaced again.
 */
const REPLACED = new Set([
  'olympique-de-marseille.webp', 'sporting-cp.webp', 'atalanta-bc.webp', 'wl-brest.png', 'wl-lanceros.png',
  // public/clubs only
  'olympique-marseille.webp',
]);

export function clubLogoVersion(file: string): string {
  return REPLACED.has(file) ? '?v=2026-12' : '';
}

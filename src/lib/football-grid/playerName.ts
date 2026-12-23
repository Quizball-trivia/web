/** A player's name in the app locale: the Georgian, Russian, Greek or Arabic name when the content has one, else the canonical English name. */
export function localizedPlayerName(locale: string, english: string, names: { nameKa?: string | null; nameRu?: string | null; nameEl?: string | null; nameAr?: string | null }): string {
  if (locale === 'ka' && names.nameKa) return names.nameKa;
  if (locale === 'ru' && names.nameRu) return names.nameRu;
  if (locale === 'el' && names.nameEl) return names.nameEl;
  if (locale === 'ar' && names.nameAr) return names.nameAr;
  return english;
}

type ClaimName = { cellIndex: number; displayName?: string } & Parameters<typeof localizedPlayerName>[2];

/** The footballer in a square, as this player reads names; null when the square is free or its name is unknown. */
export function claimedPlayerName(claims: readonly ClaimName[], cell: number | null, locale: string): string | null {
  const claim = cell === null ? undefined : claims.find((c) => c.cellIndex === cell);
  return claim?.displayName ? localizedPlayerName(locale, claim.displayName, claim) : null;
}

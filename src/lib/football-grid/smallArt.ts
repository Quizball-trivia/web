/**
 * The small copy of a manager's photo or a league's logo (public/assets/football-grid/<family>/s): the originals are up
 * to a megabyte and a clue is drawn at 60 pixels. Anything else is returned as it is.
 */
export function gridSmallArt(source: string): string {
  return source.replace(/^(\/assets\/football-grid\/(?:managers|leagues))\/([^/?#]+)\.(?:jpe?g|png|webp)$/i, '$1/s/$2.webp');
}

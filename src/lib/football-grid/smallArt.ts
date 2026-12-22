/**
 * The small copy of a manager's photo, a league's logo or a club's crest (public/assets/football-grid/<family>/s): the originals are up
 * to a megabyte and a clue is drawn at 60 pixels. Anything else is returned as it is.
 */
export function gridSmallArt(source: string): string {
  return source.replace(/^(\/assets\/football-grid\/(?:managers|leagues|clubs))\/([^/?#]+)\.(?:jpe?g|png|webp)$/i, '$1/s/$2.webp');
}

export type ShieldPattern = "plain" | "stripes" | "hoops" | "halves" | "sash" | "band";

const OUTLINE = "M50 4 90 14V52C90 74 72 88 50 97 28 88 10 74 10 52V14Z";

function markings(pattern: ShieldPattern, second: string): string {
  switch (pattern) {
    case "stripes":
      return `<path fill="${second}" d="M10 0h11.5v100H10zM33 0h11.5v100H33zM55.5 0H67v100H55.5zM78.5 0H90v100H78.5z"/>`;
    case "hoops":
      return `<path fill="${second}" d="M0 20h100v14H0zM0 48h100v14H0zM0 76h100v14H0z"/>`;
    case "halves":
      return `<path fill="${second}" d="M50 0h50v100H50z"/>`;
    case "sash":
      return `<path fill="${second}" d="M10 8 30 0 96 74 78 90Z"/>`;
    case "band":
      return `<path fill="${second}" d="M0 36h100v22H0z"/>`;
    default:
      return `<path fill="none" stroke="${second}" stroke-width="16" d="${OUTLINE}"/>`;
  }
}

/** Our own drawing in a club's two colours, for clubs whose crest we have no right to show. */
export function clubShield(first: string, second: string, pattern: ShieldPattern): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><clipPath id="s"><path d="${OUTLINE}"/></clipPath><g clip-path="url(#s)"><path fill="${first}" d="M0 0h100v100H0z"/>${markings(pattern, second)}</g><path fill="none" stroke="#101820" stroke-width="4" stroke-linejoin="round" d="${OUTLINE}"/></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

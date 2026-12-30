import { EMOTE_FACE, EMOTE_SETS, isEmoteFace, type EmoteSetId } from "@/features/emotes/emotes";
import { TOXIC_ART } from "./catalog";

/** A set of emotes as one picture: a speech bubble with how many lines there are, or the faces themselves. */
export function EmoteSetIcon({ id, size }: { id: EmoteSetId; size: number }) {
  const faces = EMOTE_SETS[id].filter(isEmoteFace);
  return (
    <span className="flex shrink-0 items-center justify-center overflow-hidden rounded-lg" style={{ width: size, height: size, backgroundColor: TOXIC_ART.deep }} aria-hidden>
      {faces.length > 0 ? (
        <span className="grid grid-cols-2 place-items-center leading-none" style={{ fontSize: size * 0.34, gap: size * 0.04 }}>
          {faces.slice(0, 4).map((face) => <span key={face}>{EMOTE_FACE[face]}</span>)}
        </span>
      ) : (
        <svg viewBox="0 0 40 40" width={size} height={size}>
          <path d="M8 8 H32 A4 4 0 0 1 36 12 V23 A4 4 0 0 1 32 27 H20 L13 34 V27 H8 A4 4 0 0 1 4 23 V12 A4 4 0 0 1 8 8 Z" fill="#FFFFFF" stroke="#000000" strokeWidth="2" strokeLinejoin="round" />
          <text x="20" y="22.5" textAnchor="middle" fontFamily="Poppins, sans-serif" fontWeight="900" fontSize="13" fill="#000000">×{EMOTE_SETS[id].length}</text>
        </svg>
      )}
    </span>
  );
}

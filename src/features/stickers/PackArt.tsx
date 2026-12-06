import type { CSSProperties } from "react";

/** A closed sticker packet, flat: crimped ends, the album's stripes, a ball mark. Colour is fixed (brand blue / yellow). */
export function PackArt({ className, style }: { className?: string; style?: CSSProperties }) {
  return (
    <svg viewBox="0 0 64 88" className={className} style={style} aria-hidden>
      <path d="M4 6 L8 2 L12 6 L16 2 L20 6 L24 2 L28 6 L32 2 L36 6 L40 2 L44 6 L48 2 L52 6 L56 2 L60 6 V82 L56 86 L52 82 L48 86 L44 82 L40 86 L36 82 L32 86 L28 82 L24 86 L20 82 L16 86 L12 82 L8 86 L4 82 Z" fill="#1A4FD6" />
      <path d="M4 10 H60 V16 H4 Z M4 72 H60 V78 H4 Z" fill="#0F2E86" />
      <path d="M4 30 L60 22 V34 L4 42 Z" fill="#FFD23F" />
      <circle cx="32" cy="55" r="11" fill="#F4F1EA" />
      <path d="M32 48.5 L37.2 52.3 L35.2 58.4 H28.8 L26.8 52.3 Z" fill="#0B1220" />
    </svg>
  );
}

import type { SVGProps } from "react";

/**
 * The Store's own section icons (owner 12-05: custom, football-like). One 24 px line style: 1.8 stroke, round ends,
 * a few filled parts. Colour follows the text.
 */
type P = SVGProps<SVGSVGElement>;
const Svg = ({ children, ...p }: P) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden {...p}>
    {children}
  </svg>
);

export const JerseyIcon = (p: P) => (
  <Svg {...p}>
    <path d="M8.5 3 L4 5.5 L2.5 10 L5.6 11.2 L6.3 9.6 V21 H17.7 V9.6 L18.4 11.2 L21.5 10 L20 5.5 L15.5 3 C14.8 4.5 13.5 5.3 12 5.3 C10.5 5.3 9.2 4.5 8.5 3 Z" />
    <path d="M10.2 12 H13.8 M12 12 V17" />
  </Svg>
);
export const ShortsIcon = (p: P) => (
  <Svg {...p}>
    <path d="M5 4 H19 L20.5 19 H14.2 L12 11.5 L9.8 19 H3.5 Z" />
    <path d="M5.2 7 H18.8" />
  </Svg>
);
export const SocksIcon = (p: P) => (
  <Svg {...p}>
    <path d="M8 2.5 H14 V12.8 L17.6 16.4 A3.1 3.1 0 0 1 13.2 20.8 L8.9 16.5 A3 3 0 0 1 8 14.4 Z" />
    <path d="M8 5.6 H14 M8 8.4 H14" />
  </Svg>
);
export const BootsIcon = (p: P) => (
  <Svg {...p}>
    <path d="M3 6 H9.2 L10.3 10.6 L18.2 12.4 A3.2 3.2 0 0 1 21 15.6 V17 H3 Z" />
    <path d="M5 17 V19.5 M9 17 V19.5 M14 17 V19.5 M18.5 17 V19.5 M10.6 13.2 L12.4 11.4 M13.2 13.8 L15 12" />
  </Svg>
);
export const HairIcon = (p: P) => (
  <Svg {...p}>
    <circle cx="12" cy="13.5" r="7" />
    <path d="M5.2 12 C5 6.5 8.5 3.6 12.6 4 C16.8 4.4 19.4 7.4 18.9 12.2 C16.6 9.4 13.4 8.7 10.4 9.7 C8.4 10.4 6.8 11.1 5.2 12 Z" fill="currentColor" />
  </Svg>
);
export const FacialHairIcon = (p: P) => (
  <Svg {...p}>
    <path d="M12 11.6 C10 8.9 6.4 8.9 3.5 12.4 C6.3 13.8 9.5 13.6 12 11.6 C14.5 13.6 17.7 13.8 20.5 12.4 C17.6 8.9 14 8.9 12 11.6 Z" fill="currentColor" />
    <path d="M9.5 16.5 C10.6 17.8 13.4 17.8 14.5 16.5" />
  </Svg>
);
export const GlassesIcon = (p: P) => (
  <Svg {...p}>
    <circle cx="6.8" cy="14" r="3.6" />
    <circle cx="17.2" cy="14" r="3.6" />
    <path d="M10.4 13.6 C11.4 12.8 12.6 12.8 13.6 13.6 M3.4 12.8 L2 9 M20.6 12.8 L22 9" />
  </Svg>
);
export const CapIcon = (p: P) => (
  <Svg {...p}>
    <path d="M3.5 15.5 C3.5 9.5 7.2 6 12 6 C16.8 6 20.5 9.5 20.5 15.5 Z" />
    <path d="M13 15.5 H22.5 M12 6 V4.5 M12 6 C10.4 8.4 9.8 11.6 10 15.5" />
  </Svg>
);
export const EarringIcon = (p: P) => (
  <Svg {...p}>
    <path d="M15.5 13 C17.8 11.2 18.4 8.6 17.6 6.6 C16.5 3.8 12.9 2.7 10.2 4.2 C8.2 5.3 7.2 7.6 7.6 9.8" />
    <path d="M12 9 C12.8 9.2 13.6 10 13.4 11.3" />
    <circle cx="12" cy="17.5" r="3.2" />
    <path d="M12 13.2 V14.3" />
  </Svg>
);
export const ArmbandIcon = (p: P) => (
  <Svg {...p}>
    <rect x="3" y="7.5" width="18" height="9" rx="2" />
    <path d="M14.3 10.4 A2.3 2.3 0 1 0 14.3 13.6" />
  </Svg>
);
export const WristbandIcon = (p: P) => (
  <Svg {...p}>
    <ellipse cx="12" cy="8" rx="7" ry="2.8" />
    <path d="M5 8 V15.5 C5 17 8.1 18.3 12 18.3 C15.9 18.3 19 17 19 15.5 V8 M5 12 C5 13.5 8.1 14.8 12 14.8 C15.9 14.8 19 13.5 19 12" />
  </Svg>
);
export const FacePaintIcon = (p: P) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M6.5 13.5 L10 12.8 M6.8 16 L10.3 15.3 M14 12.8 L17.5 13.5 M13.7 15.3 L17.2 16" />
    <circle cx="9" cy="9.5" r="0.6" fill="currentColor" />
    <circle cx="15" cy="9.5" r="0.6" fill="currentColor" />
  </Svg>
);
export const FrameIcon = (p: P) => (
  <Svg {...p}>
    <path d="M6 2.5 H18 L19.5 4.5 V16.8 L12 21.5 L4.5 16.8 V4.5 Z" />
    <circle cx="12" cy="9" r="2.4" />
    <path d="M8.2 15.2 C9 13 10.4 12.4 12 12.4 C13.6 12.4 15 13 15.8 15.2" />
  </Svg>
);
export const CardMoveIcon = (p: P) => (
  <Svg {...p}>
    <rect x="9" y="3" width="11" height="16" rx="2" transform="rotate(10 14.5 11)" />
    <path d="M2.5 8 H5.5 M2 12 H5 M2.5 16 H5.5" />
  </Svg>
);
export const BallIcon = (p: P) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 8.4 L15.4 10.9 L14.1 14.9 H9.9 L8.6 10.9 Z" fill="currentColor" />
    <path d="M12 8.4 V3 M15.4 10.9 L20.4 9.3 M14.1 14.9 L17.2 19.2 M9.9 14.9 L6.8 19.2 M8.6 10.9 L3.6 9.3" />
  </Svg>
);
export const CelebrationIcon = (p: P) => (
  <Svg {...p}>
    <circle cx="12" cy="4.6" r="2.1" />
    <path d="M12 7.4 V14 M12 9.2 L7 4.5 M12 9.2 L17 4.5 M12 14 L9 21 M12 14 L15 21" />
  </Svg>
);
export const TifoIcon = (p: P) => (
  <Svg {...p}>
    <path d="M4 3.5 V21" />
    <path d="M4 5 C7 3.5 9 6.5 12 5 C15 3.5 17 6.5 20 5 V13.5 C17 15 15 12 12 13.5 C9 15 7 12 4 13.5" />
  </Svg>
);
export const StadiumIcon = (p: P) => (
  <Svg {...p}>
    <path d="M2.5 15 V11 C2.5 8.8 6.8 7.3 12 7.3 C17.2 7.3 21.5 8.8 21.5 11 V15 C21.5 17.2 17.2 18.7 12 18.7 C6.8 18.7 2.5 17.2 2.5 15 Z" />
    <path d="M2.5 11 C2.5 13.2 6.8 14.7 12 14.7 C17.2 14.7 21.5 13.2 21.5 11 M4 3 V7.8 M20 3 V7.8 M2.8 3 H5.2 M18.8 3 H21.2" />
  </Svg>
);
export const CoinsIcon = (p: P) => (
  <Svg {...p}>
    <ellipse cx="12" cy="6.5" rx="7" ry="3" />
    <path d="M5 6.5 V11.5 C5 13.2 8.1 14.5 12 14.5 C15.9 14.5 19 13.2 19 11.5 V6.5 M5 11.5 V16.5 C5 18.2 8.1 19.5 12 19.5 C15.9 19.5 19 18.2 19 16.5 V11.5" />
  </Svg>
);
export const CupDrawIcon = (p: P) => (
  <Svg {...p}>
    <path d="M2.5 8.5 H21.5 M3.3 8.5 A8.7 8.3 0 0 0 20.7 8.5 M12 16.8 V19.5 M8 20.5 H16" />
    <circle cx="8.3" cy="11.6" r="1.8" fill="currentColor" stroke="none" />
    <circle cx="12" cy="12" r="1.8" fill="currentColor" stroke="none" />
    <circle cx="15.7" cy="11.6" r="1.8" fill="currentColor" stroke="none" />
    <circle cx="10.2" cy="14.6" r="1.6" fill="currentColor" stroke="none" />
    <circle cx="13.8" cy="14.6" r="1.6" fill="currentColor" stroke="none" />
  </Svg>
);

/** A sticker packet with a corner peeled back. */
export const StickerPackIcon = (p: P) => (
  <Svg {...p}>
    <path d="M5 3.5 H19 V15.5 L14.5 20.5 H5 Z" />
    <path d="M19 15.5 H15.8 A1.3 1.3 0 0 0 14.5 16.8 V20.5" />
    <path d="M8.2 7.5 H15.8 M8.2 10.5 H13" />
  </Svg>
);

/** A speech bubble with teeth: the Toxic Cards. */
export const ToxicIcon = (p: P) => (
  <Svg {...p}>
    <path d="M5 3.5 H19 A2.5 2.5 0 0 1 21.5 6 V14 A2.5 2.5 0 0 1 19 16.5 H12.5 L7.5 21 V16.5 H5 A2.5 2.5 0 0 1 2.5 14 V6 A2.5 2.5 0 0 1 5 3.5 Z" />
    <path d="M6.8 6.6 L9.8 8 M17.2 6.6 L14.2 8" />
    <path d="M7 10.4 H17 C16.6 12.9 14.7 14 12 14 C9.3 14 7.4 12.9 7 10.4 Z" fill="currentColor" />
  </Svg>
);
export const WhistleIcon = (p: P) => (
  <Svg {...p}>
    <circle cx="9" cy="14" r="5.5" />
    <path d="M9 8.5 H21 V12 H14.2" />
    <path d="M12 5.5 V3 M16 5.5 L17 3.4 M8 5.5 L7 3.4" />
    <circle cx="9" cy="14" r="1.6" fill="currentColor" />
  </Svg>
);
export const EmoteIcon = (p: P) => (
  <Svg {...p}>
    <path d="M5 4 H19 A2.5 2.5 0 0 1 21.5 6.5 V14 A2.5 2.5 0 0 1 19 16.5 H12.5 L7.5 21 V16.5 H5 A2.5 2.5 0 0 1 2.5 14 V6.5 A2.5 2.5 0 0 1 5 4 Z" />
    <path d="M7 8.5 H17 M7 12 H13" />
  </Svg>
);

export const StarIcon = (p: P) => (
  <Svg {...p}>
    <path d="M12 3 L14.7 8.7 L21 9.5 L16.4 13.8 L17.6 20 L12 17 L6.4 20 L7.6 13.8 L3 9.5 L9.3 8.7 Z" fill="currentColor" />
  </Svg>
);

export const STORE_ICON: Record<string, (p: P) => React.JSX.Element> = {
  "star-outfits": StarIcon, crates: CupDrawIcon, stickers: StickerPackIcon, jerseys: JerseyIcon, shorts: ShortsIcon, socks: SocksIcon, boots: BootsIcon, hair: HairIcon,
  facialHair: FacialHairIcon, glasses: GlassesIcon, headwear: CapIcon, earwear: EarringIcon, accessories: EarringIcon,
  armwear: ArmbandIcon, wristwear: WristbandIcon, facePaint: FacePaintIcon, frames: FrameIcon,
  "card-animations": CardMoveIcon, balls: BallIcon, celebrations: CelebrationIcon, tifos: TifoIcon, stadiums: StadiumIcon,
  toxic: ToxicIcon, "toxic-celebrations": CelebrationIcon, "toxic-emotes": EmoteIcon,
  coins: CoinsIcon, kit: BootsIcon,
};

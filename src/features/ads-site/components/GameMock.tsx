import { ArrowUpRight, Copy } from "lucide-react";
import type { CardSpec, CreativeDraft } from "../api/adsTypes";

/**
 * The placements that are not on the boards, shown on the game's own screens: phone screenshots of the real game
 * (public/assets/ads-site/screens) with the sponsor's part drawn on top, where and how the game draws it
 * (`features/ads/sponsors/SponsorCards`). Positions are in the screenshots' own 390-wide pixels.
 */
type Screen = { src: string; h: number; label: (name: string) => string };

const SCREENS = {
  result: { src: "/assets/ads-site/screens/result.webp", h: 868, label: (name) => `Full-time screen with a sponsored card from ${name}` },
  home: { src: "/assets/ads-site/screens/home.webp", h: 844, label: (name) => `Play page with a sponsored card from ${name}` },
  // Not sold at the moment, but campaigns that booked it can still be opened: today's grid, with the partner's name on it.
  daily: { src: "/assets/ads-site/screens/home.webp", h: 844, label: (name) => `Daily game presented with ${name}` },
  queue: { src: "/assets/ads-site/screens/queue.webp", h: 844, label: (name) => `Search screen with the line “with ${name}, Sponsored”` },
  pack: { src: "/assets/ads-site/screens/pack.webp", h: 844, label: (name) => `A question from a pack made with ${name}` },
} satisfies Record<string, Screen>;

export type GameScreenId = keyof typeof SCREENS;

export const screenOf = (placementId: string): GameScreenId => (placementId in SCREENS ? (placementId as GameScreenId) : "home");

type Props = {
  placementId: string;
  creative: CreativeDraft;
  card: Partial<CardSpec>;
  /** The company name: the game writes "Sponsored · <company name>" on a card, not the text of the board. */
  brand?: string;
};

/** One phone screen of the game with the sponsor on it, as wide as the box it sits in. */
export function GameScreen({ placementId, creative, card, brand }: Props) {
  const id = screenOf(placementId);
  const screen = SCREENS[id];
  const name = brand || creative.text || "Your brand";
  return (
    <span className="gscreen" role="img" aria-label={screen.label(name)} style={{ aspectRatio: `390 / ${screen.h}` }}>
      {/* eslint-disable-next-line @next/next/no-img-element -- a local still the sponsor's card is laid over */}
      <img src={screen.src} alt="" width={390} height={screen.h} loading="lazy" draggable={false} />
      <span className="gover" aria-hidden="true">
        {id === "queue" ? (
          <span className="gline"><span>with <b>{name}</b></span><i>· Sponsored</i></span>
        ) : id === "pack" ? null : (
          <span className={`gcard ${id === "daily" ? "home" : id}`}>
            <span className="logo" style={{ background: creative.bg, color: creative.fg }}>
              {/* eslint-disable-next-line @next/next/no-img-element -- an advertiser's own upload, often a local data URL */}
              {creative.imageUrl ? <img src={creative.imageUrl} alt="" /> : (creative.text || name).slice(0, 2).toUpperCase()}
            </span>
            <span className="words">
              <em>{id === "daily" ? `With ${name} · Sponsored` : `Sponsored · ${name}`}</em>
              <b>{id === "daily" ? "Today’s Football Grid" : card.headline || "Your headline"}</b>
              {id === "daily" ? <span>Nine squares, one guess each.</span> : card.line ? <span>{card.line}</span> : null}
              {id === "daily" ? null : <span className="acts">
                {card.code ? <span className="code">{card.code}<Copy aria-hidden="true" /></span> : null}
                <span className="link">{(card.url || "yourbrand.com").replace(/^https?:\/\/(www\.)?/, "").replace(/\/.*$/, "")}<ArrowUpRight aria-hidden="true" /></span>
              </span>}
            </span>
          </span>
        )}
      </span>
    </span>
  );
}

/** The same screen in a phone, for previews next to a form or a report. */
export function GameMock(props: Props) {
  return <div className="phone still"><GameScreen {...props} /></div>;
}

/** The placements shown on a game screen, not in the stadium. */
export const MOCK_PLACEMENTS = ["queue", "result", "daily", "home"];

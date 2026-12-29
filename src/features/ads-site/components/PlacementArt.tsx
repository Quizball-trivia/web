import type { CreativeDraft } from "../api/adsTypes";
import { GameScreen } from "./GameMock";
import { STADIUM_STILL } from "./Stage";

/** The neutral brand every catalogue picture carries. */
const NEUTRAL: CreativeDraft = { text: "Your brand", line: "", bg: "#FFFFFF", fg: "#0B1430", imageUrl: null };
const SAMPLE = { headline: "Your headline goes here", line: "One line about the offer.", code: "YOURCODE", url: "yourbrand.com" };

/** Stills captured from the live stadium preview with "YOUR BRAND" on the boards. */
const STILLS: Record<string, string> = {
  boards: STADIUM_STILL,
  tifo: "/assets/ads-site/placements/tifo.webp",
  cup: "/assets/ads-site/placements/cup.webp",
};

/** What a placement looks like, as a picture for a card or a row. Decorative: the words next to it say what it is. */
export function PlacementArt({ id }: { id: string }) {
  if (id === "kit") {
    return (
      <span className="art kit" aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element -- a small local still */}
        <img src="/assets/ads-site/screens/kit.webp" alt="" loading="lazy" />
      </span>
    );
  }
  if (id === "queue" || id === "result" || id === "home" || id === "daily" || id === "pack") {
    return <span className={`art screen ${id === "queue" ? "from-top" : id === "home" || id === "daily" ? "from-bottom fade" : "from-bottom"}`} aria-hidden="true"><span className="phone still"><GameScreen placementId={id} creative={NEUTRAL} card={SAMPLE} /></span></span>;
  }
  return (
    <span className="art" aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element -- a small local still */}
      <img src={STILLS[id] ?? STADIUM_STILL} alt="" loading="lazy" />
    </span>
  );
}

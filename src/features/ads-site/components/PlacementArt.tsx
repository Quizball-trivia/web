import type { CreativeDraft } from "../api/adsTypes";
import { GameMock } from "./GameMock";
import { QueueOverlay, SCENES, STADIUM_STILL, Stage } from "./Stage";

/** The neutral brand every catalogue picture carries. */
const NEUTRAL: CreativeDraft = { text: "Your brand", line: "", bg: "#FFFFFF", fg: "#0B1430", imageUrl: null };
const SAMPLE = { headline: "Your headline", line: "One line about the offer.", code: "YOURCODE", url: "yourbrand.com" };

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
        <img src="/assets/store/jersey_blue.webp" alt="" loading="lazy" />
      </span>
    );
  }
  if (id === "pack") {
    return (
      <span className="art screen" aria-hidden="true">
        <span className="gm">
          <span className="top">A question pack with Your brand</span>
          <span className="tile">Which year did it all start?</span>
          <span className="answers"><i>1998</i><i>2004</i><i>2011</i><i>2016</i></span>
        </span>
      </span>
    );
  }
  const queue = SCENES["k-search"];
  if (id === "queue" && queue) {
    return <span className="art" aria-hidden="true"><Stage scene={queue} creative={NEUTRAL} still alt="" overlay={<QueueOverlay creative={NEUTRAL} />} /></span>;
  }
  if (id === "result" || id === "home" || id === "daily") {
    return <span className="art screen" aria-hidden="true"><GameMock placementId={id} creative={NEUTRAL} card={SAMPLE} /></span>;
  }
  return (
    <span className="art" aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element -- a small local still */}
      <img src={STILLS[id] ?? STADIUM_STILL} alt="" loading="lazy" />
    </span>
  );
}

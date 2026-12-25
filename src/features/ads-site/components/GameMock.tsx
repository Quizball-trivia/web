import type { CardSpec, CreativeDraft } from "../api/adsTypes";

/**
 * Game-screen mock-ups for the placements that are not on the boards: full-time card, daily game, play page.
 * `brand` is the company name: the game writes "Sponsored · <company name>" on a card, not the text of the board.
 */
export function GameMock({ placementId, creative, card, brand }: { placementId: string; creative: CreativeDraft; card: Partial<CardSpec>; brand?: string }) {
  const name = brand || creative.text || "Your brand";
  const logo = (
    <div className="logo" style={{ background: creative.bg, color: creative.fg }}>
      {/* eslint-disable-next-line @next/next/no-img-element -- an advertiser's own upload, often a local data URL */}
      {creative.imageUrl ? <img src={creative.imageUrl} alt="" /> : (creative.text || name).slice(0, 2).toUpperCase()}
    </div>
  );
  if (placementId === "result") {
    return (
      <div className="gm" style={{ maxWidth: 420 }} role="img" aria-label={`Full-time screen with a sponsored card from ${name}`}>
        <div className="top">Full time</div>
        <div className="score">3 – 2<small>You win · +18 RP</small></div>
        <div className="spon">{logo}<div>
          <em>Sponsored · {name}</em><b>{card.headline || "Your headline"}</b><span>{card.line}</span>
          {card.code ? <><br /><span className="code">{card.code}</span></> : null}
        </div></div>
        <div className="cta">Play again</div><div className="cta sec">Back to menu</div>
      </div>
    );
  }
  if (placementId === "daily") {
    return (
      <div className="gm" style={{ maxWidth: 420 }} role="img" aria-label={`Daily game screen presented with ${name}`}>
        <div className="top">Daily game</div>
        <div className="spon">{logo}<div><em>With {name} · Sponsored</em><b>Today&apos;s Football Grid</b><span>Nine squares, one guess each.</span></div></div>
        <div className="grid3">{Array.from({ length: 9 }, (_, index) => <i key={index} />)}</div>
        <div className="cta">Play today&apos;s grid</div>
      </div>
    );
  }
  return (
    <div className="gm" style={{ maxWidth: 420 }} role="img" aria-label={`Play page with a sponsored tile from ${name}`}>
      <div className="top">Play</div>
      <div className="tile">Kick Off<small>Ranked 1v1 · about 6 minutes</small></div>
      <div className="spon">{logo}<div><em>Sponsored · {name}</em><b>{card.headline || "Your headline"}</b><span>{card.url || "yourbrand.com"}</span></div></div>
      <div className="tile" style={{ background: "#1b2f36" }}>Tic Tac Toe<small>Name a footballer who fits both</small></div>
    </div>
  );
}

export const MOCK_PLACEMENTS = ["result", "daily", "home"];
export const STAGE_PLACEMENTS = ["boards", "queue", "tifo"];

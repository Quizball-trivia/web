"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Catalogue, CataloguePlacement, CreativeDraft } from "../api/adsTypes";
import { A, useAdsMemory, useHref } from "../context";
import { fromCpm, priceGroups, weeklyViewable } from "../lib/budget";
import { CUSTOM_DEALS, placementCopy, type CustomDeal } from "../lib/copy";
import { STEP, newDraft } from "../lib/draft";
import { num, sig, usd } from "../lib/format";
import { useAdsSession } from "../session";
import { GameMock } from "./GameMock";
import { StageBox } from "./Stage";
import { Modal } from "./ui";

export type Offer = { kind: "placement"; placement: CataloguePlacement } | { kind: "custom"; deal: CustomDeal };

/** The sentence that goes with every price on the site. */
export const PAY_LINE = "You pay only for impressions that were counted. Unspent budget goes back to your balance.";

export function OfferCard({ offer, onOpen }: { offer: Offer; onOpen: (offer: Offer) => void }) {
  if (offer.kind === "custom") {
    return (
      <button type="button" className="pcard" onClick={() => onOpen(offer)}>
        <div className="row between"><span className="tag o">Custom deal</span></div>
        <h3>{offer.deal.name}</h3>
        <p>{offer.deal.line}</p>
        <div className="price num">By proposal <small>one fixed price, agreed with you first</small></div>
      </button>
    );
  }
  const { placement } = offer;
  const copy = placementCopy(placement.id, placement.name);
  const price = fromCpm(placement);
  return (
    <button type="button" className="pcard" onClick={() => onOpen(offer)}>
      <div className="row between">
        {placement.mode === "assist" ? <span className="tag y">Book online, we build it</span> : <span className="tag">Book it yourself</span>}
      </div>
      <h3>{placement.name || copy.name}</h3>
      <p>{copy.line}</p>
      <div className="price num">{price === null ? "Price on request" : <>from {usd(price)} <small>per 1,000 viewable impressions</small></>}</div>
    </button>
  );
}

/**
 * One placement's price in every country it is sold in, dearest first, with last week's volume next to it as
 * context. Countries with the same price sit together; a line marks where the price changes.
 */
export function PriceTable({ placement, catalogue, caption }: { placement: CataloguePlacement; catalogue: Catalogue; caption?: string }) {
  const groups = priceGroups(placement, catalogue.markets);
  if (!groups.length) return <p className="muted">Prices are unavailable right now.</p>;
  return (
    <div className="tblwrap"><table className="prices">
      {caption ? <caption className="sr-only">{caption}</caption> : null}
      <thead><tr><th scope="col">Country</th><th scope="col" className="r">Viewable impressions a week</th><th scope="col" className="r">Price per 1,000</th></tr></thead>
      <tbody>
        {groups.map((group) => group.markets.map((market, index) => {
          const weekly = weeklyViewable(placement, market.code, catalogue.estimate.inViewRate);
          return (
            <tr key={market.code} className={index === 0 ? "pricestep" : undefined}>
              <th scope="row">{market.name}</th>
              <td className="r muted">{weekly ? `about ${num(sig(weekly))}` : "–"}</td>
              <td className="r"><b>{usd(group.cpmCents)}</b></td>
            </tr>
          );
        }))}
      </tbody>
    </table></div>
  );
}

const SAMPLE_CARD = { headline: "Double data all winter", line: "Switch before 15 January.", code: "QUIZBALL2X", url: "yourbrand.com" };

export function OfferDialog({ offer, catalogue, creative, onClose }: { offer: Offer; catalogue: Catalogue | null; creative: CreativeDraft; onClose: () => void }) {
  const session = useAdsSession();
  const { brand, setDraft } = useAdsMemory();
  const router = useRouter();
  const href = useHref();

  if (offer.kind === "custom") {
    const { deal } = offer;
    return (
      <Modal title={deal.name} wide onClose={onClose}>
        <p className="muted">{deal.line}</p>
        <div className="grid g2">
          <div className="stack">
            <div><span className="eyebrow">Where it shows</span><p>{deal.where}</p></div>
            <div><span className="eyebrow">How it is counted</span><p>{deal.counted}</p></div>
            <div><span className="eyebrow">What we need from you</span><p>{deal.spec}</p></div>
          </div>
          <div><span className="eyebrow">Price</span><p>One fixed price, not a price per 1,000. We agree the scope with you and send a proposal; you accept it here and pay from your balance.</p></div>
        </div>
        <div className="row"><A className="btn primary" to="/custom" onClick={onClose}>Ask for a proposal</A></div>
      </Modal>
    );
  }

  const { placement } = offer;
  const copy = placementCopy(placement.id, placement.name);
  const preview = placement.kind === "board" ? <StageBox scenes={copy.scenes} creative={creative} />
    : placement.id === "queue" ? <StageBox scenes={["k-search"]} creative={creative} queueLineOn={["k-search"]} caption="A real frame of the search screen with the sponsor line added." />
    : placement.id === "tifo" ? <StageBox scenes={["k-attack"]} creative={creative} caption="The crowd spelling your name in your two colours, live in the game's own stadium. We send the final preview before it runs." />
    : <GameMock placementId={placement.id} creative={creative} card={SAMPLE_CARD} />;

  const start = () => {
    if (session.status !== "ready" || !session.account) { router.push(`${href("/signin")}?mode=signup`); return; }
    setDraft(newDraft({ account: session.account, catalogue, brand, lines: [{ placementId: placement.id }], step: STEP.placements }));
    onClose();
    router.push(href("/app/campaigns/new"));
  };

  return (
    <Modal title={placement.name || copy.name} wide onClose={onClose}>
      <p className="muted">{copy.line}</p>
      {preview}
      <div className="grid g2">
        <div className="stack">
          <div><span className="eyebrow">Where it shows</span><p>{copy.where}</p></div>
          <div><span className="eyebrow">How it is counted</span><p>{copy.counted}</p></div>
          <div><span className="eyebrow">What we need from you</span><p>{copy.spec}</p></div>
        </div>
        <div>
          <span className="eyebrow">Price per 1,000 viewable impressions</span>
          {catalogue ? <PriceTable placement={placement} catalogue={catalogue} caption={`${placement.name || copy.name}: price per 1,000 viewable impressions by country`} /> : <p className="muted">Prices are unavailable right now.</p>}
          <p className="small muted" style={{ marginTop: 8 }}>{PAY_LINE} Weekly volumes are the last complete week; the campaign builder shows the estimate for your budget, countries and dates.</p>
        </div>
      </div>
      <div className="row">
        <button type="button" className="btn primary" onClick={start}>{session.status === "ready" ? "Start a campaign with this" : "Open an account to book it"}</button>
      </div>
    </Modal>
  );
}

/** The catalogue as cards; a card opens the placement's detail dialog. */
export function OfferGrid({ catalogue, offers, columns = "g3" }: { catalogue: Catalogue | null; offers: Offer[]; columns?: "g3" | "g4" }) {
  const [open, setOpen] = useState<Offer | null>(null);
  const { brand, draft } = useAdsMemory();
  return (
    <>
      <div className={`grid ${columns}`}>
        {offers.map((offer) => <OfferCard key={offer.kind === "custom" ? offer.deal.id : offer.placement.id} offer={offer} onOpen={setOpen} />)}
      </div>
      {open ? <OfferDialog offer={open} catalogue={catalogue} creative={draft?.creative ?? brand} onClose={() => setOpen(null)} /> : null}
    </>
  );
}

export function allOffers(catalogue: Catalogue | null): Offer[] {
  return [
    ...(catalogue?.placements ?? []).map((placement): Offer => ({ kind: "placement", placement })),
    ...CUSTOM_DEALS.map((deal): Offer => ({ kind: "custom", deal })),
  ];
}

export function customOffers(catalogue: Catalogue | null): Offer[] {
  return [
    ...(catalogue?.placements ?? []).filter((placement) => placement.mode !== "self").map((placement): Offer => ({ kind: "placement", placement })),
    ...CUSTOM_DEALS.map((deal): Offer => ({ kind: "custom", deal })),
  ];
}

export function dealOffers(): Offer[] {
  return CUSTOM_DEALS.map((deal): Offer => ({ kind: "custom", deal }));
}

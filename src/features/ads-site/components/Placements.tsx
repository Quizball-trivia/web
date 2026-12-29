"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Catalogue, CataloguePlacement, CreativeDraft } from "../api/adsTypes";
import { A, useAdsMemory, useHref } from "../context";
import { fromCpm, priceGroups, weeklyViewable } from "../lib/budget";
import { CUSTOM_DEALS, PLAN_SIGNUP, placementCopy, type CustomDeal } from "../lib/copy";
import { STEP, newDraft } from "../lib/draft";
import { num, sig, usd } from "../lib/format";
import { useAdsSession } from "../session";
import { PlacementArt } from "./PlacementArt";
import { MOCK_PLACEMENTS } from "./GameMock";
import { StageBox } from "./Stage";
import { Modal } from "./ui";

export type Offer = { kind: "placement"; placement: CataloguePlacement } | { kind: "custom"; deal: CustomDeal };

/** The sentence that goes with every price on the site. */
export const PAY_LINE = "You are charged only for impressions that were counted. Unspent budget is returned to your balance.";

export function OfferCard({ offer, onOpen }: { offer: Offer; onOpen: (offer: Offer) => void }) {
  const custom = offer.kind === "custom";
  const copy = custom ? offer.deal : placementCopy(offer.placement.id, offer.placement.name);
  const name = custom ? offer.deal.name : offer.placement.name || copy.name;
  const price = custom ? null : fromCpm(offer.placement);
  return (
    <button type="button" className="pcard" onClick={() => onOpen(offer)}>
      <PlacementArt id={copy.id} />
      <span className="head">
        <h3>{name}</h3>
        <span className="price num">{custom ? "By proposal" : price === null ? "Price on request" : <>From {usd(price)} <small>per 1,000</small></>}</span>
      </span>
      <p>{copy.line}</p>
      {custom ? null : <span className="mode">{offer.placement.mode === "assist" ? "Booked online, produced by our team" : "Booked online"}</span>}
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
    <div className="tblwrap plaintbl"><table className="prices">
      {caption ? <caption className="sr-only">{caption}</caption> : null}
      <thead><tr><th scope="col">Country</th><th scope="col" className="r">Impressions a week</th><th scope="col" className="r">Price per 1,000</th></tr></thead>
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

/** Where a placement shows, how it is counted and what an advertiser has to send. */
export function PlacementSpecs({ id, name }: { id: string; name?: string }) {
  const copy = placementCopy(id, name);
  return (
    <dl className="specs">
      {copy.where ? <><dt>Where it shows</dt><dd>{copy.where}</dd></> : null}
      {copy.counted ? <><dt>What counts</dt><dd>{copy.counted}</dd></> : null}
      {copy.spec ? <><dt>What you send</dt><dd>{copy.spec}</dd></> : null}
    </dl>
  );
}

const SAMPLE_CARD = { headline: "Double data all winter", line: "Switch before 15 January.", code: "QUIZBALL2X", url: "yourbrand.com" };

export function OfferDialog({ offer, catalogue, creative, onClose }: { offer: Offer; catalogue: Catalogue | null; creative: CreativeDraft; onClose: () => void }) {
  const session = useAdsSession();
  const { brand, setDraft, rememberPlan } = useAdsMemory();
  const router = useRouter();
  const href = useHref();

  if (offer.kind === "custom") {
    const { deal } = offer;
    return (
      <Modal title={deal.name} wide onClose={onClose}>
        <p className="muted">{deal.line}</p>
        <div className="grid g2">
          <PlacementArt id={deal.id} />
          <dl className="specs">
            <dt>Where it shows</dt><dd>{deal.where}</dd>
            <dt>What we report</dt><dd>{deal.counted}</dd>
            <dt>How it is made</dt><dd>{deal.spec}</dd>
            <dt>Price</dt><dd>One fixed price, agreed in a written proposal that you accept in your account.</dd>
          </dl>
        </div>
        <div className="row"><A className="btn primary" to="/custom" onClick={onClose}>Request a proposal</A></div>
      </Modal>
    );
  }

  const { placement } = offer;
  const copy = placementCopy(placement.id, placement.name);
  const caption = placement.id === "tifo" ? "The crowd spelling your name in your two colours, live in the game’s own stadium. We send the final version for your approval before it runs." : undefined;

  // A phone screen is tall and narrow: the facts stand beside it instead of under it.
  const onPhone = MOCK_PLACEMENTS.includes(placement.id);

  const start = () => {
    if (session.status !== "ready" || !session.account) { rememberPlan({ placementId: placement.id, market: null, budgetCents: null, days: null }); router.push(href(PLAN_SIGNUP)); return; }
    setDraft(newDraft({ account: session.account, catalogue, brand, lines: [{ placementId: placement.id }], step: STEP.placements }));
    onClose();
    router.push(href("/app/campaigns/new"));
  };

  return (
    <Modal title={placement.name || copy.name} wide onClose={onClose}>
      <p className="muted">{copy.line}</p>
      <div className={onPhone ? "offerphone" : "stack"}>
        <StageBox placements={[placement.kind === "board" ? "boards" : placement.id]} creative={creative} card={SAMPLE_CARD} caption={onPhone ? false : caption} />
        <div className="grid g2 offerfacts">
        <PlacementSpecs id={placement.id} name={placement.name} />
        <div>
          <h3 style={{ marginBottom: 6 }}>Price per 1,000 viewable impressions</h3>
          {catalogue ? <PriceTable placement={placement} catalogue={catalogue} caption={`${placement.name || copy.name}: price per 1,000 viewable impressions by country`} /> : <p className="muted">Prices are unavailable right now.</p>}
          <p className="small muted" style={{ marginTop: 8 }}>{PAY_LINE} Weekly impressions are an estimate from the last complete week; the campaign builder forecasts your own budget, countries and dates.</p>
        </div>
        </div>
      </div>
      <div className="row">
        <button type="button" className="btn primary" onClick={start}>{session.status === "ready" ? "Start a campaign" : "Open an account"}</button>
      </div>
    </Modal>
  );
}

const keyOf = (offer: Offer) => (offer.kind === "custom" ? offer.deal.id : offer.placement.id);

/** The catalogue as pictures with a price; a card opens the placement's detail dialog. Placements first, then the custom deals. */
export function OfferGrid({ catalogue, offers, lead, flat }: {
  catalogue: Catalogue | null; offers: Offer[];
  /** The first two placements take the wide first row. */ lead?: boolean;
  /** One row of four, without the line between placements and deals. */ flat?: boolean;
}) {
  const [open, setOpen] = useState<Offer | null>(null);
  const { brand, draft } = useAdsMemory();
  const booked = offers.filter((offer) => offer.kind === "placement");
  const deals = offers.filter((offer) => offer.kind === "custom");
  return (
    <>
      <div className={`offers${lead && booked.length > 1 ? " lead" : ""}${flat ? " flat" : ""}`}>
        {(flat ? [...deals, ...booked] : booked).map((offer) => <OfferCard key={keyOf(offer)} offer={offer} onOpen={setOpen} />)}
        {!flat && booked.length && deals.length ? (
          <div className="group">
            <h3 style={{ fontSize: 22 }}>Partnerships</h3>
            <p>Larger projects our team designs and runs with yours, at one fixed price agreed in advance.</p>
          </div>
        ) : null}
        {flat ? null : deals.map((offer) => <OfferCard key={keyOf(offer)} offer={offer} onOpen={setOpen} />)}
      </div>
      {open ? <OfferDialog offer={open} catalogue={catalogue} creative={draft?.creative ?? brand} onClose={() => setOpen(null)} /> : null}
    </>
  );
}

/** The two placements that live in the stadium come first; the rest keep the catalogue's order. */
const LEADS = ["boards", "tifo"];
const rank = (id: string) => { const at = LEADS.indexOf(id); return at < 0 ? LEADS.length : at; };

export function allOffers(catalogue: Catalogue | null): Offer[] {
  return [
    ...[...(catalogue?.placements ?? [])].sort((a, b) => rank(a.id) - rank(b.id)).map((placement): Offer => ({ kind: "placement", placement })),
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

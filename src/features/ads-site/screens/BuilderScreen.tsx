"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { adsApi, errorText, isAdsError, newTotalCentsOf, shortCentsOf } from "../api/adsApi";
import type { Catalogue, CreativeDraft, Quote, QuoteWeek, Wallet } from "../api/adsTypes";
import { A, useAdsMemory, useHref, useToast, type Draft } from "../context";
import { useCatalogue, useCreatives } from "../hooks";
import { GOALS, can, placementCopy, shareLabel } from "../lib/copy";
import { needsCard, newDraft } from "../lib/draft";
import { normaliseLink } from "../lib/inputs";
import { addDays, dayRange, hours, num, percent, plural, rangeText, sig, upcomingMondays, usd, weekLabel } from "../lib/format";
import { useAdsSession } from "../session";
import { ImagePicker, Swatches, withColor } from "../components/BrandFields";
import { GameMock, MOCK_PLACEMENTS, STAGE_PLACEMENTS } from "../components/GameMock";
import { fromPrice } from "../components/Placements";
import { StageBox } from "../components/Stage";
import { useTopUp } from "../components/TopUp";
import { ErrorNote, LedLoop, Loading, Pill } from "../components/ui";
import type { SceneId } from "../lib/copy";

const STEPS = ["Goal", "Placements", "Countries and weeks", "Creative", "Review and pay"];

/** Earliest Monday a campaign could start on: the API books weeks that begin at least three days from now. */
function probeWeek(): string {
  const now = new Date();
  const mondays = upcomingMondays(now, 2);
  const lead = (Date.parse(`${mondays[0]}T00:00:00Z`) - now.getTime()) / 86_400_000;
  return lead >= 3 ? mondays[0] : mondays[1];
}

function weekReason(reason: QuoteWeek["reason"]): string {
  if (reason === "TOO_SOON") return "Too close to book";
  if (reason === "SOLD_OUT") return "Sold out";
  return "Not available";
}

function stepOk(draft: Draft, step: number, quote: Quote | undefined, quoteIsCurrent: boolean): boolean {
  if (step === 1) return draft.lines.length > 0;
  if (step === 2) {
    if (!draft.markets.length || !draft.weeks.length || !quote || !quoteIsCurrent) return false;
    return draft.weeks.every((week) => quote.weeks.find((item) => item.weekStart === week)?.bookable);
  }
  if (step === 3) {
    if (!(draft.creative.text.trim() || draft.creative.imageUrl)) return false;
    return !needsCard(draft.lines) || (!!draft.card.headline.trim() && !normaliseLink(draft.card.url).error);
  }
  return true;
}

const HINTS = ["", "Choose at least one placement.", "", "", ""];

function defaultName(draft: Draft, catalogue: Catalogue | null | undefined): string {
  const first = draft.lines[0];
  const placement = first ? catalogue?.placements.find((item) => item.id === first.placementId)?.name ?? placementCopy(first.placementId).name : "Campaign";
  const markets = draft.markets.slice(0, 2).map((code) => catalogue?.markets.find((market) => market.code === code)?.name ?? code.toUpperCase());
  return `${placement} · ${markets.join(" + ")}`;
}

function EstimatePanel({ draft, quote, loading, wallet }: { draft: Draft; quote: Quote | undefined; loading: boolean; wallet: Wallet }) {
  if (!draft.lines.length) {
    return <div className="est"><span className="eyebrow">Estimate</span><p>Choose a placement and the estimate appears here: people reached, impressions, time on screen and cost.</p></div>;
  }
  const weeks = draft.weeks.length;
  const ready = !!quote && weeks > 0 && draft.markets.length > 0;
  const credit = ready ? Math.min(wallet.creditCents, quote.totalCents) : 0;
  return (
    <div className="est" aria-live="polite" aria-busy={loading}>
      <span className="eyebrow">Estimate for {weeks} {plural(weeks, "week", "weeks")} · {draft.markets.length} {plural(draft.markets.length, "country", "countries")}</span>
      <div><div className="big">{ready ? rangeText(quote.people) : "–"}</div><div className="small" style={{ color: "#c9d2ee" }}>people reached</div></div>
      <dl>
        <dt>Viewable impressions</dt><dd>{ready ? rangeText(quote.impressions) : "–"}</dd>
        {ready && quote.hours.high > 0 ? <><dt>Your boards on screen</dt><dd>{hours(quote.hours.low)} – {hours(quote.hours.high)}</dd></> : null}
      </dl>
      <hr />
      <dl>
        <dt>Cost</dt><dd>{ready ? usd(quote.totalCents) : "–"}</dd>
        {credit ? <><dt>Ad credit</dt><dd>−{usd(credit)}</dd><dt>You pay</dt><dd>{usd(quote!.totalCents - credit)}</dd></> : null}
        <dt>Per 1,000 impressions</dt><dd>{ready && quote.cpmCents ? usd(quote.cpmCents) : "–"}</dd>
      </dl>
      <p className="fine">{ready ? "From the last complete week. A range, not a promise: the promise is the low end, and any shortfall comes back to you as ad credit." : "Choose countries and weeks to see the numbers."}</p>
    </div>
  );
}

export function BuilderScreen() {
  const session = useAdsSession();
  const account = session.account;
  const aid = account?.advertiser.id ?? null;
  const catalogueQuery = useCatalogue();
  const catalogue = catalogueQuery.data ?? null;
  const { brand, setBrand, draft, setDraft } = useAdsMemory();
  const creatives = useCreatives(aid);
  const queryClient = useQueryClient();
  const router = useRouter();
  const href = useHref();
  const toast = useToast();
  const openTopUp = useTopUp();
  const [notice, setNotice] = useState<string | null>(null);
  /** Set when the API refused a submit because the price moved: what the advertiser saw, and what it is now. */
  const [repriced, setRepriced] = useState<{ wasCents: number; nowCents: number } | null>(null);
  const [probe] = useState(probeWeek);

  // A campaign started from this page: the advertiser's country, the brand typed on the home page.
  useEffect(() => {
    if (!draft && account && (catalogue || catalogueQuery.isError)) setDraft(newDraft({ account, catalogue, brand }));
  }, [draft, account, catalogue, catalogueQuery.isError, brand, setDraft]);

  const quoteInput = useMemo(() => draft && draft.lines.length && draft.markets.length ? {
    lines: draft.lines, markets: draft.markets, weeks: draft.weeks.length ? draft.weeks : [probe],
  } : null, [draft, probe]);
  const quote = useQuery({
    queryKey: ["ads", "quote", aid, quoteInput],
    enabled: !!aid && !!quoteInput,
    queryFn: ({ signal }) => adsApi.quote(aid as string, quoteInput!, signal),
    placeholderData: keepPreviousData,
    staleTime: 20_000,
  });
  const quoteIsCurrent = !!quote.data && !quote.isPlaceholderData;

  // A placement that is no longer on sale (a draft kept from an earlier visit) leaves the campaign.
  useEffect(() => {
    if (!draft || !catalogue) return;
    const onSale = draft.lines.filter((line) => catalogue.placements.some((placement) => placement.id === line.placementId));
    if (onSale.length !== draft.lines.length) setDraft({ ...draft, lines: onSale, step: Math.min(draft.step, 1) });
  }, [draft, catalogue, setDraft]);

  // A week that sold out (or stopped fitting after a change of placements or countries) leaves the selection.
  useEffect(() => {
    if (!draft || !quote.data || quote.isPlaceholderData || !draft.weeks.length) return;
    const open = draft.weeks.filter((week) => quote.data.weeks.find((item) => item.weekStart === week)?.bookable);
    if (open.length !== draft.weeks.length) setDraft({ ...draft, weeks: open });
  }, [draft, quote.data, quote.isPlaceholderData, setDraft]);

  const submit = useMutation({
    mutationFn: async ({ mode, expectedTotalCents }: { mode: "submit" | "save"; expectedTotalCents: number }) => {
      if (!draft || !aid) throw new Error("No draft");
      const name = draft.name.trim() || defaultName(draft, catalogue);
      let working = draft;
      if (!working.creativeId) {
        const image = working.creative.imageUrl;
        const creative = await adsApi.createCreative(aid, {
          name,
          spec: { text: working.creative.text.trim(), line: working.creative.line.trim(), bg: working.creative.bg, fg: working.creative.fg },
          ...(image && image.startsWith("data:") ? { imageDataUrl: image } : {}),
        });
        working = { ...working, creativeId: creative.id, creative: { ...working.creative, imageUrl: creative.imageUrl ?? working.creative.imageUrl } };
        setDraft(working);
      }
      // The link goes out with its scheme, as the API requires.
      const card = { ...working.card, url: normaliseLink(working.card.url).url };
      const input = { name, goal: working.goal, lines: working.lines, markets: working.markets, weeks: working.weeks, creativeId: working.creativeId, card };
      const saved = working.campaignId ? await adsApi.updateCampaign(working.campaignId, input) : await adsApi.createCampaign(aid, input);
      working = { ...working, campaignId: saved.id || working.campaignId };
      setDraft(working);
      if (mode === "save") return { mode, id: working.campaignId };
      const sent = await adsApi.submitCampaign(working.campaignId as string, expectedTotalCents);
      return { mode, id: sent.id || working.campaignId };
    },
    onSuccess: async (result) => {
      void queryClient.invalidateQueries({ queryKey: ["ads", "campaigns"] });
      void queryClient.invalidateQueries({ queryKey: ["ads", "creatives"] });
      if (result.mode === "save") return;
      if (draft) setBrand({ ...draft.creative, imageUrl: draft.creative.imageUrl?.startsWith("data:") ? draft.creative.imageUrl : null });
      setDraft(null);
      void queryClient.invalidateQueries({ queryKey: ["ads", "billing"] });
      void queryClient.invalidateQueries({ queryKey: ["ads", "campaign", result.id] });
      await session.refresh();
      toast("Submitted. A person at QuizBall reviews it within one working day.");
      router.push(href(`/app/campaigns/${result.id}`));
    },
    onError: (error, variables) => {
      if (isAdsError(error, "PRICE_CHANGED")) {
        // Nothing was booked or held. Show the new price and let the advertiser say yes to it.
        setRepriced({ wasCents: variables.expectedTotalCents, nowCents: newTotalCentsOf(error) });
        void queryClient.invalidateQueries({ queryKey: ["ads", "quote"] });
        void queryClient.invalidateQueries({ queryKey: ["ads", "catalogue"] });
      } else if (isAdsError(error, "ADVERTISER_NOT_VERIFIED")) {
        void session.refresh();
      } else if (isAdsError(error, "INSUFFICIENT_FUNDS")) {
        void session.refresh();
        openTopUp({ needCents: shortCentsOf(error) });
      } else if (isAdsError(error, "WEEK_UNAVAILABLE")) {
        void quote.refetch();
        if (draft) setDraft({ ...draft, step: 2 });
        setNotice("One of the weeks you chose has just sold out. Pick another week and submit again; nothing was charged.");
      }
    },
  });

  if (!account) return null;
  if (!can.campaigns(account.role)) {
    return (
      <>
        <header><div><div className="crumbs"><A to="/app/campaigns">Campaigns</A> / New</div><h2>New campaign</h2></div></header>
        <div className="note warn">Your role in this account does not build or submit campaigns. Ask the account owner for the campaign manager role.</div>
      </>
    );
  }
  if (!draft) return <Loading label="Preparing the campaign builder…" />;

  const step = Math.min(Math.max(draft.step, 0), 4);
  const patch = (changes: Partial<Draft>) => { setNotice(null); setRepriced(null); setDraft({ ...draft, ...changes }); };
  // Changing a library creative makes a new one; a picture that is not on this device cannot be sent again with it.
  const patchCreative = (creative: CreativeDraft) => patch({
    creative: draft.creativeId && creative.imageUrl && !creative.imageUrl.startsWith("data:") ? { ...creative, imageUrl: null } : creative,
    creativeId: null,
  });
  const has = (id: string) => draft.lines.find((line) => line.placementId === id);
  const okAt = (index: number) => stepOk(draft, index, quote.data, quoteIsCurrent);
  const goTo = (target: number) => {
    for (let index = 0; index < target; index++) if (!okAt(index)) { patch({ step: index }); return; }
    patch({ step: target });
    window.scrollTo(0, 0);
  };
  const loop = catalogue?.loop ?? { slots: 8, seconds: 6 };
  const placements = catalogue?.placements ?? [];
  const nameOf = (id: string) => placements.find((placement) => placement.id === id)?.name ?? placementCopy(id).name;
  const marketName = (code: string) => catalogue?.markets.find((market) => market.code === code)?.name ?? code.toUpperCase();
  const cardNeeded = needsCard(draft.lines);
  const canNext = okAt(step);
  const hint = step === 2
    ? (!draft.markets.length ? "Choose at least one country." : !draft.weeks.length ? "Choose at least one week." : "Checking the weeks…")
    : step === 3 ? (cardNeeded && normaliseLink(draft.card.url).error ? "Correct the card link." : `Add a brand name or an image${cardNeeded ? ", and a card headline." : "."}`) : HINTS[step];

  let body: React.ReactNode = null;

  if (step === 0) {
    body = (
      <>
        <h3>What should this campaign do?</h3>
        <div className="stack">
          {GOALS.map((goal) => (
            <button type="button" className="opt radio" key={goal.id} aria-pressed={draft.goal === goal.id} onClick={() => patch({ goal: goal.id })}>
              <span className="tick" /><span className="grow"><b>{goal.name}</b><span>{goal.line}</span></span>
              <span className="small muted optside">You will be shown: {goal.metric.toLowerCase()}</span>
            </button>
          ))}
        </div>
      </>
    );
  }

  if (step === 1) {
    const order = [...placements].sort((a, b) => Number(placementCopy(b.id).goals.includes(draft.goal)) - Number(placementCopy(a.id).goals.includes(draft.goal)));
    body = (
      <>
        <h3>Choose placements</h3>
        {catalogueQuery.isPending ? <Loading label="Loading placements…" /> : null}
        {catalogueQuery.isError && !catalogue ? <ErrorNote onRetry={() => void catalogueQuery.refetch()}>The placements could not be loaded.</ErrorNote> : null}
        <div className="stack">
          {order.map((placement) => {
            const copy = placementCopy(placement.id, placement.name);
            const line = has(placement.id);
            const price = fromPrice(placement);
            return (
              <div className="stack" style={{ gap: 8 }} key={placement.id}>
                <button
                  type="button" className="opt" aria-pressed={!!line}
                  onClick={() => patch({ lines: line ? draft.lines.filter((item) => item.placementId !== placement.id) : [...draft.lines, { placementId: placement.id, slots: 1 }] })}
                >
                  <span className="tick" />
                  <span className="grow"><b>{placement.name} {copy.goals.includes(draft.goal) ? <Pill tone="info" plain>Fits your goal</Pill> : null}</b><span>{copy.line}</span></span>
                  <span className="small muted optside">{price !== null ? <>from {usd(price)}<br />a week</> : null}</span>
                </button>
                {line && placement.kind === "board" ? (
                  <div className="card subcard">
                    <span className="eyebrow">How much of the loop?</span>
                    <div className="chips" style={{ margin: "8px 0 12px" }}>
                      {(catalogue?.shares ?? []).map((share) => (
                        <button
                          type="button" className="chip" key={share.slots} aria-pressed={line.slots === share.slots}
                          onClick={() => patch({ lines: draft.lines.map((item) => item.placementId === placement.id ? { ...item, slots: share.slots } : item) })}
                        >
                          <b>{shareLabel(share.slots, loop.slots)}</b>
                          <span>{share.slots >= loop.slots ? `All ${loop.slots} · only your brand` : `${share.slots} of ${loop.slots} · ${percent(share.slots / loop.slots)} of board time`}</span>
                        </button>
                      ))}
                    </div>
                    <LedLoop slots={loop.slots} mine={line.slots} big label={draft.creative.text || "You"} />
                    <p className="small muted" style={{ marginTop: 8 }}>
                      {line.slots >= loop.slots ? "Only your brand on every board, the whole match."
                        : `Your message comes round every ${Math.round((loop.slots * loop.seconds) / line.slots)} seconds. Other brands and QuizBall fill the rest.`}
                    </p>
                  </div>
                ) : null}
                {line && placement.mode === "assist" ? <div className="note subcard">We build this one for you. Submit as usual and we send the preview within one working day; nothing runs until you say yes.</div> : null}
              </div>
            );
          })}
        </div>
        <p className="small muted">Looking for a question pack, a cup in your name or a kit? Those are <A to="/custom">custom deals</A>.</p>
      </>
    );
  }

  if (step === 2) {
    const discount = catalogue?.pricing;
    const boardLine = draft.lines.find((line) => placements.find((placement) => placement.id === line.placementId)?.kind === "board");
    body = (
      <>
        <h3>Where</h3>
        <div className="chips">
          {(catalogue?.markets ?? []).map((market) => (
            <button
              type="button" className="chip" key={market.code} aria-pressed={draft.markets.includes(market.code)}
              onClick={() => patch({ markets: draft.markets.includes(market.code) ? draft.markets.filter((code) => code !== market.code) : [...draft.markets, market.code] })}
            >
              <b>{market.name}</b><span>{num(market.weekVisitors)} visitors a week</span>
            </button>
          ))}
        </div>
        <p className="small muted">
          Targeting is by country only. We do not profile people or sell interests, ages or retargeting.
          {discount && discount.multiMarketDiscount > 0 && draft.markets.length >= discount.multiMarketMin
            ? <b> {discount.multiMarketMin} or more countries: {percent(discount.multiMarketDiscount)} off applied.</b> : null}
        </p>
        <h3 style={{ marginTop: 8 }}>When</h3>
        {!draft.markets.length ? <p className="muted">Choose a country to see which weeks are open.</p>
          : quote.isError && !quote.data ? <ErrorNote onRetry={() => void quote.refetch()}>{errorText(quote.error, "The open weeks could not be loaded.")}</ErrorNote>
          : !quote.data ? <Loading label="Checking which weeks are open…" lines={2} />
          : (
            <div className="weeks" aria-busy={quote.isFetching}>
              {quote.data.weeks.map((week) => {
                const selected = draft.weeks.includes(week.weekStart);
                return (
                  <button
                    type="button" className="chip" key={week.weekStart} aria-pressed={selected} disabled={!week.bookable && !selected}
                    onClick={() => patch({ weeks: selected ? draft.weeks.filter((item) => item !== week.weekStart) : [...draft.weeks, week.weekStart].sort() })}
                  >
                    <b>{weekLabel(week.weekStart)}</b>
                    <span>{week.bookable ? (boardLine && week.boardSlotsOpen !== null ? `${week.boardSlotsOpen} of ${loop.slots} board slots open` : "Open") : weekReason(week.reason)}</span>
                  </button>
                );
              })}
            </div>
          )}
        <p className="small muted">Weeks run Monday to Sunday. Submit by Thursday for the following Monday; creative review takes one working day.</p>
      </>
    );
  }

  if (step === 3) {
    const creative = draft.creative;
    const stageLines = draft.lines.filter((line) => STAGE_PLACEMENTS.includes(line.placementId));
    const scenes: SceneId[] = has("boards") ? ["k-q", "k-goal", "sky", "ttt", "m-q", "m-goal", ...(has("queue") ? ["k-search" as const] : [])] : has("queue") ? ["k-search"] : ["k-attack"];
    const library = (creatives.data ?? []).filter((item) => item.status !== "rejected");
    const cardLink = normaliseLink(draft.card.url);
    body = (
      <>
        <h3>Your creative</h3>
        <div className="grid g2">
          <div className="stack">
            {library.length ? (
              <label className="f">Start from one in your library (optional)
                <select
                  className="in" value={draft.creativeId ?? ""}
                  onChange={(event) => {
                    const picked = library.find((item) => item.id === event.target.value);
                    if (picked) patch({ creative: { ...picked.spec, imageUrl: picked.imageUrl }, creativeId: picked.id });
                    else patch({ creativeId: null });
                  }}
                >
                  <option value="">A new creative</option>
                  {library.map((item) => <option key={item.id} value={item.id}>{item.name}{item.status === "approved" ? " (approved)" : ""}</option>)}
                </select>
              </label>
            ) : null}
            <label className="f">Brand name on the board
              <input className="in" maxLength={18} value={creative.text} onChange={(event) => patchCreative({ ...creative, text: event.target.value })} />
            </label>
            <label className="f">Second panel, shown in turn (optional)
              <input className="in" maxLength={26} value={creative.line} onChange={(event) => patchCreative({ ...creative, line: event.target.value })} />
            </label>
            <div><span className="eyebrow">Board colour</span><div style={{ marginTop: 6 }}><Swatches light value={creative.bg} onPick={(bg) => patchCreative(withColor(creative, bg))} /></div></div>
            <ImagePicker creative={creative} onChange={patchCreative} addLabel="Upload a finished board or logo" changeLabel="Change the image" />
            <p className="small muted">Best size 1392 × 240 px, PNG, JPG or WebP, up to 2 MB. Keep words big: on a phone the board is about 40 pixels tall. No club crests, player photos or league marks unless you hold the licence.</p>
            {cardNeeded ? (
              <>
                <hr className="rule" />
                <label className="f">Card headline (up to 40 letters)
                  <input className="in" maxLength={40} value={draft.card.headline} onChange={(event) => patch({ card: { ...draft.card, headline: event.target.value } })} />
                </label>
                <label className="f">One more line
                  <input className="in" maxLength={70} value={draft.card.line} onChange={(event) => patch({ card: { ...draft.card, line: event.target.value } })} />
                </label>
                <div className="row">
                  <label className="f grow">Offer code (optional)
                    <input className="in" maxLength={14} value={draft.card.code} onChange={(event) => patch({ card: { ...draft.card, code: event.target.value } })} />
                  </label>
                  <label className="f grow">Link
                    <input
                      className="in" maxLength={300} inputMode="url" placeholder="yourbrand.com/offer" value={draft.card.url} aria-invalid={!!cardLink.error || undefined}
                      onChange={(event) => patch({ card: { ...draft.card, url: event.target.value } })}
                      onBlur={() => { if (!cardLink.error && cardLink.url && cardLink.url !== draft.card.url) patch({ card: { ...draft.card, url: cardLink.url } }); }}
                    />
                    {cardLink.error ? <span className="small" role="alert" style={{ color: "var(--bad)", fontWeight: 500 }}>{cardLink.error}</span>
                      : cardLink.url && cardLink.url !== draft.card.url.trim() ? <span className="small" style={{ fontWeight: 500 }}>Opens {cardLink.url}</span> : null}
                  </label>
                </div>
              </>
            ) : null}
          </div>
          <div className="stack">
            {stageLines.length ? <StageBox scenes={scenes} creative={creative} queueLineOn={has("queue") ? ["k-search"] : undefined} /> : null}
            {draft.lines.filter((line) => MOCK_PLACEMENTS.includes(line.placementId)).map((line) => <GameMock key={line.placementId} placementId={line.placementId} creative={creative} card={draft.card} brand={account.advertiser.name} />)}
          </div>
        </div>
      </>
    );
  }

  if (step === 4) {
    const wallet = account.wallet;
    const data = quoteIsCurrent && draft.weeks.length ? quote.data : undefined;
    const credit = data ? Math.min(wallet.creditCents, data.totalCents) : 0;
    const cash = data ? data.totalCents - credit : 0;
    const short = Math.max(0, cash - wallet.cashCents);
    const firstWeek = draft.weeks[0], lastWeek = draft.weeks[draft.weeks.length - 1];
    const weeks = draft.weeks.length;
    const submitError = submit.error && !isAdsError(submit.error, "INSUFFICIENT_FUNDS") && !isAdsError(submit.error, "WEEK_UNAVAILABLE") && !isAdsError(submit.error, "PRICE_CHANGED")
      ? errorText(submit.error, "The campaign could not be submitted. Nothing was charged. Try again.") : null;
    // The business check comes first: until then everything can be built and saved, nothing can be sent.
    const waitingForCheck = account.advertiser.status === "pending";
    const busy = submit.isPending;
    // After a refused submit the new price comes with the refusal; the table catches up when the quote is back.
    const requoting = !!repriced && (quote.isFetching || !data);
    const newTotalCents = repriced ? (requoting && repriced.nowCents ? repriced.nowCents : data?.totalCents ?? repriced.nowCents) : 0;
    const ready = draft.agree && !!data && !busy && !requoting;
    const saveDraft = () => data && submit.mutate({ mode: "save", expectedTotalCents: data.totalCents }, {
      onSuccess: () => toast(waitingForCheck ? "Draft saved. It waits under Campaigns until your business is checked." : "Draft saved. It waits under Campaigns."),
    });
    body = (
      <>
        <h3>Review</h3>
        <label className="f">Campaign name
          <input className="in" maxLength={80} placeholder={defaultName(draft, catalogue)} value={draft.name} onChange={(event) => patch({ name: event.target.value })} />
        </label>
        {quote.isError && !data ? <ErrorNote onRetry={() => void quote.refetch()}>{errorText(quote.error, "The price could not be worked out. Try again.")}</ErrorNote> : null}
        {!data && !quote.isError ? <Loading label="Working out the price…" lines={3} /> : null}
        {data ? (
          <>
            <div className="tblwrap"><table>
              <thead><tr><th>Placement</th><th>Country</th><th className="r">Est. impressions a week</th><th className="r">A week</th><th className="r">{weeks} {plural(weeks, "week", "weeks")}</th></tr></thead>
              <tbody>
                {data.rows.map((row, index) => {
                  const board = placements.find((placement) => placement.id === row.placementId)?.kind === "board";
                  return (
                    <tr key={index}>
                      <td><b>{nameOf(row.placementId)}</b>{board ? <div className="small muted">{shareLabel(row.slots, loop.slots)} · {row.slots} of {loop.slots}</div> : null}</td>
                      <td>{marketName(row.market)}</td>
                      <td className="r">{num(sig(row.impressions))}</td>
                      <td className="r">{usd(row.weekPriceCents)}</td>
                      <td className="r">{usd(row.totalCents)}</td>
                    </tr>
                  );
                })}
                {data.discountCents ? <tr><td colSpan={4}>{catalogue?.pricing.multiMarketMin ?? "Several"} or more countries</td><td className="r">−{usd(data.discountCents)}</td></tr> : null}
                <tr><td colSpan={4}><b>Total</b> · {dayRange(firstWeek, addDays(lastWeek, 6))}</td><td className="r"><b>{usd(data.totalCents)}</b></td></tr>
                {credit ? <tr><td colSpan={4}>Ad credit used</td><td className="r">−{usd(credit)}</td></tr> : null}
                <tr><td colSpan={4}><b>{waitingForCheck ? "Held from your balance when you submit" : "Held from your balance today"}</b></td><td className="r"><b>{usd(cash)}</b></td></tr>
              </tbody>
            </table></div>
            <p className="small muted">The rows show one week. Over the whole campaign: {rangeText(data.impressions)} viewable impressions, {rangeText(data.people)} people reached.</p>
            <div className="note good"><b>Delivery promise.</b> If the campaign ends below {num(data.promiseImpressions)} viewable impressions, the difference comes back to you as ad credit, automatically.</div>
          </>
        ) : null}
        <label className="check">
          <input type="checkbox" checked={draft.agree} onChange={(event) => patch({ agree: event.target.checked })} />
          <span>The creative follows the <A to="/how-we-count">advertising rules</A>: no betting, alcohol, tobacco, crypto or political messages, and we hold the rights to everything shown.</span>
        </label>
        {waitingForCheck ? (
          <div className="note warn">
            <b>One step before you can submit: our business check.</b> A person at QuizBall checks every new company, usually the same working day, and we email you when it is done.
            Save this campaign as a draft now: nothing is lost, and you submit it from Campaigns as soon as the check is through.
          </div>
        ) : null}
        {repriced ? (
          <div className="note warn" role="alert">
            <b>The price has changed.</b> It was {usd(repriced.wasCents)} when you last saw it{newTotalCents ? <> and is {usd(newTotalCents)} now</> : null}. Nothing was charged or booked.
            {requoting ? " The table above is being updated…" : " Check the table above, then confirm the new price to submit."}
          </div>
        ) : null}
        {notice ? <div className="note warn" role="alert">{notice}</div> : null}
        {submitError ? <div className="note bad" role="alert">{submitError}</div> : null}
        {isAdsError(submit.error, "INSUFFICIENT_FUNDS") ? <div className="note warn" role="alert">Your balance does not cover this campaign yet. The draft is saved: add funds, then submit.</div> : null}
        <div className="row">
          {waitingForCheck ? (
            <>
              <button type="button" className="btn primary lg" disabled={!data || busy} onClick={saveDraft}>{busy ? "Saving the draft…" : "Save the draft"}</button>
              <button type="button" className="btn lg" disabled aria-describedby="submit-blocked">Submit for review</button>
              <span className="small muted grow" id="submit-blocked">Submit opens when the business check is done, usually the same working day.</span>
            </>
          ) : short && can.billing(account.role) ? (
            <>
              <button
                type="button" className="btn primary lg" disabled={!ready}
                onClick={() => submit.mutate({ mode: "save", expectedTotalCents: data!.totalCents }, { onSuccess: () => openTopUp({ needCents: short }) })}
              >
                {busy ? "Saving the draft…" : `Save the draft and add ${usd(short)}`}
              </button>
              <span className="small muted grow">The draft is saved first. Once the funds are in your balance, come back and submit.</span>
            </>
          ) : (
            <>
              <button type="button" className="btn primary lg" disabled={!ready} onClick={() => submit.mutate({ mode: "submit", expectedTotalCents: data!.totalCents })}>
                {busy ? "Submitting…" : requoting ? "Updating the price…" : repriced ? `Confirm ${usd(newTotalCents)} and submit` : "Submit for review"}
              </button>
              <button type="button" className="btn lg" disabled={!data || busy} onClick={saveDraft}>Save as a draft</button>
              <span className="small muted grow">The amount is held now and returned in full if a person at QuizBall does not approve the campaign.</span>
            </>
          )}
        </div>
        {short && !can.billing(account.role) ? <p className="small muted">Your balance is {usd(short)} short. Ask the account owner or the billing contact to add funds.</p> : null}
      </>
    );
  }

  return (
    <>
      <header>
        <div><div className="crumbs"><A to="/app/campaigns">Campaigns</A> / New</div><h2>New campaign</h2></div>
        <button type="button" className="btn ghost danger" onClick={() => { setDraft(null); router.push(href("/app/campaigns")); }}>Discard draft</button>
      </header>
      <ol className="steps">
        {STEPS.map((label, index) => (
          <li key={label}>
            <button type="button" aria-current={index === step ? "step" : undefined} className={index < step && okAt(index) ? "done" : ""} onClick={() => goTo(index)}>{label}</button>
          </li>
        ))}
      </ol>
      {notice && step !== 4 ? <div className="note warn" role="alert">{notice}</div> : null}
      <div className="build">
        <div className="card stack" style={{ gap: 16 }}>
          {body}
          {step < 4 ? (
            <div className="row between" style={{ marginTop: 6 }}>
              {step ? <button type="button" className="btn" onClick={() => goTo(step - 1)}>Back</button> : <span />}
              <div className="row">
                {canNext ? null : <span className="small muted">{hint}</span>}
                <button type="button" className="btn primary" disabled={!canNext} onClick={() => goTo(step + 1)}>Continue</button>
              </div>
            </div>
          ) : <div><button type="button" className="btn" onClick={() => goTo(3)}>Back</button></div>}
        </div>
        <aside className="rail" aria-label="Estimate"><EstimatePanel draft={draft} quote={quote.data} loading={quote.isFetching} wallet={account.wallet} /></aside>
      </div>
    </>
  );
}

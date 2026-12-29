"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useMutation } from "@tanstack/react-query";
import { adsApi, errorText, isAdsError } from "../api/adsApi";
import { A, useAdsMemory, useAdsSite, useHref, useToast } from "../context";
import { useCampaigns, useCatalogue, useProposals } from "../hooks";
import { INDUSTRIES, can } from "../lib/copy";
import { countries } from "../lib/countries";
import { usd } from "../lib/format";
import { normaliseLink } from "../lib/inputs";
import { useAdsSession } from "../session";
import { TopUpProvider, useTopUp } from "./TopUp";
import { ErrorNote, Loading } from "./ui";

/** The path inside the advertiser site, whatever prefix this host serves it under. */
export function useSitePath(): string {
  const pathname = usePathname() ?? "/";
  const { base } = useAdsSite();
  if (base && (pathname === base || pathname.startsWith(`${base}/`))) return pathname.slice(base.length) || "/";
  return pathname;
}

function Wordmark({ to }: { to: string }) {
  const { staging } = useAdsSite();
  return (
    <A className="wordmark" to={to} aria-label="QuizBall Ads, home">
      quizball <em>Ads</em>{staging ? <span className="tag o" style={{ marginLeft: 4 }}>Staging</span> : null}
    </A>
  );
}

const EXPLORE = [
  { to: "/placements", label: "Placements and prices" },
  { to: "/how-we-count", label: "How we count" },
  { to: "/custom", label: "Custom deals" },
];

export function PublicNav() {
  const session = useAdsSession();
  const path = useSitePath();
  const signedIn = session.status !== "signed-out" && session.status !== "loading";
  return (
    <header className="wnav">
      <Wordmark to="/" />
      <span className="sp" style={{ flex: 1 }} />
      <nav aria-label="QuizBall Ads">
        <A to="/" aria-current={path === "/" ? "page" : undefined}>Overview</A>
        {EXPLORE.map((item) => <A key={item.to} to={item.to} aria-current={path === item.to ? "page" : undefined}>{item.label}</A>)}
        {signedIn ? null : <A to="/signin" aria-current={path === "/signin" ? "page" : undefined}>Sign in</A>}
      </nav>
      {signedIn
        ? <A className="btn yellow sm" to="/app">Open the ads manager</A>
        : <A className="btn yellow sm" to="/signin?mode=signup">Open your ad account</A>}
    </header>
  );
}

export function PublicFooter() {
  return (
    <footer className="foot">
      <span>QuizBall Ads · sponsor placements in QuizBall, the football trivia game.</span>
      <span><a href="mailto:nika@quizball.io">nika@quizball.io</a> · <a href="https://quizball.io" rel="noopener">quizball.io</a></span>
    </footer>
  );
}

/** Public pages: navy bar, content, footer. */
export function PublicShell({ children }: { children: ReactNode }) {
  return <><PublicNav /><main id="main">{children}</main><PublicFooter /></>;
}

function SideNav() {
  const session = useAdsSession();
  const path = useSitePath();
  const openTopUp = useTopUp();
  const aid = session.account?.advertiser.id;
  const campaigns = useCampaigns(aid);
  const proposals = useProposals(aid);
  const rejected = campaigns.data?.filter((campaign) => campaign.status === "rejected").length ?? 0;
  const waiting = proposals.data?.filter((proposal) => proposal.state === "sent").length ?? 0;
  const wallet = session.account?.wallet;
  const role = session.account?.role ?? "viewer";

  const item = (to: string, label: string, badge = 0, match?: (current: string) => boolean) => {
    const current = match ? match(path) : path === to;
    return (
      <A className="nav" to={to} aria-current={current ? "page" : undefined}>
        {label}{badge ? <span className="n" aria-label={`${badge} waiting`}>{badge}</span> : null}
      </A>
    );
  };

  return (
    <aside className="side">
      <Wordmark to="/app" />
      <nav className="sidenav" aria-label="Ads manager">
        {item("/app", "Overview")}
        {item("/app/campaigns", "Campaigns", rejected, (current) => current.startsWith("/app/campaigns"))}
        {item("/app/creatives", "Creatives")}
        <div className="sep">Explore</div>
        {item("/placements", "Placements and prices")}
        {item("/how-we-count", "How we count")}
        {item("/custom", "Custom deals", waiting)}
        <div className="sep">Account</div>
        {item("/app/billing", "Billing and credits")}
        {item("/app/team", "Team")}
      </nav>
      <div className="who">
        {session.advertisers.length > 1 ? (
          <label className="f">Ad account
            <select className="in" value={session.account?.advertiser.id ?? ""} onChange={(event) => session.selectAdvertiser(event.target.value)}>
              {session.advertisers.map((advertiser) => <option key={advertiser.id} value={advertiser.id}>{advertiser.name}</option>)}
            </select>
          </label>
        ) : null}
        <span className="email" title={session.user?.email}>{session.user?.email}</span>
        <button type="button" className="linkbtn" onClick={() => void session.signOut()}>Sign out</button>
      </div>
      {wallet ? (
        <div className="wallet">
          <span>Balance</span>
          <b className="num">{usd(wallet.cashCents + wallet.creditCents)}</b>
          <div className="small">
            {wallet.creditCents ? `${usd(wallet.creditCents)} of it is ad credit`
              : session.account?.pendingPilotCreditCents ? `${usd(session.account.pendingPilotCreditCents)} pilot credit arriving after the business check`
              : "No ad credit"}
          </div>
          {can.billing(role) ? <button type="button" className="btn sm yellow" style={{ marginTop: 8, width: "100%" }} onClick={() => openTopUp()}>Add funds</button> : null}
        </div>
      ) : null}
    </aside>
  );
}

/** The signed-in frame: navy side bar, light working surface. */
export function AppShell({ children }: { children: ReactNode }) {
  const session = useAdsSession();
  return (
    <TopUpProvider>
      <div className="shell">
        <SideNav />
        <main className="main" id="main">
          {session.account?.advertiser.status === "blocked" ? (
            <div className="note bad" role="alert">This ad account is on hold. Write to <a href="mailto:nika@quizball.io">nika@quizball.io</a> and we will sort it out.</div>
          ) : null}
          {children}
        </main>
      </div>
    </TopUpProvider>
  );
}

/** Pages that are public and also part of the tool (placements, counting rules, custom deals). */
export function SiteFrame({ children }: { children: ReactNode }) {
  const session = useAdsSession();
  if (session.status === "ready") return <AppShell>{children}</AppShell>;
  return <PublicShell><section className="band page">{children}</section></PublicShell>;
}

function Centered({ children }: { children: ReactNode }) {
  return (
    <div className="gate">
      <header className="wnav"><Wordmark to="/" /></header>
      <main className="gatebody" id="main">{children}</main>
    </div>
  );
}

/** Everything under /app: sends visitors to sign in, new users to the account form, and frames the rest. */
export function AppGate({ children }: { children: ReactNode }) {
  const session = useAdsSession();
  const router = useRouter();
  const href = useHref();
  const path = useSitePath();

  useEffect(() => {
    if (session.status === "signed-out") router.replace(`${href("/signin")}?next=${encodeURIComponent(path)}`);
  }, [session.status, router, href, path]);

  if (session.status === "ready") return <AppShell>{children}</AppShell>;
  if (session.status === "needs-account") return <Centered><OpenAccountForm /></Centered>;
  if (session.status === "error") {
    return (
      <Centered>
        <div className="card stack" style={{ maxWidth: 520 }}>
          <h2>We cannot load your account</h2>
          <ErrorNote onRetry={session.retry}>{errorText(session.error, "QuizBall Ads is not answering right now. Your campaigns keep running; try again in a moment.")}</ErrorNote>
          <div><button type="button" className="btn ghost" onClick={() => void session.signOut()}>Sign out</button></div>
        </div>
      </Centered>
    );
  }
  return <Centered><div style={{ width: "min(520px, 100%)" }}><Loading label="Opening your ad account…" /></div></Centered>;
}

/** "Open your ad account": the one form between signing in and the tool. */
export function OpenAccountForm() {
  const session = useAdsSession();
  const { invite, forgetInvite } = useAdsMemory();
  const catalogue = useCatalogue();
  const toast = useToast();
  const allCountries = useMemo(() => countries(), []);
  const [name, setName] = useState("");
  const [country, setCountry] = useState("");
  const [industry, setIndustry] = useState("telecom");
  const [website, setWebsite] = useState("");
  const [touched, setTouched] = useState(false);

  // The invite arrives from browser storage after the first render.
  const companyValue = touched || name ? name : invite?.company ?? "";
  const countryValue = country || (invite && invite.market !== "row" ? invite.market.toUpperCase() : "");
  const chosen = INDUSTRIES.find((item) => item.id === industry);

  const link = normaliseLink(website);

  const create = useMutation({
    mutationFn: () => adsApi.createAdvertiser({
      name: companyValue.trim(),
      country: countryValue,
      industry,
      ...(link.url ? { website: link.url } : {}),
      ...(invite?.slug ? { inviteSlug: invite.slug } : {}),
    }),
    onSuccess: async () => {
      forgetInvite();
      await session.refresh();
      toast("Account created. Welcome to QuizBall Ads.");
    },
  });

  const blockedByServer = isAdsError(create.error, "INDUSTRY_BLOCKED");
  const blocked = chosen?.blocked ?? (blockedByServer ? "We cannot run this kind of advertising in the self-serve tool. Talk to us and we will tell you what is possible in your country." : null);
  const credit = invite?.creditCents ?? catalogue.data?.credits.pilotDefaultCents ?? null;
  const validDays = catalogue.data?.credits.validDays;

  return (
    <form className="card stack account" onSubmit={(event) => { event.preventDefault(); if (!blocked && !link.error && !create.isPending) create.mutate(); }}>
      <h2>Open your ad account</h2>
      <p className="muted">Two minutes. No card needed to look round, build a campaign and see its estimate. Later you pay from a prepaid balance, only for viewable impressions that were counted.</p>
      <label className="f">Company
        <input className="in" required maxLength={120} autoComplete="organization" value={companyValue} onChange={(event) => { setTouched(true); setName(event.target.value); }} />
      </label>
      <div className="row">
        <label className="f grow">Country
          <select className="in" required value={countryValue} onChange={(event) => setCountry(event.target.value)}>
            <option value="" disabled>Choose a country</option>
            {allCountries.map((item) => <option key={item.code} value={item.code}>{item.name}</option>)}
          </select>
        </label>
        <label className="f grow">What you sell
          <select className="in" value={industry} onChange={(event) => { setIndustry(event.target.value); create.reset(); }}>
            {INDUSTRIES.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
        </label>
      </div>
      {blocked ? <div className="note bad" role="alert">{blocked}</div> : null}
      <label className="f">Website (optional)
        <input className="in" type="text" inputMode="url" autoComplete="url" placeholder="yourbrand.com" maxLength={200} value={website} aria-invalid={!!link.error || undefined}
          onChange={(event) => setWebsite(event.target.value)} onBlur={() => { if (!link.error && link.url) setWebsite(link.url); }} />
        {link.error ? <span className="small" role="alert" style={{ color: "var(--bad)", fontWeight: 500 }}>{link.error}</span>
          : link.url && link.url !== website.trim() ? <span className="small" style={{ fontWeight: 500 }}>Saved as {link.url}</span> : null}
      </label>
      <div className="note">
        {credit ? <>Your {usd(credit)} pilot credit is added once we have checked the business, usually the same working day.</> : <>Your pilot credit is added once we have checked the business, usually the same working day.</>}
        {" "}One per company{validDays ? `, valid ${validDays} days` : ""}.
      </div>
      {create.error && !blockedByServer ? <div className="note bad" role="alert">{errorText(create.error, "The account could not be created. Try again.")}</div> : null}
      <div className="row">
        <button className="btn primary" disabled={!!blocked || !!link.error || create.isPending}>{create.isPending ? "Creating…" : "Create account"}</button>
        {blocked ? <A className="btn" to="/custom">Talk to us</A> : null}
      </div>
      <p className="small muted">Signed in as {session.user?.email}. <button type="button" className="linkbtn dark" onClick={() => void session.signOut()}>Use another account</button></p>
    </form>
  );
}

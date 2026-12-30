"use client";

import { usePathname, useRouter } from "next/navigation";
import { ChevronsUpDown, CircleCheck, Handshake, Image as ImageIcon, LayoutDashboard, Megaphone, Menu, Tag, Users, Wallet, X, type LucideIcon } from "lucide-react";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useMutation } from "@tanstack/react-query";
import { adsApi, errorText, isAdsError } from "../api/adsApi";
import { A, useAdsMemory, useAdsSite, useHref, useToast } from "../context";
import { useCampaigns, useCatalogue, useProposals } from "../hooks";
import { INDUSTRIES, ROLE_LABEL, can } from "../lib/copy";
import { countries } from "../lib/countries";
import { money, usd } from "../lib/format";
import { normaliseLink } from "../lib/inputs";
import { owedCents } from "../lib/wallet";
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
      quizball<em>Ads</em>{staging ? <span className="tag">Staging</span> : null}
    </A>
  );
}

const EXPLORE = [
  { to: "/placements", label: "Placements and prices" },
  { to: "/how-we-count", label: "Measurement" },
  { to: "/custom", label: "Partnerships" },
];

export function PublicNav() {
  const session = useAdsSession();
  const path = useSitePath();
  const signedIn = session.status !== "signed-out" && session.status !== "loading";
  return (
    <header className="wnav">
      <div className="wrap">
        <Wordmark to="/" />
        <nav aria-label="QuizBall Ads">
          {EXPLORE.map((item) => <A key={item.to} to={item.to} aria-current={path === item.to ? "page" : undefined}>{item.label}</A>)}
        </nav>
        <div className="acts">
          {signedIn ? <A className="btn yellow" to="/app">Open Ads Manager</A> : (
            <>
              <A className="btn ghost" to="/signin">Sign in</A>
              <A className="btn yellow" to="/signin?mode=signup">Open an account</A>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

export function PublicFooter() {
  const { company } = useAdsSite();
  return (
    <footer className="foot">
      <div className="wrap">
        <div className="cols">
          <div>
            <Wordmark to="/" />
            <span style={{ maxWidth: "34ch" }}>Advertising inside QuizBall, the football trivia game played in a live 3D stadium.</span>
          </div>
          <div>
            <b>Product</b>
            {EXPLORE.map((item) => <A key={item.to} to={item.to}>{item.label}</A>)}
          </div>
          <div>
            <b>Your account</b>
            <A to="/signin?mode=signup">Open an account</A>
            <A to="/signin">Sign in</A>
          </div>
          <div>
            <b>Legal</b>
            <A to="/how-we-count">Advertising rules</A>
            <a href="https://quizball.io/terms" rel="noopener">Terms of service</a>
            <a href="https://quizball.io/privacy" rel="noopener">Privacy policy</a>
          </div>
          <div>
            <b>Contact</b>
            <a href="mailto:nika@quizball.io">nika@quizball.io</a>
            <a href="https://quizball.io" rel="noopener">quizball.io</a>
          </div>
        </div>
        <div className="legal"><span>© {new Date().getFullYear()} {company}{company.endsWith(".") ? "" : "."} All rights reserved.</span><span>All prices in US dollars. Traffic figures from QuizBall&apos;s own web analytics, with bots removed.</span></div>
      </div>
    </footer>
  );
}

/** Public pages: navy bar, content, footer. */
export function PublicShell({ children }: { children: ReactNode }) {
  return <><PublicNav /><main id="main">{children}</main><PublicFooter /></>;
}

const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((word) => word[0]).join("").toUpperCase() || "Q";

/** Which ad account is open, and, for somebody with several, the way to another one. */
function AccountCard() {
  const session = useAdsSession();
  const role = session.account?.role ?? "viewer";
  const advertiser = session.account?.advertiser;
  if (!advertiser) return null;
  const several = session.advertisers.length > 1;
  return (
    <div className="acct">
      <span className="mono" aria-hidden="true">{initials(advertiser.name)}</span>
      <div><b>{advertiser.name}</b><span>{ROLE_LABEL[role]}</span></div>
      {several ? (
        <>
          <ChevronsUpDown size={16} aria-hidden="true" />
          <select aria-label="Ad account" value={advertiser.id} onChange={(event) => session.selectAdvertiser(event.target.value)}>
            {session.advertisers.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
        </>
      ) : null}
    </div>
  );
}

function SideNav() {
  const session = useAdsSession();
  const path = useSitePath();
  const openTopUp = useTopUp();
  // The path the menu was opened on: going anywhere else closes it (phones and tablets only).
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === path;
  const aid = session.account?.advertiser.id;
  const campaigns = useCampaigns(aid);
  const proposals = useProposals(aid);
  const rejected = campaigns.data?.filter((campaign) => campaign.status === "rejected").length ?? 0;
  const waiting = proposals.data?.filter((proposal) => proposal.state === "sent").length ?? 0;
  const wallet = session.account?.wallet;
  const role = session.account?.role ?? "viewer";

  const item = (to: string, label: string, Icon: LucideIcon, badge = 0, match?: (current: string) => boolean) => {
    const current = match ? match(path) : path === to;
    return (
      <A className="nav" to={to} aria-current={current ? "page" : undefined}>
        <Icon aria-hidden="true" />{label}{badge ? <span className="n" aria-label={`${badge} waiting`}>{badge}</span> : null}
      </A>
    );
  };

  return (
    <aside className={`side${open ? " open" : ""}`}>
      <div className="sidetop">
        <Wordmark to="/app" />
        <button type="button" className="btn sm menubtn" aria-expanded={open} aria-controls="ads-menu" onClick={() => setOpenOn(open ? null : path)}>
          {open ? <X size={16} aria-hidden="true" /> : <Menu size={16} aria-hidden="true" />}Menu
        </button>
      </div>
      <div className="sidebody" id="ads-menu">
        <AccountCard />
        <nav className="sidenav" aria-label="Ads manager">
          {item("/app", "Overview", LayoutDashboard)}
          {item("/app/campaigns", "Campaigns", Megaphone, rejected, (current) => current.startsWith("/app/campaigns"))}
          {item("/app/creatives", "Creatives", ImageIcon)}
          {item("/app/billing", "Billing", Wallet)}
          {item("/app/team", "Team", Users)}
          <div className="sep">Plan</div>
          {item("/placements", "Placements and prices", Tag)}
          {item("/custom", "Partnerships", Handshake, waiting)}
          {item("/how-we-count", "Measurement", CircleCheck)}
        </nav>
        {wallet ? (
          <div className="wallet">
            <div className="line">
              <div><span>Balance</span><b className="num">{money(wallet.cashCents + wallet.creditCents)}</b></div>
              {can.billing(role) ? <button type="button" className="btn sm" onClick={() => openTopUp()}>Add funds</button> : null}
            </div>
            <div className="small">
              {owedCents(wallet) ? `${usd(owedCents(wallet))} owed for a returned payment${wallet.creditCents ? ` · ${usd(wallet.creditCents)} ad credit` : ""}`
                : wallet.creditCents ? `Includes ${usd(wallet.creditCents)} of ad credit`
                : session.account?.pendingPilotCreditCents ? `${usd(session.account.pendingPilotCreditCents)} pilot credit once your business is verified`
                : "No ad credit"}
            </div>
          </div>
        ) : null}
        <div className="who">
          <span className="email" title={session.user?.email}>{session.user?.email}</span>
          <button type="button" className="linkbtn" onClick={() => void session.signOut()}>Sign out</button>
        </div>
      </div>
    </aside>
  );
}

/** The signed-in frame: white side bar, light working surface. */
export function AppShell({ children }: { children: ReactNode }) {
  const session = useAdsSession();
  return (
    <TopUpProvider>
      <div className="shell">
        <SideNav />
        <main className="main" id="main">
          {session.account?.advertiser.status === "blocked" ? (
            <div className="note bad" role="alert">This ad account is on hold. Contact <a href="mailto:nika@quizball.io">nika@quizball.io</a> to resolve it.</div>
          ) : null}
          {children}
        </main>
      </div>
    </TopUpProvider>
  );
}

/** Pages that are public and also part of the tool (placements, measurement, partnerships). */
export function SiteFrame({ children }: { children: ReactNode }) {
  const session = useAdsSession();
  if (session.status === "ready") return <AppShell>{children}</AppShell>;
  return <PublicShell><div className="wrap page">{children}</div></PublicShell>;
}

/** Signing in, joining and opening an account: the form on one side, the stadium on the other. */
export function Gate({ children }: { children: ReactNode }) {
  return (
    <div className="gate">
      <header className="gateside">
        {/* eslint-disable-next-line @next/next/no-img-element -- a local still behind the sign-in form */}
        <img src="/assets/ads-site/placements/gate.webp" alt="" />
        <Wordmark to="/" />
        <div className="pitchline">
          <p className="say">Advertising inside the game.</p>
          <ul>
            <li>Public prices per 1,000 viewable impressions</li>
            <li>Charged only for impressions that were counted</li>
            <li>Every creative reviewed before it runs</li>
          </ul>
        </div>
      </header>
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
  if (session.status === "needs-account") return <Gate><OpenAccountForm /></Gate>;
  if (session.status === "error") {
    return (
      <Gate>
        <div className="stack account">
          <h2>We cannot load your account</h2>
          <ErrorNote onRetry={session.retry}>{errorText(session.error, "QuizBall Ads is not answering right now. Your campaigns keep running; try again in a moment.")}</ErrorNote>
          <div><button type="button" className="btn ghost" onClick={() => void session.signOut()}>Sign out</button></div>
        </div>
      </Gate>
    );
  }
  return <Gate><div className="account"><Loading label="Opening your ad account…" /></div></Gate>;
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
  const blocked = chosen?.blocked ?? (blockedByServer ? "We cannot run this kind of advertising in the self-serve tool. Contact us and we will tell you what is possible in your country." : null);
  const credit = invite?.creditCents ?? catalogue.data?.credits.pilotDefaultCents ?? null;
  const validDays = catalogue.data?.credits.validDays;

  return (
    <form className="stack account" onSubmit={(event) => { event.preventDefault(); if (!blocked && !link.error && !create.isPending) create.mutate(); }}>
      <h2>Open your ad account</h2>
      <p className="muted">It takes about two minutes and no card is needed. You can plan a campaign and see its forecast before you add funds.</p>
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
        <label className="f grow">Industry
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
        {credit ? <>Your {usd(credit)} pilot credit is added once we have verified the business, usually the same working day.</> : <>Your pilot credit is added once we have verified the business, usually the same working day.</>}
        {" "}One per company{validDays ? `, valid ${validDays} days` : ""}.
      </div>
      {create.error && !blockedByServer ? <div className="note bad" role="alert">{errorText(create.error, "The account could not be created. Try again.")}</div> : null}
      <div className="row">
        <button className="btn primary lg" disabled={!!blocked || !!link.error || create.isPending}>{create.isPending ? "Creating…" : "Create account"}</button>
        {blocked ? <A className="btn" to="/custom">Contact us</A> : null}
      </div>
      <p className="small muted">Signed in as {session.user?.email}. <button type="button" className="linkbtn dark" onClick={() => void session.signOut()}>Use another account</button></p>
    </form>
  );
}

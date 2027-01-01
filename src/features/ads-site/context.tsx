"use client";

import Link from "next/link";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ComponentProps, type ReactNode } from "react";
import type { CampaignLine, CardSpec, CreativeDraft, Goal, Invite } from "./api/adsTypes";
import { migrateDraft } from "./lib/draft";

/* ── addresses: no prefix on adsmanager.quizball.io, /ads-site on a player host (local development, staging) ── */

const BaseContext = createContext<{ base: string; staging: boolean; company: string }>({ base: "", staging: false, company: "QuizBall" });

export function useAdsSite() {
  return useContext(BaseContext);
}

/** Turns a site path ("/placements") into the address this host serves it at. */
export function useHref(): (path: string) => string {
  const { base } = useContext(BaseContext);
  return useCallback((path: string) => `${base}${path === "/" && base ? "" : path}` || "/", [base]);
}

type AProps = Omit<ComponentProps<typeof Link>, "href"> & { to: string };
/** A link inside the advertiser site. */
export function A({ to, ...rest }: AProps) {
  const href = useHref();
  return <Link href={href(to)} {...rest} />;
}

/* ── toast ── */

const ToastContext = createContext<(message: string) => void>(() => {});
export const useToast = () => useContext(ToastContext);

/* ── things remembered in this browser: the brand typed on the home page, the invite, the campaign being built ── */

/** `at` is when this browser saw the invite link, so it can tell whose it was. */
export type InviteMemo = Invite & { slug: string; at?: number };

export type Draft = {
  /** Set once the draft has been saved to the API. */
  campaignId: string | null;
  name: string;
  goal: Goal;
  /** The placements; the budget is split over them and the countries by the API. */
  lines: CampaignLine[];
  markets: string[];
  /** First and last day, `YYYY-MM-DD`; empty until the builder has the catalogue's date rules. */
  startsOn: string;
  endsOn: string;
  /** One total for the whole campaign; 0 until one is chosen. */
  budgetCents: number;
  creative: CreativeDraft;
  /** A library creative used as is; null when the creative was typed or uploaded here. */
  creativeId: string | null;
  card: CardSpec;
  agree: boolean;
  step: number;
};

/** What a visitor worked out on a public page (placement, country, budget, how many days it takes), waiting for the campaign builder. */
export type Plan = { placementId: string; market: string | null; budgetCents: number | null; days: number | null; at: number };

export const DEFAULT_BRAND: CreativeDraft = { text: "", line: "", bg: "#FFFFFF", fg: "#0B1430", imageUrl: null };

type Memory = {
  brand: CreativeDraft;
  /** `visitor`: typed on a public page, so it may belong to an account that is about to be opened. */
  setBrand: (next: CreativeDraft, visitor?: boolean) => void;
  invite: InviteMemo | null;
  rememberInvite: (invite: InviteMemo) => void;
  forgetInvite: () => void;
  draft: Draft | null;
  setDraft: (next: Draft | null) => void;
  plan: Plan | null;
  /** Starts over from a plan: it replaces the draft, and the next draft replaces it. It survives opening an account. */
  rememberPlan: (plan: Omit<Plan, "at">) => void;
  /** Drops what the previous person left in this browser: their draft and brand, and an invite, a plan or a brand typed as a visitor from before `since` (all of it when omitted). */
  forgetPerson: (since?: number) => void;
};

const MemoryContext = createContext<Memory>({
  brand: DEFAULT_BRAND, setBrand: () => {}, invite: null, rememberInvite: () => {}, forgetInvite: () => {}, draft: null, setDraft: () => {}, plan: null, rememberPlan: () => {}, forgetPerson: () => {},
});
export const useAdsMemory = () => useContext(MemoryContext);

const BRAND_KEY = "qb-ads-brand";
const INVITE_KEY = "qb-ads-invite";
const DRAFT_KEY = "qb-ads-draft";
const PLAN_KEY = "qb-ads-plan";
/** An older plan is not what the visitor has in mind any more. */
const PLAN_DAYS = 7;

function load<T>(storage: () => Storage, key: string): T | null {
  try {
    const raw = storage().getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function save(storage: () => Storage, key: string, value: unknown) {
  try {
    if (value === null) storage().removeItem(key);
    else storage().setItem(key, JSON.stringify(value));
  } catch {
    // Storage is full or blocked: the site works without it, it only forgets on reload.
  }
}

const local = () => window.localStorage;
const session = () => window.sessionStorage;

export function AdsSiteProvider({ base, staging, company = "QuizBall", initialInvite, children }: { base: string; staging: boolean; company?: string; initialInvite?: InviteMemo | null; children: ReactNode }) {
  const [toast, setToast] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const showToast = useCallback((message: string) => {
    setToast(message);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(null), 4200);
  }, []);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const [brand, setBrandState] = useState<CreativeDraft>(DEFAULT_BRAND);
  /** When a visitor typed the brand in use; 0 when it came from a signed-in campaign. */
  const brandAt = useRef(0);
  const [invite, setInvite] = useState<InviteMemo | null>(initialInvite ?? null);
  const [draft, setDraftState] = useState<Draft | null>(null);
  const [plan, setPlan] = useState<Plan | null>(null);

  // Read after hydration, so the server and the first client render agree.
  useEffect(() => {
    const stored = load<CreativeDraft & { at?: number }>(session, BRAND_KEY) ?? load<CreativeDraft & { at?: number }>(local, BRAND_KEY);
    const { at: typedAt, ...storedBrand } = stored ?? { ...DEFAULT_BRAND, at: 0 };
    if (stored) brandAt.current = typedAt ?? 0;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- browser storage can only be read after hydration
    if (stored && typeof storedBrand.bg === "string") setBrandState({ ...DEFAULT_BRAND, ...storedBrand });
    const storedInvite = load<InviteMemo>(local, INVITE_KEY);
    if (storedInvite?.slug) setInvite((current) => current ?? storedInvite);
    // A draft kept by an earlier version of the site is carried over or dropped, never used as it is.
    const storedDraft = migrateDraft(load<unknown>(session, DRAFT_KEY));
    if (storedDraft) setDraftState(storedDraft);
    else save(session, DRAFT_KEY, null);
    const storedPlan = load<Plan>(local, PLAN_KEY);
    if (typeof storedPlan?.placementId === "string" && storedPlan.at > Date.now() - PLAN_DAYS * 86_400_000) setPlan(storedPlan);
  }, []);

  const memory = useMemo<Memory>(() => ({
    brand,
    setBrand: (next, visitor = false) => {
      brandAt.current = visitor ? Date.now() : 0;
      setBrandState(next);
      // The picture can be large: it lives in this tab only, the words and colours are kept for the next visit.
      save(session, BRAND_KEY, { ...next, at: brandAt.current });
      save(local, BRAND_KEY, { ...next, imageUrl: null, at: brandAt.current });
    },
    invite,
    rememberInvite: (next) => { const stamped = { ...next, at: Date.now() }; setInvite(stamped); save(local, INVITE_KEY, stamped); },
    forgetInvite: () => { setInvite(null); save(local, INVITE_KEY, null); },
    draft,
    setDraft: (next) => {
      setDraftState(next); save(session, DRAFT_KEY, next);
      if (next && plan) {
        setPlan(null);
        // Another tab may have stored a newer plan since: only the one this draft replaces goes.
        if (load<Plan>(local, PLAN_KEY)?.at === plan.at) save(local, PLAN_KEY, null);
      }
    },
    plan,
    rememberPlan: (next) => {
      const stamped = { ...next, at: Date.now() };
      setPlan(stamped); save(local, PLAN_KEY, stamped);
      setDraftState(null); save(session, DRAFT_KEY, null);
    },
    forgetPerson: (since) => {
      setDraftState(null); save(session, DRAFT_KEY, null);
      if (since === undefined || brandAt.current < since) {
        brandAt.current = 0; setBrandState(DEFAULT_BRAND);
        save(session, BRAND_KEY, null); save(local, BRAND_KEY, null);
      }
      const stored = load<InviteMemo>(local, INVITE_KEY);
      if (since === undefined || !stored?.at || stored.at < since) { setInvite(null); save(local, INVITE_KEY, null); }
      // Decided on the plan in use, which may never have reached storage.
      const mine = (item: Plan | null) => since !== undefined && !!item?.at && item.at >= since;
      setPlan((current) => (mine(current) ? current : null));
      if (!mine(load<Plan>(local, PLAN_KEY))) save(local, PLAN_KEY, null);
    },
  }), [brand, invite, draft, plan]);

  const site = useMemo(() => ({ base, staging, company }), [base, staging, company]);

  return (
    <BaseContext.Provider value={site}>
      <ToastContext.Provider value={showToast}>
        <MemoryContext.Provider value={memory}>
          {children}
          {toast && <div className="toast" role="status">{toast}</div>}
        </MemoryContext.Provider>
      </ToastContext.Provider>
    </BaseContext.Provider>
  );
}

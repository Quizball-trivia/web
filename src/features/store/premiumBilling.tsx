"use client";

import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import motion from "./PremiumMotion.module.css";
import { apiFetch } from "@/lib/api/client";
import { queryKeys } from "@/lib/queries/queryKeys";
import { expectedUserHeaders } from "@/lib/auth/expectedUser";
import { useAuthStore } from "@/stores/auth.store";

export type Plan = "year" | "month";
export interface Membership {
  provider?: "ios" | "android" | "stripe";
  mode?: "test" | "live";
  checkoutEnabled?: boolean;
  active: boolean;
  plan: Plan | null;
  state: string;
  paidUntil: string | null;
  cancelAtEnd: boolean;
}

type Json<T> = { content: { "application/json": T } };
type Post<B, R> = {
  get?: never;
  put?: never;
  patch?: never;
  delete?: never;
  post: { requestBody: Json<B>; responses: { 200: Json<R> } };
};
// Premium endpoints are absent from the public generated schema.
declare module "@/types/api.generated" {
  interface paths {
    "/api/v1/store/premium/checkout": Post<{ plan: Plan }, { url: string }>;
    "/api/v1/store/premium/sync": Post<undefined, Membership>;
    "/api/v1/store/premium/renewal": Post<{ renew: boolean }, Membership>;
  }
}

// Same-tab receipt hint only. Access and the displayed plan always come from the verified wallet.
const unlockKey = (owner: string) => "qb:premium-return:" + owner;

export function usePremiumUnlock(membership?: Membership) {
  const owner = useAuthStore((state) => state.user?.id);
  const [receipt, setReceipt] = useState<{ owner: string; plan: Plan } | null>(null);
  useEffect(() => {
    if (!owner || !membership) return;
    try {
      const key = unlockKey(owner);
      const sent = sessionStorage.getItem(key);
      if (!sent) return;
      const [plan, time] = sent.split(":");
      if (
        new URLSearchParams(location.search).get("premium") === "cancelled" ||
        membership.state === "expired" ||
        membership.state === "canceled" ||
        !(Date.now() - Number(time) < 86400000)
      ) {
        sessionStorage.removeItem(key);
        return;
      }
      if (membership.active && membership.plan && membership.plan === plan) {
        sessionStorage.removeItem(key);
        const receipt = { owner, plan: membership.plan };
        queueMicrotask(() => setReceipt(receipt));
      }
    } catch {
      /* Private browsing can disable session storage. */
    }
  }, [owner, membership]);
  return {
    plan: receipt && receipt.owner === owner && membership?.active ? receipt.plan : null,
    dismiss: () => setReceipt(null),
  };
}

function accountHeaders() {
  const viewer = useAuthStore.getState().user?.id;
  if (!viewer) throw new Error("Sign in to manage Premium");
  return expectedUserHeaders(viewer);
}

export function PremiumCheckout({
  mode = "test",
  plan,
  price,
  onPending,
}: {
  plan: Plan;
  mode?: "live" | "test";
  price: string;
  onPending: (busy: boolean) => void;
}) {
  const checkout = useMutation({
    onError: () => onPending(false),
    mutationFn: async () => {
      const owner = useAuthStore.getState().user?.id;
      if (process.env.NEXT_PUBLIC_NATIVE_APP === "1") throw Error("Use device billing");
      const result = await apiFetch("post", "/api/v1/store/premium/checkout", {
        body: { plan },
        headers: accountHeaders(),
      });
      const url = new URL(result.url);
      if (url.origin !== "https://checkout.stripe.com" || !url.pathname.split("/").at(-1)?.startsWith(`cs_${mode}_`))
        throw new Error("Invalid Stripe checkout");
      if (!owner || owner !== useAuthStore.getState().user?.id) throw new Error("Account changed");
      try {
        sessionStorage.setItem(unlockKey(owner), plan + ":" + Date.now());
      } catch {
        /* Checkout still works when browser storage is disabled. */
      }
      window.location.assign(url.href);
    },
  });
  return (
    <>
      <button
        type="button"
        disabled={checkout.isPending || checkout.isSuccess}
        onClick={() => {
          onPending(true);
          checkout.mutate();
        }}
        className={`${motion.action} mt-3 min-h-12 w-full rounded-xl bg-brand-yellow px-2 font-extrabold text-black disabled:opacity-70`}
      >
        {checkout.isPending || checkout.isSuccess ? "Opening Stripe…" : `Get Premium for ${price}`}
      </button>
      <p className="mt-2 text-center text-sm font-medium">Renews every {plan} until canceled.</p>
      {mode === "test" && (
        <p className="mt-2 text-center text-xs font-bold text-brand-yellow">
          Stripe test mode · No real charges
        </p>
      )}
      {checkout.isError && (
        <p role="alert">Checkout couldn’t open. Check your subscription in Store and try again.</p>
      )}
    </>
  );
}

export function hasSubscription(membership: Membership) {
  return !["none", "pending", "expired", "canceled", "incomplete_expired"].includes(membership.state);
}

export function PremiumAccount({ membership }: { membership: Membership }) {
  const client = useQueryClient();
  const [notice, setNotice] = useState("");
  const { mutate, isPending, isError } = useMutation({
    mutationFn: (action: "sync" | "renew" | "cancel") =>
      action === "sync"
        ? apiFetch("post", "/api/v1/store/premium/sync", { headers: accountHeaders() })
        : apiFetch("post", "/api/v1/store/premium/renewal", {
            headers: accountHeaders(),
            body: { renew: action === "renew" },
          }),
    onSuccess: async (result, action) => {
      setNotice(action === "sync" && result.state === "pending" ? "Waiting for Stripe confirmation." : "");
      await Promise.all(
        [queryKeys.store.all, ["season-road", "me"]].map((queryKey) =>
          client.invalidateQueries({ queryKey }),
        ),
      );
    },
  });
  useEffect(() => {
    const url = new URL(window.location.href);
    const status = url.searchParams.get("premium");
    if (!status) return;
    url.searchParams.delete("premium");
    window.history.replaceState(window.history.state, "", url.href);
    if (status === "success") mutate("sync");
    if (status === "cancelled") {
      const owner = useAuthStore.getState().user?.id;
      try {
        if (owner) sessionStorage.removeItem(unlockKey(owner));
      } catch {
        /* Storage disabled. */
      }
      queueMicrotask(() => setNotice("Checkout canceled."));
    }
  }, [mutate]);
  const pending = membership.state === "pending";
  if (!hasSubscription(membership) && !pending && !notice && !isPending && !isError) return null;
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 p-5 text-sm text-white">
      <div aria-live="polite">
        {membership.active && (
          <>
            <strong className="block text-lg">
              Quizball Premium · {membership.plan === "year" ? "Yearly" : "Monthly"}
            </strong>
            <span>
              {membership.mode !== "live" && "Test mode · "}{membership.cancelAtEnd ? "Ends" : "Renews"}{" "}
              {new Date(membership.paidUntil!).toLocaleDateString()}
            </span>
          </>
        )}
        {!membership.active && hasSubscription(membership) && (
          <p>
            {"Premium "}{membership.mode !== "live" && "test "}subscription ·{" "}
            {membership.state === "active" ? "Renewal pending" : membership.state.replaceAll("_", " ")}
            {membership.cancelAtEnd && " · Renewal off"}
          </p>
        )}
        {isError ? (
          <p role="alert">Couldn’t update Premium. Try again.</p>
        ) : isPending ? (
          "Checking with Stripe…"
        ) : (
          notice || (pending ? "Checkout pending" : "")
        )}
      </div>
      {hasSubscription(membership) && (
        <button
          type="button"
          className="font-bold underline"
          disabled={isPending}
          onClick={() => mutate(membership.cancelAtEnd ? "renew" : "cancel")}
        >
          {membership.cancelAtEnd ? "Resume renewal" : "Cancel renewal"}
        </button>
      )}{" "}
      {!membership.active && (
        <button
          type="button"
          className="font-bold underline"
          disabled={isPending}
          onClick={() => mutate("sync")}
        >
          Check status
        </button>
      )}
    </div>
  );
}

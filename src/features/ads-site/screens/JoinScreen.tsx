"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";
import { useMutation } from "@tanstack/react-query";
import { adsApi, errorText } from "../api/adsApi";
import { A, useHref, useToast } from "../context";
import { useAdsSession } from "../session";
import { PublicNav } from "../components/Shell";
import { Loading } from "../components/ui";

/** /join?token=…: a colleague accepts an invite to an ad account. Needs a sign-in first. */
export function JoinScreen() {
  const session = useAdsSession();
  const params = useSearchParams();
  const token = params.get("token") ?? "";
  const router = useRouter();
  const href = useHref();
  const toast = useToast();
  const started = useRef(false);

  const accept = useMutation({
    mutationFn: () => adsApi.acceptMemberInvite(token),
    onSuccess: async () => {
      await session.refresh();
      toast("You have joined the ad account.");
      router.replace(href("/app"));
    },
  });

  const signedIn = session.status === "ready" || session.status === "needs-account";
  useEffect(() => {
    if (!signedIn || !token || started.current) return;
    started.current = true;
    accept.mutate();
  }, [signedIn, token, accept]);

  const signInTo = `/signin?next=${encodeURIComponent(`/join?token=${encodeURIComponent(token)}`)}`;

  return (
    <div className="gate">
      <PublicNav />
      <main className="gatebody" id="main">
        <div className="card stack account">
          <h1 className="h2">Join an ad account</h1>
          {!token ? (
            <div className="note bad" role="alert">This link is missing its invite code. Open the link from the invite email again.</div>
          ) : session.status === "loading" ? (
            <Loading label="Checking your sign-in…" lines={2} />
          ) : session.status === "signed-out" ? (
            <>
              <p className="muted">A colleague invited you to their company&apos;s QuizBall Ads account. Sign in, or create a sign-in with the email the invite was sent to, and you are in.</p>
              <div className="row"><A className="btn primary" to={signInTo}>Sign in to accept</A><A className="btn" to={`${signInTo}&mode=signup`}>Create a sign-in</A></div>
            </>
          ) : session.status === "error" ? (
            <div className="note bad" role="alert">{errorText(session.error, "QuizBall Ads is not answering right now. Try again in a moment.")} <button type="button" className="linkbtn dark" onClick={session.retry}>Try again</button></div>
          ) : accept.isError ? (
            <>
              <div className="note bad" role="alert">{errorText(accept.error, "This invite could not be accepted. It may have been used already or have run out; ask for a new one.")}</div>
              <p className="small muted">Signed in as {session.user?.email}. The invite works only for the email it was sent to.</p>
              <div className="row"><button type="button" className="btn" onClick={() => accept.mutate()}>Try again</button><A className="btn ghost" to="/app">Open the ads manager</A></div>
            </>
          ) : (
            <Loading label="Accepting the invite…" lines={2} />
          )}
        </div>
      </main>
    </div>
  );
}

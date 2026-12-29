"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { forgotPassword, login, register, resetPassword, socialLogin } from "@/lib/auth/auth.service";
import { A, useAdsMemory, useHref } from "../context";
import { usd } from "../lib/format";
import { safeNext } from "../lib/inputs";
import { useAdsSession } from "../session";
import { PublicNav } from "../components/Shell";

type Mode = "signin" | "signup" | "forgot" | "recovery";

export { safeNext } from "../lib/inputs";

/** Sign-in errors arrive in the address after a redirect. Only our own words are shown, never the address's. */
export function redirectErrorText(params: { get: (key: string) => string | null }): string | null {
  const code = params.get("error_code") ?? "";
  const error = params.get("error") ?? "";
  if (!code && !error && !params.get("error_description")) return null;
  if (code === "otp_expired" || code === "flow_state_expired" || code === "flow_state_not_found") return "That email link has run out or was already used. Ask for a new one.";
  if (error === "access_denied" || code === "user_cancelled") return "The sign-in was not completed. Try again when you are ready.";
  if (code === "email_not_confirmed" || code === "provider_email_needs_verification") return "Confirm your email first: open the link we sent you, then sign in.";
  if (code === "user_banned") return "This sign-in is blocked. Write to nika@quizball.io.";
  if (code === "over_request_rate_limit" || code === "over_email_send_rate_limit") return "Too many tries in a short time. Wait a minute and try again.";
  if (code === "signup_disabled" || code === "email_provider_disabled" || code === "provider_disabled") return "This way of signing in is not available right now. Use another one.";
  return "The sign-in did not go through. Try again.";
}

function authMessage(error: unknown, fallback: string): string {
  const message = error instanceof Error ? error.message : "";
  if (/invalid login credentials/i.test(message)) return "That email and password do not match. Try again or reset the password.";
  if (/email not confirmed/i.test(message)) return "Confirm your email first: open the link we sent you, then sign in.";
  if (/already registered/i.test(message)) return "There is already an account with this email. Sign in instead.";
  if (/password/i.test(message) && message.length < 160) return message;
  if (/rate limit|too many/i.test(message)) return "Too many tries in a short time. Wait a minute and try again.";
  return fallback;
}

function GoogleMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
      <path fill="#4285F4" d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.92c1.7-1.57 2.68-3.88 2.68-6.62Z" />
      <path fill="#34A853" d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.92-2.26c-.8.54-1.84.86-3.04.86-2.34 0-4.32-1.58-5.03-3.7H.96v2.33A9 9 0 0 0 9 18Z" />
      <path fill="#FBBC05" d="M3.97 10.72a5.4 5.4 0 0 1 0-3.44V4.95H.96a9 9 0 0 0 0 8.1l3.01-2.33Z" />
      <path fill="#EA4335" d="M9 3.58c1.32 0 2.5.45 3.44 1.35l2.58-2.58A9 9 0 0 0 .96 4.95l3.01 2.33C4.68 5.16 6.66 3.58 9 3.58Z" />
    </svg>
  );
}

export function SignInScreen() {
  const session = useAdsSession();
  const { invite } = useAdsMemory();
  const router = useRouter();
  const href = useHref();
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  const startMode = params.get("mode");
  const [mode, setMode] = useState<Mode>(startMode === "signup" || startMode === "recovery" || startMode === "forgot" ? startMode : "signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(() => redirectErrorText(params));
  const [notice, setNotice] = useState<string | null>(null);

  const signedIn = session.status === "ready" || session.status === "needs-account" || session.status === "error";
  useEffect(() => {
    if (signedIn && mode !== "recovery") router.replace(href(next));
  }, [signedIn, mode, router, href, next]);

  /** Where a sign-in that leaves the site (Google, an email link) comes back to: this page, on this host. */
  const returnUrl = (extra: Record<string, string> = {}) => {
    const query = new URLSearchParams({ ...(next !== "/app" ? { next } : {}), ...extra }).toString();
    return `${window.location.origin}${href("/signin")}${query ? `?${query}` : ""}`;
  };

  const run = async (work: () => Promise<void>, fallback: string) => {
    setBusy(true); setError(null); setNotice(null);
    try { await work(); } catch (reason) { setError(authMessage(reason, fallback)); } finally { setBusy(false); }
  };

  const submit = () => {
    if (mode === "signin") return run(() => login(email, password).then(() => undefined), "We could not sign you in. Try again.");
    if (mode === "signup") {
      return run(async () => {
        const result = await register({ email, password, redirect_to: returnUrl() });
        if (result.alreadyRegistered) { setMode("signin"); setNotice("There is already an account with this email. Sign in with its password, or reset it."); }
        else if (!result.tokensSet) setNotice(`Check ${email.trim()}: we sent a link to confirm the address. It brings you back here.`);
      }, "We could not create the sign-in. Try again.");
    }
    if (mode === "forgot") {
      return run(async () => {
        await forgotPassword(email, returnUrl({ mode: "recovery" }));
        setNotice(`If ${email.trim()} has an account, a link to choose a new password is on its way.`);
      }, "We could not send the link. Try again.");
    }
    return run(async () => {
      await resetPassword(password);
      setMode("signin");
      router.replace(href(next));
    }, "The password could not be changed. Open the link from the email again.");
  };

  const google = () => run(() => socialLogin("google", returnUrl()), "Google sign-in could not be started. Try again.");

  const title = mode === "signup" ? "Open your ad account" : mode === "forgot" ? "Reset your password" : mode === "recovery" ? "Choose a new password" : "Sign in to QuizBall Ads";
  const credit = invite?.creditCents;
  const waitingForLink = mode === "recovery" && session.status === "signed-out";

  return (
    <div className="gate">
      <PublicNav />
      <main className="gatebody" id="main">
        <form className="card stack account" onSubmit={(event) => { event.preventDefault(); if (!busy) void submit(); }}>
          <h1 className="h2">{title}</h1>
          {mode === "signup" ? (
            <p className="muted">
              First a sign-in for you, then two minutes for the company details. No card needed to look round, build a campaign and see its estimate.
              {invite ? ` Prepared for ${invite.company}${credit ? `: ${usd(credit)} pilot credit after the business check` : ""}.` : ""}
            </p>
          ) : mode === "signin" ? <p className="muted">For companies that advertise in QuizBall. Use your work account.</p> : null}

          {mode === "signin" || mode === "signup" ? (
            <>
              <button type="button" className="btn lg" disabled={busy} onClick={() => void google()}><GoogleMark /> Continue with Google</button>
              <div className="or"><span>or with email</span></div>
            </>
          ) : null}

          {waitingForLink ? <div className="note warn" role="status">Open this page from the link in the reset email. If the link is old, ask for a new one.</div> : null}

          {mode !== "recovery" ? (
            <label className="f">Work email
              <input className="in" type="email" required autoComplete="email" placeholder="you@company.com" value={email} onChange={(event) => setEmail(event.target.value)} />
            </label>
          ) : null}
          {mode !== "forgot" ? (
            <label className="f">{mode === "recovery" ? "New password" : "Password"}
              <input className="in" type="password" required minLength={8} autoComplete={mode === "signin" ? "current-password" : "new-password"} value={password} onChange={(event) => setPassword(event.target.value)} />
              {mode !== "signin" ? <span className="small" style={{ fontWeight: 500 }}>At least 8 characters.</span> : null}
            </label>
          ) : null}

          {error ? <div className="note bad" role="alert">{error}</div> : null}
          {notice ? <div className="note good" role="status">{notice}</div> : null}

          <button className="btn primary lg" disabled={busy || waitingForLink}>
            {busy ? "One moment…" : mode === "signup" ? "Create sign-in" : mode === "forgot" ? "Send the reset link" : mode === "recovery" ? "Save the new password" : "Sign in"}
          </button>

          <div className="row between small">
            {mode === "signin" ? (
              <>
                <button type="button" className="linkbtn dark" onClick={() => { setMode("forgot"); setError(null); setNotice(null); }}>Forgot the password?</button>
                <button type="button" className="linkbtn dark" onClick={() => { setMode("signup"); setError(null); setNotice(null); }}>New here? Open an account</button>
              </>
            ) : (
              <button type="button" className="linkbtn dark" onClick={() => { setMode("signin"); setError(null); setNotice(null); }}>Have a sign-in already? Sign in</button>
            )}
          </div>
          <p className="small muted">This is the sign-in for advertisers. To play QuizBall, go to <a href="https://quizball.io" rel="noopener">quizball.io</a>. Questions: <A to="/custom">talk to us</A>.</p>
        </form>
      </main>
    </div>
  );
}

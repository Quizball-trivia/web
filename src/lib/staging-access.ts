import { NextResponse, type NextRequest } from "next/server";
import { gamePreviewFrameAncestors } from "./demos-access";

export const ACCESS_PATH = "/api/staging-access";
export const ACCESS_COOKIE = "__Host-qb-staging";
export const SESSION_SECONDS = 24 * 60 * 60;

export function requiresStagingAccess(req: NextRequest): boolean {
  const host = (req.headers.get("host") ?? req.nextUrl.host).toLowerCase().replace(/:\d+$/, "");
  if (host === "staging.quizball.io") return true;
  // Hosting trial: always behind the password.
  if (/^(railway|bunny)-test\.quizball\.io$/.test(host) || host.endsWith(".up.railway.app") || host.endsWith(".b-cdn.net")) return true;
  // Include the branch alias and immutable deployment URL. The separate partner
  // host serves only Freecroco routes and has its own launch-token flow.
  return host.endsWith(".vercel.app") && process.env.VERCEL_ENV !== "production" &&
    (process.env.VERCEL_GIT_COMMIT_REF === "staging" || !!process.env.STAGING_ACCESS_SECRET);
}

export function stagingSecret() {
  const secret = process.env.STAGING_ACCESS_SECRET;
  return secret && /^[a-f0-9]{64}\.[a-f0-9]{64}$/.test(secret) ? secret : null;
}

const encoder = new TextEncoder();

async function signingKey(secret: string) {
  return crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}

export async function issueSession(secret: string, host: string) {
  const expires = Math.floor(Date.now() / 1000) + SESSION_SECONDS;
  const signature = await crypto.subtle.sign("HMAC", await signingKey(secret), encoder.encode(host + ":" + expires));
  return expires + "." + btoa(String.fromCharCode(...new Uint8Array(signature)));
}

async function hasSession(req: NextRequest, secret: string) {
  const token = req.cookies.get(ACCESS_COOKIE)?.value ?? "";
  const match = /^(\d{10})\.([A-Za-z0-9+/]{43}=)$/.exec(token);
  if (!match || Number(match[1]) * 1000 <= Date.now()) return false;
  const signature = Uint8Array.from(atob(match[2]), (c) => c.charCodeAt(0));
  return crypto.subtle.verify("HMAC", await signingKey(secret), signature, encoder.encode((req.headers.get("host") ?? req.nextUrl.host) + ":" + match[1]));
}

const privateHeaders = { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex, nofollow" };

export function passwordPage(req: NextRequest, destination: string, invalid = false) {
  const frames = gamePreviewFrameAncestors(destination.split("?")[0], req.headers.get("host")) ?? "'none'";
  return new NextResponse(`<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Quizball staging</title>
<style>
*{box-sizing:border-box}body{margin:0;min-height:100svh;display:grid;place-items:center;background:#101322;color:#fff;font:16px system-ui}
form{width:min(90%,360px);padding:2rem;background:#1d2338;border-radius:20px}
h1{margin:0 0 1.5rem;font-size:1.5rem}input,button{width:100%;font:inherit;padding:.8rem;border:0;border-radius:10px;margin-top:.6rem}
button{background:#adf966;color:#101322;font-weight:700;cursor:pointer}p{color:#ffb8b8}
</style>
<form method="post" action="${ACCESS_PATH}">
<h1>Quizball staging</h1>
<input type="hidden" name="next" value="${destination.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;")}">
<label>Password<input name="password" type="password" autocomplete="current-password" required autofocus maxlength="256"></label>
${invalid ? '<p role="alert">Incorrect password. Try again.</p>' : ""}
<button>Enter staging</button></form></html>`, {
    status: 401,
    headers: {
      ...privateHeaders,
      "Content-Type": "text/html; charset=utf-8",
      "Content-Security-Policy": `default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'self'; frame-ancestors ${frames}`,
      "Referrer-Policy": "same-origin",
    },
  });
}

export async function checkStagingAccess(req: NextRequest) {
  if (!requiresStagingAccess(req)) return null;
  const secret = stagingSecret();
  if (!secret) return new NextResponse("Staging access unavailable", { status: 503, headers: privateHeaders });
  if (req.nextUrl.pathname === ACCESS_PATH && req.method === "POST") return NextResponse.next();
  if (await hasSession(req, secret)) return null;
  if (req.method !== "GET" || req.nextUrl.pathname.startsWith("/api/")) {
    return new NextResponse(null, { status: 401, headers: privateHeaders });
  }
  return passwordPage(req, req.nextUrl.pathname + req.nextUrl.search);
}

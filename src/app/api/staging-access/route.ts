import { scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { NextResponse, type NextRequest } from "next/server";
import { ACCESS_COOKIE, SESSION_SECONDS, issueSession, passwordPage, requiresStagingAccess, stagingSecret } from "@/lib/staging-access";

const deriveKey = promisify(scrypt);

export async function POST(req: NextRequest) {
  const secret = stagingSecret();
  if (!requiresStagingAccess(req) || !secret) return new NextResponse(null, { status: 404 });
  const origin = `https://${req.headers.get("host")}`;
  if (req.headers.get("origin") !== origin) return new NextResponse(null, { status: 403 });
  if (!req.headers.get("content-type")?.startsWith("application/x-www-form-urlencoded") ||
      Number(req.headers.get("content-length")) > 16384) {
    return new NextResponse(null, { status: 400 });
  }

  const form = new URLSearchParams(await req.text());
  const password = form.get("password") ?? "";
  const next = form.get("next") ?? "/";
  const target = new URL("/", origin);
  if (/^\/(?![/\\])/.test(next) && !/[\r\n\t]/.test(next)) {
    const url = new URL(next, target);
    if (url.origin === target.origin && !url.pathname.startsWith("//")) {
      target.pathname = url.pathname;
      target.search = url.search;
    }
  }

  const [salt, verifier] = secret.split(".");
  if (!password || password.length > 256 ||
      !timingSafeEqual(await deriveKey(password, salt, 32) as Buffer, Buffer.from(verifier, "hex"))) {
    return passwordPage(req, target.pathname + target.search, true);
  }

  const res = NextResponse.redirect(target, 303);
  res.headers.set("Cache-Control", "private, no-store");
  res.cookies.set(ACCESS_COOKIE, await issueSession(secret, req.headers.get("host") ?? req.nextUrl.host), {
    httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: SESSION_SECONDS,
  });
  return res;
}

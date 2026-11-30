import { createHash } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { API_BASE_URL } from "@/lib/config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 64 * 1024;
const MAX_EVENTS = 50;
const UPSTREAM_TIMEOUT_MS = 3_000;
const NO_STORE = { "Cache-Control": "no-store" };

function reply(status: number): NextResponse {
  return new NextResponse(null, { status, headers: NO_STORE });
}

async function readLimited(request: NextRequest): Promise<string | null> {
  const declared = Number(request.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > MAX_BODY_BYTES) return null;
  if (!request.body) return "";
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > MAX_BODY_BYTES) {
      await reader.cancel().catch(() => {});
      return null;
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks).toString("utf8");
}

// Opaque per-visitor-per-day key for the backend rate limit only; salted with the secret so it can't be reversed.
function clientKey(request: NextRequest, secret: string): string {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
    || request.headers.get("x-real-ip")?.trim()
    || "unknown";
  const day = new Date().toISOString().slice(0, 10);
  return createHash("sha256").update(`${secret}:${ip}:${day}`).digest("hex");
}

export async function POST(request: NextRequest) {
  const secret = process.env.ANALYTICS_RELAY_SECRET?.trim();
  if (!secret) return reply(204);

  let text: string | null;
  try {
    text = await readLimited(request);
  } catch {
    return reply(400);
  }
  if (text === null) return reply(413);

  let events: unknown;
  try {
    events = (JSON.parse(text) as { events?: unknown })?.events;
  } catch {
    return reply(400);
  }
  if (!Array.isArray(events) || events.length === 0 || events.length > MAX_EVENTS) return reply(400);

  const headers: Record<string, string> = {
    "content-type": "application/json",
    "x-qb-relay-secret": secret,
    "x-qb-client-key": clientKey(request, secret),
  };
  const country = request.headers.get("x-vercel-ip-country")?.trim().toUpperCase() ?? "";
  if (/^[A-Z]{2}$/.test(country)) headers["x-qb-country"] = country;

  try {
    const upstream = await fetch(`${API_BASE_URL.replace(/\/+$/, "")}/api/v1/e`, {
      method: "POST",
      headers,
      body: JSON.stringify({ events }),
      cache: "no-store",
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    });
    if (!upstream.ok) console.warn("analytics relay: backend answered", upstream.status);
    await upstream.body?.cancel();
  } catch (error) {
    // Analytics loss is acceptable and the browser never sees it, but an outage must show in the logs.
    console.warn("analytics relay: backend unreachable", error instanceof Error ? error.name : "error");
  }
  return reply(202);
}

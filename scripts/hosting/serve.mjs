// Starts Next behind the CDN. The CDN reaches this server by the host's own name, so its certificate can be verified,
// and passes on what the visitor sent. Without the shared key a request did not come through the CDN and is refused:
// otherwise anyone could go around it and invent an address, a country or an IP.
import { createServer } from "node:http";
import { pathToFileURL } from "node:url";
import { createHash, timingSafeEqual } from "node:crypto";
import { readFile } from "node:fs/promises";
import { isIP } from "node:net";

// Shorter than the time the host leaves an old server before it kills it (30 s).
const SHUTDOWN_MS = 20_000;

const digest = (value) => createHash("sha256").update(value).digest();

/** Rewrites the request in place; false when it did not come through the CDN. */
export function acceptFromCdn(headers, key, hosts) {
  const given = headers["x-qb-origin-key"];
  if (typeof given !== "string" || !timingSafeEqual(digest(given), digest(key))) return false;
  const host = headers["x-qb-host"];
  if (typeof host !== "string" || !hosts.has(host.toLowerCase())) return false;
  const ip = headers["x-qb-ip"];
  const country = headers["x-qb-country"];
  for (const name of ["x-qb-origin-key", "x-qb-host", "x-qb-ip", "x-qb-country", "x-forwarded-for", "x-real-ip", "x-vercel-ip-country"]) delete headers[name];
  headers.host = host.toLowerCase();
  headers["x-forwarded-host"] = headers.host;
  headers["x-forwarded-proto"] = "https";
  if (isIP(ip ?? "")) headers["x-forwarded-for"] = headers["x-real-ip"] = ip;
  if (/^[a-z]{2}$/i.test(country ?? "")) headers["x-vercel-ip-country"] = country.toUpperCase();
  return true;
}

/** Players would get pages without code if the upload step was skipped, so such a release must not start. */
async function requireUploadedCode() {
  const { STATIC_STORAGE_HOST: host, STATIC_STORAGE_ZONE: zone, STATIC_STORAGE_PASSWORD: password } = process.env;
  const buildId = (await readFile(".next/BUILD_ID", "utf8")).trim();
  let status;
  try {
    const response = await fetch(`https://${host}/${zone}/_next/static/${buildId}/_buildManifest.js`, {
      headers: { AccessKey: password }, signal: AbortSignal.timeout(10_000),
    });
    status = response.status;
  } catch (error) {
    // A restart while the storage is unreachable: this release was already checked when it went live.
    console.warn("could not check the code files", error);
    return;
  }
  if (status === 404 || status === 401) throw new Error(`the code files of ${buildId} are not in the storage (${status})`);
}

async function main() {
  const key = process.env.CDN_ORIGIN_KEY;
  if (!key || key.length < 32) throw new Error("CDN_ORIGIN_KEY is missing or too short");
  const hosts = new Set((process.env.SITE_HOSTS ?? "").split(",").map((host) => host.trim()).filter(Boolean));
  if (hosts.size === 0) throw new Error("SITE_HOSTS is missing: the addresses this site answers to");
  await requireUploadedCode();
  const port = Number(process.env.PORT ?? 3000);
  const { default: next } = await import("next");
  // Next listens for upgrade requests on the server it is given. This one never opens, so on the real server they are
  // ordinary requests and pass the check below like all others.
  const app = next({ dev: false, port, httpServer: createServer() });
  await app.prepare();
  const handle = app.getRequestHandler();
  const server = createServer((req, res) => {
    if (req.url === "/healthz") {
      res.writeHead(200, { "Cache-Control": "no-store" }).end("ok");
      return;
    }
    if (!acceptFromCdn(req.headers, key, hosts)) {
      res.writeHead(403, { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" }).end();
      return;
    }
    handle(req, res).catch((error) => {
      console.error("request failed", error);
      if (!res.headersSent) res.writeHead(500);
      res.end();
    });
  });
  // The CDN keeps connections open; closing them first would turn a reused one into a 502.
  server.keepAliveTimeout = 75_000;
  server.headersTimeout = 80_000;
  server.listen(port, () => console.log(`ready on ${port}`));
  process.once("SIGTERM", () => {
    const stop = async () => {
      await Promise.race([app.close(), new Promise((resolve) => setTimeout(resolve, 5_000))]);
      process.exit(0);
    };
    server.close(stop);
    // Connections become idle one by one as their last answer goes out; without this each would stay for keepAliveTimeout.
    setInterval(() => server.closeIdleConnections(), 250);
    setTimeout(stop, SHUTDOWN_MS);
  });
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) await main();

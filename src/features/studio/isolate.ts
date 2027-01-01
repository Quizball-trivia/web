/**
 * Studio pages (and the Ads site's live games) play on data they carry themselves. A real screen in them may still try to ask the backend, with the login
 * a tester has saved in this browser, or to open a developer's private pack: neither leaves the page.
 */
export function outside(target: string, here: string): "backend" | "private" | null {
  const [url, page] = [new URL(target, here), new URL(here)];
  if (!/^\/(?:dev\/studio|concept|(?:ads-site\/)?live-game)(?:\/|$)/.test(page.pathname) || /^(?:data|blob):$/.test(url.protocol)) return null;
  if (url.pathname.startsWith("/dev-data/")) return "private";
  return url.origin !== page.origin || url.pathname.startsWith("/api/") ? "backend" : null;
}

if (typeof window !== "undefined") {
  const real = window.fetch;
  window.fetch = async (input, init) => {
    const why = outside(typeof input === "string" ? input : input instanceof URL ? input.href : input.url, window.location.href);
    if (why === "backend") throw new TypeError("Failed to fetch");
    return why ? new Response(null, { status: 404 }) : real.call(window, input, init);
  };
}

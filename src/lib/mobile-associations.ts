const publicHeaders = { "Cache-Control": "public, max-age=3600" };

export function appleAssociation() {
  return Response.json({ applinks: { apps: [], details: [{
    appID: 'D52VX5574L.io.quizball.mobile',
    paths: ['NOT /friend/room/new', '/friend/room/*', '/play'],
  }, {
    appID: 'N9TWV36HUN.io.quizball.app',
    paths: ['NOT /friend/room/new', '/friend/room/*', '/play'],
  }] } }, { headers: publicHeaders });
}

export function androidAssociation() {
  // Use only the distribution certificate(s) configured for this environment.
  // During a signing key rotation both fingerprints can be valid.
  const configured = process.env.ANDROID_APP_LINKS_SHA256 ?? "";
  const fingerprints = configured.split(",").map((value) => value.trim().toUpperCase());
  if (!fingerprints.every((value) => /^(?:[0-9A-F]{2}:){31}[0-9A-F]{2}$/.test(value))) {
    return Response.json([], { status: 404, headers: { "Cache-Control": "no-store" } });
  }
  return Response.json([{
    relation: ["delegate_permission/common.handle_all_urls"],
    target: {
      namespace: "android_app",
      package_name: "io.quizball.mobile",
      sha256_cert_fingerprints: [...new Set(fingerprints)],
    },
  }], { headers: publicHeaders });
}

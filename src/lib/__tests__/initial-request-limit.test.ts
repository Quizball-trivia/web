// @vitest-environment node
import { describe, expect, it } from "vitest";
import { startupRequestLimitEnabled, startupLocaleAssetSeedEnabled } from "../../../scripts/lib/initial-request-limit";

describe("preview startup request experiment", () => {
  it("requires explicit staging-preview opt-in", () => {
    expect(startupRequestLimitEnabled({ VERCEL_ENV: "preview", VERCEL_GIT_COMMIT_REF: "staging", QB_EXPERIMENTAL_STARTUP_REQUEST_LIMIT: "1" })).toBe(true);
  });

  it("keeps the dictionary switch independent and staging-only", () => {
    const on = { VERCEL_ENV: "preview", VERCEL_GIT_COMMIT_REF: "staging", QB_EXPERIMENTAL_LOCALE_ASSET_SEED: "1" };
    expect(startupLocaleAssetSeedEnabled(on)).toBe(true);
    expect(startupRequestLimitEnabled(on)).toBe(false);
    for (const changed of [{ VERCEL_ENV: "production" }, { VERCEL_GIT_COMMIT_REF: "main" }, { VERCEL_GIT_COMMIT_REF: undefined }, { QB_EXPERIMENTAL_LOCALE_ASSET_SEED: "0" }]) {
      expect(startupLocaleAssetSeedEnabled({ ...on, ...changed })).toBe(false);
    }
    expect(startupLocaleAssetSeedEnabled({})).toBe(false);
  });

  it.each([
    {},
    { VERCEL_ENV: "production", VERCEL_GIT_COMMIT_REF: "staging", QB_EXPERIMENTAL_STARTUP_REQUEST_LIMIT: "1" },
    { VERCEL_ENV: "preview", VERCEL_GIT_COMMIT_REF: "main", QB_EXPERIMENTAL_STARTUP_REQUEST_LIMIT: "1" },
  ])("leaves production/default builds unchanged %j", env => {
    expect(startupRequestLimitEnabled(env)).toBe(false);
  });
});

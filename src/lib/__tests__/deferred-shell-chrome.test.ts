// @vitest-environment node
import { describe, expect, it } from "vitest";
import { deferredShellChromeEnabled } from "../../../scripts/lib/deferred-shell-chrome";

const on = { QB_EXPERIMENTAL_DEFER_SHELL_CHROME: "1", VERCEL_ENV: "preview", VERCEL_GIT_COMMIT_REF: "staging", QB_EXPERIMENTAL_STARTUP_REQUEST_LIMIT: "0", QB_EXPERIMENTAL_LOCALE_ASSET_SEED: "0" };
describe("deferred shell staging kill switch", () => {
  it("requires a separate exact opt-in with other experiments off", () => { expect(deferredShellChromeEnabled(on)).toBe(true); });
  it.each([
    { QB_EXPERIMENTAL_DEFER_SHELL_CHROME: undefined },
    { VERCEL_ENV: "production" }, { VERCEL_GIT_COMMIT_REF: "main" },
    { QB_EXPERIMENTAL_STARTUP_REQUEST_LIMIT: "1" },
    { QB_EXPERIMENTAL_LOCALE_ASSET_SEED: "1" },
  ])("fails closed for %j", change => { expect(deferredShellChromeEnabled({ ...on, ...change })).toBe(false); });
});

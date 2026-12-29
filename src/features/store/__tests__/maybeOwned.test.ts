import { beforeEach, expect, it } from "vitest";
import { ApiError } from "@/lib/api/api";
import { forgetMaybeOwned, maybeOwned, noted } from "../maybeOwned";

const refused = (status: number, code: string) => Promise.reject(new ApiError(code, status, { code }));
const ask = (request: Promise<unknown>, slug = "avatar_a") => noted(slug, request).catch(() => undefined);

beforeEach(forgetMaybeOwned);

it("no answer, a failing server and already_owned count as perhaps owned; a plain refusal does not", async () => {
  for (const [request, expected] of [
    [Promise.reject(new Error("network")), true], [refused(400, "insufficient"), false], [refused(502, "bad"), true],
    [refused(400, "insufficient"), false], [refused(429, "slow down"), true],
    [refused(409, "price_changed"), false], [refused(409, "already_owned"), true],
  ] as const) {
    await ask(request);
    expect(maybeOwned("avatar_a")).toBe(expected);
  }
});

it("a bought item is owned, one that can be bought again is not", async () => {
  await ask(Promise.resolve({}));
  expect(maybeOwned("avatar_a")).toBe(true);
  await ask(Promise.resolve({}), "ticket_pack");
  expect(maybeOwned("ticket_pack")).toBe(false);
  expect(maybeOwned(undefined)).toBe(false);
});

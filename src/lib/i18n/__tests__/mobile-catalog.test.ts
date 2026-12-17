import { describe, expect, it } from "vitest";
import { LOCALES, messages } from "../messages";

// Read raw strings. translate() falls back to English, which can hide missing
// text in a successful device smoke test.
function catalog(tree: object, prefix = "", out = new Map<string, string>()) {
  for (const [key, value] of Object.entries(tree)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (typeof value === "string") out.set(path, value);
    else if (value && typeof value === "object") catalog(value, path, out);
  }
  return out;
}

const placeholders = (value: string) => [...new Set(value.match(/\{\w+\}/g))].sort().join(",");
const english = catalog(messages.en);
describe("Season 3 mobile catalog", () => {
  it.each(LOCALES)("has every shared label and interpolation for $code", ({ code }) => {
    const translated = catalog(messages[code]);
    const missing = [];
    const mismatched = [];
    for (const [key, source] of english) {
      const value = translated.get(key);
      if (!value?.trim()) missing.push(key);
      else if (placeholders(source) !== placeholders(value)) mismatched.push(key);
    }
    expect({ missing, mismatched }).toEqual({ missing: [], mismatched: [] });
  });
});

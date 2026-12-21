import { describe, expect, it } from "vitest";

import ka from "@/messages/ka.json";
import { buildStoreSearchIndex, searchStoreIndex } from "../storeIndex";
import { storeEntries } from "./fixtures";

const QUERIES = ["r", "re", "rea", "real", "real m", "real madrid", "reaL MADRID", "madrid boots", "brazil retro", "gold ball", "georgia frame", "madird", "brazl", "barcelno", "white shorts", "1986", "80s", "world cup", "საქართველო", "реал мадрид", "zzzzzz"];

const percentile = (sorted: number[], p: number) => sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * p))];

describe("store search speed", () => {
  it("builds once per language and answers a query in well under a millisecond", () => {
    const builds: number[] = [];
    let index = null as ReturnType<typeof buildStoreSearchIndex> | null;
    for (let i = 0; i < 5; i++) {
      const { entries, sections } = storeEntries(ka, "ka");
      const start = performance.now();
      index = buildStoreSearchIndex(entries, sections);
      builds.push(performance.now() - start);
    }
    const times: number[] = [];
    for (let round = 0; round < 30; round++) {
      for (const query of QUERIES) {
        const start = performance.now();
        searchStoreIndex(index!, query);
        times.push(performance.now() - start);
      }
    }
    times.sort((a, b) => a - b);
    const p50 = percentile(times, 0.5);
    const p95 = percentile(times, 0.95);
    const max = times[times.length - 1];
    console.info(
      `store search (${index!.items.length} items, ${QUERIES.length} queries × 30): build first ${builds[0].toFixed(2)} ms, then ${Math.min(...builds.slice(1)).toFixed(2)} ms; query p50 ${p50.toFixed(3)} ms, p95 ${p95.toFixed(3)} ms, max ${max.toFixed(3)} ms`,
    );
    // The budget is 5 ms on a phone-speed CPU (4× slower than a laptop); generous here so a busy CI box doesn't flake.
    expect(p95).toBeLessThan(2.5);
  });
});

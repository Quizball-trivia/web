import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";

const files = ["src/features/daily", "src/features/missing-xi"].flatMap((dir) => readdirSync(dir).filter((file) => file.endsWith(".tsx")).map((file) => join(dir, file)));

// The row leaves out the game it is told was just played, so every daily has to say which one it is.
it("every daily tells its finish screen which game was just played", () => {
  const screens = files.flatMap((file) => (readFileSync(file, "utf8").match(/<DailyChallengeCompleteModal[\s\S]*?\/>\n/g) ?? []).map((jsx) => ({ file, jsx })));
  expect(screens.length).toBeGreaterThan(10);
  expect(screens.filter(({ jsx }) => !jsx.includes("challengeType={session.challengeType}")).map(({ file }) => file)).toEqual([]);
});

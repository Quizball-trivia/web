import type { MatchBuilder } from "@/features/zone-match/storyboard/storyboard.fixtures";

/** Who answers right, attack by attack, you first: [you, your rival]. Never both, so no question goes to a number. */
const ANSWERS: [boolean, boolean][] = [[true, false], [true, false], [true, false], [false, true], [false, true], [true, false], [true, false], [false, false]];
/** The match ends for the visitor before full time: the result screen has no boards to look at. */
const LAST_ROUND = 8;

/** A match in full flow on the real rules, opening on a question in front of the rival's goal. */
export function kickOffScript(b: MatchBuilder): MatchBuilder {
  // Every attack starts in front of goal: one question decides it, and the camera (with the boards behind) goes with it.
  const inFrontOfGoal = () => b.patch((s) => ({ possession: { attacker: s.possession.attacker, zone: "opponent" } }));
  b.intro("player");
  inFrontOfGoal().pick().start();
  // Once the current step's own time is up, the next one.
  const onward = () => b.wait(Math.max(0, (b.state.advanceAt ?? b.now) - b.now)).advance().snap();
  for (let step = 0; step < 200 && b.state.stage === "play" && b.state.round < LAST_ROUND; step += 1) {
    if (b.state.battleStep === "category") inFrontOfGoal().wait(1_600).pick(0, true).snap();
    else if (b.state.battleStep === "mcq") {
      const [you, rival] = ANSWERS[b.state.round % ANSWERS.length];
      b.wait(3_400).answer("player", you).snap().wait(700).answer("opponent", rival).snap().wait(600).advance().snap();
    } else onward();
  }
  return b;
}

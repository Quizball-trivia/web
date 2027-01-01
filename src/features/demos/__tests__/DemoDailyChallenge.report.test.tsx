import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import type { DailyChallengeSession } from "@/lib/domain/dailyChallenge";

const post = vi.hoisted(() => vi.fn());
vi.mock("@/lib/repositories/dailyGameApi", () => ({ createDailyGameCall: () => (_path: string, _method: string, body: unknown) => post(body) }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }), usePathname: () => "/" }));
vi.mock("@/contexts/LocaleContext", () => ({ useLocale: () => ({ locale: "en", t: (key: string) => key }) }));
vi.mock("@/features/daily/components/DailyChallengeIntro", () => ({ DailyChallengeIntro: ({ onDone }: { onDone: () => void }) => <button type="button" onClick={onDone}>begin</button> }));
vi.mock("@/features/daily/StatSniperGame", () => ({ StatSniperGame: ({ onComplete }: { onComplete: (score: number) => void }) => <button type="button" onClick={() => onComplete(70)}>finish</button> }));

const { DemoDailyChallenge } = await import("../DemoDailyChallenge");

const sample = { challengeType: "statSniper", title: "Aproximado", secondsPerQuestion: 20, questions: [] } as unknown as DailyChallengeSession;
const play = async (session: DailyChallengeSession) => {
  render(<DemoDailyChallenge type="statSniper" session={session} onExit={vi.fn()} resultExtra={<p>friends</p>} />);
  // (Vitest gives the real file to the second of two import()s at once, so the one ahead ends first.)
  await act(async () => { await new Promise((done) => setTimeout(done, 50)); });
  fireEvent.click(screen.getByText("begin"));
  fireEvent.click(await screen.findByText("finish"));
  expect(screen.getByText("friends")).toBeInTheDocument();
};
beforeEach(() => post.mockReset().mockResolvedValue(null));

it("ends a guest's real Stat Sniper with the report flag, one choice per question", async () => {
  await play({ ...sample, attempt: { id: "attempt-1", itemCount: 2, index: -1 } } as unknown as DailyChallengeSession);
  fireEvent.click(screen.getByRole("button", { name: "Report a mistake" }));
  expect(screen.queryByRole("button", { name: "3" })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "2" }));
  fireEvent.click(screen.getByRole("button", { name: "The question is wrong" }));
  expect(post).toHaveBeenCalledExactlyOnceWith({ game: "daily-challenges", place: "solo", context: "attempt-1", round: 1, kind: "question_wrong", locale: "en" });
  expect(await screen.findByRole("status")).toBeInTheDocument();
});

it("offers none after a sample, which nobody keeps", async () => {
  await play(sample);
  expect(screen.queryByRole("button", { name: "Report a mistake" })).toBeNull();
});

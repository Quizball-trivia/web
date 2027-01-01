import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { afterEach, expect, it, vi } from "vitest";
import type { FreeKicksState } from "@/lib/repositories/freeKicks.repo";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }), usePathname: () => "/en/free-kicks", useSearchParams: () => new URLSearchParams() }));
// A leaving card is taken away at once: motion's own clock does not follow the fake one.
vi.mock("motion/react", async (importOriginal) => ({ ...(await importOriginal<typeof import("motion/react")>()), AnimatePresence: ({ children }: { children: ReactNode }) => children }));
vi.mock("next/dynamic", () => ({ default: () => () => null }));
vi.mock("@/lib/posthog", () => ({ trackEvent: vi.fn(), registerAccessType: vi.fn(), currentAccessType: () => "user", identifyUser: vi.fn(), resetUser: vi.fn() }));
vi.mock("../../lib/crowdAudio", () => ({ getSoundLevels: () => ({ sfx: 0, crowd: 0 }), playCash: vi.fn(), playKick: vi.fn(), setCrowdLevel: vi.fn(), setCrowdMood: vi.fn(), setSfxLevel: vi.fn(), startCrowd: vi.fn(), stopCrowd: vi.fn() }));
vi.mock("@/lib/queries/store.queries", async (importOriginal) => ({ ...(await importOriginal<typeof import("@/lib/queries/store.queries")>()), useStoreWallet: () => ({ data: { coins: 1000 }, isError: false, refetch: vi.fn() }) }));
const api = vi.hoisted(() => ({ start: vi.fn(), current: vi.fn(), latest: vi.fn(async () => null), answer: vi.fn(), shoot: vi.fn(), stats: vi.fn(async () => null), heartbeat: vi.fn(async () => undefined) }));
vi.mock("@/lib/repositories/freeKicks.repo", async (importOriginal) => ({ ...(await importOriginal<typeof import("@/lib/repositories/freeKicks.repo")>()), freeKicksApi: api }));
const post = vi.hoisted(() => vi.fn<(path: string, method: string, body: unknown) => Promise<null>>(async () => null));
vi.mock("@/lib/repositories/dailyGameApi", () => ({ createDailyGameCall: () => post }));

const { FinalThird } = await import("../FinalThird");
afterEach(() => { cleanup(); vi.useRealTimers(); });

const QUESTIONS = { q1: "Who wore the Marrow Bay shirt?", q2: "Which town is Vantaria's capital?" };
const stateOf = (version: number, id: keyof typeof QUESTIONS | null, more: Partial<FreeKicksState> = {}) => ({
  round_id: "round-1", status: "active", phase: id ? "question" : "deciding", state_version: version, stake_coins: 10, pot_coins: 10, attack: 0, open_count: 2, open_zones: ["TL", "TR"],
  answer_locked: !id, goals: 0, commit_hash: "c", zone_order_version: 1, payout_coins: null, server_now: new Date().toISOString(),
  question: id && { question_id: id, prompt: { en: QUESTIONS[id] }, options: ["a", "b"].map((o) => ({ id: o, text: { en: `${id} option ${o}` } })), deadline_at: new Date(Date.now() + 20_000).toISOString() }, ...more,
}) as unknown as FreeKicksState;

it("asks which question of the attack is meant, and sends that one", async () => {
  vi.useFakeTimers();
  const pass = (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });
  // The question lands in the first step; the options come 3 s after it was drawn.
  const pick = async (label: string) => { await pass(500); await pass(3_500); fireEvent.click(screen.getByText(label).closest("button")!); await pass(3_000); };
  api.current.mockResolvedValue(stateOf(1, "q1"));
  api.answer.mockImplementationOnce(async () => ({ outcome: "correct", correct_option_id: "a", state: stateOf(2, "q2") }))
    .mockImplementationOnce(async () => ({ outcome: "wrong", correct_option_id: "a", state: stateOf(3, null) }));
  api.shoot.mockImplementation(async () => ({ scored: false, keeper_zone: "TL", proof: {}, state: stateOf(4, null, { status: "lost", phase: "settled", pot_coins: 0 }) }));
  render(<QueryClientProvider client={new QueryClient()}><FinalThird live /></QueryClientProvider>);
  await pick("q1 option a");
  await pick("q2 option b");
  act(() => { (window as unknown as { __finalThirdPick: (id: string) => void }).__finalThirdPick("TL"); });
  await pass(3_000);
  fireEvent.click(document.querySelector('[data-report-flag="free-kicks"]')!);
  fireEvent.click(screen.getByRole("button", { name: QUESTIONS.q1 }));
  expect(screen.getByRole("button", { name: QUESTIONS.q2 })).toBeEnabled();
  await act(async () => { fireEvent.click(document.querySelector('[data-report-kind="question_wrong"]')!); });
  expect(post).toHaveBeenCalledOnce();
  expect(post.mock.calls[0][2]).toMatchObject({ game: "free-kicks", context: "round-1", ref: "q1", kind: "question_wrong" });
});

it("a live question whose time is over stays on screen until the server says what follows, never one of the prototype's", async () => {
  vi.useFakeTimers();
  const pass = (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });
  api.current.mockReset().mockResolvedValueOnce(stateOf(1, "q1")).mockImplementation(() => new Promise(() => {}));
  render(<QueryClientProvider client={new QueryClient()}><FinalThird live /></QueryClientProvider>);
  await pass(4_000);
  expect(screen.getByText(QUESTIONS.q1)).toBeInTheDocument();
  for (let i = 0; i < 12; i += 1) await pass(3_000);
  expect(api.current).toHaveBeenCalledTimes(2);
  expect(screen.getByText(QUESTIONS.q1)).toBeInTheDocument();
  expect(document.body.textContent).not.toContain("2031");
});

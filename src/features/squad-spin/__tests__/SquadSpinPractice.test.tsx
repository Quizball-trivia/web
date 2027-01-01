import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }), usePathname: () => "/en/squad-spin", useSearchParams: () => new URLSearchParams() }));
vi.mock("@/lib/posthog", () => ({ trackEvent: vi.fn(), registerAccessType: vi.fn(), currentAccessType: () => "user", identifyUser: vi.fn(), resetUser: vi.fn() }));
const liveApi = vi.hoisted(() => ({
  start: vi.fn(), current: vi.fn(async () => null), latest: vi.fn(async () => null), answer: vi.fn(), continue: vi.fn(), cashout: vi.fn(),
  heartbeat: vi.fn(async () => undefined), stats: vi.fn(async () => ({ playing_now: 0, recent_wins: [], top_runs: [] })),
}));
vi.mock("@/lib/repositories/squadSpin.repo", async (importOriginal) => ({ ...(await importOriginal<typeof import("@/lib/repositories/squadSpin.repo")>()), squadSpinApi: liveApi }));

vi.mock("@/lib/queries/store.queries", async (importOriginal) => ({ ...(await importOriginal<typeof import("@/lib/queries/store.queries")>()), useStoreWallet: () => ({ data: { coins: 1000 } }) }));

const report = vi.hoisted(() => vi.fn<(path: string, method: string, body: unknown) => Promise<null>>(async () => null));
vi.mock("@/lib/repositories/dailyGameApi", () => ({ createDailyGameCall: () => report }));
const { SquadSpinPractice } = await import("../SquadSpinPractice");
await import("@/features/coin-samples/data/sampleSquadSpin");
const { SquadSpinLive } = await import("../SquadSpinLive");
const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>;

describe("Squad Spin relaxed practice", () => {
  it("plays on practice coins with no answer clock and never calls the live API", async () => {
    render(<SquadSpinPractice onExit={vi.fn()} />, { wrapper });
    expect(await screen.findByText("Relaxed practice · no timer")).toBeTruthy();
    expect(screen.queryByText("Relaxed practice")).toBeNull(); // no nested practice entry inside practice
    const stakeButton = screen.getByText(/Stake 100/i).closest("button") as HTMLButtonElement;
    await waitFor(() => expect(stakeButton.disabled).toBe(false)); // the resume check has settled
    await act(async () => { fireEvent.click(stakeButton); });
    await waitFor(() => expect(screen.getByText("No timer")).toBeTruthy());
    expect(screen.getByText(/Any point in his career/)).toBeTruthy();
    expect(screen.getByText("900")).toBeTruthy(); // practice bankroll 1,000 minus the stake
    for (const fn of Object.values(liveApi)) expect(fn).not.toHaveBeenCalled();
  });

  it("reports the lost spin by its number from zero", async () => {
    const at = new Date().toISOString();
    liveApi.latest.mockResolvedValueOnce({
      round_id: "spin-round", status: "lost", phase: "settled", state_version: 5, stake_coins: 50, reels: 3, pot_coins: 0, mult_bp: 10000, spins_cleared: 1, steps_bp: { t3e: 1, t3m: 1, t4: 1, t5: 1, margin: 1 },
      spin: { index: 2, tier: "t3e", step_bp: 12000, next_pot_coins: 60, reels: [], dealt_at: at, deadline_at: at }, decision_deadline_at: null, payout_coins: 0, commit_hash: "c", fairness_version: 1, reveal: null, server_now: at,
    } as never);
    render(<SquadSpinLive />, { wrapper });
    await waitFor(() => expect(document.querySelector('[data-report-flag="squad-spin"]')).not.toBeNull());
    fireEvent.click(document.querySelector('[data-report-flag="squad-spin"]')!);
    await act(async () => { fireEvent.click(document.querySelector('[data-report-kind="question_wrong"]')!); });
    expect(report).toHaveBeenCalledOnce();
    expect(report.mock.calls[0][2]).toMatchObject({ context: "spin-round", round: 1 });
  });

  it("locks the practice exit while a paid start is waiting on the server", async () => {
    const onPractice = vi.fn();
    liveApi.start.mockImplementationOnce(() => new Promise(() => {}));
    render(<SquadSpinLive onPractice={onPractice} />, { wrapper });
    const practice = (await screen.findByText("Relaxed practice")).closest("button") as HTMLButtonElement;
    const stakeButton = screen.getByText(/Stake 100/i).closest("button") as HTMLButtonElement;
    await waitFor(() => expect(stakeButton.disabled).toBe(false));
    await act(async () => { fireEvent.click(stakeButton); });
    expect(liveApi.start).toHaveBeenCalledTimes(1);
    expect(practice.disabled).toBe(true);
    fireEvent.click(practice);
    expect(onPractice).not.toHaveBeenCalled();
  });
});

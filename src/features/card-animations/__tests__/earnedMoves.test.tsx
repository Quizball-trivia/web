import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import { useAuthStore } from "@/stores/auth.store";
import { ROAD_COPY } from "@/features/season-road/copy";

const api = vi.hoisted(() => ({ apiFetch: vi.fn() }));
vi.mock("@/lib/api/client", () => api);
vi.mock("@/lib/config", async (orig) => ({ ...(await orig<typeof import("@/lib/config")>()), SEASON_3_ENABLED: true }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn(), message: vi.fn() } }));
// The menu opens in place (Radix needs real pointer events).
vi.mock("@/components/ui/dropdown-menu", () => ({
  DropdownMenu: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  DropdownMenuTrigger: ({ children }: { children: ReactNode }) => <>{children}</>,
  DropdownMenuContent: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  DropdownMenuLabel: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  DropdownMenuItem: ({ children, onSelect, ...rest }: { children: ReactNode; onSelect: () => void; [attr: `data-${string}` | `aria-${string}`]: unknown }) => (
    <button type="button" onClick={onSelect} data-card-anim-pick={rest["data-card-anim-pick"] as string} aria-current={rest["aria-current"] as "true" | undefined}>{children}</button>
  ),
}));

import { useCardAnimationLocker } from "../api";
import { CardAnimationControl } from "../CardAnimationControl";
import { CardFigure } from "../CardFigure";
import { playedCardAnimation } from "../catalog";

const LOCKER = { enabled: true, owned: ["rainbow-header", "road-card-move"], equipped: "road-card-move", on: true };

function wrapper({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{children}</QueryClientProvider>;
}

beforeEach(() => {
  vi.clearAllMocks();
  useAuthStore.setState({ status: "authenticated", user: { id: "member-a" } as never });
  api.apiFetch.mockImplementation(async (method: string, path: string) => {
    if (method === "get" && path === "/api/v1/profile-items/card-animations") return LOCKER;
    if (method === "put" && path === "/api/v1/profile-items/card-animations") return { ...LOCKER, equipped: "rainbow-header" };
    return { items: [] };
  });
});

describe("earned Road card moves keep their own identity", () => {
  it("the locker holds the stored ids: owned and equipped as the server says", async () => {
    const { result } = renderHook(() => useCardAnimationLocker(), { wrapper });
    await waitFor(() => expect(result.current.locker).not.toBeNull());
    expect(result.current.locker).toEqual(LOCKER);
  });

  it("owning both, the Road move is the one checked and the real Rainbow Header can still be picked", async () => {
    render(<CardAnimationControl />, { wrapper });
    await waitFor(() => expect(document.querySelector('[data-card-anim-pick="road-card-move"]')).not.toBeNull());
    const road = document.querySelector('[data-card-anim-pick="road-card-move"]')!;
    const header = document.querySelector('[data-card-anim-pick="rainbow-header"]')!;
    expect(road.getAttribute("aria-current")).toBe("true");
    expect(header.getAttribute("aria-current")).toBeNull();
    expect(road.textContent).toContain(ROAD_COPY.en.items["road-card-move"]);
    expect(document.querySelector("[data-card-anim-picker]")!.textContent).toBe(ROAD_COPY.en.items["road-card-move"]);

    fireEvent.click(header);
    await waitFor(() => expect(api.apiFetch).toHaveBeenCalledWith("put", "/api/v1/profile-items/card-animations", { body: { animation: "rainbow-header", on: true } }));
  });

  it("only playback borrows the trick", () => {
    expect(playedCardAnimation("road-card-move")).toBe("rainbow-header");
    expect(playedCardAnimation("road-card-move-gold")).toBe("golden-juggle");
    expect(playedCardAnimation("nebula-twirl")).toBeNull();
    vi.stubGlobal("matchMedia", (query: string) => ({ matches: false, media: query, addEventListener: () => undefined, removeEventListener: () => undefined }));
    vi.stubGlobal("IntersectionObserver", class { observe() {} disconnect() {} });
    const { container } = render(<CardFigure customization={{ skin: "skin_male_white" }} animation="road-card-move-gold" />);
    expect(container.querySelector("[data-card-animation]")!.getAttribute("data-card-animation")).toBe("golden-juggle");
    vi.unstubAllGlobals();
  });
});

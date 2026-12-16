import { act, Suspense } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { useAuthStore } from "@/stores/auth.store";
import { queryKeys } from "@/lib/queries/queryKeys";
import type { User } from "@/lib/types";
import PublicProfilePage from "../page";

const mocks = vi.hoisted(() => ({
  replace: vi.fn(), send: vi.fn(), accept: vi.fn(),
  rival: "bad71a23-7111-4999-8888-aaaa12340001",
  self: "bad71a23-7111-4999-8888-aaaa12340002",
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: mocks.replace }) }));
vi.mock("@/features/profile/ProfileWeb", () => ({ toProfileRecentMatch: vi.fn(), ProfileWeb: () => <div>Profile</div> }));
vi.mock("@/features/profile/season3/ProfileSeason3", () => ({ ProfileSeason3: () => <div>Profile</div> }));
vi.mock("@/lib/queries/stats.queries", () => ({ useRecentMatches: () => ({ data: [] }) }));
vi.mock("@/lib/queries/users.queries", () => ({
  useResolveNickname: (name?: string) => ({ data: name === "Nika" ? { user_id: mocks.rival } : undefined }),
  usePublicProfile: (id: string) => ({ data: { id, nickname: "Nika", progression: {}, stats: { overall: {} } } }),
  useUserAchievements: () => ({ data: [] }),
}));
vi.mock("@/lib/repositories/social.repo", () => ({
  createFriendRequest: mocks.send, acceptFriendRequest: mocks.accept,
  getFriends: async () => ({ friends: [] }),
  getFriendRequests: async () => ({ incoming: [], outgoing: [], incomingCount: 0 }),
}));

beforeEach(() => {
  vi.clearAllMocks();
  useAuthStore.setState({ status: "authenticated", user: { id: mocks.self } as User });
});
afterEach(() => useAuthStore.setState({ status: "anonymous", user: null }));

async function openProfile(userId: string, relationship = "none") {
  const client = new QueryClient();
  const user = { id: mocks.rival, nickname: "Nika" };
  const request = { requestId: "request-123", user };
  client.setQueryData(queryKeys.social.friends(), relationship === "friends" ? [user] : []);
  client.setQueryData(queryKeys.social.requests(), {
    incoming: relationship === "received" ? [request] : [],
    outgoing: relationship === "sent" ? [request] : [],
    incomingCount: relationship === "received" ? 1 : 0,
  });
  const params = Promise.resolve({ userId });
  await act(async () => {
    render(<QueryClientProvider client={client}><Suspense fallback={null}>
      <PublicProfilePage params={params} />
    </Suspense></QueryClientProvider>);
  });
}

it("sends to the resolved account from a nickname link", async () => {
  await openProfile("Nika");
  fireEvent.click(await screen.findByRole("button", { name: "Add friend Nika" }));
  await waitFor(() => expect(mocks.send).toHaveBeenCalledWith({ targetUserId: mocks.rival }));
  expect(screen.getByRole("button", { name: "Request sent" })).toBeDisabled();
});

it("accepts an incoming request from a UUID profile link", async () => {
  await openProfile(mocks.rival, "received");
  fireEvent.click(await screen.findByRole("button", { name: "Accept request" }));
  await waitFor(() => expect(mocks.accept).toHaveBeenCalledWith("request-123"));
  expect(await screen.findByText("Friends")).toBeInTheDocument();
});

it.each([["friends", "Friends"], ["sent", "Request sent"]])("shows %s without a duplicate action", async (state, label) => {
  await openProfile(mocks.rival, state);
  expect(await screen.findByText(label)).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: /Add friend/ })).toBeNull();
});

it("redirects a self link without a friend action", async () => {
  await openProfile(mocks.self);
  await waitFor(() => expect(mocks.replace).toHaveBeenCalledWith("/profile"));
  expect(screen.queryByRole("button", { name: /Add friend/ })).toBeNull();
});

it("hides the action for an anonymous viewer even with cached profile data", async () => {
  useAuthStore.setState({ status: "anonymous", user: null });
  await openProfile(mocks.rival);
  await screen.findByText("Profile");
  expect(screen.queryByRole("button", { name: /Add friend/ })).toBeNull();
});

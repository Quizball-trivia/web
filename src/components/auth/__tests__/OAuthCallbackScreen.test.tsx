import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type React from "react";
import type { User } from "@/lib/types";

const replaceMock = vi.fn();
const fetchCurrentUserMock = vi.fn();
const getSessionMock = vi.fn();
const consumeRedirectOAuthProviderMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: replaceMock }),
}));

vi.mock("motion/react", () => ({
  motion: {
    div: ({ children, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
      <div {...props}>{children}</div>
    ),
  },
}));

vi.mock("@/contexts/LocaleContext", () => ({
  useLocale: () => ({
    t: (key: string) => key,
  }),
}));

vi.mock("@/components/shared/LoadingScreen", () => ({
  LoadingScreen: ({ text }: { text: string }) => <div>{text}</div>,
}));

vi.mock("@/lib/auth/auth.service", () => ({
  consumeRedirectOAuthProvider: () => consumeRedirectOAuthProviderMock(),
  isBannedAuthError: (error: unknown) => (error as Error)?.message === "banned",
  isPendingDeletionAuthError: vi.fn(() => false),
  restorePendingDeletionWithToken: vi.fn(),
  logout: vi.fn(),
  refreshSession: vi.fn(),
}));

vi.mock("@/lib/auth/supabase", () => ({
  getSupabaseClient: () => ({
    auth: {
      getSession: (...args: unknown[]) => getSessionMock(...args),
    },
  }),
  getSupabaseSession: () => getSessionMock().then((result: { data?: { session?: unknown } }) => result.data?.session ?? null),
}));

vi.mock("@/lib/auth/session", () => ({
  fetchCurrentUser: () => fetchCurrentUserMock(),
}));

import { OAuthCallbackScreen } from "@/components/auth/OAuthCallbackScreen";
import {
  getCampaignAttributionHeader,
  rememberCampaignAttribution,
} from "@/features/campaign-quiz/campaignAttribution";
import { useAuthStore } from "@/stores/auth.store";

function makeUser(onboardingComplete: boolean): User {
  return {
    id: "u1",
    email: "user@example.com",
    phone_number: null,
    phone_verified_at: null,
    role: "user",
    nickname: null,
    country: null,
    avatar_url: null,
    avatar_customization: null,
    favorite_club: null,
    preferred_language: null,
    onboarding_complete: onboardingComplete,
    progression: {
      level: 1,
      currentLevelXp: 0,
      xpForNextLevel: 100,
      totalXp: 0,
      progressPct: 0,
    },
    created_at: "2026-06-02T00:00:00.000Z",
  };
}

describe("OAuthCallbackScreen analytics", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.history.replaceState({}, "", "/auth/callback?code=pkce-code");
    useAuthStore.setState({
      status: "loading",
      user: null,
      hasBootstrapped: false,
    });
    getSessionMock.mockResolvedValue({
      data: { session: { access_token: "access", refresh_token: "refresh" } },
      error: null,
    });
    consumeRedirectOAuthProviderMock.mockReturnValue("google");
    vi.spyOn(window.crypto, "randomUUID").mockReturnValue(
      "11111111-1111-4111-8111-111111111111",
    );
  });

  it("does not guess signup completion from onboarding state", async () => {
    fetchCurrentUserMock.mockResolvedValue(makeUser(false));

    render(<OAuthCallbackScreen />);

    await waitFor(() => expect(replaceMock).toHaveBeenCalledWith("/onboarding"));
  });

  it("does not emit a client login completion from the signup callback", async () => {
    consumeRedirectOAuthProviderMock.mockReturnValue("facebook");
    fetchCurrentUserMock.mockResolvedValue(makeUser(true));

    render(<OAuthCallbackScreen />);

    await waitFor(() => expect(replaceMock).toHaveBeenCalledWith("/play"));
  });

  it("does not track completion when the callback fails", async () => {
    fetchCurrentUserMock.mockRejectedValue(new Error("provision failed"));

    render(<OAuthCallbackScreen />);

    await waitFor(() => {
      expect(screen.getByText("oauthCallback.authenticationFailed")).toBeInTheDocument();
    });
  });

  it("provisions campaign attribution before a valid mobile redirect", async () => {
    rememberCampaignAttribution({ quizSlug: "liverpool", placement: "score" });
    const mobileRedirect = encodeURIComponent(
      "https://staging.quizball.io/auth/mobile-callback",
    );
    window.history.replaceState(
      {},
      "",
      `/auth/callback?code=pkce-code&mobile_redirect=${mobileRedirect}`,
    );
    fetchCurrentUserMock.mockRejectedValue(new Error("provision failed"));

    render(<OAuthCallbackScreen />);

    await waitFor(() => expect(fetchCurrentUserMock).toHaveBeenCalledTimes(1));
    expect(screen.getByText("oauthCallback.authenticationFailed")).toBeInTheDocument();
    expect(window.location.pathname).toBe("/auth/callback");
  });

  it("clears campaign attribution after successful mobile provisioning", async () => {
    rememberCampaignAttribution({ quizSlug: "liverpool", placement: "score" });
    const mobileRedirect = encodeURIComponent(
      "https://staging.quizball.io/auth/mobile-callback",
    );
    window.history.replaceState(
      {},
      "",
      `/auth/callback?code=pkce-code&mobile_redirect=${mobileRedirect}`,
    );
    fetchCurrentUserMock.mockResolvedValue(makeUser(true));

    render(<OAuthCallbackScreen />);

    await waitFor(() => expect(fetchCurrentUserMock).toHaveBeenCalledTimes(1));
    expect(getCampaignAttributionHeader()).toBeNull();
  });

  describe("when another tab signs in as someone else before the profile answers", () => {
    const session = (owner: string) => ({ data: { session: { access_token: owner, refresh_token: owner, user: { id: owner } } }, error: null });
    const SECOND = { ...makeUser(true), id: "u2" };
    const switchDuringRead = (answer: () => User) => {
      getSessionMock.mockResolvedValue(session("owner-a"));
      fetchCurrentUserMock.mockResolvedValue(SECOND).mockImplementationOnce(async () => {
        getSessionMock.mockResolvedValue(session("owner-b"));
        return answer();
      });
    };

    it("the late profile is dropped and the page leaves", async () => {
      switchDuringRead(() => makeUser(true));
      render(<OAuthCallbackScreen />);
      await waitFor(() => expect(replaceMock).toHaveBeenCalledWith("/"));
      expect(replaceMock).toHaveBeenCalledTimes(1);
      await waitFor(() => expect(useAuthStore.getState().user).toEqual(SECOND));
    });

    it("the first account's ban does not sign the second one out", async () => {
      switchDuringRead(() => { throw new Error("banned"); });
      render(<OAuthCallbackScreen />);
      await waitFor(() => expect(replaceMock).toHaveBeenCalledWith("/"));
      await waitFor(() => expect(useAuthStore.getState()).toMatchObject({ status: "authenticated", user: SECOND }));
    });

    it("a session that cannot be read afterwards is not taken for the first account's", async () => {
      getSessionMock.mockResolvedValueOnce(session("owner-a")).mockRejectedValueOnce(new Error("storage")).mockResolvedValue(session("owner-b"));
      fetchCurrentUserMock.mockResolvedValue(SECOND).mockResolvedValueOnce(makeUser(true));
      render(<OAuthCallbackScreen />);
      await waitFor(() => expect(useAuthStore.getState().user).toEqual(SECOND));
      expect(replaceMock).toHaveBeenCalledExactlyOnceWith("/");
    });
  });
});

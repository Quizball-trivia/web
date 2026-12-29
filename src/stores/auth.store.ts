import { SEASON_3_ENABLED } from "@/lib/config";
import { peekGuestToken, retireGuestToken } from "@/lib/guest/guestSession";
import { linkGuestJourney, resetGuestJourneyMember } from "@/lib/guest/guestJourney";
import { claimPracticeLongshot } from "@/lib/guest/practiceClaim";
import { create } from "zustand";
import { fetchCurrentUser } from "@/lib/auth/session";
import { clearTokens } from "@/lib/auth/tokenStorage";
import { logout as logoutService, isBannedAuthError } from "@/lib/auth/auth.service";
import { ApiError } from "@/lib/api/api";
import type { User } from "@/lib/types";
import { logger } from "@/utils/logger";
import { identifyUser, resetUser } from "@/lib/posthog";
import { trackLogout } from "@/lib/analytics/game-events";
import { storage, STORAGE_KEYS } from "@/utils/storage";
import { getSupabaseSession, signOutLocal } from "@/lib/auth/supabase";
import { disconnectSocket } from "@/lib/realtime/socket-client";
import {
  bindCampaignAttributionToUser,
  clearCampaignAttribution,
} from "@/features/campaign-quiz/campaignAttribution";

type AuthStatus = "loading" | "anonymous" | "authenticated" | "banned";
const BOOTSTRAP_TRANSIENT_RETRY_MS = 300;

type AuthState = {
  status: AuthStatus;
  user: User | null;
  hasBootstrapped: boolean;
  /** `share`: a profile read already under way for this session will do (never after the account was just edited). */
  bootstrap: (options?: { force?: boolean; share?: boolean }) => Promise<void>;
  /** `owner`: the Supabase user who just signed in. Without it this is an edit of the shown account, dropped if another one replaced it. */
  setAuthenticated: (user: User, owner?: string) => void;
  setAnonymous: () => void;
  setBanned: () => void;
  patchProgression: (progression: User["progression"]) => void;
  logout: () => Promise<void>;
};

function syncAnalyticsUser(user: User): void {
  if (!user.id) {
    return;
  }

  linkGuestJourney(user.id);
  claimPracticeLongshot(user.id);
  const displayName = user.nickname ?? user.email ?? user.id;

  // All person properties ride on the $identify call (free) — no separate $set
  // event, which was ~21k billable events/day for what identify already does.
  identifyUser(
    user.id,
    {
      $email: user.email,
      $name: displayName,
      email: user.email,
      name: displayName,
      nickname: user.nickname,
      created_at: user.created_at,
      country: user.country,
      favorite_club: user.favorite_club,
      preferred_language: user.preferred_language,
      onboarding_complete: user.onboarding_complete,
      phone_verified_at: user.phone_verified_at,
      level: user.progression?.level,
    },
    {
      signup_date: user.created_at,
      first_email: user.email,
    },
  );
  // Provisioning has already sent the pending attribution to the backend.
  // Keep an account-bound copy until onboarding and the first match are tracked.
  bindCampaignAttributionToUser(user.id);
}

/**
 * A valid session whose profile read failed for a passing reason (rate limited, server busy, offline): read it again
 * later, backing off, instead of staying "loading" until the next page load. Everything that waits for the member (the
 * realtime socket, a room reconnecting after a reload) comes back on its own as soon as the profile answers.
 */
const RECOVERY_DELAYS_MS = [1_500, 3_000, 5_000, 10_000, 20_000, 30_000];
let recoveryTimer: ReturnType<typeof setTimeout> | null = null;
let recoveryAttempt = 0;

function cancelRecovery(resetBackoff: boolean): void {
  if (recoveryTimer !== null) clearTimeout(recoveryTimer);
  recoveryTimer = null;
  if (resetBackoff) recoveryAttempt = 0;
}

function scheduleRecovery(run: () => void): void {
  cancelRecovery(false);
  const delay = RECOVERY_DELAYS_MS[Math.min(recoveryAttempt, RECOVERY_DELAYS_MS.length - 1)];
  recoveryAttempt += 1;
  recoveryTimer = setTimeout(() => {
    recoveryTimer = null;
    run();
  }, delay);
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// A late profile response must never sign out or replace a newer login.
let bootstrapGeneration = 0;

/** The Supabase user behind the shown profile (their ids differ): tells a refresh from a switch to another account. */
let shownOwner: { profile: string; owner: string } | null = null;

function rememberOwner(user: User, owner: string | undefined): void {
  if (owner) shownOwner = { profile: user.id, owner };
  else if (shownOwner?.profile !== user.id) shownOwner = null;
}

/** The Supabase user the newest start reads the profile of. */
let startOwner: string | undefined;

/** An edit that was saved late: its account signed out, or another one replaced it on screen or in the start now running. */
function belongsToReplacedAccount(user: User, shown: User | null): boolean {
  if (shown?.id !== user.id) return true;
  return Boolean(startOwner && shownOwner?.profile === user.id && shownOwner.owner !== startOwner);
}

/** The newest start. One that it replaced settles with it, so its caller never goes on while the account still loads. */
let newestStart: Promise<void> | null = null;

/** The profile read now running, for the very next start with the same session (nothing signed in or out between them). */
let profileRead: { token: string; generation: number; user: Promise<User> } | null = null;

async function readProfile(token: string, generation: number, share: boolean): Promise<User> {
  if (share && profileRead?.token === token && profileRead.generation === generation - 1) return profileRead.user;
  const read = { token, generation, user: fetchCurrentUser() as Promise<User> };
  profileRead = read;
  try {
    return await read.user;
  } finally {
    if (profileRead === read) profileRead = null;
  }
}

function isAuthFailure(error: unknown): boolean {
  return error instanceof ApiError && error.status === 401;
}

function clearLocalSession(): void {
  resetGuestJourneyMember();
  clearTokens();
  storage.remove(STORAGE_KEYS.STORE_WALLET);
}

export const useAuthStore = create<AuthState>((set, get) => ({
  status: "loading",
  user: null,
  hasBootstrapped: false,
  setAuthenticated: (user, owner) => {
    if (!owner && belongsToReplacedAccount(user, get().user)) return;
    startOwner = owner;
    bootstrapGeneration++;
    rememberOwner(user, owner);
    cancelRecovery(true);
    set({ status: "authenticated", user, hasBootstrapped: true });
    syncAnalyticsUser(user);
  },
  setAnonymous: () => {
    bootstrapGeneration++;
    startOwner = undefined;
    shownOwner = null;
    cancelRecovery(true);
    clearLocalSession();
    clearCampaignAttribution();
    resetUser();
    set({ status: "anonymous", user: null, hasBootstrapped: true });
  },
  setBanned: () => {
    bootstrapGeneration++;
    startOwner = undefined;
    shownOwner = null;
    // Tear down the local session like a sign-out, but land on the dedicated
    // "banned" status so the app root renders the ACCOUNT BANNED screen instead
    // of the anonymous landing page.
    cancelRecovery(true);
    clearLocalSession();
    clearCampaignAttribution();
    resetUser();
    void signOutLocal().catch(() => {});
    disconnectSocket();
    set({ status: "banned", user: null, hasBootstrapped: true });
  },
  patchProgression: (progression) => {
    const { user } = get();
    if (!user) return;
    set({ user: { ...user, progression } });
  },
  bootstrap: async (options) => {
    const force = options?.force ?? false;
    const { status, hasBootstrapped } = get();
    const hasAuthenticatedUser = status === "authenticated" && Boolean(get().user);
    if (!force && status === "authenticated") {
      if (!hasBootstrapped) {
        set({ hasBootstrapped: true });
      }
      return;
    }

    if (!force && status === "anonymous") {
      if (!hasBootstrapped) {
        set({ hasBootstrapped: true });
      }
      return;
    }

    // "banned" is terminal: setBanned() signed the user out, so a re-bootstrap
    // would find no Supabase session and silently flip the status back to
    // "anonymous" — dropping the ACCOUNT BANNED screen (it would flash and
    // vanish). Stay banned until the user explicitly leaves (setAnonymous).
    if (status === "banned") {
      return;
    }

    if (!force && hasBootstrapped && status !== "loading") {
      return;
    }

    const start = async (): Promise<void> => {
      const generation = ++bootstrapGeneration;
      let owner: string | undefined;
      const stale = () => generation !== bootstrapGeneration;
      if (status !== "loading" && !hasAuthenticatedUser) {
        set({ status: "loading" });
      }

      try {
        clearTokens();
        const session = await getSupabaseSession();
        if (stale()) return;
        if (!session?.access_token) {
          logger.info("Auth bootstrap anonymous: no Supabase session");
          get().setAnonymous();
          return;
        }
        startOwner = owner = session.user?.id;

        const user = await readProfile(session.access_token, generation, options?.share ?? false);
        if (stale()) return;
        logger.info("Auth bootstrap success");
        cancelRecovery(true);
        rememberOwner(user, owner);
        set({ status: "authenticated", user, hasBootstrapped: true });
        syncAnalyticsUser(user);
      } catch (error) {
        if (stale()) return;
        logger.warn("Auth bootstrap failed", error);
        if (isBannedAuthError(error)) {
          logger.warn("Auth bootstrap: account banned");
          get().setBanned();
          return;
        }
        if (isAuthFailure(error)) {
          try {
            await signOutLocal();
          } catch {
            // Best-effort; local app state still becomes anonymous.
          }
          if (!stale()) get().setAnonymous();
          return;
        }

        await wait(BOOTSTRAP_TRANSIENT_RETRY_MS);
        if (stale()) return;
        try {
          const session = await getSupabaseSession();
          if (stale()) return;
          if (!session?.access_token) {
            get().setAnonymous();
            return;
          }
          startOwner = owner = session.user?.id;
          const user = await fetchCurrentUser();
          if (stale()) return;
          logger.info("Auth bootstrap transient retry success");
          cancelRecovery(true);
          rememberOwner(user, owner);
          set({ status: "authenticated", user, hasBootstrapped: true });
          syncAnalyticsUser(user);
        } catch (retryError) {
          if (stale()) return;
          if (isBannedAuthError(retryError)) {
            logger.warn("Auth bootstrap retry: account banned");
            get().setBanned();
            return;
          }
          if (isAuthFailure(retryError)) {
            logger.warn("Auth bootstrap transient retry failed terminally");
            get().setAnonymous();
            return;
          }
          const switched = Boolean(owner && shownOwner && shownOwner.profile === get().user?.id && shownOwner.owner !== owner);
          if (hasAuthenticatedUser && !switched) {
            logger.warn("Auth bootstrap transient retry failed; keeping authenticated session", retryError);
            return;
          }
          logger.warn("Auth bootstrap transient retry failed; keeping session", retryError);
          if (switched) {
            resetGuestJourneyMember();
            resetUser();
            set({ user: null });
          }
          set({ status: "loading" });
          scheduleRecovery(() => {
            if (get().status === "loading") void get().bootstrap({ force: true });
          });
        }
      }
    };
    newestStart = start();
    for (let settled: Promise<void> | null = null; newestStart !== settled;) {
      settled = newestStart;
      await settled;
    }
  },
  logout: async () => {
    bootstrapGeneration++;
    try {
      trackLogout();
    } catch (error) {
      logger.error('Analytics trackLogout failed', error);
    }
    disconnectSocket();
    try {
      await logoutService();
    } catch {
      // Best-effort; store state still resets.
    }
    // Season 3 (a guest session can carry a rank and coins): the browser's guest session goes with the member who signed out: the next visitor of this browser starts as a
    // fresh guest and can never hand this one's guest record to another account.
    const guestToken = SEASON_3_ENABLED ? peekGuestToken() : null;
    if (guestToken) retireGuestToken(guestToken);
    get().setAnonymous();
  },
}));

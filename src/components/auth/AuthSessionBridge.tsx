'use client';

import { useEffect } from 'react';
import type { AuthChangeEvent } from '@supabase/auth-js';
import { getSupabaseClient } from '@/lib/auth/supabase';
import { nudgeSocketReconnectAfterTokenRefresh } from '@/lib/realtime/socket-client';
import { useAuthStore } from '@/stores/auth.store';

export function AuthSessionBridge() {
  useEffect(() => {
    const { data } = getSupabaseClient().auth.onAuthStateChange((event: AuthChangeEvent) => {
      // "banned" is terminal. setBanned() signs the user out, which fires
      // SIGNED_OUT (and the post-OAuth session churn fires SIGNED_IN /
      // TOKEN_REFRESHED). If we let those flip the status to anonymous or
      // re-bootstrap, we get an infinite ban -> signout -> re-auth -> ban loop
      // (the screen flashes and /me is hammered). Ignore all auth events while
      // banned; only an explicit "Back to start" (setAnonymous) leaves the state.
      if (useAuthStore.getState().status === 'banned') {
        return;
      }

      if (event === 'SIGNED_OUT') {
        window.setTimeout(() => {
          // Re-check inside the deferred callback: a SIGNED_OUT queued before the
          // store became banned could otherwise still run setAnonymous() after
          // setBanned(), undoing the terminal banned state.
          if (useAuthStore.getState().status === 'banned') {
            return;
          }
          useAuthStore.getState().setAnonymous();
        }, 0);
        return;
      }

      const authState = useAuthStore.getState();
      // The in-flight bootstrap already consumes the refreshed session and
      // retries /me once. Starting another bootstrap here can loop on 401.
      if (event === 'TOKEN_REFRESHED' && authState.status === 'loading') return;
      if (event === 'TOKEN_REFRESHED' && authState.status === 'authenticated' && authState.user) {
        // If the refresh landed while the realtime socket was down (e.g. the
        // hourly token-expiry disconnect), kick a reconnect now that a fresh
        // token exists — otherwise the manager can idle in backoff while the
        // player stares at a frozen match. No-op when connected/reconnecting.
        nudgeSocketReconnectAfterTokenRefresh();
        return;
      }

      if (
        event === 'SIGNED_IN' ||
        event === 'INITIAL_SESSION' ||
        event === 'TOKEN_REFRESHED' ||
        event === 'USER_UPDATED' ||
        event === 'PASSWORD_RECOVERY'
      ) {
        window.setTimeout(() => {
          void useAuthStore.getState().bootstrap(
            // The page's own start (AppAuthGate) is usually reading the profile already.
            event === 'INITIAL_SESSION' ? { force: true, share: true } : { force: true },
          );
        }, 0);
      }
    });

    return () => {
      data.subscription.unsubscribe();
    };
  }, []);

  return null;
}

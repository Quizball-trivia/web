import { useEffect } from 'react';
import { useAuthPromptStore } from '@/stores/authPrompt.store';

// The native Supabase client alone owns the persisted refresh credential.
// The bundled screens receive a short-lived access token in memory only.
const session = () => (window.quizball.token ? { access_token: window.quizball.token } : null);
let refreshing;
export async function getSupabaseSession() {
  return session();
}
export async function getSupabaseAccessToken() {
  return window.quizball.token;
}
export async function signOutLocal() {
  window.quizball.token = null;
  window.quizball.send({ type: 'logout' });
}
export function setSupabaseSession() {
  throw Error('Use the native sign-in flow');
}
function refreshSession() {
  if (refreshing) return refreshing;
  refreshing = new Promise((resolve) => {
    const finish = (error) => {
      clearTimeout(timer);
      window.removeEventListener('quizball-session', receive);
      refreshing = undefined;
      resolve({ data: { session: session() }, error });
    };
    const receive = () => finish(null);
    const timer = setTimeout(() => finish(Error('Session refresh timed out')), 15000);
    window.addEventListener('quizball-session', receive);
    window.quizball.send({ type: 'refresh' });
  });
  return refreshing;
}
const client = {
  auth: {
    getSession: async () => ({ data: { session: session() }, error: null }),
    refreshSession,
    signOut: signOutLocal,
    onAuthStateChange(callback) {
      const receive = () => callback('TOKEN_REFRESHED', session());
      window.addEventListener('quizball-session', receive);
      return {
        data: {
          subscription: { unsubscribe: () => window.removeEventListener('quizball-session', receive) },
        },
      };
    },
  },
};
export const getSupabaseClient = () => client;

export function GuestAuthDialog() {
  const open = useAuthPromptStore((state) => state.isOpen);
  useEffect(() => {
    if (!open) return;
    useAuthPromptStore.getState().close();
    window.quizball.send({ type: 'login' });
  }, [open]);
  return null;
}

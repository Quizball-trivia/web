import { installSharing } from './share';

const supportedDuels = ['buscaminas', 'pistas', 'ultimo', 'minuto'];
// No auth values, account ids or API addresses in links or persisted page history.
const send = (payload) => window.ReactNativeWebView?.postMessage(JSON.stringify(payload));
window.startQuizball = async ({ api, supabase, site, platform, version, path, locale, token }) => {
  if (window.quizball) return;
  window.quizball = { api, supabase, site, platform, version, send, token, enabledDuels: supportedDuels.join(',') };
  // Shared repositories include browser cookies on web. The native session
  // uses only the explicit bearer or guest token, even for direct fetch calls.
  const capabilities = new AbortController();
  const timer = setTimeout(() => capabilities.abort(), 2500);
  try {
    const response = await fetch(api + '/api/v1/guest/mobile', {
      signal: capabilities.signal,
      credentials: 'omit',
    });
    if (response.ok) {
      const state = await response.json();
      window.quizball.zoneBot = state.zoneBot === true ? '1' : '0';
      window.quizball.zoneRated = state.zoneRated === true ? '1' : '0';
      window.quizball.zoneQueue = state.zoneQueue === true ? '1' : '0';
      window.quizball.isGeorgia = state.isGeorgia === true;
      // Older APIs omit enabledDuels. An explicit empty list disables all four.
      const duels = state.enabledDuels === undefined ? supportedDuels : state.enabledDuels;
      if (Array.isArray(duels)) {
        window.quizball.enabledDuels = supportedDuels.filter((id) => duels.includes(id)).join(',');
      }
      window.quizball.guestRooms = state.guestRooms;
      window.quizball.disabledRooms = Array.isArray(state.disabledRooms) ? state.disabledRooms.join(',') : '';
    }
  } catch {
    /* An older or unavailable API still allows the existing games. */
  } finally {
    clearTimeout(timer);
  }
  const request = window.fetch.bind(window);
  const apiOrigin = new URL(api).origin;
  window.fetch = (input, init) => {
    const url = input instanceof Request ? input.url : input;
    return request(
      input,
      new URL(url, location.href).origin === apiOrigin ? { ...init, credentials: 'omit' } : init,
    );
  };
  history.replaceState({ depth: 0 }, '', path || '/play');
  try {
    installSharing(window.quizball);
    const { mount } = await import('./main.jsx');
    await mount(locale);
  } catch (err) {
    console.error(err);
    send({ type: 'failed' });
  }
};
send({ type: 'ready' });

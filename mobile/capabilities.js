// The game registry reads these flags at import time. Recover a transient
// failure before loading it, without retrying an old API or rate limit.
export async function loadCapabilities(api) {
  for (let attempt = 0; attempt < 2; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2500);
    try {
      const response = await fetch(api + '/api/v1/guest/mobile', {
        signal: controller.signal,
        credentials: 'omit',
      });
      if (response.status === 404) return { legacy: true };
      if (response.ok) {
        const state = await response.json();
        if (state && typeof state === 'object' && !Array.isArray(state)) return { state };
      } else if (response.status < 500 && response.status !== 408) {
        break;
      }
    } catch {
      // A connection can drop during either fetch or body decoding.
    } finally {
      clearTimeout(timer);
    }
    if (!attempt) await new Promise((resolve) => setTimeout(resolve, 250));
  }
  return { unavailable: true };
}

// A game can build a relative link against the device origin. Never copy or
// share that private address with a second player.
export function installSharing({ site, send }) {
  if (!window.ReactNativeWebView) return;
  const publicText = (text) => String(text).replaceAll(location.origin, new URL(site).origin);
  let id = 0;
  function request(type, text) {
    const key = ++id;
    return new Promise((resolve, reject) => {
      const listener = (event) => {
        if (event.detail?.id === key) finish(event.detail.result);
      };
      function finish(result) {
        clearTimeout(timer);
        window.removeEventListener('quizball-share', listener);
        if (result === 'ok') resolve();
        else
          reject(
            new DOMException('Share not completed', result === 'cancel' ? 'AbortError' : 'NotAllowedError'),
          );
      }
      const timer = setTimeout(finish, 120000);
      window.addEventListener('quizball-share', listener);
      send({ type, id: key, text: publicText(text) });
    });
  }
  const supported = (data) => !data?.files?.length && !!(data?.url || data?.text);
  Object.defineProperties(navigator, {
    canShare: { configurable: true, value: supported },
    share: {
      configurable: true,
      value: (data) =>
        supported(data)
          ? request('share', [data.text, data.url].filter(Boolean).join('\n'))
          : Promise.reject(new TypeError('Text or link required')),
    },
    clipboard: { configurable: true, value: { writeText: (text) => request('copy', text) } },
  });
}

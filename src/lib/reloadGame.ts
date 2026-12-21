/** Static app bundles have no file for a room or duel history URL. */
export function reloadGame() {
  if (process.env.NEXT_PUBLIC_NATIVE_APP === "1") {
    const bridge = (window as Window & { quizball?: { send: (message: { type: string; path: string }) => void } }).quizball;
    if (bridge) {
      bridge.send({ type: "reload", path: window.location.pathname + window.location.search });
      return;
    }
  }
  window.location.reload();
}

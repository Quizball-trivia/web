type NativeHost = {
  quizball?: { site: string; send: (message: { type: 'external'; url: string }) => void };
};

export function shareWhatsApp(text: string) {
  const native = process.env.NEXT_PUBLIC_NATIVE_APP === '1' && (window as NativeHost).quizball;
  // The result URL is built against the WebView's private loopback server.
  // Replace that origin before encoding the message, including nested query strings.
  const message = native ? text.replaceAll(window.location.origin, new URL(native.site).origin) : text;
  const url = `https://wa.me/?text=${encodeURIComponent(message)}`;
  if (native) native.send({ type: 'external', url });
  else window.open(url, '_blank', 'noopener,noreferrer');
}

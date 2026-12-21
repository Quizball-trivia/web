import type { KeyboardEvent } from "react";

export const answerInputProps = {
  autoComplete: "off",
  autoCorrect: "off",
  spellCheck: false,
  enterKeyHint: "send",
  dir: "auto",
} as const;

// Gboard keeps a Latin word in composition even while sending it. In the
// Android WebView its explicit Send is Enter/13, while edits use code 229.
export function isAndroidSend(event: KeyboardEvent) {
  return event.key === "Enter" && event.keyCode === 13 && event.nativeEvent.isComposing &&
    (window as Window & { quizball?: { platform: string } }).quizball?.platform === "android";
}

export function composingAnswer(event: KeyboardEvent) {
  return event.keyCode === 229 || (event.nativeEvent.isComposing && !isAndroidSend(event));
}

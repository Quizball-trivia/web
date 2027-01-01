import { useEffect, useRef } from "react";

/** The ref for the button that opened an editor: the editor's own field leaves the page with it, so the keyboard goes back there. */
export function useFocusBack(editing: boolean) {
  const button = useRef<HTMLButtonElement>(null);
  const wasEditing = useRef(false);
  useEffect(() => {
    if (wasEditing.current && !editing) button.current?.focus({ preventScroll: true });
    wasEditing.current = editing;
  }, [editing]);
  return button;
}

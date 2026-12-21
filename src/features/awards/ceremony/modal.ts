'use client';

import { useEffect, useState, type RefObject } from 'react';

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * A modal dialog's focus: it moves in (the `autofocus` control, else the first one), Tab wraps inside, everything
 * outside is inert while it is open, and focus goes back to the control that opened it on close.
 */
export function useModalFocus(ref: RefObject<HTMLElement | null>, active = true) {
  // Read while rendering: an `autoFocus` control inside has already taken focus by the time effects run.
  const [before] = useState(() => (typeof document === 'undefined' ? null : document.activeElement));
  useEffect(() => {
    const el = ref.current;
    if (!active || !el) return;
    // A persistent dialog can open long after mounting. Capture the current trigger on each open,
    // using the pre-mount element only if autofocus has already moved focus into the dialog.
    const trigger = el.contains(document.activeElement) ? before : document.activeElement;
    const opener = trigger instanceof HTMLElement && trigger !== document.body && !el.contains(trigger) ? trigger : null;

    // Inert every sibling on the way up to <body>, so only the dialog's own branch stays live.
    const inerted: Element[] = [];
    for (let node: Element = el; node.parentElement && node !== document.body; node = node.parentElement) {
      for (const sib of Array.from(node.parentElement.children)) {
        if (sib === node || sib.hasAttribute('inert') || sib.tagName === 'SCRIPT' || sib.tagName === 'STYLE') continue;
        sib.setAttribute('inert', '');
        inerted.push(sib);
      }
    }

    const raf = requestAnimationFrame(() => {
      if (el.contains(document.activeElement)) return;
      (el.querySelector<HTMLElement>('[autofocus], [data-autofocus]') ?? el.querySelector<HTMLElement>(FOCUSABLE) ?? el).focus({ preventScroll: true });
    });
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Tab') return;
      const items = Array.from(el.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((n) => n.tabIndex >= 0 && n.getClientRects().length > 0);
      if (items.length === 0) {
        e.preventDefault();
        el.focus();
        return;
      }
      const [first, last] = [items[0]!, items[items.length - 1]!];
      const at = document.activeElement;
      if (e.shiftKey && (at === first || at === el || !el.contains(at))) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (at === last || !el.contains(at))) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener('keydown', onKey);
      inerted.forEach((n) => n.removeAttribute('inert'));
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    };
  }, [ref, active, before]);
}

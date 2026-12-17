'use client';

import { useLayoutEffect, useRef } from 'react';

/** Stage geometry is fixed. Wrap first, then scale only the text that exceeds
 * its box. Offset dimensions ignore the camera transforms on ancestor pins. */
export function StageLabel({ children, className }: { children: string; className: string }) {
  const box = useRef<HTMLSpanElement>(null);
  const label = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const frame = box.current;
    const text = label.current;
    if (!frame || !text) return;
    const fit = () => {
      if (!frame.clientHeight || !text.offsetHeight) return;
      const scale = Math.min(1, frame.clientHeight / text.offsetHeight);
      text.style.transform = scale < 1 ? `scale(${scale})` : '';
    };
    fit();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(fit);
    observer.observe(frame);
    observer.observe(text);
    return () => observer.disconnect();
  }, [children]);
  return (
    <span ref={box} data-stage-label="" title={children} className={`flex min-h-0 min-w-0 items-center justify-center text-center ${className}`}>
      <span ref={label} dir="auto" className="w-full whitespace-normal [overflow-wrap:anywhere]">{children}</span>
    </span>
  );
}

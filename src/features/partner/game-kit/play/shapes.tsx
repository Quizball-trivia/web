/** Paper shapes taken from the game pictures. */
export function PaperBall({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" aria-hidden className={className}>
      <circle cx="20" cy="20" r="19" fill="var(--cream)" />
      <path d="m20 12.4 7.2 5.3-2.7 8.5h-9l-2.7-8.5z" fill="var(--navy)" />
      <path d="M20 12.4V4M27.2 17.7l8-2.6M24.5 26.2l5 6.8M15.5 26.2l-5 6.8M12.8 17.7l-8-2.6" stroke="var(--navy)" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M15.4 2h9.2L20 5.4zM36.7 11.4l1.9 8.8-4.6-4zM31.4 35l-7.7 3.2 1.7-5.6zM8.6 35l7.7 3.2-1.7-5.6zM3.3 11.4 1.4 20.2l4.6-4z" fill="var(--navy)" />
    </svg>
  );
}

export function PaperCheck({ className }: { className?: string }) {
  return <svg viewBox="0 0 100 100" aria-hidden className={className}><path d="m12 54 14-15 17 17 34-42 15 13-48 58z" fill="currentColor" /></svg>;
}

export function PaperCross({ className }: { className?: string }) {
  return <svg viewBox="0 0 100 100" aria-hidden className={className}><path d="m18 32 15-15 17 18 18-18 15 15-18 18 18 17-15 16-18-19-17 19-16-16 18-17z" fill="currentColor" /></svg>;
}

export function PaperPin({ className, children }: { className?: string; children?: React.ReactNode }) {
  return (
    <span className={`relative flex ${className ?? ""}`}>
      <svg viewBox="0 0 60 76" aria-hidden className="size-full"><path d="M30 2a27 27 0 0 1 27 27c0 19-18 34-27 45C21 63 3 48 3 29A27 27 0 0 1 30 2Z" fill="currentColor" /></svg>
      <span className="absolute inset-x-0 top-0 flex h-[76%] items-center justify-center">{children}</span>
    </span>
  );
}

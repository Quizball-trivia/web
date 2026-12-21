import type { ReactNode } from "react";

export function LobbyHubLayout({
  header,
  actions,
  children,
}: {
  header: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="mx-auto w-full max-w-6xl px-3 md:px-4 lg:px-0">
      <header className="mb-4 grid gap-4 md:mb-6 md:flex md:items-center md:justify-between md:border-b md:border-white/15">
        <div className="min-w-0 border-b border-white/15 md:border-none">{header}</div>
        {actions}
      </header>
      {children}
    </div>
  );
}

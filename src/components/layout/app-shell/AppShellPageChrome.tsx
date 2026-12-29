/** The one page ground behind every AppShell layout: flat, no picture, no glow. */
export function AppShellPageChrome() {
  return <div aria-hidden="true" className="pointer-events-none fixed inset-0 bg-ground" />;
}

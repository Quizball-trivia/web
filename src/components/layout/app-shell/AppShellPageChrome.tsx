/** The one page ground behind every AppShell layout: the brand's shapes, a shade off the flat ground (owner 12-31). */
export function AppShellPageChrome() {
  return <div aria-hidden="true" className="pointer-events-none fixed inset-0 bg-ground bg-[url('/assets/backgrounds/bg-pattern-ground.webp')] bg-cover bg-center bg-no-repeat" />;
}

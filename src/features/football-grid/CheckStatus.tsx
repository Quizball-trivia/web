import { useEffect, useState } from 'react';
// Mount an empty live region first. Never announce typed text to the rival.
export function CheckStatus({ message }: { message: string }) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setReady(true), 350);
    return () => window.clearTimeout(timer);
  }, []);
  return <span className="sr-only" role="status" aria-live="polite" aria-atomic="true">{ready ? message : ''}</span>;
}

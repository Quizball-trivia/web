"use client";

/** Keeps a crash inside the advertiser site's own frame. */
export default function AdsError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="gate">
      <main className="gatebody" id="main">
        <div className="card stack account" role="alert">
          <h1 className="h2">Something went wrong</h1>
          <p className="muted">This page hit a problem on our side. Your campaigns and balance are not affected.</p>
          <div className="row"><button type="button" className="btn primary" onClick={reset}>Try again</button></div>
        </div>
      </main>
    </div>
  );
}

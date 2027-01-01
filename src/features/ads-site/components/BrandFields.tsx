"use client";

import { useRef, useState } from "react";
import type { CreativeDraft } from "../api/adsTypes";
import { readImageFile } from "./Stage";

/** "Upload a logo": reads the file in the browser, shrinks it and hands back a data URL. Nothing is sent yet. */
export function ImagePicker({ creative, onChange, addLabel, changeLabel, dark }: {
  creative: CreativeDraft; onChange: (next: CreativeDraft) => void; addLabel: string; changeLabel: string; dark?: boolean;
}) {
  const input = useRef<HTMLInputElement | null>(null);
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="stack" style={{ gap: 6 }}>
      <div className="row">
        <input
          ref={input} type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" tabIndex={-1} aria-hidden="true"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (!file) return;
            readImageFile(file).then((imageUrl) => { setError(null); onChange({ ...creative, imageUrl }); }, (reason: Error) => setError(reason.message));
          }}
        />
        <button type="button" className={dark ? "btn onink" : "btn"} onClick={() => input.current?.click()}>{creative.imageUrl ? changeLabel : addLabel}</button>
        {creative.imageUrl ? (
          <button type="button" className={dark ? "btn ghost" : "btn ghost"} style={dark ? { color: "#fff" } : undefined} onClick={() => onChange({ ...creative, imageUrl: null })}>Remove</button>
        ) : null}
      </div>
      {error ? <span className="small" role="alert" style={{ color: dark ? "#ffb4ab" : "var(--bad)" }}>{error}</span> : null}
    </div>
  );
}

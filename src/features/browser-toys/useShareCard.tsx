"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { X } from "lucide-react";
import { renderSharePicture, type SharePicture } from "./sharePicture";
import s from "./shareCard.module.css";

export interface ShareCopy { hold: string; save: string; copyLink: string; copied: string; close: string }

/**
 * The share button of a small game. The picture is made ahead, so a tap opens the phone's share window at once. Where
 * there is none (computers, the browsers inside TikTok and Instagram) the picture itself is shown, to hold and save.
 */
export function useShareCard({ make, text, name, copy }: { make: () => Promise<SharePicture>; text: string; name: string; copy: ShareCopy }): { share: () => void; sheet: ReactNode } {
  const [picture, setPicture] = useState<{ file: File; url: string } | null>(null);
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const busy = useRef(false);
  const makeRef = useRef(make);
  const close = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    let live = true;
    let url = "";
    void makeRef.current().then(renderSharePicture).then((blob) => {
      if (!live || !blob) return;
      url = URL.createObjectURL(blob);
      setPicture({ file: new File([blob], `${name}.jpg`, { type: "image/jpeg" }), url });
    }).catch(() => undefined);
    return () => { live = false; if (url) URL.revokeObjectURL(url); };
  }, [name]);
  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement as HTMLElement | null;
    close.current?.focus();
    // Back closes the picture, not the game under it.
    window.history.pushState({ ...window.history.state, sheet: true }, "");
    const back = () => { if (!window.history.state?.sheet) setOpen(false); };
    window.addEventListener("popstate", back);
    return () => { window.removeEventListener("popstate", back); opener?.focus(); };
  }, [open]);

  const share = useCallback(() => {
    if (busy.current) return;
    const data = picture && navigator.canShare?.({ files: [picture.file] }) ? { files: [picture.file], text } : null;
    if (!data) { setOpen(true); return; }
    busy.current = true;
    navigator.share(data)
      // Closed by the player is fine; anything else gets the picture to save.
      .catch((error: unknown) => { if ((error as { name?: string } | null)?.name !== "AbortError") setOpen(true); })
      .finally(() => { busy.current = false; });
  }, [picture, text]);

  const sheet = open && (
    <div className={s.sheet} role="dialog" aria-modal="true" aria-label={copy.hold}>
      <button ref={close} type="button" className={s.close} aria-label={copy.close} onClick={() => window.history.back()}><X aria-hidden /></button>
      {/* eslint-disable-next-line @next/next/no-img-element -- Made in this browser a moment ago. */}
      {picture && <img src={picture.url} alt={text} />}
      <p>{picture ? copy.hold : text}</p>
      <div>
        {picture && <a href={picture.url} download={picture.file.name}>{copy.save}</a>}
        <button type="button" onClick={() => void Promise.resolve(navigator.clipboard?.writeText(text)).then(() => setCopied(Boolean(navigator.clipboard))).catch(() => undefined)}>{copied ? copy.copied : copy.copyLink}</button>
      </div>
      <output>{text}</output>
    </div>
  );
  return { share, sheet };
}

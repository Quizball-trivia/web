"use client";

import { notFound, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useState } from "react";
import { RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";

const PHONE = { w: 390, h: 844 };
const DESKTOP = { w: 1440, h: 900 };
const PRESETS = [
  { name: "Sky Shot", path: "/sky-shot" },
  { name: "Sky Shot lab", path: "/dev/sky-shot" },
  { name: "3D game lab", path: "/dev/game-lab" },
  { name: "Profile", path: "/profile" },
];

function Frame({ label, path, size, scale, reloadKey }: { label: string; path: string; size: { w: number; h: number }; scale: number; reloadKey: number }) {
  return (
    <figure className="flex flex-col items-center gap-2">
      <figcaption className="text-xs font-bold text-white/60">
        {label} · {size.w}×{size.h}
        {scale < 1 && ` · shown at ${Math.round(scale * 100)}%`}
      </figcaption>
      <div className="overflow-hidden rounded-[22px] border-4 border-white/15 bg-black" style={{ width: size.w * scale + 8, height: size.h * scale + 8 }}>
        <iframe
          key={reloadKey}
          title={label}
          src={path}
          className="origin-top-left border-0"
          style={{ width: size.w, height: size.h, transform: `scale(${scale})` }}
        />
      </div>
    </figure>
  );
}

/**
 * Any page as a phone and a desktop side by side (development only), both playable: same origin, so they share the
 * sign-in. `?path=/sky-shot`.
 */
function Devices() {
  const params = useSearchParams();
  const router = useRouter();
  const path = params.get("path") ?? "/sky-shot";
  const [draft, setDraft] = useState(path);
  const [reloadKey, setReloadKey] = useState(0);
  const [width, setWidth] = useState(0);
  const measure = useCallback((node: HTMLDivElement | null) => {
    if (!node) return;
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  const go = (next: string) => {
    setDraft(next);
    router.replace(`/dev/devices?path=${encodeURIComponent(next)}`);
  };
  // The phone stays full size; the desktop takes the rest of the row.
  const desktopScale = width ? Math.min(1, Math.max(0.3, (width - PHONE.w - 64) / DESKTOP.w)) : 0.5;

  return (
    <main className="min-h-dvh bg-surface-page p-4 text-white">
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {PRESETS.map((p) => (
          <button key={p.path} type="button" onClick={() => go(p.path)} className={cn("h-9 rounded-full px-3 text-xs font-bold", p.path === path ? "bg-brand-yellow text-black" : "bg-white/10 hover:bg-white/20")}>
            {p.name}
          </button>
        ))}
        <form
          className="flex items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (draft.startsWith("/")) go(draft);
          }}
        >
          <input value={draft} onChange={(e) => setDraft(e.target.value)} className="h-9 w-56 rounded-full bg-white/10 px-3 text-xs font-semibold outline-none" aria-label="Path" />
        </form>
        <button type="button" onClick={() => setReloadKey((k) => k + 1)} className="flex h-9 items-center gap-1 rounded-full bg-white/10 px-3 text-xs font-bold hover:bg-white/20">
          <RotateCcw className="size-3.5" /> Reload both
        </button>
      </div>
      <div ref={measure} className="flex flex-wrap items-start gap-8">
        <Frame label="Phone" path={path} size={PHONE} scale={1} reloadKey={reloadKey} />
        <Frame label="Desktop" path={path} size={DESKTOP} scale={desktopScale} reloadKey={reloadKey} />
      </div>
    </main>
  );
}

export default function DevicesPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <Suspense>
      <Devices />
    </Suspense>
  );
}

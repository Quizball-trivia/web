"use client";

import Link from "next/link";
import { notFound } from "next/navigation";
import { useState } from "react";

import { PackFront, PACK_KINDS } from "@/features/stickers/PackFront";
import { PackOpening } from "@/features/stickers/PackOpening";
import { PaniniMoment, paniniDemoOn, setPaniniDemo } from "@/features/stickers/PaniniMoment";
import { SwapDesk } from "@/features/stickers/SwapDesk";
import { useStickerAlbum } from "@/features/stickers/stickers.api";
import { SEASON_3_ENABLED } from "@/lib/config";
import { useAuthStore } from "@/stores/auth.store";

const BTN = "h-12 w-full rounded-[12px] font-bold uppercase disabled:opacity-40";

/** /dev/panini (local only): everything Panini in one place to try by hand, on the signed-in test player's real album. */
export default function PaniniDevPage() {
  if (process.env.NODE_ENV === "production") notFound();
  const user = useAuthStore((s) => (s.status === "authenticated" ? s.user : null));
  const album = useStickerAlbum(SEASON_3_ENABLED);
  const [swap, setSwap] = useState(false);
  const [moment, setMoment] = useState(0);
  const [pack, setPack] = useState(false);
  const [preview, setPreview] = useState(paniniDemoOn);
  if (!SEASON_3_ENABLED) return null;
  const d = album.data;
  return (
    <div className="flex min-h-dvh justify-center bg-surface-page p-4 font-poppins text-white">
      <div className="w-full max-w-[640px] space-y-3 py-6">
        <h1 className="text-[22px] font-extrabold uppercase">Shmanini · test page</h1>
        {!user && <p className="rounded-[12px] bg-white/[0.06] p-3 text-[14px]">Sign in first: <Link className="text-brand-yellow underline" href="/dev/local-login">/dev/local-login</Link> (Rival Three has 7 spares, Nika Test 30).</p>}
        {user && d && (
          <div className="rounded-[14px] bg-white/[0.06] p-4 text-[14px]" data-dev-panini-state>
            <div className="font-bold">{user.nickname ?? "You"}</div>
            <div className="text-white/70">{d.have} / {d.total} cards · <b className="text-white">{d.spares} spares</b> · {d.unopened.length} packs to open</div>
            <div className="mt-1 text-[12px] text-white/50">Swap price: {d.swapCost.base} spares for a normal card, {d.swapCost.shiny} for a shiny.</div>
          </div>
        )}
        <button type="button" disabled={!d} onClick={() => setSwap(true)} className={`${BTN} bg-brand-yellow text-black`} data-dev-swap>1 · Open the Swap Desk</button>
        <button type="button" disabled={!d?.unopened.length} onClick={() => setPack(true)} className={`${BTN} bg-white/10`} data-dev-pack>2 · Open a pack{d ? ` (${d.unopened.length} waiting)` : ""}</button>
        <button type="button" disabled={!d} onClick={() => setMoment((n) => n + 1)} className={`${BTN} bg-white/10`} data-dev-moment>3 · Play the after-game card</button>
        <Link href="/stickers" className={`${BTN} flex items-center justify-center bg-white/10`}>4 · Open the album</Link>
        <button type="button" onClick={() => { setPaniniDemo(!preview); setPreview(!preview); }} className={`${BTN} ${preview ? "bg-brand-green" : "bg-white/10"}`} data-dev-preview>
          5 · Card after every real game: {preview ? "ON" : "OFF"}
        </button>
        <div className="grid grid-cols-2 gap-3 pt-3 sm:grid-cols-4" data-dev-packs>
          {PACK_KINDS.map((k) => <PackFront key={k} kind={k} className="aspect-[5/7] w-full" />)}
        </div>
        <p className="text-[12px] text-white/50">5 shows a preview card after any game you finish, so you can see it on each game&apos;s result screen. Nothing on this page is in production builds.</p>
      </div>
      {swap && d && <SwapDesk data={d} onClose={() => setSwap(false)} />}
      {pack && d?.unopened[0] && <PackOpening grant={d.unopened[0]} queue={d.unopened.slice(1)} onClose={() => setPack(false)} />}
      {moment > 0 && <PaniniMoment key={moment} forcePreview onClose={() => setMoment(0)} />}
    </div>
  );
}

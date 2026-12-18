"use client";

import { useStickerAlbum } from "@/features/stickers/stickers.api";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";

import { useLocale } from "@/contexts/LocaleContext";
import { AlbumBrowser, AlbumHeader, usePlayerAlbum } from "@/features/profile/season3/collection/album";
import { useAuthStore } from "@/stores/auth.store";

/** /stickers: the same Panini album as the profile, for the signed-in player (packs to open, counts, swaps). */
export function PaniniAlbumPage() {
  const { t } = useLocale();
  const user = useAuthStore((s) => (s.status === "authenticated" ? s.user : null));
  const query = useStickerAlbum(process.env.NEXT_PUBLIC_NATIVE_APP === "1" && !!user);
  const album = usePlayerAlbum(user?.id ?? "", user?.country ?? null);
  return (
    <div className="mx-auto max-w-5xl px-4 pb-16 pt-4 font-poppins text-white md:px-0 md:pt-8" data-panini-album>
      <Link href="/store#stickers" className="mb-4 inline-flex items-center gap-1 rounded-full bg-white/[0.06] px-3 py-1.5 text-[12px] font-bold uppercase tracking-wide text-white/70 hover:bg-white/10">
        <ChevronLeft className="size-4" aria-hidden />{t("stickers.backToStore")}
      </Link>
      {album ? (
        <>
          <AlbumHeader album={album} as="h2" />
          <AlbumBrowser album={album} className="mt-5" />
        </>
      ) : process.env.NEXT_PUBLIC_NATIVE_APP === "1" && user && !query.isLoading ? (
        <button type="button" className="block rounded-xl bg-white/10 p-4" onClick={() => void query.refetch()}>
          {t("common.tryAgain")}
        </button>
      ) : (
        <p className="mt-6 text-white/60">{t("common.loading")}</p>
      )}
    </div>
  );
}

"use client";

import { useRouter } from "next/navigation";
import { useLocale } from "@/contexts/LocaleContext";
import { OTHER_MATCH_COPY } from "../otherMatch.copy";

/** A room that cannot be entered (or opened) yet: Play shows the way back into the running match. */
export function OtherMatchScreen() {
  const router = useRouter();
  const { t, locale } = useLocale();
  const copy = OTHER_MATCH_COPY[locale];
  return (
    <div className="container mx-auto max-w-5xl px-3 py-6 lg:px-0">
      <div className="flex min-h-[420px] flex-col items-center justify-center gap-5 rounded-xl bg-line/30 px-6 text-center font-poppins">
        <div className="space-y-2">
          <h1 className="text-2xl font-bold text-white">{copy.title}</h1>
          <p className="max-w-sm text-sm text-white/70">{copy.body}</p>
        </div>
        <button
          type="button"
          onClick={() => router.push("/play")}
          className="flex h-12 items-center justify-center rounded-xl bg-raised px-5 text-sm font-bold text-white transition-all hover:bg-line active:scale-[0.98]"
        >
          {t("matchmaking.backToPlay")}
        </button>
      </div>
    </div>
  );
}

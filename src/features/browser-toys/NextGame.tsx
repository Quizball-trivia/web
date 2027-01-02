"use client";

import Link from "next/link";
import { Play } from "lucide-react";
import { PlayNowLink } from "@/features/marketing/public/PlayNowLink";
import { trackPlayNowClick } from "@/lib/analytics/public-games.analytics";
import { useAuthStore } from "@/stores/auth.store";
import s from "./nextGame.module.css";

/**
 * The way from a small game into a real one: a question, one big button, and that it needs no account. `modeId` is the
 * small game's, so the clicks count for it. `match`: straight into a live match (a visitor gets a guest session first).
 */
export function NextGame({ line, button, note, modeId, locale, to }: {
  line: string; button: string; note: string; modeId: string; locale: string; to: { match: { guest: string | null; member: string } } | { page: string };
}) {
  const access = useAuthStore((state) => (state.status === "authenticated" ? "member" : "guest"));
  return (
    <aside className={s.next} data-next-game={modeId}>
      <p>{line}</p>
      {"match" in to
        ? <PlayNowLink modeId={modeId} locale={locale} guestHref={to.match.guest} memberHref={to.match.member} className={s.button}>{button}</PlayNowLink>
        : <Link href={to.page} className={s.button} onClick={() => trackPlayNowClick({ modeId, access, destination: to.page })}><Play aria-hidden className="size-5" /> {button}</Link>}
      <small>{note}</small>
    </aside>
  );
}

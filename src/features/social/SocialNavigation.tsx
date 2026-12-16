"use client";

import Link from "next/link";
import { Globe2, Users } from "lucide-react";
import { useLocale } from "@/contexts/LocaleContext";

const sections = [
  { id: "rooms", href: "/play/friend", label: "navigation.lobbies", icon: Globe2 },
  { id: "friends", href: "/social#friends", label: "socialScreen.friends", icon: Users },
] as const;

type Props = {
  active: (typeof sections)[number]["id"];
  incomingCount: number;
};

export function SocialNavigation({ active, incomingCount }: Props) {
  const { t } = useLocale();
  return (
    <>
      <h1 className="sr-only">{t(active === "rooms" ? "navigation.lobbies" : "socialScreen.friends")}</h1>
      <nav
        aria-label={t("navigation.lobbies")}
        className="grid min-w-0 grid-cols-2 gap-2 font-poppins md:w-[22rem] md:shrink-0"
      >
        {sections.map(({ id, href, label, icon: Icon }) => (
          <Link
            key={id}
            href={href}
            aria-current={active === id ? "page" : undefined}
            className="relative flex min-h-14 min-w-0 items-center justify-center gap-2 px-1 py-3 text-sm font-bold uppercase text-white/60 transition-colors after:absolute after:inset-x-0 after:bottom-0 after:h-1 after:rounded-t-full hover:text-white focus-visible:outline-brand-yellow aria-[current=page]:text-white aria-[current=page]:after:bg-brand-yellow sm:text-base md:min-h-20"
          >
            <Icon
              aria-hidden
              className={active === id ? "size-5 shrink-0 text-brand-yellow" : "size-5 shrink-0"}
            />
            <span className="min-w-0 [overflow-wrap:anywhere]">{t(label)}</span>
            {id === "friends" && incomingCount > 0 && (
              <span className="shrink-0 rounded-full bg-brand-red px-1.5 text-[11px] leading-5 text-white">
                {incomingCount > 99 ? "99+" : incomingCount}
              </span>
            )}
          </Link>
        ))}
      </nav>
    </>
  );
}

"use client";

import { CountryFlag } from "@/components/CountryFlag";
import { useLocale } from "@/contexts/LocaleContext";
import type { MessageKey } from "@/lib/i18n/messages";
import { cn } from "@/lib/utils";
import { H } from "./ChestContents";
import { fanClubName, placeName } from "./fanKitLook";
import { repick, shirtsWithPick, type FanKitContents, type FanKitShirt } from "./realMoney";

const ERA_KEY: Record<FanKitShirt["options"][number]["era"], MessageKey> = { current: "store.rm.fan.current", alt: "store.rm.fan.home", retro: "store.rm.fan.retro" };

interface Tile { slug: string; asset: string; text: string; code: string | null; owned: boolean }

/** Shirts side by side: versions to pick one of (`pick`), or shirts that all come with the kit, to look at. */
function ShirtRow({ title, note, code, tiles, active, pick, disabled, onTap }: {
  title: string; note?: string; code?: string | null; tiles: Tile[]; active: string | null; pick: boolean; disabled: boolean; onTap: (slug: string) => void;
}) {
  const { t } = useLocale();
  return (
    <div data-fan-row={pick ? "pick" : "all"}>
      <div className="flex flex-wrap items-center gap-1.5 text-[11px] uppercase tracking-[0.08em] text-white/55" style={H}>
        {title}{code && <CountryFlag code={code} className="text-[12px]" />}{note && <span className="text-brand-yellow">· {note}</span>}
      </div>
      <div className="mt-2 grid gap-2" style={{ gridTemplateColumns: `repeat(${tiles.length}, minmax(0, 1fr))` }} {...(pick ? { role: "radiogroup", "aria-label": title } : {})}>
        {tiles.map((tile) => {
          const on = active === tile.slug;
          return (
            <button key={tile.slug} type="button" disabled={disabled} onClick={() => onTap(tile.slug)} data-fan-shirt={tile.slug}
              {...(pick ? { role: "radio", "aria-checked": on } : { "aria-pressed": on })}
              className={cn("flex min-w-0 flex-col items-center rounded-[12px] border-2 px-1 py-2 text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60",
                on ? "bg-white/10" : "bg-white/[0.04] hover:bg-white/10", on && pick ? "border-brand-yellow" : on ? "border-white/40" : "border-transparent")}>
              {/* eslint-disable-next-line @next/next/no-img-element -- flat jersey art, as the store shows it. */}
              <img src={tile.asset} alt="" draggable={false} className="aspect-[708/606] w-[84%] max-w-[150px] object-contain" />
              <span className={cn("mt-1.5 flex max-w-full items-center gap-1 text-[10px] uppercase leading-tight text-white/75 sm:text-[11px]", tiles.length > 3 && "flex-col")} style={{ ...H, lineHeight: 1.15 }}>
                {tile.code && <CountryFlag code={tile.code} className="shrink-0 text-[11px]" />}<span>{tile.text}</span>
              </span>
              {tile.owned && <span className="mt-1 text-[10px] uppercase text-brand-yellow" style={H} data-fan-owned>{t("store.owned")}</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** A Fan Kit's shirts: a version to pick for each that has several, then the ones that simply come with it. `looked`: the line on show. */
export function FanKitPicks({ kit, choice, looked, disabled = false, onChoice, onLook }: {
  kit: FanKitContents; choice: string | null; looked: string | null; disabled?: boolean; onChoice: (choice: string) => void; onLook: (slug: string) => void;
}) {
  const { t, locale } = useLocale();
  const given = shirtsWithPick(kit, choice);
  const several = kit.shirts.filter((shirt) => shirt.options.length > 1);
  const fixed = kit.shirts.filter((shirt) => shirt.options.length === 1);
  const first = fixed[0];
  return (
    <div className="mt-5 space-y-4 empty:hidden">
      {several.map((shirt) => (
        <ShirtRow key={shirt.key} pick disabled={disabled} code={shirt.code}
          title={`${t(shirt.kind === "club" ? "store.rm.fan.clubJersey" : "store.rm.fan.nationJersey")} · ${shirt.code ? placeName(shirt.code, t, locale) : kit.club ? fanClubName(kit.club) : ""}`}
          tiles={shirt.options.map(({ era, line, owned }) => ({ slug: line.slug, asset: line.kind === "jersey" ? line.asset : "", text: t(ERA_KEY[era]), code: null, owned }))}
          active={given[kit.shirts.indexOf(shirt)]!.line.slug}
          onTap={(slug) => { if (choice) onChoice(repick(shirt, choice, slug)); onLook(slug); }} />
      ))}
      {fixed.length > 1 && (
        <ShirtRow pick={false} disabled={disabled} note={t("store.rm.fan.allIncluded")} active={looked}
          title={t(first!.kind === "club" ? "store.rm.fan.clubJersey" : first!.kind === "nation" ? "store.rm.fan.nationJerseys" : "store.rm.fan.classics")}
          tiles={fixed.map((shirt) => {
            const { era, line, owned } = shirt.options[0]!;
            // Several countries: whose each is. Several versions of one: which.
            const byPlace = shirt.code !== null && fixed.some((other) => other.code !== shirt.code);
            return { slug: line.slug, asset: line.kind === "jersey" ? line.asset : "", text: byPlace ? placeName(shirt.code!, t, locale) : t(ERA_KEY[era]), code: byPlace ? shirt.code : null, owned };
          })}
          onTap={onLook} />
      )}
    </div>
  );
}

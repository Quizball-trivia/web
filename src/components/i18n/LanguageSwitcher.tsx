"use client";

import type React from "react";
import { useEffect, useRef, useState } from "react";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Check, ChevronDown } from "lucide-react";
import { useLocale } from "@/contexts/LocaleContext";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { HTML_LANG, LOCALES as LOCALE_CODES, isLocale, type Locale } from "@/lib/i18n/locale";
import { LOCALES as LOCALE_OPTIONS } from "@/lib/i18n/locale-config";
import { cn } from "@/lib/utils";
import { LanguageFlag } from "./LanguageFlag";
import { loadLanguageHref, peekLanguageHref } from "./languageHref";
import { storage, STORAGE_KEYS } from "@/utils/storage";
import { clearSignupLocale } from "@/lib/i18n/signupLocale";

interface LanguageSwitcherProps {
  // Server-rendered fallback locale used on the very first paint. After
  // mount the component derives the active locale from usePathname() so
  // the active highlight follows client-side navigation without forcing
  // the root layout to re-render.
  locale: Locale;
  className?: string;
  locales?: readonly Locale[];
  /** Also called with the chosen locale (signed-in users persist it on the profile). */
  onSelect?: (locale: Locale) => void;
  /** Internal deferred-shell intent; defaults preserve the original widget. */
  initialOpen?: boolean;
  onMenuFocusCapture?: React.FocusEventHandler<HTMLDivElement>;
}

const OPTIONS_BY_CODE = Object.fromEntries(
  LOCALE_OPTIONS.map((option) => [option.code, option]),
) as Record<Locale, (typeof LOCALE_OPTIONS)[number]>;

// The menu item's own focus colours would turn the label dark on the dark menu.
const ITEM_CLASS = "flex h-11 w-full items-center gap-2 rounded-[12px] px-2 text-left text-white outline-none transition-colors hover:bg-white/10 focus:bg-white/10 focus:!text-white focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/80";
const ACTIVE_CLASS = "bg-brand-blue hover:bg-brand-blue focus:!bg-brand-blue";

function ItemBody({ option, active }: { option: (typeof LOCALE_OPTIONS)[number]; active: boolean }) {
  return (
    <>
      <LanguageFlag code={option.countryCode} className="w-6 rounded-[3px] shadow-[0_0_0_1px_rgba(255,255,255,0.14)]" />
      <span className="min-w-0 flex-1 text-[13px] font-bold leading-tight">{option.nativeName}</span>
      {active ? <Check className="size-4 shrink-0 text-brand-yellow max-[359px]:hidden" aria-hidden /> : null}
    </>
  );
}

/** Left/Right step between the two columns; Radix handles Up/Down. */
function moveAcross(event: React.KeyboardEvent<HTMLDivElement>, rows: number, rtl: boolean) {
  if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
  if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
  const items = [...event.currentTarget.querySelectorAll<HTMLElement>('[role="menuitem"]')];
  const current = items.indexOf(document.activeElement as HTMLElement);
  if (current === -1) return;
  const forward = (event.key === "ArrowRight") !== rtl;
  event.preventDefault();
  items[current + (forward ? rows : -rows)]?.focus();
}

/** The dropdown chrome shared by both switchers; `renderItem` supplies the link or button per locale. */
function LanguageMenu({ activeLocale, locales, className, renderItem, open, onOpenChange, onMenuFocusCapture, onIntent, variant = "flag", disabled }: {
  activeLocale: Locale;
  locales: readonly Locale[];
  className?: string;
  renderItem: (code: Locale, option: (typeof LOCALE_OPTIONS)[number], active: boolean) => React.ReactNode;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onMenuFocusCapture?: React.FocusEventHandler<HTMLDivElement>;
  /** The visitor is about to open the menu (pointer or focus on its button). */
  onIntent?: () => void;
  /** "field": flag + native name + chevron, for a settings row. */
  variant?: "flag" | "field";
  disabled?: boolean;
}) {
  const activeOption = OPTIONS_BY_CODE[activeLocale];
  const { t } = useLocale();
  // Accessible name in the active locale, naming the language the way its speakers do.
  const label = t("languageSwitcher.chooseLanguage", { language: activeOption.nativeName });
  const rtl = activeLocale === "ar";
  const twoColumns = locales.length > 6;
  const rows = Math.ceil(locales.length / 2);
  // While disabled the trigger stays focusable (focus returns to it after a pick) but the menu won't open.
  return (
    <DropdownMenu dir={rtl ? "rtl" : "ltr"} open={open} onOpenChange={(next) => onOpenChange(next && !disabled)}>
      <DropdownMenuTrigger asChild onPointerEnter={onIntent} onFocus={onIntent}>
        {variant === "field" ? (
          <button
            type="button"
            aria-label={label}
            aria-disabled={disabled || undefined}
            data-language-field
            className={cn(
              "inline-flex h-8 min-w-0 items-center gap-2 rounded-[10px] bg-white/[0.06] pl-2.5 pr-2 font-poppins text-[12px] font-semibold text-white outline-none transition-colors hover:bg-white/[0.1] focus-visible:ring-2 focus-visible:ring-brand-yellow/60 aria-disabled:opacity-50 data-[state=open]:bg-white/[0.1]",
              className,
            )}
          >
            <LanguageFlag code={activeOption.countryCode} className="w-5 rounded-[2px]" />
            <span lang={activeLocale} className="truncate">{activeOption.nativeName}</span>
            <ChevronDown className="size-3.5 shrink-0 text-white/50" aria-hidden />
          </button>
        ) : (
          <button
            type="button"
            aria-label={label}
            title={activeOption.nativeName}
            aria-disabled={disabled || undefined}
            className={cn(
              // Flag only, no card: the language name lives in the tooltip and the accessible name (owner, 2026-09-18).
              "group inline-flex size-10 items-center justify-center rounded-full bg-transparent text-white outline-none transition-colors hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-brand-yellow/60 data-[state=open]:bg-white/10",
              className,
            )}
          >
            <LanguageFlag code={activeOption.countryCode} className="w-7 rounded-[3px]" />
          </button>
        )}
      </DropdownMenuTrigger>

      <DropdownMenuContent
        onFocusCapture={onMenuFocusCapture}
        align="end"
        sideOffset={8}
        collisionPadding={8}
        className={cn("max-w-[calc(100vw-1rem)] rounded-[18px] border-0 bg-black/90 p-2 font-poppins text-white shadow-[0_12px_40px_rgba(0,0,0,0.35)] backdrop-blur-md", twoColumns ? "w-[360px]" : "w-52")}
      >
        <DropdownMenuLabel className="px-2.5 pb-1.5 pt-1 text-[10px] font-black uppercase tracking-[0.18em] text-white/45">{t("languageSwitcher.title")}</DropdownMenuLabel>
        <div
          data-language-list
          onKeyDown={twoColumns ? (event) => moveAcross(event, rows, rtl) : undefined}
          className={cn("grid gap-0.5", twoColumns && "grid-flow-col grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]")}
          style={twoColumns ? { gridTemplateRows: `repeat(${rows}, auto)` } : undefined}
        >
          {locales.map((code) => renderItem(code, OPTIONS_BY_CODE[code], code === activeLocale))}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Public pages: each language is a link to the localized URL. Reads the URL, so mount it under Suspense. */
export function LanguageSwitcher({ locale, className, locales = LOCALE_CODES, onSelect, initialOpen, onMenuFocusCapture }: LanguageSwitcherProps) {
  const pathname = usePathname() ?? `/${locale}`;
  const searchParams = useSearchParams();
  const queryString = searchParams.toString();
  const firstSegment = pathname.split("/").filter(Boolean)[0];
  const activeLocale: Locale = isLocale(firstSegment) ? firstSegment : locale;
  const router = useRouter();
  const [open, setOpen] = useState(initialOpen ?? false);
  const page = `${pathname}?${queryString}`;
  const [ready, setReady] = useState(() => !!peekLanguageHref());
  const [waiting, setWaiting] = useState<string | null>(null);
  const languageHref = ready ? peekLanguageHref() : undefined;
  const earlyPick = useRef<object | null>(null);
  const prepare = () => { void loadLanguageHref().then(() => setReady(true)).catch(() => {}); };
  const cancelEarlyPick = () => { earlyPick.current = null; setWaiting(null); };

  useEffect(() => {
    if (initialOpen) void loadLanguageHref().then(() => setReady(true)).catch(() => {});
  }, [initialOpen]);
  // Leaving the page drops a pick that is still waiting.
  useEffect(() => () => { earlyPick.current = null; setWaiting(null); }, [page]);

  // An explicit choice: persisted so leaving the localized pages (creating a room, opening a game)
  // keeps this language instead of falling back to an earlier inferred one.
  const choose = (code: Locale) => { storage.set(STORAGE_KEYS.LOCALE, code); clearSignupLocale(); onSelect?.(code); };

  /** Picked before the page addresses loaded: go as soon as they do, or to that language's home page if they can't. */
  const pickEarly = (event: React.MouseEvent, code: Locale) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const pick = {};
    earlyPick.current = pick;
    setWaiting(`${code} ${page}`);
    void loadLanguageHref().catch(() => undefined).then((toHref) => {
      if (earlyPick.current !== pick) return;
      cancelEarlyPick();
      choose(code);
      if (!toHref) { window.location.assign(`/${code}`); return; }
      // Inside the app, not a reload: a reload could cut off saving the choice to the account.
      setReady(true);
      setOpen(false);
      router.push(toHref(pathname, queryString, code));
    });
  };

  return (
    <LanguageMenu
      activeLocale={activeLocale}
      locales={locales}
      className={className}
      open={open}
      onMenuFocusCapture={onMenuFocusCapture}
      onIntent={prepare}
      onOpenChange={(next) => { setOpen(next); if (next) prepare(); else cancelEarlyPick(); }}
      renderItem={(code, option, active) => (
        <DropdownMenuItem key={code} asChild className="p-0 focus:bg-transparent">
          <Link
            href={languageHref ? languageHref(pathname, queryString, code) : `/${code}`}
            prefetch={false}
            hrefLang={HTML_LANG[code]}
            lang={HTML_LANG[code]}
            onClick={(event) => { if (languageHref) choose(code); else pickEarly(event, code); }}
            aria-current={active ? "page" : undefined}
            aria-busy={waiting === `${code} ${page}` || undefined}
            className={cn(ITEM_CLASS, "aria-busy:animate-pulse", active && ACTIVE_CLASS)}
          >
            <ItemBody option={option} active={active} />
          </Link>
        </DropdownMenuItem>
      )}
    />
  );
}

/** Signed-in app: pick a language in place (no navigation); the caller switches the UI and saves the preference. */
export function InPlaceLanguageSwitcher({ locale, onSelect, className, locales = LOCALE_CODES, variant, disabled }: {
  locale: Locale;
  onSelect: (locale: Locale) => void;
  className?: string;
  locales?: readonly Locale[];
  variant?: "flag" | "field";
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  return (
    <LanguageMenu
      open={open}
      onOpenChange={setOpen}
      activeLocale={locale}
      locales={locales}
      className={className}
      variant={variant}
      disabled={disabled}
      renderItem={(code, option, active) => (
        <DropdownMenuItem key={code} asChild className="p-0 focus:bg-transparent"><button
          type="button"
          lang={code}
          onClick={() => onSelect(code)}
          aria-current={active ? "true" : undefined}
          className={cn(ITEM_CLASS, active && ACTIVE_CLASS)}
        >
          <ItemBody option={option} active={active} />
        </button></DropdownMenuItem>
      )}
    />
  );
}

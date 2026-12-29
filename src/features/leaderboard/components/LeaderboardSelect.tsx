"use client";

import type { LucideIcon } from "lucide-react";
import { Check, ChevronDown } from "lucide-react";
import { useState } from "react";

import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

export interface LeaderboardSelectOption<T extends string> {
  value: T;
  label: string;
  /** Shown instead of `label` on phones when the select fills a narrow slot ("S3" for "Season 3"). */
  shortLabel?: string;
  /** Optional leading glyph for the row (e.g. a trophy on finished seasons). */
  icon?: LucideIcon;
}

interface LeaderboardSelectProps<T extends string> {
  /** Tiny uppercase label above the value, e.g. "SEASON". */
  eyebrow: string;
  icon: LucideIcon;
  options: LeaderboardSelectOption<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
  /** Event mode swaps brand orange for the Betsson accent. */
  accentHex?: string;
  /** Fills its slot (beside the board card) instead of sitting at its own height. */
  fill?: boolean;
}

export function LeaderboardSelect<T extends string>({
  eyebrow,
  icon: Icon,
  options,
  value,
  onChange,
  ariaLabel,
  accentHex,
  fill = false,
}: LeaderboardSelectProps<T>) {
  const [open, setOpen] = useState(false);
  const selected = options.find((option) => option.value === value) ?? options[0];

  const accent = accentHex ?? "var(--color-white)";

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={ariaLabel}
          aria-haspopup="listbox"
          aria-expanded={open}
          className={cn(
            "flex min-w-0 items-center gap-2 rounded-lg bg-surface px-2.5 text-left transition-colors hover:bg-raised focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70",
            fill ? "size-full rounded-xl max-sm:gap-1 max-sm:px-1.5" : "h-11",
          )}
        >
          <Icon className={cn("size-3.5 shrink-0", fill && "max-sm:hidden")} aria-hidden style={{ color: accent }} />
          <span className={cn("min-w-0 leading-none", fill && "flex-1")}>
            <span className="block text-xs leading-tight [overflow-wrap:anywhere] font-black text-white/70">
              {eyebrow}
            </span>
            <span className="mt-0.5 block truncate text-xs font-black text-white">
              {fill && selected?.shortLabel ? (
                <>
                  <span className="sm:hidden">{selected.shortLabel}</span>
                  <span className="max-sm:hidden">{selected.label}</span>
                </>
              ) : selected?.label}
            </span>
          </span>
          <ChevronDown
            className={cn(
              "size-3.5 shrink-0 text-white/70 transition-transform",
              open && "rotate-180",
            )}
            aria-hidden
          />
        </button>
      </PopoverTrigger>

      <PopoverContent
        align="end"
        sideOffset={6}
        role="listbox"
        aria-label={ariaLabel}
        className="w-[190px] overflow-hidden rounded-xl border border-line bg-popover p-1 font-fun"
      >
        {options.map((option) => {
          const isActive = option.value === value;
          const RowIcon = option.icon;
          return (
            <button
              key={option.value}
              type="button"
              role="option"
              aria-selected={isActive}
              onClick={() => {
                onChange(option.value);
                setOpen(false);
              }}
              className={cn(
                "relative flex w-full items-center gap-2 rounded-lg py-2 pl-3 pr-2 text-left text-xs font-black transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70",
                isActive ? "text-white" : "text-white/70 hover:bg-line/30 hover:text-white",
              )}
              style={isActive ? { backgroundColor: `color-mix(in srgb, ${accent} 18%, transparent)` } : undefined}
            >
              {isActive && (
                <span
                  aria-hidden
                  className="absolute inset-y-1 left-0 w-[3px] rounded-full"
                  style={{ backgroundColor: accent }}
                />
              )}
              {RowIcon && <RowIcon className="size-3 shrink-0 text-white/70" aria-hidden />}
              <span className="min-w-0 flex-1 truncate">{option.label}</span>
              {isActive && <Check className="size-3.5 shrink-0" aria-hidden style={{ color: accent }} />}
            </button>
          );
        })}
      </PopoverContent>
    </Popover>
  );
}

"use client";

import { Check, Equal, Minus, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Chips } from "@/features/wordgames/ui";
import { wordSharedCopy } from "@/features/wordgames/copy";
import { labelColon } from "@/lib/i18n/typography";
import type { ReviewRow } from "./reviewRows";
import { reviewCopy } from "./review.copy";
import { ReportRow } from "@/features/report";

const MARK = {
  me: { Icon: Check, tone: "bg-brand-green text-black" }, rival: { Icon: X, tone: "bg-brand-red-soft/80 text-white" },
  both: { Icon: Equal, tone: "bg-brand-green/60 text-white" }, none: { Icon: Minus, tone: "bg-white/15 text-white/70" },
} as const;

/** The result screen's round-by-round list, for every two-player game (see reviewRows.ts for each game's rows). */
export function MatchReview({ rows, locale, rivalName, early = false, className }: { rows: readonly ReviewRow[]; locale: string; rivalName: string; early?: boolean; className?: string }) {
  const c = reviewCopy(locale);
  const shared = wordSharedCopy(locale);
  if (rows.length === 0) return null;
  const colon = labelColon(locale);
  return (
    <section className={cn("mt-4 text-left", className)} data-match-review aria-label={c.title}>
      {early && <p className="mb-3 rounded-xl bg-white/[0.07] px-3 py-2 text-sm text-white/80">{c.early}</p>}
      <p className="text-xs font-black uppercase tracking-wide text-white/60">{c.title}</p>
      <ol className="mt-2 space-y-1.5">
        {rows.map((row, i) => {
          const { Icon, tone } = MARK[row.won];
          return (
            <li key={i} className="rounded-xl border border-white/10 px-3 py-2 text-sm" data-review-won={row.won}>
              <div className="flex items-start gap-2">
                <span className={cn("mt-px flex size-5 shrink-0 items-center justify-center rounded-full", tone)}><Icon className="size-3.5" strokeWidth={3} aria-hidden /></span>
                <p className="min-w-0 flex-1 break-words font-semibold leading-snug">{row.title}</p>
                <ReportRow round={i} className="-my-1.5 -me-1.5" />
              </div>
              <div className="mt-1 space-y-0.5 pl-7 text-xs leading-snug text-white/75">
                {row.answer && <p className="break-words font-bold text-white">{row.answer}</p>}
                <p className="break-words"><span className="font-bold text-brand-green-light">{shared.you}{colon}</span> {row.me}</p>
                <p className="break-words"><span className="font-bold text-white">{rivalName}{colon}</span> {row.rival}</p>
                {row.lists.map((list) => (
                  <details key={list.label} className="pt-1">
                    <summary className="cursor-pointer font-bold text-white/70">{list.label} · {list.names.length}</summary>
                    {list.names.some((name) => name.length > 40)
                      ? <ul className="mt-1.5 list-disc space-y-1 pl-4">{list.names.map((name, n) => <li key={n}>{name}</li>)}</ul>
                      : <Chips className="mt-1.5" names={list.names} />}
                  </details>
                ))}
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
